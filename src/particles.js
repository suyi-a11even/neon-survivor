import { Pool } from './pool.js';
import { MAX_PARTICLES } from './config.js';

function newParticle() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: 2, life: 0, max: 0.3, color: '#fff', shape: 'circle', rot: 0, vr: 0 };
}

function starPath(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function heartPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
  ctx.closePath();
}

export class Particles {
  constructor(max = MAX_PARTICLES) {
    this.pool = new Pool(newParticle, max);
  }

  get count() { return this.pool.active.length; }

  // shape: 'circle'（毛球）| 'star' | 'heart'
  burst(x, y, color, count = 8, speed = 180, life = 0.35, shape = 'circle', size = 1) {
    for (let i = 0; i < count; i++) {
      const p = this.pool.get();
      if (!p) break;
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.r = (2 + Math.random() * 3) * size;
      p.life = p.max = life * (0.7 + Math.random() * 0.5);
      p.color = color;
      p.shape = shape;
      p.rot = Math.random() * 6.28;
      p.vr = (Math.random() - 0.5) * 10;
    }
  }

  update(dt) {
    const drag = Math.pow(0.08, dt);
    this.pool.releaseWhere((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
      p.rot += p.vr * dt;
      p.life -= dt;
      return p.life <= 0;
    });
  }

  draw(ctx) {
    const a = this.pool.active;
    if (!a.length) return;
    ctx.save();
    ctx.strokeStyle = '#2b2b3a';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < a.length; i++) {
      const p = a[i];
      const k = Math.max(0, p.life / p.max);
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = p.color;
      const r = p.r * (0.5 + k * 0.5);
      if (p.shape === 'star') {
        starPath(ctx, p.x, p.y, r * 1.5, p.rot);
        ctx.fill(); ctx.stroke();
      } else if (p.shape === 'heart') {
        heartPath(ctx, p.x, p.y, r * 1.3);
        ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  clear() { this.pool.clear(); }
}
