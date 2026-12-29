import { Pool } from './pool.js';
import { MAX_PARTICLES } from './config.js';

function newParticle() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: 2, life: 0, max: 0.3, color: '#fff' };
}

export class Particles {
  constructor(max = MAX_PARTICLES) {
    this.pool = new Pool(newParticle, max);
  }

  get count() { return this.pool.active.length; }

  burst(x, y, color, count = 8, speed = 180, life = 0.35) {
    for (let i = 0; i < count; i++) {
      const p = this.pool.get();
      if (!p) break;
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.r = 1.8 + Math.random() * 2.2;
      p.life = p.max = life * (0.7 + Math.random() * 0.5);
      p.color = color;
    }
  }

  update(dt) {
    const drag = Math.pow(0.08, dt);
    this.pool.releaseWhere((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
      p.life -= dt;
      return p.life <= 0;
    });
  }

  draw(ctx) {
    const a = this.pool.active;
    if (!a.length) return;
    ctx.save();
    for (let i = 0; i < a.length; i++) {
      const p = a[i];
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ctx.restore();
  }

  clear() { this.pool.clear(); }
}
