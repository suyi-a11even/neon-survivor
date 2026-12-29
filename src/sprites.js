// 程序化绘制的贴纸风精灵：全部在 128×128 设计坐标中绘制，再预渲染到离屏 canvas
import { mulberry32 } from './math.js';

export const OUT = '#2b2b3a';

function circle(c, x, y, r, fill, stroke = true, lw = 4) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); }
}

function ellipse(c, x, y, rx, ry, fill, stroke = true, lw = 4) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); }
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function poly(c, pts, fill, stroke = true, lw = 4) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); }
}

function line(c, x0, y0, x1, y1, lw = 2, color = OUT) {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.lineWidth = lw;
  c.strokeStyle = color;
  c.stroke();
}

function crown(c, cx, top, w = 40) {
  const h = w * 0.7, l = cx - w / 2, r = cx + w / 2, b = top + h;
  poly(c, [l, b, l, top + h * 0.25, l + w * 0.25, top + h * 0.6, cx, top, r - w * 0.25, top + h * 0.6, r, top + h * 0.25, r, b], '#ffd43b');
  circle(c, cx, b - h * 0.32, w * 0.08, '#ff6b6b', true, 2);
}

// 原创主角：穿羽绒服的灰色小老鼠（正面）
export function drawMouse(c, opts = {}) {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // 尾巴
  c.beginPath();
  c.moveTo(96, 102);
  c.bezierCurveTo(124, 106, 126, 78, 112, 70);
  c.lineWidth = 7; c.strokeStyle = OUT; c.stroke();
  c.lineWidth = 3.5; c.strokeStyle = '#e8a5b4'; c.stroke();
  // 脚
  ellipse(c, 50, 116, 11, 6.5, '#b4b4be');
  ellipse(c, 78, 116, 11, 6.5, '#b4b4be');
  // 羽绒服身体
  roundRect(c, 26, 62, 76, 54, 24);
  c.fillStyle = '#8f949e'; c.fill();
  c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
  c.save();
  roundRect(c, 26, 62, 76, 54, 24);
  c.clip();
  c.lineWidth = 2.6; c.strokeStyle = 'rgba(43,43,58,0.55)';
  c.beginPath();
  c.moveTo(24, 80); c.quadraticCurveTo(64, 88, 104, 80);
  c.moveTo(24, 98); c.quadraticCurveTo(64, 106, 104, 98);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.28)';
  ellipse(c, 44, 73, 11, 4.5, 'rgba(255,255,255,0.28)', false);
  ellipse(c, 44, 90, 9, 3.5, 'rgba(255,255,255,0.2)', false);
  c.restore();
  line(c, 64, 66, 64, 114, 2.6, 'rgba(43,43,58,0.7)');
  // 袖子（小手）
  ellipse(c, 25, 92, 9, 12, '#8f949e');
  ellipse(c, 103, 92, 9, 12, '#8f949e');
  // 耳朵
  circle(c, 36, 24, 17, '#a6a6b0');
  circle(c, 36, 24, 9, '#f6b6c6', false);
  circle(c, 92, 24, 17, '#a6a6b0');
  circle(c, 92, 24, 9, '#f6b6c6', false);
  // 头
  ellipse(c, 64, 46, 37, 30, '#b9b9c3');
  // 腮红
  ellipse(c, 42, 56, 7, 4, 'rgba(255,140,160,0.5)', false);
  ellipse(c, 86, 56, 7, 4, 'rgba(255,140,160,0.5)', false);
  // 眼睛
  circle(c, 52, 44, 6.5, OUT, false);
  circle(c, 76, 44, 6.5, OUT, false);
  circle(c, 49.8, 41.8, 2.4, '#fff', false);
  circle(c, 73.8, 41.8, 2.4, '#fff', false);
  // 鼻子和嘴
  ellipse(c, 64, 53, 4.6, 3.3, '#f28aa3', true, 1.6);
  c.beginPath();
  c.moveTo(58, 58); c.quadraticCurveTo(61, 62.5, 64, 58);
  c.quadraticCurveTo(67, 62.5, 70, 58);
  c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
  // 胡须
  line(c, 40, 52, 24, 48, 1.6);
  line(c, 40, 56, 23, 57, 1.6);
  line(c, 88, 52, 104, 48, 1.6);
  line(c, 88, 56, 105, 57, 1.6);
  if (opts.crown) crown(c, 64, 2, 34);
}

// 猫咪敌人（正面 Q 版）
export function drawCat(c, o) {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // 尾巴
  c.beginPath();
  c.moveTo(98, 98);
  c.bezierCurveTo(126, 92, 124, 56, 108, 50);
  c.lineWidth = 10; c.strokeStyle = OUT; c.stroke();
  c.lineWidth = 5.5; c.strokeStyle = o.tail || o.base; c.stroke();
  // 耳朵
  poly(c, [24, 56, 28, 14, 58, 40], o.base);
  poly(c, [32, 46, 33, 26, 48, 39], '#ffb3c1', false);
  poly(c, [104, 56, 100, 14, 70, 40], o.earR || o.base);
  poly(c, [96, 46, 95, 26, 80, 39], '#ffb3c1', false);
  // 身体
  ellipse(c, 64, 78, 46, 40, o.base, false);
  c.save();
  ellipse(c, 64, 78, 46, 40, null, false);
  c.clip();
  for (const [x, y, r, col] of o.patches || []) circle(c, x, y, r, col, false);
  ellipse(c, 64, 102, 24, 16, o.belly || 'rgba(255,255,255,0.55)', false);
  c.restore();
  ellipse(c, 64, 78, 46, 40, null, true, 4.5);
  // 条纹
  if (o.stripes) {
    line(c, 56, 44, 58, 54, 3.5, o.stripes);
    line(c, 64, 42, 64, 54, 3.5, o.stripes);
    line(c, 72, 44, 70, 54, 3.5, o.stripes);
    line(c, 20, 76, 30, 78, 3.5, o.stripes);
    line(c, 108, 76, 98, 78, 3.5, o.stripes);
  }
  // 凶凶的眼睛
  ellipse(c, 47, 70, 6.5, 7.5, OUT, false);
  ellipse(c, 81, 70, 6.5, 7.5, OUT, false);
  circle(c, 45, 67.5, 2.3, '#fff', false);
  circle(c, 79, 67.5, 2.3, '#fff', false);
  line(c, 36, 57, 54, 63, 4);
  line(c, 92, 57, 74, 63, 4);
  // 鼻子嘴巴
  poly(c, [59.5, 77, 68.5, 77, 64, 82], '#ff8fab', true, 1.6);
  c.beginPath();
  c.moveTo(57, 85); c.quadraticCurveTo(60.5, 89, 64, 84);
  c.quadraticCurveTo(67.5, 89, 71, 85);
  c.lineWidth = 2.2; c.strokeStyle = OUT; c.stroke();
  // 胡须
  line(c, 34, 80, 14, 76, 1.8);
  line(c, 34, 86, 14, 90, 1.8);
  line(c, 94, 80, 114, 76, 1.8);
  line(c, 94, 86, 114, 90, 1.8);
  // 小爪子
  ellipse(c, 46, 116, 10, 6.5, o.paw || o.base);
  ellipse(c, 82, 116, 10, 6.5, o.paw || o.base);
  if (o.scar) {
    line(c, 74, 56, 90, 82, 3, '#c92a2a');
    line(c, 78, 64, 86, 62, 2.4, '#c92a2a');
    line(c, 81, 72, 89, 70, 2.4, '#c92a2a');
  }
  if (o.crown) crown(c, 64, 4, 42);
}

export const CAT_LOOKS = {
  tri: { base: '#ffa94d', stripes: '#e8590c', belly: '#fff4e6' },
  sq: { base: '#f8f9fa', patches: [[34, 60, 18, '#343a40'], [92, 98, 16, '#343a40'], [84, 50, 9, '#343a40']], earR: '#343a40', tail: '#343a40', belly: '#ffffff' },
  hex: { base: '#fff9f0', patches: [[30, 62, 20, '#f08c00'], [96, 64, 16, '#343a40'], [70, 112, 14, '#f08c00']], earR: '#f08c00', tail: '#343a40' },
  boss: { base: '#ff922b', stripes: '#d9480f', belly: '#fff4e6', crown: true, scar: true },
};

function makeCanvas(px) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  return c;
}

function build(px, draw) {
  const cv = makeCanvas(px);
  const c = cv.getContext('2d');
  c.scale(px / 128, px / 128);
  draw(c);
  return cv;
}

function flipped(src) {
  const cv = makeCanvas(src.width);
  const c = cv.getContext('2d');
  c.translate(src.width, 0);
  c.scale(-1, 1);
  c.drawImage(src, 0, 0);
  return cv;
}

function whitened(src) {
  const cv = makeCanvas(src.width);
  const c = cv.getContext('2d');
  c.drawImage(src, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = 'rgba(255,255,255,0.78)';
  c.fillRect(0, 0, cv.width, cv.height);
  return cv;
}

function variants(src) {
  const flip = flipped(src);
  return { img: src, flip, white: whitened(src), whiteFlip: whitened(flip) };
}

function drawCheese(c) {
  c.lineJoin = 'round';
  poly(c, [14, 96, 114, 96, 114, 52], '#ffd43b', true, 8);
  poly(c, [14, 96, 114, 96, 114, 108, 14, 108], '#fab005', true, 8);
  circle(c, 84, 82, 8, '#f08c00', false);
  circle(c, 102, 70, 5.5, '#f08c00', false);
}

function drawCookie(c) {
  circle(c, 64, 64, 52, '#e0a96d', true, 8);
  circle(c, 64, 64, 40, null, false);
  for (const [x, y, r] of [[44, 44, 8], [78, 40, 7], [86, 74, 8], [52, 82, 7], [66, 60, 6]]) circle(c, x, y, r, '#5c3d2e', false);
}

function drawYarn(c) {
  circle(c, 64, 64, 50, '#ff8fab', true, 8);
  c.lineWidth = 5; c.strokeStyle = '#e64980';
  for (const [a, b] of [[-0.6, 2.2], [0.4, 3.0], [1.6, 4.4]]) {
    c.beginPath();
    c.arc(64, 64, 34, a, b);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(100, 96); c.quadraticCurveTo(118, 116, 126, 106);
  c.lineWidth = 6; c.strokeStyle = OUT; c.stroke();
}

function drawTree(c) {
  c.lineJoin = 'round';
  roundRect(c, 56, 98, 16, 24, 4);
  c.fillStyle = '#8d5b3e'; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
  poly(c, [64, 50, 12, 106, 116, 106], '#2f9e6a');
  poly(c, [64, 28, 22, 78, 106, 78], '#37b27a');
  poly(c, [64, 6, 32, 50, 96, 50], '#40c085');
  poly(c, [64, 6, 50, 26, 58, 22, 64, 28, 70, 22, 78, 26], '#ffffff', false);
  poly(c, [44, 64, 64, 34, 84, 64, 76, 60, 70, 66, 64, 58, 58, 66, 52, 60], 'rgba(255,255,255,0.92)', false);
  circle(c, 46, 92, 4, '#ff6b6b', false);
  circle(c, 82, 88, 4, '#ffd43b', false);
  circle(c, 62, 70, 3.5, '#4dabf7', false);
}

function drawSnowman(c) {
  circle(c, 64, 94, 28, '#ffffff');
  circle(c, 64, 52, 21, '#ffffff');
  roundRect(c, 50, 18, 28, 18, 3);
  c.fillStyle = '#343a40'; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
  roundRect(c, 42, 34, 44, 6, 3);
  c.fill(); c.stroke();
  circle(c, 57, 49, 3, OUT, false);
  circle(c, 71, 49, 3, OUT, false);
  poly(c, [64, 55, 64, 61, 82, 59], '#ff922b', true, 2);
  roundRect(c, 44, 68, 40, 9, 4);
  c.fillStyle = '#ff6b6b'; c.fill(); c.stroke();
  roundRect(c, 70, 72, 9, 20, 4);
  c.fill(); c.stroke();
  circle(c, 64, 88, 3, OUT, false);
  circle(c, 64, 100, 3, OUT, false);
}

function drawMound(c) {
  ellipse(c, 64, 86, 54, 22, '#ffffff', false);
  c.lineWidth = 3; c.strokeStyle = '#b8cde3';
  c.beginPath(); c.ellipse(64, 86, 54, 22, 0, 0.15, Math.PI - 0.15); c.stroke();
  ellipse(c, 46, 78, 14, 5, '#f3f8ff', false);
}

function drawGift(c) {
  roundRect(c, 30, 54, 68, 58, 6);
  c.fillStyle = '#ff6b6b'; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
  roundRect(c, 24, 40, 80, 18, 5);
  c.fillStyle = '#ff8787'; c.fill(); c.stroke();
  c.fillStyle = '#ffd43b';
  c.fillRect(58, 40, 12, 72);
  c.strokeRect(58, 40, 12, 72);
  ellipse(c, 52, 32, 13, 9, '#ffd43b');
  ellipse(c, 76, 32, 13, 9, '#ffd43b');
}

let cache = null;

export function getSprites() {
  if (cache) return cache;
  const mouse = build(192, (c) => drawMouse(c));
  cache = {
    mouse: variants(mouse),
    cats: {
      tri: variants(build(128, (c) => drawCat(c, CAT_LOOKS.tri))),
      sq: variants(build(160, (c) => drawCat(c, CAT_LOOKS.sq))),
      hex: variants(build(160, (c) => drawCat(c, CAT_LOOKS.hex))),
      boss: variants(build(320, (c) => drawCat(c, CAT_LOOKS.boss))),
    },
    cheese: build(64, drawCheese),
    cookie: build(96, drawCookie),
    yarn: build(64, drawYarn),
    tree: build(192, drawTree),
    snowman: build(160, drawSnowman),
    mound: build(128, drawMound),
    gift: build(96, drawGift),
  };
  return cache;
}

// 512px 地面贴图，代表 256 世界单位
export function getGroundTile() {
  const cv = makeCanvas(512);
  const c = cv.getContext('2d');
  c.scale(2, 2);
  c.fillStyle = '#dde9f5';
  c.fillRect(0, 0, 256, 256);
  const r = mulberry32(2026);
  for (let i = 0; i < 14; i++) {
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath();
    c.ellipse(r() * 256, r() * 256, 14 + r() * 30, 6 + r() * 12, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 70; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(160,185,215,0.45)' : 'rgba(255,255,255,0.9)';
    c.beginPath();
    c.arc(r() * 256, r() * 256, 0.8 + r() * 1.6, 0, Math.PI * 2);
    c.fill();
  }
  // 小脚印
  c.fillStyle = 'rgba(150,175,205,0.35)';
  for (let i = 0; i < 4; i++) {
    const x = 30 + r() * 190, y = 30 + r() * 190;
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      c.ellipse(x + k * 12, y + (k % 2) * 8, 3, 4, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  return cv;
}

export const DECOR_CELL = 260;

// 确定性地图装饰：同一格子永远得到同一个装饰
export function decorAt(cx, cy) {
  if (cx === 0 && cy === 0) return null;
  const r = mulberry32(((cx * 73856093) ^ (cy * 19349663)) | 0);
  const v = r();
  const x = (cx + 0.15 + r() * 0.7) * DECOR_CELL;
  const y = (cy + 0.15 + r() * 0.7) * DECOR_CELL;
  if (v < 0.16) return { kind: 'tree', x, y, size: 96 };
  if (v < 0.22) return { kind: 'snowman', x, y, size: 70 };
  if (v < 0.36) return { kind: 'mound', x, y, size: 64 };
  if (v < 0.42) return { kind: 'gift', x, y, size: 30 };
  return null;
}
