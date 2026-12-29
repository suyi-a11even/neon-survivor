import { GAME_DURATION, RAINBOW, COLORS } from './config.js';
import { formatTime } from './format.js';
import { xpToNext } from './gems.js';
import { LASER } from './weapons.js';
import { getSprites, getGroundTile, decorAt, DECOR_CELL, OUT } from './sprites.js';

export const FONT = '"Yuanti SC","YouYuan","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const CAT_SCALE = 3.2;
const MOUSE_SIZE = 46;
let ground = null;
const visible = [];

export function outlinedText(ctx, text, x, y, size, fill, stroke = OUT, lw = size * 0.24, maxWidth) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  if (maxWidth) ctx.strokeText(text, x, y, maxWidth);
  else ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
}

function pill(ctx, x, y, w, h, fill, lw = 2.5) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); }
}

function getGround(ctx) {
  if (!ground) {
    ground = ctx.createPattern(getGroundTile(), 'repeat');
    if (ground && ground.setTransform && typeof DOMMatrix !== 'undefined') {
      ground.setTransform(new DOMMatrix().scaleSelf(0.5, 0.5));
    }
  }
  return ground;
}

export function render(ctx, g, fx, joy, view) {
  const S = getSprites();
  const { cssW, cssH, dpr, scale, safeTop } = view;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const p = g.player;
  const t = view.clock;

  // ===== 世界坐标 =====
  const s = dpr * scale;
  const sh = view.shake > 0 ? view.shake : 0;
  const sx = sh ? (Math.random() - 0.5) * 18 * sh * dpr : 0;
  const sy = sh ? (Math.random() - 0.5) * 18 * sh * dpr : 0;
  ctx.setTransform(s, 0, 0, s, W / 2 - p.x * s + sx, H / 2 - p.y * s + sy);

  const vw = cssW / scale, vh = cssH / scale;
  const left = p.x - vw / 2 - 80, right = p.x + vw / 2 + 80;
  const top = p.y - vh / 2 - 80, bottom = p.y + vh / 2 + 80;

  // 雪地
  ctx.fillStyle = getGround(ctx) || COLORS.ground;
  ctx.fillRect(left, top, right - left, bottom - top);

  // 地面装饰
  const c0x = Math.floor(left / DECOR_CELL), c1x = Math.floor(right / DECOR_CELL);
  const c0y = Math.floor(top / DECOR_CELL), c1y = Math.floor(bottom / DECOR_CELL);
  for (let cx = c0x; cx <= c1x; cx++) {
    for (let cy = c0y; cy <= c1y; cy++) {
      const d = decorAt(cx, cy);
      if (!d) continue;
      if (d.kind !== 'mound') {
        ctx.fillStyle = 'rgba(70,100,140,0.16)';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + d.size * 0.42, d.size * 0.36, d.size * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(S[d.kind], d.x - d.size / 2, d.y - d.size / 2, d.size, d.size);
    }
  }

  // 奶酪（经验）
  const gems = g.gems.active;
  for (let i = 0; i < gems.length; i++) {
    const gm = gems[i];
    if (gm.x < left || gm.x > right || gm.y < top || gm.y > bottom) continue;
    const d = gm.value >= 3 ? 20 : 14;
    const bob = Math.sin(gm.t * 5) * 1.5;
    ctx.drawImage(S.cheese, gm.x - d / 2, gm.y - d / 2 + bob, d, d);
  }

  // 可见敌人 + 按 y 排序（近大远小的遮挡关系）
  visible.length = 0;
  let boss = null;
  for (let i = 0; i < g.enemies.length; i++) {
    const e = g.enemies[i];
    if (e.type === 'boss') boss = e;
    if (e.x + e.r * 2 < left || e.x - e.r * 2 > right || e.y + e.r * 2 < top || e.y - e.r * 2 > bottom) continue;
    visible.push(e);
  }
  visible.sort((a, b) => a.y - b.y);

  // 阴影（一次性批量绘制）
  ctx.fillStyle = 'rgba(70,100,140,0.22)';
  ctx.beginPath();
  for (const e of visible) {
    const rx = e.r * 1.15, ry = e.r * 0.42, yy = e.y + e.r * 1.05;
    ctx.moveTo(e.x + rx, yy);
    ctx.ellipse(e.x, yy, rx, ry, 0, 0, Math.PI * 2);
  }
  if (g.phase !== 'menu') {
    ctx.moveTo(p.x + 15, p.y + 17);
    ctx.ellipse(p.x, p.y + 17, 15, 5.5, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // 猫咪
  for (const e of visible) {
    const set = S.cats[e.type];
    const flip = p.x < e.x;
    const hit = e.hitFlash > 0;
    const img = hit ? (flip ? set.whiteFlip : set.white) : (flip ? set.flip : set.img);
    const bob = Math.abs(Math.sin(e.angle * 2.5)) * e.r * 0.28;
    const d = e.r * CAT_SCALE * (hit ? 1.12 : 1);
    ctx.drawImage(img, e.x - d / 2, e.y - d * 0.6 - bob, d, d);
  }

  // Boss 毛线球
  for (const b of g.enemyBullets.active) {
    const d = b.r * 2.8;
    ctx.drawImage(S.yarn, b.x - d / 2, b.y - d / 2, d, d);
  }

  // 旋转饼干
  for (const bl of g.weapons.blades) {
    ctx.save();
    ctx.translate(bl.x, bl.y);
    ctx.rotate(t * 7);
    ctx.drawImage(S.cookie, -12, -12, 24, 24);
    ctx.restore();
  }

  // 环状多发射口（学了「环状瓜子炮」后绕身旋转的红金小炮口环）
  const ports = g.weapons.ringPorts;
  if (ports && ports.length && g.phase !== 'menu') {
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 57, 70, 0.32)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const glow = g.weapons.ringFlash > 0;
    for (const pt of ports) {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.a);
      ctx.fillStyle = glow ? '#fff3bf' : '#ffd43b';
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6.5, 0); ctx.lineTo(-3.5, -4); ctx.lineTo(-3.5, 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 瓜子子弹（普通瓜子 + 环状齐射金色瓜子）
  const bullets = g.bullets.active;
  if (bullets.length) {
    ctx.fillStyle = COLORS.seed;
    ctx.beginPath();
    for (const b of bullets) {
      if (b.ring) continue;
      const a = Math.atan2(b.vy, b.vx);
      const ca = Math.cos(a), sa = Math.sin(a);
      ctx.moveTo(b.x + ca * 6.5, b.y + sa * 6.5);
      ctx.ellipse(b.x, b.y, 6.5, 3.4, a, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.strokeStyle = COLORS.seedStripe;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const b of bullets) {
      if (b.ring) continue;
      const a = Math.atan2(b.vy, b.vx);
      const ca = Math.cos(a), sa = Math.sin(a);
      ctx.moveTo(b.x - ca * 3.6, b.y - sa * 3.6);
      ctx.lineTo(b.x + ca * 3.6, b.y + sa * 3.6);
    }
    ctx.stroke();

    // 金色环状瓜子
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (const b of bullets) {
      if (!b.ring) continue;
      const a = Math.atan2(b.vy, b.vx);
      const ca = Math.cos(a), sa = Math.sin(a);
      ctx.moveTo(b.x + ca * 7.5, b.y + sa * 7.5);
      ctx.ellipse(b.x, b.y, 7.5, 4, a, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
  }

  // 彩虹冲击
  for (const b of g.weapons.beams) {
    const k = Math.max(0, b.life / b.max);
    const dx = b.bx - b.ax, dy = b.by - b.ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const band = (LASER.width * 1.6) / RAINBOW.length * (0.6 + k * 0.4);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalAlpha = k;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = band * RAINBOW.length + 4;
    ctx.beginPath(); ctx.moveTo(b.ax, b.ay); ctx.lineTo(b.bx, b.by); ctx.stroke();
    RAINBOW.forEach((col, i) => {
      const off = (i - (RAINBOW.length - 1) / 2) * band;
      ctx.strokeStyle = col;
      ctx.lineWidth = band + 0.6;
      ctx.beginPath();
      ctx.moveTo(b.ax + nx * off, b.ay + ny * off);
      ctx.lineTo(b.bx + nx * off, b.by + ny * off);
      ctx.stroke();
    });
    ctx.globalAlpha = k * 0.8;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = band * 0.9;
    ctx.beginPath(); ctx.moveTo(b.ax, b.ay); ctx.lineTo(b.bx, b.by); ctx.stroke();
    ctx.restore();
  }

  // 冬日静电
  for (const b of g.weapons.bolts) {
    const k = Math.max(0, b.life / b.max);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.globalAlpha = k;
    ctx.beginPath();
    for (let i = 0; i < b.pts.length; i++) {
      const pt = b.pts[i];
      if (i === 0) { ctx.moveTo(pt.x, pt.y); continue; }
      const pr = b.pts[i - 1];
      const mx = (pr.x + pt.x) / 2 + (Math.random() - 0.5) * 22;
      const my = (pr.y + pt.y) / 2 + (Math.random() - 0.5) * 22;
      ctx.lineTo(mx, my);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }

  // 主角
  if (g.phase !== 'menu') {
    const moving = view.moving;
    const bob = moving ? Math.abs(Math.sin(t * 14)) * 3.5 : Math.sin(t * 3) * 0.8;
    const sq = moving ? 1 + Math.sin(t * 28) * 0.045 : 1 + Math.sin(t * 3) * 0.015;
    const blink = p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0;
    const img = p.facing.x < -0.1 ? S.mouse.flip : S.mouse.img;
    const dw = MOUSE_SIZE * sq, dh = MOUSE_SIZE / sq;
    ctx.globalAlpha = blink ? 0.45 : 1;
    ctx.drawImage(img, p.x - dw / 2, p.y + 18 - dh - bob + dh * 0.06, dw, dh);
    ctx.globalAlpha = 1;
    // 血条
    const bw = 36, bh = 6, bx = p.x - bw / 2, by = p.y + 24;
    pill(ctx, bx, by, bw, bh, '#ffffff', 1.6);
    const hpK = Math.max(0, p.hp / p.maxHp);
    if (hpK > 0) pill(ctx, bx, by, Math.max(bh, bw * hpK), bh, hpK < 0.3 ? '#ff6b6b' : '#51cf66', 1.6);
  }

  fx.rings.draw(ctx);
  fx.particles.draw(ctx);
  fx.texts.draw(ctx);

  // ===== 屏幕坐标 HUD =====
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (g.phase !== 'menu') drawHud(ctx, g, fx, view, boss);

  // 浮动摇杆
  if (joy.active && g.phase === 'playing') {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(joy.cx, joy.cy, joy.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath(); ctx.arc(joy.x, joy.y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(joy.x - 6, joy.y - 7, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 飘雪
  fx.snow.draw(ctx);

  // 受伤 / 低血红色暗角
  const low = g.phase === 'playing' && p.hp / p.maxHp < 0.3 ? 0.22 + Math.sin(t * 6) * 0.1 : 0;
  const red = Math.max(view.hurt * 1.6, low);
  if (red > 0.01) {
    const gr = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.32, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.72);
    gr.addColorStop(0, 'rgba(255,60,80,0)');
    gr.addColorStop(1, `rgba(255,60,80,${Math.min(0.6, red).toFixed(3)})`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, cssW, cssH);
  }

  // 白闪
  if (view.flash > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, view.flash).toFixed(3)})`;
    ctx.fillRect(0, 0, cssW, cssH);
  }
}

function drawHud(ctx, g, fx, view, boss) {
  const { cssW, cssH, safeTop } = view;
  const t = view.clock;
  ctx.textBaseline = 'middle';

  // 等级徽章 + 经验条
  const barX = 34, barY = safeTop + 10, barW = cssW - 46, barH = 13;
  pill(ctx, barX, barY, barW, barH, '#ffffff', 2.5);
  const xpK = Math.min(1, g.xp / xpToNext(g.level));
  if (xpK > 0.02) {
    const gr = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    gr.addColorStop(0, '#ffe066');
    gr.addColorStop(1, '#ffa94d');
    pill(ctx, barX, barY, Math.max(barH, barW * xpK), barH, gr, 2.5);
  }
  ctx.fillStyle = '#ff9f43';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(24, barY + barH / 2, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  outlinedText(ctx, String(g.level), 24, barY + barH / 2 + 1, 15, '#ffffff', OUT, 3.5);

  // 时间
  const ty = safeTop + 46;
  pill(ctx, cssW / 2 - 62, ty - 15, 124, 30, '#ffffff', 2.5);
  ctx.fillStyle = OUT;
  ctx.font = `900 17px ${FONT}`;
  ctx.fillText(`${formatTime(g.time)} / ${formatTime(GAME_DURATION)}`, cssW / 2, ty + 1);

  // 击杀
  ctx.textAlign = 'left';
  outlinedText(ctx, `🐾 ${g.kills}`, 12, ty + 1, 17, '#ffffff', OUT, 4);

  // 连击
  const combo = fx.combo;
  if (combo.count >= 5) {
    const pop = combo.pop(g.time);
    const size = 22 + pop * 12;
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(cssW / 2, safeTop + 92);
    ctx.rotate(-0.06);
    outlinedText(ctx, `${combo.count} 连击!`, 0, 0, size, combo.count >= 50 ? '#ff6b6b' : '#ffd43b', OUT, size * 0.26);
    ctx.restore();
  }

  // Boss 血条
  if (boss) {
    const bw = Math.min(240, Math.max(120, cssW - 120));
    const bx = (cssW - bw) / 2, by = safeTop + 120;
    ctx.textAlign = 'center';
    outlinedText(ctx, '👑 猫老大', cssW / 2, by - 11, 14, '#ffd43b', OUT, 3.5);
    pill(ctx, bx, by, bw, 12, '#ffffff', 2.5);
    const k = Math.max(0, boss.hp / boss.maxHp);
    if (k > 0) pill(ctx, bx, by, Math.max(12, bw * k), 12, '#ff6b6b', 2.5);
  }

  // 里程碑横幅
  const bn = view.banner;
  if (bn && bn.t > 0) {
    const k = bn.t / bn.max;
    const pop = k > 0.85 ? 1 + (k - 0.85) * 4 : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 3);
    ctx.translate(cssW / 2, cssH * 0.3);
    ctx.scale(pop, pop);
    ctx.rotate(Math.sin(t * 10) * 0.03);
    ctx.textAlign = 'center';
    outlinedText(ctx, bn.text, 0, 0, 28, bn.color || '#ffd43b', OUT, 7, Math.max(180, (cssW - 36) / pop));
    ctx.restore();
  }
  ctx.textBaseline = 'alphabetic';
}
