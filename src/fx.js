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

const CONFETTI_COLORS = ['#ffd43b', '#ff6b6b', '#ff922b', '#ffccd5', '#fff3bf'];

export class Snow {
  constructor(n = 48) {
    this.n = n;
    this.stage = 1;
    this.flakes = [];
  }

  setStage(stage) { this.stage = stage; }

  update(dt, w, h) {
    while (this.flakes.length < this.n) {
      this.flakes.push({
        x: Math.random() * w, y: Math.random() * h,
        r: 2 + Math.random() * 2.8,
        vy: 18 + Math.random() * 34,
        ph: Math.random() * 6.28,
        col: CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0],
      });
    }
    for (const f of this.flakes) {
      f.ph += dt * 1.8;
      f.y += f.vy * dt;
      f.x += Math.sin(f.ph) * 16 * dt;
      if (f.y > h + 8) { f.y = -8; f.x = Math.random() * w; }
      if (f.x < -8) f.x = w + 8;
      else if (f.x > w + 8) f.x = -8;
    }
  }

  draw(ctx) {
    ctx.save();
    if (this.stage === 3) {
      // 第三关：奇幻森林荧光魔法光尘
      for (const f of this.flakes) {
        const r = f.r * (1.1 + Math.sin(f.ph * 2) * 0.45);
        ctx.globalAlpha = 0.4 + Math.abs(Math.sin(f.ph)) * 0.55;
        ctx.fillStyle = f.ph % 2 < 1 ? '#66d9e8' : '#ffd43b';
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.stage === 2) {
      // 第二关：漂浮七彩透明肥皂泡泡
      for (const f of this.flakes) {
        const r = f.r * 2.1;
        ctx.globalAlpha = 0.52;
        ctx.fillStyle = 'rgba(165, 216, 255, 0.35)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(f.x - r * 0.3, f.y - r * 0.3, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const f of this.flakes) {
        ctx.fillStyle = f.col;
        ctx.globalAlpha = 0.78;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.ph);
        ctx.fillRect(-f.r, -f.r * 0.55, f.r * 2, f.r * 1.1);
        ctx.restore();
      }
    }
    ctx.restore();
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
