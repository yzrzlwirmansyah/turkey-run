// Gobble Run — tuning constants and the stage table. One job: numbers.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 596;
export const WORLD_LEN = 12600; // world pixels from coop door to forest gate
export const GRAVITY = 2100;
export const JUMP_VEL = -880;
export const BASE_SPEED = 300;
export const MAX_SPEED = 460;
export const MIN_SPEED = 170;
export const TURKEY_X = 430; // turkey's fixed screen anchor; the world scrolls
export const START_FEATHERS = 3;
export const INVINCIBLE_S = 2;

export const STAGES = [
  { name: 'Farmyard', from: 0.0, to: 0.33, sky: '#f7b267', sky2: '#f4845f', ground: '#8a5a2b', dirt: '#6f4520', farmerSpeed: 220 },
  { name: 'Barn', from: 0.33, to: 0.67, sky: '#7a2e2e', sky2: '#a44a2a', ground: '#5d3a1a', dirt: '#472c12', farmerSpeed: 262 },
  { name: 'Kitchen', from: 0.67, to: 1.01, sky: '#3d3d55', sky2: '#6b4a3a', ground: '#4a3b31', dirt: '#372b23', farmerSpeed: 285 },
];

export function stageAt(pct) {
  if (pct < STAGES[0].to) return 0;
  if (pct < STAGES[1].to) return 1;
  return 2;
}

export const SCORE = { corn: 50, golden: 150, pie: 0, distancePerPx: 0.06 };
export const HEAT = { rise: 34, riseMoving: 52, drainHidden: 46, drainOpen: 7, sprintAt: 100,
// Per-stage fairness ramp (Sol review T4): the Farmyard teaches, the Kitchen hunts.
// stageRise scales heat gain, heatSpeed is the farmer's speed bonus at full heat,
// sprintBonus is the extra push while heat is pinned at 100.
  stageRise: [0.5, 0.8, 1.0], heatSpeed: [55, 90, 120], sprintBonus: [20, 40, 55] };
