// 视觉特效：伤害飘字、飘雪、扩散光环
const FONT = '"Yuanti SC","YouYuan","PingFang SC","Microsoft YaHei",system-ui,sans-serif';

export class FloatTexts {
  constructor(max = 60) {
    this.max = max;
    this.items = [];
    this.next = 0;
  }

  add(x, y, text, color = '#ffffff', size = 13) {
    let it;
    if (this.items.length < this.max) {
      it = {};
      this.items.push(it);
    } else {
      it = this.items[this.next];
      this.next = (this.next + 1) % this.max;
    }
    it.x = x + (Math.random() - 0.5) * 10;
    it.y = y - 6;
    it.text = String(text);
    it.color = color;
    it.size = size;
    it.life = it.max = 0.75;
    it.vy = -70;
  }

  get count() {
    let n = 0;
    for (const it of this.items) if (it.life > 0) n++;
    return n;
  }

  update(dt) {
    for (const it of this.items) {
      if (it.life <= 0) continue;
      it.life -= dt;
      it.y += it.vy * dt;
      it.vy *= Math.pow(0.04, dt);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const it of this.items) {
      if (it.life <= 0) continue;
      const k = it.life / it.max;
      const pop = k > 0.8 ? 1 + (k - 0.8) * 2.5 : 1;
      const size = it.size * pop;
      ctx.globalAlpha = Math.min(1, k * 2.2);
      ctx.font = `900 ${size.toFixed(1)}px ${FONT}`;
      ctx.lineWidth = size * 0.28;
      ctx.strokeStyle = '#2b2b3a';
      ctx.strokeText(it.text, it.x, it.y);
      ctx.fillStyle = it.color;
      ctx.fillText(it.text, it.x, it.y);
    }
    ctx.restore();
  }

  clear() {
    this.items.length = 0;
    this.next = 0;
  }
}

export class Snow {
  constructor(n = 55) {
    this.n = n;
    this.flakes = [];
  }

  update(dt, w, h) {
    while (this.flakes.length < this.n) {
      this.flakes.push({
        x: Math.random() * w, y: Math.random() * h,
        r: 1 + Math.random() * 2.6,
        vy: 18 + Math.random() * 38,
        ph: Math.random() * 6.28,
      });
    }
    for (const f of this.flakes) {
      f.ph += dt * 1.5;
      f.y += f.vy * dt;
      f.x += Math.sin(f.ph) * 14 * dt;
      if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
      if (f.x < -6) f.x = w + 6;
      else if (f.x > w + 6) f.x = -6;
    }
  }

  draw(ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    for (const f of this.flakes) {
      ctx.moveTo(f.x + f.r, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

export class Rings {
  constructor() { this.items = []; }

  add(x, y, color, r1 = 120, life = 0.5, width = 6) {
    if (this.items.length > 20) this.items.shift();
    this.items.push({ x, y, color, r1, life, max: life, width });
  }

  update(dt) {
    for (const r of this.items) r.life -= dt;
    if (this.items.length && this.items[0].life <= 0) this.items = this.items.filter((r) => r.life > 0);
  }

  draw(ctx) {
    for (const r of this.items) {
      if (r.life <= 0) continue;
      const k = 1 - r.life / r.max;
      const ease = 1 - (1 - k) * (1 - k);
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - k * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 10 + ease * r.r1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  clear() { this.items.length = 0; }
}
