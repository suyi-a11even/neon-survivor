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

// 原创主角：锦衣墨镜金毛帅鼠（非灰色！暖金毛 + 国潮红金唐装 + 酷炫反光墨镜 + 红飘带）
export function drawMouse(c, opts = {}) {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // 飘逸红金披风/头带尾
  c.beginPath();
  c.moveTo(92, 62);
  c.quadraticCurveTo(120, 52, 122, 74);
  c.quadraticCurveTo(110, 74, 96, 82);
  c.closePath();
  c.fillStyle = '#e63946'; c.fill();
  c.lineWidth = 3.6; c.strokeStyle = OUT; c.stroke();
  // 金色尾巴
  c.beginPath();
  c.moveTo(96, 102);
  c.bezierCurveTo(122, 106, 124, 82, 110, 76);
  c.lineWidth = 7; c.strokeStyle = OUT; c.stroke();
  c.lineWidth = 3.5; c.strokeStyle = '#f4b95a'; c.stroke();
  // 小靴子
  ellipse(c, 50, 116, 11, 6.5, '#3b2f2f');
  ellipse(c, 78, 116, 11, 6.5, '#3b2f2f');
  // 国潮大红金边夹克身体
  roundRect(c, 26, 62, 76, 54, 24);
  c.fillStyle = '#e63946'; c.fill();
  c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
  // 金色领口与下摆镶边
  c.save();
  roundRect(c, 26, 62, 76, 54, 24);
  c.clip();
  c.fillStyle = '#ffd43b';
  c.fillRect(24, 105, 80, 11);
  // 中缝与金色盘扣
  line(c, 64, 66, 64, 114, 3.2, '#ffd43b');
  for (const ky of [78, 90, 100]) {
    line(c, 57, ky, 71, ky, 3, '#ffd43b');
    circle(c, 64, ky, 2.5, '#fff3bf', false);
  }
  c.restore();
  roundRect(c, 26, 62, 76, 54, 24);
  c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
  // 红袖子 + 金袖口
  ellipse(c, 25, 90, 9.5, 13, '#e63946');
  ellipse(c, 103, 90, 9.5, 13, '#e63946');
  ellipse(c, 25, 100, 8, 4.5, '#ffd43b', true, 2.4);
  ellipse(c, 103, 100, 8, 4.5, '#ffd43b', true, 2.4);
  // 暖金圆耳朵
  circle(c, 35, 24, 17, '#f2c46d');
  circle(c, 35, 24, 9, '#ff9eb5', false);
  circle(c, 93, 24, 17, '#f2c46d');
  circle(c, 93, 24, 9, '#ff9eb5', false);
  // 暖奶油金毛头
  ellipse(c, 64, 46, 37, 30, '#f9d792');
  // 额前帅气翘毛
  poly(c, [58, 17, 65, 6, 70, 18, 76, 10, 74, 20], '#f2c46d', true, 3);
  // 腮红
  ellipse(c, 38, 56, 6.5, 3.8, 'rgba(255,110,120,0.45)', false);
  ellipse(c, 90, 56, 6.5, 3.8, 'rgba(255,110,120,0.45)', false);
  // 炫酷反光墨镜
  line(c, 28, 42, 100, 42, 4, OUT);
  roundRect(c, 36, 35, 25, 16, 6);
  c.fillStyle = '#1b1d2a'; c.fill();
  c.lineWidth = 3; c.strokeStyle = '#ffd43b'; c.stroke();
  roundRect(c, 67, 35, 25, 16, 6);
  c.fillStyle = '#1b1d2a'; c.fill();
  c.lineWidth = 3; c.strokeStyle = '#ffd43b'; c.stroke();
  // 墨镜斜反光
  line(c, 42, 47, 50, 38, 2.8, 'rgba(255,255,255,0.85)');
  line(c, 73, 47, 81, 38, 2.8, 'rgba(255,255,255,0.85)');
  // 鼻子与自信帅笑
  ellipse(c, 64, 54, 4.4, 3.2, '#e63946', true, 1.6);
  c.beginPath();
  c.moveTo(57, 60); c.quadraticCurveTo(64, 65, 73, 58);
  c.lineWidth = 2.4; c.strokeStyle = OUT; c.stroke();
  // 胡须
  line(c, 38, 54, 22, 50, 1.8);
  line(c, 38, 58, 22, 59, 1.8);
  line(c, 90, 54, 106, 50, 1.8);
  line(c, 90, 58, 106, 59, 1.8);
  if (opts.crown) crown(c, 64, 1, 34);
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

// 喜庆发财金橘树
function drawTree(c) {
  c.lineJoin = 'round';
  // 大红花盆 + 金边
  poly(c, [44, 94, 84, 94, 78, 120, 50, 120], '#e63946');
  roundRect(c, 40, 88, 48, 9, 4);
  c.fillStyle = '#ffd43b'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke();
  // 树冠
  circle(c, 44, 62, 26, '#2f9e6a');
  circle(c, 84, 62, 26, '#2f9e6a');
  circle(c, 64, 40, 30, '#37b27a');
  // 挂满金橘 & 小红包
  for (const [x, y] of [[44, 54], [78, 48], [62, 30], [52, 74], [82, 72]]) {
    circle(c, x, y, 7, '#ff922b', true, 2.5);
    circle(c, x - 2, y - 2, 2, '#fff3bf', false);
  }
  roundRect(c, 62, 54, 12, 16, 2);
  c.fillStyle = '#e63946'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = OUT; c.stroke();
  line(c, 62, 60, 74, 60, 2, '#ffd43b');
}

// 喜庆大红灯笼柱
function drawSnowman(c) {
  // 灯笼杆
  roundRect(c, 60, 12, 8, 108, 3);
  c.fillStyle = '#8d5b3e'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke();
  // 红灯笼主体
  ellipse(c, 64, 58, 34, 28, '#e63946');
  c.lineWidth = 2.6; c.strokeStyle = '#ffd43b';
  c.beginPath(); c.ellipse(64, 58, 18, 27, 0, 0, Math.PI * 2); c.stroke();
  // 金色灯笼上下盖 + 流苏
  roundRect(c, 48, 27, 32, 9, 4);
  c.fillStyle = '#ffd43b'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke();
  roundRect(c, 48, 82, 32, 9, 4);
  c.fillStyle = '#ffd43b'; c.fill(); c.stroke();
  line(c, 64, 91, 64, 112, 5, '#ff922b');
  // 菱形金福贴
  poly(c, [64, 44, 76, 58, 64, 72, 52, 58], '#ffd43b', true, 2.5);
}

// 喜庆金元宝祥云垫
function drawMound(c) {
  ellipse(c, 64, 92, 46, 16, '#ffd6c9', true, 3);
  // 金元宝
  poly(c, [30, 82, 42, 96, 86, 96, 98, 82, 84, 76, 44, 76], '#ffd43b', true, 4);
  ellipse(c, 64, 76, 18, 11, '#ffe066', true, 3.5);
}

// 喜庆大红包礼盒
function drawGift(c) {
  roundRect(c, 30, 52, 68, 60, 8);
  c.fillStyle = '#e63946'; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
  roundRect(c, 24, 38, 80, 18, 6);
  c.fillStyle = '#ff5964'; c.fill(); c.stroke();
  c.fillStyle = '#ffd43b';
  c.fillRect(58, 38, 12, 74);
  c.strokeRect(58, 38, 12, 74);
  ellipse(c, 52, 30, 13, 9, '#ffd43b');
  ellipse(c, 76, 30, 13, 9, '#ffd43b');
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

// 512px 喜庆新春暖杏红金广场贴图，代表 256 世界单位
export function getGroundTile() {
  const cv = makeCanvas(512);
  const c = cv.getContext('2d');
  c.scale(2, 2);
  c.fillStyle = '#fde8d2';
  c.fillRect(0, 0, 256, 256);
  // 淡红金菱形喜庆花砖暗纹
  c.strokeStyle = 'rgba(230, 57, 70, 0.10)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 128); c.lineTo(128, 0); c.lineTo(256, 128); c.lineTo(128, 256); c.closePath();
  c.moveTo(128, 0); c.lineTo(128, 256);
  c.moveTo(0, 128); c.lineTo(256, 128);
  c.stroke();
  // 中央淡金铜钱祥纹
  c.strokeStyle = 'rgba(245, 159, 0, 0.16)';
  c.lineWidth = 2;
  c.beginPath(); c.arc(128, 128, 22, 0, Math.PI * 2); c.stroke();
  c.strokeRect(121, 121, 14, 14);
  // 撒落喜庆彩点与金星
  const r = mulberry32(2026);
  for (let i = 0; i < 42; i++) {
    c.fillStyle = i % 3 === 0 ? 'rgba(230, 57, 70, 0.16)' : (i % 3 === 1 ? 'rgba(255, 196, 0, 0.25)' : 'rgba(255, 255, 255, 0.55)');
    c.beginPath();
    c.arc(r() * 256, r() * 256, 1.4 + r() * 2.4, 0, Math.PI * 2);
    c.fill();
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
