import { COLORS, GAME_DURATION } from './config.js';
import { formatTime } from './format.js';
import { xpToNext } from './gems.js';
import { LASER } from './weapons.js';

function drawPolygon(ctx, x, y, r, sides, angle) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = angle + (i * Math.PI * 2) / sides;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function render(ctx, g, particles, joy, view) {
  const { cssW, cssH, dpr, scale, safeTop, shake } = view;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const p = g.player;

  // 1. 黑底
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);

  // 2. 世界坐标系（带受击震屏）
  const s = dpr * scale;
  const sx = shake > 0 ? (Math.random() - 0.5) * 14 * shake * dpr : 0;
  const sy = shake > 0 ? (Math.random() - 0.5) * 14 * shake * dpr : 0;
  ctx.setTransform(s, 0, 0, s, W / 2 - p.x * s + sx, H / 2 - p.y * s + sy);

  const vw = cssW / scale, vh = cssH / scale;
  const left = p.x - vw / 2 - 40, right = p.x + vw / 2 + 40;
  const top = p.y - vh / 2 - 40, bottom = p.y + vh / 2 + 40;

  // 3. 发光网格背景
  const step = 50;
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = Math.floor(left / step) * step; x <= right; x += step) {
    ctx.moveTo(x, top); ctx.lineTo(x, bottom);
  }
  for (let y = Math.floor(top / step) * step; y <= bottom; y += step) {
    ctx.moveTo(left, y); ctx.lineTo(right, y);
  }
  ctx.stroke();

  const major = 200;
  ctx.strokeStyle = COLORS.gridMajor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = Math.floor(left / major) * major; x <= right; x += major) {
    ctx.moveTo(x, top); ctx.lineTo(x, bottom);
  }
  for (let y = Math.floor(top / major) * major; y <= bottom; y += major) {
    ctx.moveTo(left, y); ctx.lineTo(right, y);
  }
  ctx.stroke();

  // 4. 经验晶体
  const gems = g.gems.active;
  for (let i = 0; i < gems.length; i++) {
    const gm = gems[i];
    if (gm.x < left || gm.x > right || gm.y < top || gm.y > bottom) continue;
    const r = gm.r + Math.sin(gm.t * 6) * 0.6;
    ctx.fillStyle = gm.value >= 3 ? COLORS.gemBig : COLORS.gem;
    ctx.beginPath();
    ctx.moveTo(gm.x, gm.y - r * 1.3);
    ctx.lineTo(gm.x + r, gm.y);
    ctx.lineTo(gm.x, gm.y + r * 1.3);
    ctx.lineTo(gm.x - r, gm.y);
    ctx.closePath();
    ctx.fill();
  }

  // 5. 激光束
  for (const b of g.weapons.beams) {
    const alpha = Math.max(0, b.life / b.max);
    ctx.save();
    ctx.globalAlpha = alpha * 0.38;
    ctx.strokeStyle = COLORS.laser;
    ctx.lineWidth = LASER.width * 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.ax, b.ay); ctx.lineTo(b.bx, b.by); ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = LASER.width * 0.45;
    ctx.beginPath(); ctx.moveTo(b.ax, b.ay); ctx.lineTo(b.bx, b.by); ctx.stroke();
    ctx.restore();
  }

  // 6. 敌人（普通怪双描边模拟发光，Boss 用 shadowBlur）
  let activeBoss = null;
  for (let i = 0; i < g.enemies.length; i++) {
    const e = g.enemies[i];
    if (e.type === 'boss') activeBoss = e;
    if (e.x + e.r < left || e.x - e.r > right || e.y + e.r < top || e.y - e.r > bottom) continue;
    const col = e.hitFlash > 0 ? '#ffffff' : e.color;
    drawPolygon(ctx, e.x, e.y, e.r, e.sides, e.angle);
    if (e.type === 'boss') {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 23, 68, 0.25)';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.shadowColor = '#ff1744';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(8, 2, 20, 0.75)';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // 7. 闪电链
  for (const b of g.weapons.bolts) {
    const alpha = Math.max(0, b.life / b.max);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = COLORS.chain;
    ctx.lineWidth = 7;
    ctx.beginPath();
    b.pts.forEach((pt, idx) => (idx ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  // 8. 环绕光刃
  for (const bl of g.weapons.blades) {
    ctx.save();
    ctx.translate(bl.x, bl.y);
    ctx.rotate(bl.a + Math.PI / 2);
    ctx.fillStyle = COLORS.orbit;
    ctx.shadowColor = COLORS.orbit;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(6, 0); ctx.lineTo(0, 10); ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 9. 玩家子弹 & Boss 弹幕
  ctx.strokeStyle = COLORS.bullet;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const b of g.bullets.active) {
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
  }
  ctx.stroke();

  if (g.enemyBullets.active.length) {
    ctx.fillStyle = COLORS.enemyBullet;
    for (const b of g.enemyBullets.active) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 10. 粒子
  particles.draw(ctx);

  // 11. 玩家
  const blink = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0;
  if (!blink) {
    ctx.save();
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#071b2b';
    ctx.strokeStyle = COLORS.player;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 朝向指示尖角
    const ang = Math.atan2(p.facing.y, p.facing.x);
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    ctx.fillStyle = '#aefcff';
    ctx.beginPath();
    ctx.moveTo(p.r + 5, 0); ctx.lineTo(p.r - 3, -5); ctx.lineTo(p.r - 3, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 玩家脚下血条
  const bw = 34, bh = 4;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(p.x - bw / 2, p.y + p.r + 7, bw, bh);
  ctx.fillStyle = COLORS.hp;
  ctx.fillRect(p.x - bw / 2, p.y + p.r + 7, bw * Math.max(0, p.hp / p.maxHp), bh);

  // 12. 屏幕空间 HUD & 浮动摇杆
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 顶部经验条
  const xpRatio = Math.min(1, g.xp / xpToNext(g.level));
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, safeTop, cssW, 5);
  ctx.fillStyle = COLORS.xp;
  ctx.fillRect(0, safeTop, cssW * xpRatio, 5);

  // 顶部信息：等级 / 存活时间 / 击杀
  const yText = safeTop + 26;
  ctx.font = '700 15px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText(`Lv.${g.level}`, 14, yText);

  ctx.textAlign = 'center';
  ctx.font = '800 20px "Arial Black", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#aefcff';
  ctx.fillText(`${formatTime(g.time)} / ${formatTime(GAME_DURATION)}`, cssW / 2, yText + 2);

  ctx.textAlign = 'right';
  ctx.font = '700 15px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillStyle = '#ff80e5';
  ctx.fillText(`✦ ${g.kills}`, cssW - 64, yText);

  // Boss 血条（左右预留 ≥60px 避开右上角暂停按钮）
  if (activeBoss) {
    const barW = Math.min(240, Math.max(120, cssW - 120));
    const bx = (cssW - barW) / 2, by = safeTop + 44;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(bx, by, barW, 8);
    ctx.fillStyle = '#ff1744';
    ctx.fillRect(bx, by, barW * Math.max(0, activeBoss.hp / activeBoss.maxHp), 8);
    ctx.strokeStyle = 'rgba(255,23,68,0.8)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, barW, 8);
  }

  // 浮动摇杆
  if (joy.active && g.phase === 'playing') {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(joy.cx, joy.cy, joy.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0, 240, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(joy.x, joy.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
