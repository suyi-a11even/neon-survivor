import { JOY_RADIUS } from './config.js';

const DEAD_ZONE = 4;

// 浮动摇杆：手指按下处为中心；只跟踪第一根手指
export class Joystick {
  constructor(radius = JOY_RADIUS) {
    this.radius = radius;
    this.id = null;
    this.cx = 0; this.cy = 0;
    this.x = 0; this.y = 0;
  }

  get active() { return this.id !== null; }

  down(id, x, y) {
    if (this.id !== null) return;
    this.id = id;
    this.cx = this.x = x;
    this.cy = this.y = y;
  }

  move(id, x, y) {
    if (id !== this.id) return;
    this.x = x; this.y = y;
    // 拖出半径后中心跟随手指，反向操作更灵敏
    const dx = x - this.cx, dy = y - this.cy;
    const l = Math.hypot(dx, dy);
    if (l > this.radius) {
      this.cx = x - (dx / l) * this.radius;
      this.cy = y - (dy / l) * this.radius;
    }
  }

  up(id) {
    if (id !== this.id) return;
    this.id = null;
  }

  reset() { this.id = null; }

  get vector() {
    if (this.id === null) return { x: 0, y: 0 };
    const dx = this.x - this.cx, dy = this.y - this.cy;
    const l = Math.hypot(dx, dy);
    if (l < DEAD_ZONE) return { x: 0, y: 0 };
    const m = Math.min(l, this.radius) / this.radius;
    return { x: (dx / l) * m, y: (dy / l) * m };
  }
}

// 绑定 Pointer 事件 + 桌面键盘（方便电脑调试）
export function attachInput(el, joy) {
  const keys = new Set();
  const onDown = (e) => {
    joy.down(e.pointerId, e.clientX, e.clientY);
    if (e.pointerId === joy.id && el.setPointerCapture) {
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
  };
  const onMove = (e) => joy.move(e.pointerId, e.clientX, e.clientY);
  const onUp = (e) => joy.up(e.pointerId);
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('lostpointercapture', onUp);
  window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => { keys.clear(); joy.reset(); });

  return function readVector() {
    let kx = 0, ky = 0;
    if (keys.has('a') || keys.has('arrowleft')) kx -= 1;
    if (keys.has('d') || keys.has('arrowright')) kx += 1;
    if (keys.has('w') || keys.has('arrowup')) ky -= 1;
    if (keys.has('s') || keys.has('arrowdown')) ky += 1;
    if (kx || ky) {
      const l = Math.hypot(kx, ky);
      return { x: kx / l, y: ky / l };
    }
    return joy.vector;
  };
}
