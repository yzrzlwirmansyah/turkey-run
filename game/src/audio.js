// WebAudio synth only: SFX voices + a simple looping bassline. No audio assets.
export class AudioMan {
  constructor() { this.ctx = null; this.muted = false; this.musicTimer = 0; this.step = 0; }
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freq, dur, type = 'square', vol = 0.18, slide = 0, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  gobble() { this.tone(320, 0.09, 'sawtooth', 0.16, -140); this.tone(380, 0.09, 'sawtooth', 0.16, -160, 0.1); this.tone(300, 0.12, 'sawtooth', 0.16, -120, 0.2); }
  jump() { this.tone(280, 0.18, 'square', 0.14, 420); }
  duck() { this.tone(300, 0.12, 'square', 0.1, -160); }
  pickup(golden) { this.tone(golden ? 880 : 660, 0.09, 'square', 0.15); this.tone(golden ? 1320 : 990, 0.12, 'square', 0.15, 0, 0.08); }
  pie() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.18, 0, i * 0.08)); }
  alarm() { this.tone(980, 0.16, 'sawtooth', 0.2, -300); this.tone(980, 0.16, 'sawtooth', 0.2, -300, 0.2); }
  hurt() { this.tone(200, 0.25, 'sawtooth', 0.2, -120); }
  caught() { [440, 392, 330, 262].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.2, 0, i * 0.18)); }
  escaped() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.2, 0, i * 0.11)); }
  updateMusic(dt, playing) {
    if (!this.ctx || this.muted || !playing) return;
    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      const bass = [110, 110, 131, 98, 110, 110, 165, 147];
      this.tone(bass[this.step % bass.length], 0.22, 'triangle', 0.13);
      this.step++; this.musicTimer = 0.24;
    }
  }
}
