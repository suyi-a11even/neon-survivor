import { formatTime } from './format.js';
import { skillInfo } from './skills.js';
import { drawMouse, drawPoopHero, drawMageHero, OUT } from './sprites.js';

const FONT = '"Yuanti SC","YouYuan","PingFang SC","Microsoft YaHei",system-ui,sans-serif';

// 生成 1080×1920 萌系冬日贴纸风分享海报，返回 PNG dataURL
export function makePoster(res) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  const s2 = res.stage === 2;
  const s3 = res.stage === 3;
  // 背景渐变（第 1 关红金 / 第 2 关超人蓝白 / 第 3 关奇幻星辰紫）
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (s3) {
    bg.addColorStop(0, '#364fc7');
    bg.addColorStop(0.55, '#5f3dc4');
    bg.addColorStop(1, '#2d6a4f');
  } else if (s2) {
    bg.addColorStop(0, '#1c7ed6');
    bg.addColorStop(0.55, '#4dabf7');
    bg.addColorStop(1, '#a5d8ff');
  } else {
    bg.addColorStop(0, '#c92a2a');
    bg.addColorStop(0.55, '#e63946');
    bg.addColorStop(1, '#ff922b');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 飘落金彩屑装饰
  ctx.fillStyle = 'rgba(255, 224, 102, 0.72)';
  for (let i = 0; i < 65; i++) {
    const x = ((i * 173) % 1020) + 30;
    const y = ((i * 293) % 1840) + 40;
    const r = 4 + (i % 5) * 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 贴纸风粗描边奶油主卡片外框
  ctx.save();
  ctx.fillStyle = 'rgba(255, 253, 247, 0.9)';
  roundRect(ctx, 54, 62, W - 108, H - 116, 48);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.restore();

  // 顶部标题（厚描边贴纸字）
  ctx.textAlign = 'center';
  stickerText(ctx, '别碰我！', W / 2, 195, 112, s3 ? '#5f3dc4' : (s2 ? '#1c7ed6' : '#e63946'), 18);
  ctx.font = `800 34px ${FONT}`;
  ctx.fillStyle = s3 ? '#5f3dc4' : (s2 ? '#1971c2' : '#b02a37');
  const subText = s3 ? '🧙 第 3 关 · 奇幻大魔导师无双 🔮' : (s2 ? '🦸 第 2 关 · 大便超人躲卷纸 🚽' : '🏮 第 1 关 · 墨镜金鼠躲猫猫 🏮');
  ctx.fillText(subText, W / 2, 260);

  // 绘制关卡主角插画（通关戴皇冠）
  ctx.save();
  ctx.fillStyle = res.win ? '#fff3bf' : '#e7f5ff';
  ctx.beginPath();
  ctx.arc(W / 2, 430, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.translate(W / 2 - 118, 430 - 118);
  ctx.scale(236 / 128, 236 / 128);
  if (s3) drawMageHero(ctx, { crown: !!res.win });
  else if (s2) drawPoopHero(ctx, { crown: !!res.win });
  else drawMouse(ctx, { crown: !!res.win });
  ctx.restore();

  // 通关 / 摔倒徽章
  const badgeBg = res.win ? '#51cf66' : '#ff6b6b';
  const badgeText = res.win
    ? (s3 ? '★ 称霸奇幻森林！ ★' : (s2 ? '★ 称霸卫生间！ ★' : '★ 成功撑过寒冬！ ★'))
    : (s3 ? '魔力耗尽啦～再来！' : (s2 ? '被冲走啦～再来！' : '被猫猫包围啦～'));
  drawPill(ctx, W / 2 - 260, 586, 520, 78, badgeBg, 8);
  stickerText(ctx, badgeText, W / 2, 638, 44, '#ffffff', 9);

  if (res.isNewBest) {
    stickerText(ctx, '🏆 刷新最高纪录！', W / 2, 708, 40, '#f59f00', 8);
  }

  // 核心战绩 2×2 贴纸卡片
  const drawStat = (x, y, w, h, icon, label, val, accent) => {
    ctx.save();
    ctx.fillStyle = OUT;
    roundRect(ctx, x, y + 8, w, h, 28);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x, y, w, h, 28);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = OUT;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `800 32px ${FONT}`;
    ctx.fillStyle = '#5c677d';
    ctx.fillText(`${icon} ${label}`, x + 28, y + 54);

    ctx.textAlign = 'center';
    stickerText(ctx, val, x + w / 2, y + 132, 64, accent, 11);
    ctx.restore();
  };

  drawStat(110, 748, 415, 170, '⏱', '存活时间', formatTime(res.time), '#ff9f43');
  drawStat(555, 748, 415, 170, s3 ? '🔮' : (s2 ? '🚽' : '🐾'), s3 ? '净化魔物' : (s2 ? '击退卫浴怪' : '击退猫咪'), String(res.kills), '#ff6b6b');
  drawStat(110, 944, 415, 170, '🧀', '最终等级', `Lv.${res.level}`, '#51cf66');
  drawStat(555, 944, 415, 170, '🔥', '最高连击', `${res.maxCombo || 0}`, '#845ef7');

  // 已解锁装备栏（最多 12 个，3 行完整展示）
  const owned = Object.entries(res.skills || {});
  ctx.textAlign = 'center';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillStyle = OUT;
  ctx.fillText(owned.length ? '🎒 本局鼠鼠装备' : '🎒 本局还没来得及捡装备', W / 2, 1185);

  if (owned.length) {
    const gap = 20, bw = 205, bh = 72;
    const shown = owned.slice(0, 12);
    shown.forEach(([id, lv], idx) => {
      const info = skillInfo(id);
      if (!info) return;
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      const rowCount = Math.min(4, shown.length - row * 4);
      const startX = (W - (rowCount * bw + (rowCount - 1) * gap)) / 2;
      const x = startX + col * (bw + gap);
      const y = 1218 + row * (bh + 16);
      ctx.save();
      ctx.fillStyle = '#fff9db';
      roundRect(ctx, x, y, bw, bh, 18);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.font = `800 27px ${FONT}`;
      ctx.fillStyle = OUT;
      ctx.textAlign = 'center';
      ctx.fillText(`${info.icon} ${info.name} Lv.${lv}`, x + bw / 2, y + 46, bw - 18);
      ctx.restore();
    });
  }

  // 底部最高分 & 挑战语
  ctx.textAlign = 'center';
  if (res.best) {
    ctx.font = `800 34px ${FONT}`;
    ctx.fillStyle = '#2b8a3e';
    ctx.fillText(`🏅 历史最高：${formatTime(res.best.time)} · 击退 ${res.best.kills} 只猫`, W / 2, 1695);
  }
  drawPill(ctx, 140, 1732, W - 280, 78, '#ffd43b', 7);
  ctx.font = `900 34px ${FONT}`;
  ctx.fillStyle = OUT;
  ctx.fillText('你能帮鼠鼠撑过 5 分钟吗？来挑战！', W / 2, 1782);

  return c.toDataURL('image/png');
}

function stickerText(ctx, text, x, y, size, fill, lw) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = OUT;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawPill(ctx, x, y, w, h, fill, lw) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = OUT;
  ctx.stroke();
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
