import { WORLD_SHORT_SIDE, MAX_DPR } from './config.js';
import { Joystick, attachInput } from './input.js';
import { createGame, step, chooseSkill } from './game.js';
import { Particles } from './particles.js';
import { Sound } from './audio.js';
import { render } from './render.js';
import { createUI } from './ui.js';
import { loadBest, saveBest, isBetter } from './storage.js';
import { makePoster } from './poster.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const safeProbe = document.getElementById('safe-probe');

const joy = new Joystick();
const readVector = attachInput(canvas, joy);
const particles = new Particles();
const sound = new Sound();

let game = createGame();
game.phase = 'menu';

const view = { cssW: 360, cssH: 640, dpr: 1, scale: 1, safeTop: 0, shake: 0 };

function resize() {
  view.cssW = window.innerWidth;
  view.cssH = window.innerHeight;
  view.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  canvas.width = Math.round(view.cssW * view.dpr);
  canvas.height = Math.round(view.cssH * view.dpr);
  view.scale = Math.min(view.cssW, view.cssH) / WORLD_SHORT_SIDE;
  view.safeTop = parseFloat(getComputedStyle(safeProbe).paddingTop) || 0;
  game.view.w = view.cssW / view.scale;
  game.view.h = view.cssH / view.scale;
}
window.addEventListener('resize', resize);
resize();

// 首次用户交互解锁音频（iOS Safari / 微信）
const unlockAudio = () => sound.unlock();
window.addEventListener('pointerdown', unlockAudio, { passive: true });
window.addEventListener('touchend', unlockAudio, { passive: true });
window.addEventListener('keydown', unlockAudio, { passive: true });

let resultShown = false;

function startNewRun() {
  sound.unlock();
  joy.reset();
  particles.clear();
  view.shake = 0;
  resultShown = false;
  game = createGame();
  game.view.w = view.cssW / view.scale;
  game.view.h = view.cssH / view.scale;
  ui.clearBossBanner();
  ui.showPlaying();
}

function pauseRun() {
  if (game.phase !== 'playing') return;
  game.phase = 'paused';
  joy.reset();
  ui.showPause();
}

function resumeRun() {
  if (game.phase !== 'paused') return;
  sound.unlock();
  game.phase = 'playing';
  ui.showPlaying();
}

const ui = createUI({
  onStart: startNewRun,
  onPause: pauseRun,
  onResume: resumeRun,
  onToggleSound: () => sound.toggle(),
  onChoose(id) {
    if (!chooseSkill(game, id)) return;
    if (game.phase === 'levelup') ui.showLevelUp(game.choices, game.player.skills);
    else ui.showPlaying();
  },
});

ui.showMenu(loadBest());

// 切后台/锁屏自动暂停
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'playing') pauseRun();
});

function consumeEvents() {
  for (const ev of game.events) {
    switch (ev.type) {
      case 'kill':
        particles.burst(ev.x, ev.y, ev.color, ev.big ? 40 : 8, ev.big ? 280 : 180, ev.big ? 0.6 : 0.35);
        if (ev.big) view.shake = 0.25;
        sound.play(ev.big ? 'killBig' : 'kill');
        break;
      case 'hurt':
        view.shake = 0.15;
        particles.burst(game.player.x, game.player.y, '#ff2b6a', 12, 200, 0.3);
        sound.play('hurt');
        break;
      case 'boss':
        ui.flashBossBanner();
        sound.play('boss');
        break;
      case 'levelup':
        joy.reset();
        ui.showLevelUp(game.choices, game.player.skills);
        sound.play('levelup');
        break;
      case 'win':
      case 'lose':
        sound.play(ev.type);
        if (!resultShown) {
          resultShown = true;
          const prev = loadBest();
          const cur = { time: Math.floor(game.time), kills: game.kills };
          const isNewBest = isBetter(cur, prev);
          if (isNewBest) saveBest(cur);
          const best = isNewBest ? cur : prev;
          const url = makePoster({
            win: game.win,
            time: game.time,
            kills: game.kills,
            level: game.level,
            skills: game.player.skills,
            best,
            isNewBest,
          });
          ui.showResult(url);
        }
        break;
      default:
        sound.play(ev.type);
    }
  }
  game.events.length = 0;
}

let last = performance.now();
function loop(now) {
  const dt = (now - last) / 1000;
  last = now;
  if (game.phase === 'playing') {
    step(game, dt, readVector());
    consumeEvents();
    particles.update(Math.min(dt, 0.05));
    if (view.shake > 0) view.shake = Math.max(0, view.shake - dt);
  }
  render(ctx, game, particles, joy, view);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// 注册 PWA Service Worker
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
