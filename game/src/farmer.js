// Farmer AI + Heat (suspicion) meter. States: chase, search, grab.
// The farmer trails the turkey in world space; the gap closes when heat is
// high or the turkey dawdles, and opens when the turkey sprints or hides —
// a fair rubber-band, capped so a clean run always escapes.
import { HEAT, STAGES } from './config.js';

export class Farmer {
  constructor() { this.reset(); }
  reset() {
    this.gap = 560; // pixels behind the turkey
    this.heat = 12;
    this.state = 'chase';
    this.alarmFired = false;
    this.runPhase = 0;
    this.searchT = 0;
  }
  // Returns events: {alarm:boolean} so game.js can play sounds once.
  update(dt, ctx) {
    const { turkeySpeed, hidden, inMud, stageIdx, ducking } = ctx;
    const ev = { alarm: false };
    // Heat dynamics
    if (hidden) {
      this.heat -= HEAT.drainHidden * dt;
      this.state = this.heat > 30 ? 'search' : 'search';
      this.searchT += dt;
    } else {
      const moving = turkeySpeed > 200;
      this.heat += (moving ? HEAT.riseMoving : HEAT.rise) * dt * (ducking ? 0.55 : 1) * (inMud ? 1.5 : 1) * HEAT.stageRise[stageIdx];
      this.state = 'chase';
      this.searchT = 0;
    }
    this.heat = Math.max(0, Math.min(100, this.heat));
    if (this.heat >= 100 && !this.alarmFired) { this.alarmFired = true; ev.alarm = true; }
    if (this.heat < 82) this.alarmFired = false;

    // Gap dynamics: farmer speed vs turkey speed, plus heat pressure.
    const stage = STAGES[stageIdx];
    let farmerSpeed = stage.farmerSpeed + (this.heat / 100) * HEAT.heatSpeed[stageIdx];
    if (this.heat >= 100) farmerSpeed += HEAT.sprintBonus[stageIdx]; // full-heat sprint
    if (hidden) farmerSpeed *= 0.82; // he slows, poking around the hay
    // Rubber-band: far behind -> a bit faster; nearly grabbing -> ease off slightly.
    if (this.gap > 640) farmerSpeed += 42;
    if (this.gap < 150) farmerSpeed -= 18;
    // Fairness caps (Sol review T4): sustained pursuit never beats a sprinting
    // turkey (max 460), and a searching farmer keeps a standoff distance from
    // a hidden turkey instead of closing to instant-grab range.
    farmerSpeed = Math.min(farmerSpeed, 445);
    if (hidden && this.gap <= 260) farmerSpeed = Math.min(farmerSpeed, turkeySpeed);
    this.gap += (turkeySpeed - farmerSpeed) * dt;
    this.gap = Math.max(46, Math.min(760, this.gap));
    if (this.gap <= 74 && !hidden) this.state = 'grab';
    else if (!hidden && this.state === 'grab') this.state = 'chase';
    this.runPhase += dt * (farmerSpeed / 26);
    return ev;
  }
}
