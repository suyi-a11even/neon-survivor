import { WORLD_SHORT_SIDE, MAX_DPR, DOUYIN_AD_UNIT_ID } from './config.js';
import { clampDt } from './math.js';
import { Joystick, attachInput } from './input.js';
import { createGame, step, chooseSkill, revive, giveUp, grantExtraPick, triggerUlt } from './game.js';
import { Particles } from './particles.js';
import { FloatTexts, Snow, Rings } from './fx.js';
import { Combo } from './combo.js';
import { createAds } from './ads.js';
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
const fx = {
  particles: new Particles(),
  texts: new FloatTexts(),
  snow: new Snow(55),
  rings: new Rings(),
  combo: new Combo(),
};
const sound = new Sound();

let selectedStage = 1;
let game = createGame(undefined, selectedStage);
game.phase = 'menu';

const view = {
  cssW: 360, cssH: 640, dpr: 1, scale: 1, safeTop: 0,
  shake: 0, flash: 0, hurt: 0, slowmo: 0,
  clock: 0, moving: false,
  joyAlpha: 0, joyCx: 0, joyCy: 0, joyKx: 0, joyKy: 0,
  banner: { text: '', color: '#ffd43b', t: 0, max: 1.4 },
};

function showBanner(text, color = '#ffd43b', dur = 1.4) {
  view.banner.text = text;
  view.banner.color = color;
  view.banner.t = view.banner.max = dur;
}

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
let adUsedThisLevelModal = false;

function startNewRun(stage = selectedStage) {
  selectedStage = stage;
  sound.unlock();
  joy.reset();
  fx.particles.clear();
  fx.texts.clear();
  fx.rings.clear();
  fx.combo.reset();
  fx.snow.setStage(stage);
  view.shake = 0;
  view.flash = 0;
  view.hurt = 0;
  view.slowmo = 0;
  view.banner.t = 0;
  resultShown = false;
  adUsedThisLevelModal = false;
  game = createGame(undefined, stage);
  game.view.w = view.cssW / view.scale;
  game.view.h = view.cssH / view.scale;
  ui.syncMenuStage(stage);
  ui.clearBossBanner();
  ui.showPlaying();
  const banner = stage === 3
    ? '🔮 大魔导师满配降临！横扫奇幻森林！'
    : (stage === 2 ? '💩 大便超人出击！守卫卫生间！' : '😎 墨镜金鼠出击！撑过 5 分钟！');
  showBanner(banner, '#ffd43b', 1.7);
}

function goMenu() {
  joy.reset();
  game.phase = 'menu';
  game.stage = selectedStage;
  fx.snow.setStage(selectedStage);
  ui.clearBossBanner();
  ui.showMenu(loadBest(), selectedStage);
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

function finishAndShowPoster() {
  if (resultShown) return;
  resultShown = true;
  const prev = loadBest();
  const cur = { time: Math.floor(game.time), kills: game.kills };
  const isNewBest = isBetter(cur, prev);
  if (isNewBest) saveBest(cur);
  const best = isNewBest ? cur : prev;
  const url = makePoster({
    stage: game.stage,
    win: game.win,
    time: game.time,
    kills: game.kills,
    level: game.level,
    maxCombo: fx.combo.best,
    skills: game.player.skills,
    best,
    isNewBest,
  });
  ui.showResult(url, game.stage < 3 ? game.stage + 1 : 0);
}

const ui = createUI({
  onSelectStage(stage) {
    selectedStage = stage;
    game.stage = stage;
    fx.snow.setStage(stage);
  },
  onStart: () => startNewRun(selectedStage),
  onNextStage: () => startNewRun(Math.min(3, game.stage + 1)),
  onMenu: goMenu,
  onPause: pauseRun,
  onResume: resumeRun,
  onUlt() {
    if (triggerUlt(game)) consumeEvents();
  },
  onToggleSound: () => sound.toggle(),
  onChoose(id) {
    if (!chooseSkill(game, id)) return;
    sound.play('gem');
    if (game.phase === 'levelup') {
      ui.showLevelUp(game.choices, game.player.skills, game.adPicksLeft, adUsedThisLevelModal);
    } else {
      adUsedThisLevelModal = false;
      ui.showPlaying();
    }
  },
  async onAdExtraPick() {
    if (game.phase !== 'levelup' || game.adPicksLeft <= 0 || adUsedThisLevelModal) return;
    const ok = await ads.show('extraPick');
    if (ok && grantExtraPick(game)) {
      adUsedThisLevelModal = true;
      sound.play('reward');
      ui.showLevelUp(game.choices, game.player.skills, game.adPicksLeft, true);
    }
  },
  async onAdRevive() {
    if (game.phase !== 'revive') return;
    const ok = await ads.show('revive');
    if (ok && revive(game)) {
      consumeEvents();
      ui.showPlaying();
    }
  },
  onGiveUp() {
    if (giveUp(game)) consumeEvents();
  },
});

const ads = createAds({ adUnitId: DOUYIN_AD_UNIT_ID, mockShow: ui.showMockAd });

ui.showMenu(loadBest(), selectedStage);

// 切后台 / 锁屏自动暂停
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'playing') pauseRun();
});
window.addEventListener('pagehide', () => {
  if (game.phase === 'playing') pauseRun();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && game.phase === 'playing' && triggerUlt(game)) consumeEvents();
});

function consumeEvents() {
  for (const ev of game.events) {
    switch (ev.type) {
      case 'hit':
        if (ev.dmg) fx.texts.add(ev.x, ev.y - 10, Math.round(ev.dmg), '#ffffff', 12.5);
        sound.play('hit');
        break;
      case 'kill': {
        if (ev.dmg) fx.texts.add(ev.x, ev.y - 12, Math.round(ev.dmg), '#ffd43b', ev.big ? 22 : 14.5);
        fx.particles.burst(ev.x, ev.y, ev.color, ev.big ? 36 : 8, ev.big ? 280 : 175, ev.big ? 0.65 : 0.36, 'circle');
        fx.particles.burst(ev.x, ev.y, '#ffd43b', ev.big ? 16 : 3, ev.big ? 240 : 140, 0.42, 'star');
        if (ev.big) {
          view.shake = 0.32;
          view.flash = 0.45;
          view.slowmo = 0.38;
          fx.rings.add(ev.x, ev.y, '#ffd43b', 180, 0.6, 8);
          showBanner('👑 击败猫老大！', '#ffd43b', 1.8);
        } else {
          fx.rings.add(ev.x, ev.y, ev.color, 26, 0.22, 3);
        }
        const milestone = fx.combo.add(game.time);
        if (milestone) {
          showBanner(`🔥 ${fx.combo.count} 连击 · ${milestone}`, '#ff9f43', 1.4);
          sound.play('combo');
        }
        sound.play(ev.big ? 'killBig' : 'kill');
        break;
      }
      case 'hurt':
        view.shake = 0.18;
        view.hurt = 0.38;
        fx.particles.burst(game.player.x, game.player.y, '#ff6b6b', 10, 190, 0.32, 'heart');
        sound.play('hurt');
        break;
      case 'dead':
        joy.reset();
        view.shake = 0.25;
        sound.play('dead');
        ui.showRevive();
        break;
      case 'revive':
        view.flash = 0.55;
        view.shake = 0.25;
        fx.rings.add(ev.x, ev.y, '#51cf66', 200, 0.65, 9);
        fx.particles.burst(ev.x, ev.y, '#ffd43b', 22, 240, 0.55, 'star', 1.2);
        fx.particles.burst(ev.x, ev.y, '#ff8fab', 12, 180, 0.5, 'heart', 1.1);
        showBanner('✨ 满血复活！无敌冲鸭！', '#51cf66', 1.6);
        sound.play('revive');
        break;
      case 'boss':
        ui.flashBossBanner();
        view.shake = 0.2;
        sound.play('boss');
        break;
      case 'ring':
        fx.rings.add(ev.x, ev.y, '#ffd43b', 56, 0.26, 4);
        sound.play('ring');
        break;
      case 'ult':
        view.flash = 0.48;
        view.shake = 0.25;
        fx.rings.add(ev.x, ev.y, '#ffd43b', 180, 0.55, 8);
        fx.particles.burst(ev.x, ev.y, '#ffd43b', 24, 260, 0.55, 'star', 1.2);
        showBanner('🧨 新春无双！3.5 秒烟花狂轰！', '#ffd43b', 1.6);
        sound.play('revive');
        break;
      case 'pickup':
        if (ev.kind === 'bomb') {
          view.flash = 0.55;
          view.shake = 0.35;
          fx.rings.add(ev.x, ev.y, '#ff6b6b', 260, 0.6, 10);
          fx.particles.burst(ev.x, ev.y, '#ff6b6b', 28, 300, 0.6, 'star', 1.3);
          showBanner('🧨 爆竹一声除旧猫！全屏清场！', '#ff6b6b', 1.6);
          sound.play('killBig');
        } else if (ev.kind === 'magnet') {
          fx.rings.add(ev.x, ev.y, '#ffd43b', 160, 0.5, 6);
          showBanner('🧲 吸金葫芦！全图奶酪飞来！', '#ffd43b', 1.5);
          sound.play('reward');
        } else {
          fx.rings.add(ev.x, ev.y, '#51cf66', 110, 0.45, 6);
          fx.particles.burst(ev.x, ev.y, '#51cf66', 14, 180, 0.45, 'heart', 1.1);
          showBanner('🥟 吃了大饺子！血盾双补！', '#51cf66', 1.4);
          sound.play('reward');
        }
        break;
      case 'levelup':
        if (game.phase !== 'levelup') break;
        joy.reset();
        adUsedThisLevelModal = false;
        view.flash = 0.32;
        fx.rings.add(game.player.x, game.player.y, '#ffd43b', 130, 0.5, 7);
        fx.particles.burst(game.player.x, game.player.y, '#ffd43b', 14, 190, 0.45, 'star');
        ui.showLevelUp(game.choices, game.player.skills, game.adPicksLeft, false);
        sound.play('levelup');
        break;
      case 'win':
      case 'lose':
        sound.play(ev.type);
        finishAndShowPoster();
        break;
      default:
        sound.play(ev.type);
    }
  }
  game.events.length = 0;
}

let last = performance.now();
function loop(now) {
  const dt = clampDt((now - last) / 1000);
  last = now;
  view.clock += dt;
  fx.snow.update(dt, view.cssW, view.cssH);

  if (game.phase === 'playing') {
    const vec = readVector();
    view.moving = !!(vec.x || vec.y);
    const simDt = view.slowmo > 0 ? dt * 0.32 : dt;
    if (view.slowmo > 0) view.slowmo = Math.max(0, view.slowmo - dt);
    step(game, simDt, vec);
    consumeEvents();
    fx.combo.update(game.time);
    fx.particles.update(simDt);
    fx.texts.update(dt);
    fx.rings.update(dt);
    ui.updateUlt(game.ultCharge, game.ultActive);
  } else {
    view.moving = false;
  }

  // 优雅摇杆平滑淡入淡出
  if (joy.active && game.phase === 'playing') {
    view.joyAlpha = Math.min(1, view.joyAlpha + dt * 10);
    view.joyCx = joy.cx; view.joyCy = joy.cy;
    view.joyKx = joy.x; view.joyKy = joy.y;
  } else {
    view.joyAlpha = Math.max(0, view.joyAlpha - dt * 6);
  }

  if (view.shake > 0) view.shake = Math.max(0, view.shake - dt);
  if (view.flash > 0) view.flash = Math.max(0, view.flash - dt * 1.8);
  if (view.hurt > 0) view.hurt = Math.max(0, view.hurt - dt * 1.4);
  if (view.banner.t > 0) view.banner.t = Math.max(0, view.banner.t - dt);

  render(ctx, game, fx, joy, view);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// 注册 PWA Service Worker
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
