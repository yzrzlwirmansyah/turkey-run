// Keyboard + mouse state. One job: turn DOM events into a polled input snapshot.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.clicks = []; // {x,y} in canvas coordinates, consumed by screens
    this.anyGesture = false;
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key);
      this.down.add(e.key);
      this.anyGesture = true;
    });
    addEventListener('keyup', (e) => this.down.delete(e.key));
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      this.clicks.push({ x, y });
      this.anyGesture = true;
    });
  }
  held(...keys) { return keys.some((k) => this.down.has(k)); }
  tapped(...keys) { return keys.some((k) => this.pressed.has(k)); }
  takeClicks() { const c = this.clicks; this.clicks = []; return c; }
  endFrame() { this.pressed.clear(); }
}
export function hit(box, p) { return p && p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h; }
