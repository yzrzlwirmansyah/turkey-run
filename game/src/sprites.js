// All canvas art, drawn in code. One job: render shapes, never game logic.
import { GROUND_Y, VIEW_W, VIEW_H, STAGES } from './config.js';

export function drawBackground(ctx, stageIdx, camX, t) {
  const st = STAGES[stageIdx];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, st.sky); grad.addColorStop(0.7, st.sky2); grad.addColorStop(0.701, st.ground); grad.addColorStop(1, st.dirt);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,230,160,0.9)';
  ctx.beginPath(); ctx.arc(1120, 92, 44, 0, 7); ctx.fill();
  // Parallax silhouettes per stage
  ctx.fillStyle = 'rgba(60,30,10,0.35)';
  const off = -(camX * 0.25) % 320;
  for (let x = off - 320; x < VIEW_W + 320; x += 320) {
    if (stageIdx === 0) { ctx.fillRect(x + 40, 330, 14, 266); ctx.beginPath(); ctx.arc(x + 47, 310, 64, 0, 7); ctx.fill(); }
    else if (stageIdx === 1) { ctx.fillRect(x, 180, 18, 416); ctx.fillRect(x + 150, 180, 18, 416); ctx.fillRect(x, 180, 320, 18); }
    else { ctx.fillRect(x + 30, 240, 110, 356); ctx.fillRect(x + 190, 290, 80, 306); ctx.fillStyle = 'rgba(255,180,80,0.25)'; ctx.fillRect(x + 55, 275, 60, 60); ctx.fillStyle = 'rgba(60,30,10,0.35)'; }
  }
  // Ground texture dashes
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3; ctx.beginPath();
  const goff = -(camX % 90);
  for (let x = goff; x < VIEW_W; x += 90) { ctx.moveTo(x, GROUND_Y + 34); ctx.lineTo(x + 42, GROUND_Y + 34); }
  ctx.stroke();
  // Stage props labels
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'left';
  if (stageIdx === 0) ctx.fillText('🌾 Old Mac Farm', 24, 120);
  if (stageIdx === 1) ctx.fillText('🪵 The Barn', 24, 120);
  if (stageIdx === 2) ctx.fillText('🔪 The Kitchen — the gate is close!', 24, 120);
}

export function drawTurkey(ctx, x, y, opts) {
  const { ducking = false, hidden = false, inv = 0, runPhase = 0, facing = 1 } = opts;
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
  if (inv > 0 && Math.floor(inv * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  if (hidden) ctx.globalAlpha = 0.45;
  const bob = ducking ? 0 : Math.sin(runPhase) * 4;
  ctx.translate(0, bob);
  // Tail feathers
  const cols = ['#b5522a', '#d97b36', '#8a3b1e', '#e8a04c', '#7a2f16'];
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.34;
    ctx.save(); ctx.translate(-26, -34); ctx.rotate(a);
    ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.ellipse(-20, 0, 26, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e6da4'; ctx.beginPath(); ctx.ellipse(-38, 0, 6, 5, 0, 0, 7); ctx.fill(); ctx.restore();
  }
  // Body
  ctx.fillStyle = '#8a4b24'; ctx.beginPath(); ctx.ellipse(0, ducking ? -22 : -32, 38, ducking ? 20 : 27, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#a85f2e'; ctx.beginPath(); ctx.ellipse(6, ducking ? -20 : -30, 28, ducking ? 14 : 19, 0, 0, 7); ctx.fill();
  // Wing
  ctx.fillStyle = '#6f3a18'; ctx.beginPath(); ctx.ellipse(-2, ducking ? -22 : -32, 17, 10, 0.4, 0, 7); ctx.fill();
  // Legs
  ctx.strokeStyle = '#e8a020'; ctx.lineWidth = 4; ctx.beginPath();
  if (!ducking) { const s = Math.sin(runPhase) * 12; ctx.moveTo(-8, -6); ctx.lineTo(-8 + s, 12); ctx.moveTo(12, -6); ctx.lineTo(12 - s, 12); }
  else { ctx.moveTo(-8, -6); ctx.lineTo(-2, 4); ctx.moveTo(12, -6); ctx.lineTo(18, 4); }
  ctx.stroke();
  // Head + beak + wattle + eye
  const hy = ducking ? -38 : -66;
  ctx.strokeStyle = '#8a4b24'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(28, -38); ctx.lineTo(38, hy + 8); ctx.stroke();
  ctx.fillStyle = '#d9d9d9'; ctx.beginPath(); ctx.arc(40, hy, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2b01e'; ctx.beginPath(); ctx.moveTo(52, hy - 2); ctx.lineTo(70, hy + 3); ctx.lineTo(52, hy + 8); ctx.fill();
  ctx.fillStyle = '#d23b3b'; ctx.beginPath(); ctx.ellipse(48, hy + 10, 5, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(44, hy - 3, 3.4, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawFarmer(ctx, x, y, state, runPhase, alarm) {
  ctx.save(); ctx.translate(x, y);
  const bob = Math.sin(runPhase) * 5; ctx.translate(0, bob);
  // Legs (overalls)
  ctx.strokeStyle = '#2e4a7a'; ctx.lineWidth = 11; ctx.beginPath();
  const s = Math.sin(runPhase) * 14; ctx.moveTo(-8, -52); ctx.lineTo(-8 + s, 2); ctx.moveTo(10, -52); ctx.lineTo(10 - s, 2); ctx.stroke();
  // Boots
  ctx.fillStyle = '#3a2a16'; ctx.fillRect(-16 + s, -2, 18, 8); ctx.fillRect(4 - s, -2, 18, 8);
  // Torso: plaid shirt + overalls bib
  ctx.fillStyle = '#b03a2e'; ctx.fillRect(-24, -108, 50, 58);
  ctx.fillStyle = '#2e4a7a'; ctx.fillRect(-16, -88, 34, 40);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  for (let i = -20; i < 26; i += 12) { ctx.beginPath(); ctx.moveTo(i, -108); ctx.lineTo(i, -50); ctx.stroke(); }
  // Arm reaching forward (grab state lunges)
  const reach = state === 'grab' ? 30 : Math.sin(runPhase) * 8;
  ctx.strokeStyle = '#e8b48a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(22, -98); ctx.lineTo(46 + reach, -78); ctx.stroke();
  ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(22, -98); ctx.lineTo(34 + reach * 0.4, -88); ctx.stroke();
  // Head, hat, angry brow
  ctx.fillStyle = '#e8b48a'; ctx.beginPath(); ctx.arc(2, -126, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8c832'; ctx.fillRect(-24, -140, 54, 8); ctx.fillRect(-12, -158, 30, 20);
  ctx.strokeStyle = '#141414'; ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(-6, -132); ctx.lineTo(4, -129); ctx.moveTo(14, -132); ctx.lineTo(6, -129); ctx.stroke();
  ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(1, -124, 2.4, 0, 7); ctx.arc(11, -124, 2.4, 0, 7); ctx.fill();
  if (alarm) { ctx.fillStyle = '#ff2222'; ctx.font = 'bold 34px system-ui'; ctx.textAlign = 'center'; ctx.fillText('!', 4, -172); }
  else if (state === 'search') { ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center'; ctx.fillText('?', 4, -168); }
  ctx.restore();
}

export function drawFence(ctx, x, y) {
  ctx.fillStyle = '#a9743a'; ctx.fillRect(x, y - 56, 10, 56); ctx.fillRect(x + 34, y - 56, 10, 56);
  ctx.fillStyle = '#c08a48'; ctx.fillRect(x - 6, y - 48, 58, 10); ctx.fillRect(x - 6, y - 26, 58, 10);
}
export function drawCrate(ctx, x, y, shadow) {
  if (shadow) { ctx.fillStyle = 'rgba(20,10,0,0.45)'; ctx.fillRect(x - 6, y - 66, 76, 66); }
  ctx.fillStyle = '#b07f3f'; ctx.fillRect(x, y - 52, 62, 52);
  ctx.strokeStyle = '#7a5524'; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y - 50, 58, 48);
  ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x + 62, y); ctx.moveTo(x + 62, y - 52); ctx.lineTo(x, y); ctx.stroke();
}
export function drawHay(ctx, x, y, shadow) {
  if (shadow) { ctx.fillStyle = 'rgba(20,10,0,0.45)'; ctx.fillRect(x - 8, y - 78, 104, 78); }
  ctx.fillStyle = '#e3b93c'; ctx.beginPath(); ctx.ellipse(x + 44, y - 30, 48, 32, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b8931f'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + 8 + i * 18, y - 52 + (i % 2) * 8); ctx.lineTo(x + 20 + i * 16, y - 10); ctx.stroke(); }
}
export function drawBeam(ctx, x, yTop) {
  ctx.fillStyle = '#5d3a1a'; ctx.fillRect(x, yTop, 120, 20);
  ctx.fillStyle = '#7a4e24'; ctx.fillRect(x, yTop + 14, 120, 6);
  ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText('DUCK!', x + 60, yTop + 15);
}
export function drawHangingKnife(ctx, x, yTop, swing) {
  ctx.strokeStyle = '#999'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x + swing, yTop + 44); ctx.stroke();
  ctx.save(); ctx.translate(x + swing, yTop + 52); ctx.rotate(swing * 0.01);
  ctx.fillStyle = '#d7dde3'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(22, 8); ctx.lineTo(-6, 20); ctx.fill();
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-14, 2, 9, 15); ctx.restore();
}
export function drawOven(ctx, x, y, flame) {
  ctx.fillStyle = '#666672'; ctx.fillRect(x, y - 92, 96, 92);
  ctx.fillStyle = '#22222a'; ctx.fillRect(x + 12, y - 72, 72, 52);
  ctx.fillStyle = '#3a3a44'; ctx.fillRect(x + 6, y - 100, 84, 10);
  if (flame > 0) {
    ctx.fillStyle = '#ff7b1c'; ctx.beginPath(); ctx.ellipse(x + 48, y - 46, 26, 20 + flame * 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.ellipse(x + 48, y - 42, 13, 11 + flame * 6, 0, 0, 7); ctx.fill();
  } else { ctx.fillStyle = 'rgba(255,120,40,0.35)'; ctx.fillRect(x + 16, y - 66, 64, 40); }
}
export function drawFlyingKnife(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#d7dde3'; ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(30, 0); ctx.lineTo(-4, 7); ctx.fill();
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-18, -3, 14, 7); ctx.restore();
}
export function drawMud(ctx, x, y, w) {
  ctx.fillStyle = '#4a2e16'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 4, w / 2, 11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5f3d1e'; ctx.beginPath(); ctx.ellipse(x + w / 3, y + 2, w / 5, 6, 0, 0, 7); ctx.fill();
}
export function drawCorn(ctx, x, y, golden, t) {
  const bob = Math.sin(t * 3 + x) * 4; ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = golden ? '#ffd23c' : '#f2c230'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 15, 0.3, 0, 7); ctx.fill();
  ctx.strokeStyle = golden ? '#c9930a' : '#b8931f'; ctx.lineWidth = 1.5;
  for (let i = -8; i <= 8; i += 5) { ctx.beginPath(); ctx.moveTo(-8, i); ctx.lineTo(8, i); ctx.stroke(); }
  ctx.fillStyle = '#4a8a2e'; ctx.beginPath(); ctx.ellipse(-8, 10, 9, 4, -0.6, 0, 7); ctx.fill();
  if (golden) { ctx.fillStyle = 'rgba(255,230,120,0.8)'; ctx.font = '13px system-ui'; ctx.fillText('✦', 8, -14); }
  ctx.restore();
}
export function drawPie(ctx, x, y, t) {
  const bob = Math.sin(t * 2.4 + x) * 4; ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.ellipse(0, 6, 22, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e07b2a'; ctx.beginPath(); ctx.ellipse(0, 0, 19, 10, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b85a16'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-13, -3); ctx.lineTo(13, 3); ctx.moveTo(-13, 3); ctx.lineTo(13, -3); ctx.stroke();
  ctx.restore();
}
export function drawGate(ctx, x, y) {
  ctx.fillStyle = '#2e6b2e'; ctx.fillRect(x - 8, y - 230, 14, 230); ctx.fillRect(x + 118, y - 230, 14, 230);
  ctx.fillStyle = '#3f8a3f'; ctx.beginPath(); ctx.ellipse(x + 62, y - 238, 86, 30, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff8d6'; ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🌲 FOREST — FREEDOM!', x + 62, y - 232);
  ctx.fillStyle = 'rgba(120,220,120,0.25)'; ctx.fillRect(x + 6, y - 210, 112, 210);
}
export function drawFeatherIcon(ctx, x, y, filled) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
  ctx.fillStyle = filled ? '#e86a2a' : 'rgba(120,120,120,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 0, 7, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = filled ? '#8a3b1e' : 'rgba(90,90,90,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke(); ctx.restore();
}
