// Task 1 版本：循环 + 摇杆 + 玩家移动（后续任务会扩展为完整游戏）
import { clampDt } from './math.js';
import { Joystick, attachInput } from './input.js';
import { createPlayer, updatePlayer } from './player.js';
import { WORLD_SHORT_SIDE, MAX_DPR, COLORS } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const joy = new Joystick();
const readVector = attachInput(canvas, joy);
const player = createPlayer();
let cssW = 0, cssH = 0, dpr = 1, scale = 1;

function resize() {
  cssW = window.innerWidth; cssH = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  scale = Math.min(cssW, cssH) / WORLD_SHORT_SIDE;
}
window.addEventListener('resize', resize);
resize();
document.getElementById('menu').classList.add('hidden');

let last = performance.now();
function frame(now) {
  const dt = clampDt((now - last) / 1000);
  last = now;
  updatePlayer(player, readVector(), dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const s = dpr * scale;
  ctx.setTransform(s, 0, 0, s, canvas.width / 2 - player.x * s, canvas.height / 2 - player.y * s);
  const vw = cssW / scale, vh = cssH / scale;
  ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = Math.floor((player.x - vw / 2) / 50) * 50; x < player.x + vw / 2; x += 50) { ctx.moveTo(x, player.y - vh / 2); ctx.lineTo(x, player.y + vh / 2); }
  for (let y = Math.floor((player.y - vh / 2) / 50) * 50; y < player.y + vh / 2; y += 50) { ctx.moveTo(player.x - vw / 2, y); ctx.lineTo(player.x + vw / 2, y); }
  ctx.stroke();
  ctx.fillStyle = COLORS.player;
  ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
