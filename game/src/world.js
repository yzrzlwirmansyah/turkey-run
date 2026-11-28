// World generation: scenery entities laid out deterministically along the run.
// Types: fence/crate (jump), beam/knifeHang (duck), hide (shadow zone), mud,
// oven (timed flame), corn/golden/pie pickups. Flying knives spawn live in stage 3.
import { WORLD_LEN, GROUND_Y, stageAt } from './config.js';
import { makeRng, range } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const items = [];
  let x = 700;
  while (x < WORLD_LEN - 500) {
    const stage = stageAt(x / WORLD_LEN);
    const roll = rng();
    if (stage === 0) {
      if (roll < 0.34) items.push({ type: 'fence', x, w: 48, h: 56 });
      else if (roll < 0.52) items.push({ type: 'hay', x, w: 92, hide: true });
      else if (roll < 0.68) items.push({ type: 'mud', x, w: 130 });
      else if (roll < 0.82) items.push({ type: 'crate', x, w: 62, h: 52 });
      x += range(rng, 340, 560);
    } else if (stage === 1) {
      if (roll < 0.3) items.push({ type: 'beam', x, w: 120 });
      else if (roll < 0.5) items.push({ type: 'crate', x, w: 62, h: 52, hide: true });
      else if (roll < 0.66) items.push({ type: 'hay', x, w: 92, hide: true });
      else if (roll < 0.82) items.push({ type: 'fence', x, w: 48, h: 56 });
      else items.push({ type: 'mud', x, w: 110 });
      x += range(rng, 330, 520);
    } else {
      if (roll < 0.28) items.push({ type: 'oven', x, w: 96, phase: rng() * 3 });
      else if (roll < 0.48) items.push({ type: 'knifeHang', x, w: 30, phase: rng() * 6 });
      else if (roll < 0.64) items.push({ type: 'crate', x, w: 62, h: 52, hide: true });
      else if (roll < 0.8) items.push({ type: 'beam', x, w: 120 });
      else items.push({ type: 'mud', x, w: 110 });
      x += range(rng, 340, 540);
    }
    // Pickups sprinkled between hazards, sometimes in risky arcs over them.
    const pr = rng();
    if (pr < 0.42) items.push({ type: 'corn', x: x - 150, y: GROUND_Y - 60, taken: false });
    else if (pr < 0.52) items.push({ type: 'corn', x: x - 150, y: GROUND_Y - 150, taken: false });
    else if (pr < 0.58) items.push({ type: 'golden', x: x - 150, y: GROUND_Y - 130, taken: false });
    else if (pr < 0.615) items.push({ type: 'pie', x: x - 150, y: GROUND_Y - 70, taken: false });
  }
  items.sort((a, b) => a.x - b.x);
  return items;
}

// Flame is ON for 1.1s of every 2.6s cycle (offset by the oven's phase).
export function ovenFlameOn(item, t) {
  const c = (t + item.phase) % 2.6;
  return c > 1.5 ? (c - 1.5) / 1.1 : 0; // 0 = off, else 0..1 intensity
}

export function turkeyHiddenAt(items, tx) {
  return items.some((it) => it.hide && tx + 20 > it.x && tx - 20 < it.x + it.w);
}
export function mudAt(items, tx) {
  return items.some((it) => it.type === 'mud' && tx > it.x && tx < it.x + it.w);
}
