// Gobble Run — state machine, main loop, HUD, screens and ?shot= hooks.
// Screens: title -> play -> caught | escaped (Enter or Restart button loops back).
import { VIEW_W, VIEW_H, GROUND_Y, WORLD_LEN, GRAVITY, JUMP_VEL, BASE_SPEED, MAX_SPEED, TURKEY_X, START_FEATHERS, INVINCIBLE_S, SCORE, stageAt } from './config.js';
import { Input, hit } from './input.js';
import { AudioMan } from './audio.js';
import * as S from './sprites.js';
import { buildWorld, ovenFlameOn, turkeyHiddenAt, mudAt } from './world.js';
import { Farmer } from './farmer.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const audio = new AudioMan();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = params.get('seed') ?? '7';

let best = 0;
let state = 'title'; // title | play | caught | escaped
let items = buildWorld(seed);
let farmer = new Farmer();
let knives = [];
let knifeTimer = 1.6;
let rng = makeRng(seed + ':live');

let tx = 0;           // turkey world x (distance run)
let ty = 0, vy = 0;   // height above ground + vertical velocity
let speed = BASE_SPEED;
let ducking = false, hidden = false, inMud = false;
let feathers = START_FEATHERS;
let pickupScore = 0, hurtT = 0, elapsed = 0, runPhase = 0;
let paused = false, flashT = 0, endPlayed = false;
let hurtMsg = '', hurtMsgT = 0; // cause-specific damage feedback (Sol review T4)

const startBtn = { x: VIEW_W / 2 - 110, y: 512, w: 220, h: 56 };
const restartBtn = { x: VIEW_W / 2 - 110, y: 500, w: 220, h: 56 };

function score() { return Math.floor(tx * SCORE.distancePerPx) + pickupScore; }
function pct() { return Math.min(1, tx / WORLD_LEN); }

function reset(newSeed) {
  items = buildWorld(newSeed ?? seed);
  rng = makeRng((newSeed ?? seed) + ':live');
  farmer = new Farmer();
  knives = []; knifeTimer = 1.6;
  tx = 0; ty = 0; vy = 0; speed = BASE_SPEED;
  ducking = false; hidden = false; inMud = false;
  feathers = START_FEATHERS; pickupScore = 0; hurtT = 0; elapsed = 0; endPlayed = false;
  flashT = 0; runPhase = 0; paused = false; hurtMsg = ''; hurtMsgT = 0;
}

const HURT_MSGS = { grabbed: '✋ GRABBED! He got a handful of feathers!', fence: '💥 Smashed into a fence!', crate: '💥 Crate to the beak!', beam: '💥 Duck! That beam clipped you!', knife: '🔪 A hanging knife nicked you!', 'flying knife': '🔪 A flying knife got you — duck!', oven: '🔥 Singed by the oven flames!' };
function loseFeather(why) {
  if (hurtT > 0 || state !== 'play') return;
  feathers--; hurtT = INVINCIBLE_S; flashT = 0.25;
  hurtMsg = HURT_MSGS[why] || '💥 Ouch! Feather lost!'; hurtMsgT = 1.6;
  farmer.gap = Math.min(700, farmer.gap + 210); // knockback: he stumbles back
  speed = Math.max(120, speed - 90);
  if (feathers <= 0) { state = 'caught'; if (!endPlayed) { audio.caught(); endPlayed = true; } best = Math.max(best, score()); }
  else audio.hurt();
}

function startRun() { reset(String(Math.floor(Math.random() * 1e9))); state = 'play'; audio.ensure(); audio.gobble(); }

function update(dt) {
  elapsed += dt;
  if (hurtT > 0) hurtT -= dt;
  if (flashT > 0) flashT -= dt;
  if (hurtMsgT > 0) hurtMsgT -= dt;
  const stageIdx = stageAt(pct());

  // --- Turkey controls ---
  ducking = input.held('ArrowDown') && ty === 0;
  let target = BASE_SPEED;
  if (input.held('ArrowRight')) target = MAX_SPEED;
  if (input.held('ArrowLeft')) target = 40;
  if (ducking) target = Math.min(target, 190);
  // Standing still inside a shadow zone = hidden: hold Left while in a zone.
  const inZone = turkeyHiddenAt(items, tx);
  if (inZone && input.held('ArrowLeft') && ty === 0) target = 0;
  speed += (target - speed) * Math.min(1, dt * 7);
  if (speed < 4 && target === 0) speed = 0;
  hidden = inZone && speed < 6 && ty === 0;
  inMud = mudAt(items, tx) && ty === 0;
  if (inMud) speed *= Math.pow(0.45, dt); // mud drag
  if ((input.tapped(' ', 'ArrowUp')) && ty === 0 && !ducking) { vy = JUMP_VEL; audio.jump(); }
  if (ducking && input.tapped('ArrowDown')) audio.duck();
  vy += GRAVITY * dt; ty -= vy * dt; // ty = height above ground
  if (ty <= 0) { ty = 0; vy = 0; }
  tx += speed * dt;
  runPhase += dt * (speed / 24);

  // --- Farmer + heat ---
  const ev = farmer.update(dt, { turkeySpeed: speed, hidden, inMud, stageIdx, ducking });
  if (ev.alarm) audio.alarm();
  if (farmer.gap <= 76 && !hidden && hurtT <= 0) loseFeather('grabbed');

  // --- Hazards & pickups (world -> screen via camX) ---
  const camX = tx - TURKEY_X;
  for (const it of items) {
    if (it.x + (it.w || 30) < camX - 80 || it.x > camX + VIEW_W + 80) continue;
    // Pickups are checked independently of hazard overlap (Sol review T4:
    // previously a pickup at certain heights could never be collected).
    if (it.type === 'corn' || it.type === 'golden' || it.type === 'pie') {
      if (!it.taken) {
        const dx = it.x - tx, dy = (GROUND_Y - ty - 40) - it.y;
        if (dx * dx + dy * dy < 52 * 52) {
          it.taken = true;
          if (it.type === 'corn') { pickupScore += SCORE.corn; audio.pickup(false); }
          if (it.type === 'golden') { pickupScore += SCORE.golden; audio.pickup(true); }
          if (it.type === 'pie') { feathers = Math.min(START_FEATHERS, feathers + 1); audio.pie(); }
        }
      }
      continue;
    }
    const overlapX = tx + 26 > it.x && tx - 26 < it.x + (it.w || 30);
    if (!overlapX) continue;
    if (it.type === 'fence' || it.type === 'crate') { if (ty < it.h - 6) loseFeather(it.type); }
    else if (it.type === 'beam') { if (!ducking && ty < 120) loseFeather('beam'); }
    else if (it.type === 'knifeHang') { if (!ducking && ty < 130) loseFeather('knife'); }
    else if (it.type === 'oven') { if (ovenFlameOn(it, elapsed) > 0.35 && ty < 92) loseFeather('oven'); }
  }
  if (state !== 'play') return; // a fatal hit ends the update: no post-death pickups, knives or finish-line overwrite

  // --- Flying carving knives (kitchen) ---
  if (stageIdx === 2) {
    knifeTimer -= dt;
    if (knifeTimer <= 0) { knifeTimer = 1.9 + rng() * 1.1; knives.push({ x: tx + 900, y: GROUND_Y - 96, vx: -330, rot: 0 }); }
  }
  for (const k of knives) {
    k.x += k.vx * dt; k.rot += dt * 9;
    if (Math.abs(k.x - tx) < 40 && !ducking && ty < 120) { loseFeather('flying knife'); k.x = -9999; }
  }
  knives = knives.filter((k) => k.x > tx - 500);

  audio.updateMusic(dt, true);
  if (tx >= WORLD_LEN && state === 'play') { state = 'escaped'; pickupScore += 500; if (!endPlayed) { audio.escaped(); endPlayed = true; } best = Math.max(best, score()); }
}

// ---------- Rendering ----------
function drawWorld() {
  const stageIdx = stageAt(pct());
  const camX = tx - TURKEY_X;
  S.drawBackground(ctx, stageIdx, camX, elapsed);
  for (const it of items) {
    const sx = it.x - camX; if (sx < -180 || sx > VIEW_W + 180) continue;
    if (it.type === 'fence') S.drawFence(ctx, sx, GROUND_Y);
    else if (it.type === 'crate') S.drawCrate(ctx, sx, GROUND_Y, it.hide);
    else if (it.type === 'hay') S.drawHay(ctx, sx, GROUND_Y, true);
    else if (it.type === 'beam') S.drawBeam(ctx, sx, GROUND_Y - 148);
    else if (it.type === 'knifeHang') S.drawHangingKnife(ctx, sx + 14, GROUND_Y - 210, Math.sin(elapsed * 2 + it.phase) * 10);
    else if (it.type === 'oven') S.drawOven(ctx, sx, GROUND_Y, ovenFlameOn(it, elapsed));
    else if (it.type === 'mud') S.drawMud(ctx, sx, GROUND_Y, it.w);
    else if (it.type === 'corn' && !it.taken) S.drawCorn(ctx, sx, it.y, false, elapsed);
    else if (it.type === 'golden' && !it.taken) S.drawCorn(ctx, sx, it.y, true, elapsed);
    else if (it.type === 'pie' && !it.taken) S.drawPie(ctx, sx, it.y, elapsed);
  }
  if (pct() > 0.9) S.drawGate(ctx, WORLD_LEN - camX, GROUND_Y);
  for (const k of knives) S.drawFlyingKnife(ctx, k.x - camX, k.y, k.rot);
  // Farmer (left of turkey by gap), then turkey
  S.drawFarmer(ctx, TURKEY_X - farmer.gap, GROUND_Y - 6, farmer.state, farmer.runPhase, farmer.heat >= 100);
  S.drawTurkey(ctx, TURKEY_X, GROUND_Y - ty, { ducking, hidden, inv: hurtT, runPhase });
  if (hidden) { ctx.fillStyle = '#bfe8ff'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🤫 HIDDEN', TURKEY_X, GROUND_Y - ty - 118); }
  if (flashT > 0) { ctx.fillStyle = `rgba(255,40,20,${flashT * 1.4})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
}

function drawHUD() {
  ctx.fillStyle = 'rgba(20,12,6,0.72)'; ctx.fillRect(0, 0, VIEW_W, 62);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`Score ${score()}`, 20, 40);
  ctx.fillText(`Distance ${Math.floor(pct() * 100)}%`, 240, 40);
  ctx.fillStyle = '#ffd23c'; ctx.fillText(stageAt(pct()) === 0 ? 'Farmyard' : stageAt(pct()) === 1 ? 'Barn' : 'Kitchen', 450, 40);
  ctx.fillStyle = '#fff'; ctx.fillText('Feathers', 640, 40);
  for (let i = 0; i < START_FEATHERS; i++) S.drawFeatherIcon(ctx, 770 + i * 30, 30, i < feathers);
  // Heat meter
  ctx.fillStyle = '#fff'; ctx.fillText('HEAT', 900, 40);
  ctx.fillStyle = '#3a3a3a'; ctx.fillRect(978, 20, 220, 20);
  ctx.fillStyle = farmer.heat > 75 ? '#ff3322' : farmer.heat > 40 ? '#ff8c1a' : '#ffd23c';
  ctx.fillRect(978, 20, 220 * (farmer.heat / 100), 20);
  ctx.strokeStyle = '#fff'; ctx.strokeRect(978, 20, 220, 20);
  if (farmer.state === 'search') { ctx.fillStyle = '#bfe8ff'; ctx.font = 'bold 17px system-ui'; ctx.fillText('Farmer: searching…', 900, 84); }
  if (state === 'play' && farmer.gap < 170 && !hidden) { ctx.fillStyle = '#ff5545'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center'; ctx.fillText("⚠ HE'S RIGHT BEHIND YOU — SPRINT OR HIDE!", VIEW_W / 2, 96); ctx.textAlign = 'left'; }
  if (hurtMsgT > 0 && hurtMsg) { ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center'; ctx.fillText(hurtMsg, VIEW_W / 2, 140); ctx.textAlign = 'left'; }
  if (audio.muted) { ctx.fillStyle = '#fff'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'right'; ctx.fillText('MUTED (M)', VIEW_W - 18, 84); ctx.textAlign = 'left'; }
  if (paused) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); ctx.fillStyle = '#fff'; ctx.font = 'bold 54px system-ui'; ctx.textAlign = 'center'; ctx.fillText('PAUSED — P to resume', VIEW_W / 2, VIEW_H / 2); ctx.textAlign = 'left'; }
}

function panel(title, color) {
  ctx.fillStyle = 'rgba(24,14,6,0.82)'; ctx.fillRect(300, 128, 680, 470);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.strokeRect(300, 128, 680, 470);
  ctx.fillStyle = color; ctx.font = 'bold 52px system-ui'; ctx.textAlign = 'center'; ctx.fillText(title, VIEW_W / 2, 205);
}
function button(box, label) {
  ctx.fillStyle = '#e86a2a'; ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, box.x + box.w / 2, box.y + 38);
}
function drawTitle() {
  S.drawBackground(ctx, 0, 200, 1.2);
  S.drawHay(ctx, 180, GROUND_Y, true); S.drawFence(ctx, 980, GROUND_Y);
  S.drawTurkey(ctx, 560, GROUND_Y, { runPhase: 2 });
  S.drawFarmer(ctx, 300, GROUND_Y - 6, 'chase', 1, false);
  panel('GOBBLE RUN', '#ffd23c');
  ctx.fillStyle = '#fff'; ctx.font = 'bold 27px system-ui'; ctx.fillText('The Great Turkey Escape', VIEW_W / 2, 258);
  ctx.font = '20px system-ui';
  ctx.fillText('Thanksgiving is coming. The farmer is hungry. RUN.', VIEW_W / 2, 300);
  ctx.fillText('→ / ←  speed up / slow down      Space / ↑  jump', VIEW_W / 2, 348);
  ctx.fillText('↓  duck & slide      Hold ← in hay/crate shadow to HIDE', VIEW_W / 2, 380);
  ctx.fillText('P pause · M mute · Grab corn, dodge knives, reach the forest gate!', VIEW_W / 2, 412);
  if (best > 0) { ctx.fillStyle = '#ffd23c'; ctx.fillText(`Best score: ${best}`, VIEW_W / 2, 452); }
  button(startBtn, '▶  START');
  ctx.fillStyle = '#fff'; ctx.font = '18px system-ui'; ctx.fillText('Press Enter or click Start', VIEW_W / 2, 592);
  ctx.textAlign = 'left';
}
function drawEnd(escapedEnd) {
  drawWorld();
  panel(escapedEnd ? '🦃 ESCAPED!' : '🍗 CAUGHT!', escapedEnd ? '#7be382' : '#ff6b5e');
  ctx.fillStyle = '#fff'; ctx.font = '22px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(escapedEnd ? 'You burst through the forest gate — free at last!' : 'The farmer finally got his Thanksgiving dinner…', VIEW_W / 2, 268);
  ctx.font = 'bold 30px system-ui'; ctx.fillText(`Score: ${score()}`, VIEW_W / 2, 330);
  ctx.font = '22px system-ui'; ctx.fillText(`Distance: ${Math.floor(pct() * 100)}%  ·  Stage: ${['Farmyard', 'Barn', 'Kitchen'][stageAt(pct())]}`, VIEW_W / 2, 372);
  ctx.fillText(`Best: ${best}`, VIEW_W / 2, 410);
  button(restartBtn, '↻  RUN AGAIN');
  ctx.font = '18px system-ui'; ctx.fillText('Press Enter to run again', VIEW_W / 2, 580);
  ctx.textAlign = 'left';
}
function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state === 'title') drawTitle();
  else if (state === 'play') { drawWorld(); drawHUD(); }
  else drawEnd(state === 'escaped');
}

// ---------- Shot hooks: deterministic, paused scenes for screenshots ----------
function setupShot(kind) {
  reset(seed);
  elapsed = 2.2;
  if (kind === 'title') { state = 'title'; }
  else if (kind === 'play') {
    state = 'play'; tx = WORLD_LEN * 0.45; farmer.gap = 330; farmer.heat = 62; runPhase = 3;
  } else if (kind === 'caught') {
    state = 'caught'; tx = WORLD_LEN * 0.58; feathers = 0; farmer.gap = 82; farmer.state = 'grab'; pickupScore = 400; best = score();
  } else if (kind === 'escaped') {
    state = 'escaped'; tx = WORLD_LEN; farmer.gap = 420; pickupScore = 900; best = score();
  }
  render();
}

// ---------- Main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (input.anyGesture) audio.ensure();
  if (input.tapped('m', 'M')) audio.muted = !audio.muted;
  if (state === 'play' && input.tapped('p', 'P')) paused = !paused;
  const clicks = input.takeClicks();
  if (state === 'title') { if (input.tapped('Enter') || clicks.some((c) => hit(startBtn, c))) startRun(); }
  else if (state === 'caught' || state === 'escaped') { if (input.tapped('Enter') || clicks.some((c) => hit(restartBtn, c))) startRun(); }
  if (state === 'play' && !paused) update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shot) setupShot(shot);
else requestAnimationFrame(frame);
