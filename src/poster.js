import { formatTime } from './format.js';
import { skillInfo } from './skills.js';

// 生成 1080×1920 霓虹风分享海报，返回 PNG dataURL
export function makePoster(res) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // 背景渐变
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#09001c');
  bg.addColorStop(0.5, '#05010f');
  bg.addColorStop(1, '#14002b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 背景发光网格
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.09)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 72) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = 0; y <= H; y += 72) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();

  // 霓虹外框
  ctx.save();
  ctx.strokeStyle = res.win ? '#39ff14' : '#ff2bd6';
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = 28;
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.restore();

  // 顶部标题
  ctx.textAlign = 'center';
  ctx.save();
  ctx.font = '900 108px "Arial Black", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#aefcff';
  ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 32;
  ctx.fillText('NEON', W / 2, 230);
  ctx.fillStyle = '#ffd1f5';
  ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 32;
  ctx.fillText('SURVIVOR', W / 2, 340);
  ctx.restore();

  ctx.font = '600 38px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillStyle = '#b9a6ff';
  ctx.fillText('霓  虹  幸  存  者', W / 2, 412);

  // 通关 / 阵亡状态徽章
  ctx.save();
  const badgeColor = res.win ? '#39ff14' : '#ff2b6a';
  ctx.fillStyle = badgeColor;
  ctx.shadowColor = badgeColor; ctx.shadowBlur = 24;
  ctx.font = '900 68px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(res.win ? '★ 挑 战 通 关 ★' : '已 阵 亡', W / 2, 545);
  ctx.restore();

  if (res.isNewBest) {
    ctx.save();
    ctx.fillStyle = '#fffb00';
    ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 20;
    ctx.font = '800 42px "Arial Black", "PingFang SC", sans-serif';
    ctx.fillText('🏆 NEW BEST · 刷新最高分！', W / 2, 625);
    ctx.restore();
  }

  // 核心战绩卡片
  const drawStat = (y, label, val, color) => {
    ctx.save();
    ctx.fillStyle = 'rgba(12, 4, 32, 0.85)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowColor = color; ctx.shadowBlur = 16;
    roundRect(ctx, 120, y, W - 240, 180, 24);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
    ctx.font = '600 36px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#a8bed8';
    ctx.fillText(label, 175, y + 102);
    ctx.textAlign = 'right';
    ctx.font = '900 84px "Arial Black", "Segoe UI", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(val, W - 175, y + 118);
    ctx.restore();
  };

  drawStat(700, '存活时间', formatTime(res.time), '#00f0ff');
  drawStat(920, '击杀总数', String(res.kills), '#ff2bd6');
  drawStat(1140, '最终等级', `Lv.${res.level}`, '#39ff14');

  // 已解锁技能栏
  const owned = Object.entries(res.skills || {});
  if (owned.length) {
    ctx.textAlign = 'center';
    ctx.font = '600 32px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#9fb6d6';
    ctx.fillText('本局构筑', W / 2, 1410);

    const cols = Math.min(4, owned.length);
    const gap = 24, bw = 200, bh = 74;
    const shown = owned.slice(0, 8);
    shown.forEach(([id, lv], idx) => {
      const info = skillInfo(id);
      if (!info) return;
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      const rowCount = Math.min(4, shown.length - row * 4);
      const startX = (W - (rowCount * bw + (rowCount - 1) * gap)) / 2;
      const x = startX + col * (bw + gap);
      const y = 1445 + row * (bh + 18);
      ctx.save();
      ctx.fillStyle = 'rgba(15, 4, 38, 0.9)';
      ctx.strokeStyle = info.color;
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, bw, bh, 14);
      ctx.fill(); ctx.stroke();
      ctx.font = '700 30px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = info.color;
      ctx.textAlign = 'center';
      ctx.fillText(`${info.icon} ${info.name} ${lv}`, x + bw / 2, y + 48);
      ctx.restore();
    });
  }

  // 底部最高分 & 挑战语
  ctx.textAlign = 'center';
  if (res.best) {
    ctx.font = '600 34px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#39ff14';
    ctx.fillText(`历史最高：${formatTime(res.best.time)} · ${res.best.kills} 击杀`, W / 2, 1720);
  }
  ctx.font = '700 36px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#e8f7ff';
  ctx.fillText('你能撑过 5 分钟吗？扫码 / 点链接来战', W / 2, 1800);

  return c.toDataURL('image/png');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
