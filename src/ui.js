import { formatTime } from './format.js';
import { skillInfo } from './skills.js';

const $ = (id) => document.getElementById(id);

export function createUI(handlers) {
  const el = {
    menu: $('menu'),
    menuBest: $('menu-best'),
    levelup: $('levelup'),
    choices: $('choices'),
    pause: $('pause'),
    result: $('result'),
    poster: $('poster'),
    btnPause: $('btn-pause'),
    btnSound: $('btn-sound'),
    bossBanner: $('boss-banner'),
  };

  $('btn-start').addEventListener('click', handlers.onStart);
  $('btn-pause').addEventListener('click', handlers.onPause);
  $('btn-resume').addEventListener('click', handlers.onResume);
  $('btn-restart').addEventListener('click', handlers.onStart);
  $('btn-again').addEventListener('click', handlers.onStart);
  el.btnSound.addEventListener('click', () => {
    const on = handlers.onToggleSound();
    el.btnSound.textContent = `音效：${on ? '开' : '关'}`;
  });

  let bannerTimer = 0;

  return {
    showMenu(best) {
      el.menuBest.textContent = best
        ? `最高记录：${formatTime(best.time)} · 击杀 ${best.kills}`
        : '还没有记录，来打第一局！';
      el.menu.classList.remove('hidden');
      el.levelup.classList.add('hidden');
      el.pause.classList.add('hidden');
      el.result.classList.add('hidden');
      el.btnPause.classList.add('hidden');
    },

    showPlaying() {
      el.menu.classList.add('hidden');
      el.levelup.classList.add('hidden');
      el.pause.classList.add('hidden');
      el.result.classList.add('hidden');
      el.btnPause.classList.remove('hidden');
    },

    showPause() {
      el.pause.classList.remove('hidden');
    },

    showLevelUp(ids, owned) {
      el.choices.innerHTML = '';
      for (const id of ids) {
        const info = skillInfo(id);
        if (!info) continue;
        const cur = owned[id] || 0;
        const btn = document.createElement('button');
        btn.className = 'card';
        btn.style.setProperty('--c', info.color);
        const lvText = id === 'heal' ? '' : (cur === 0 ? 'NEW' : `Lv.${cur} → ${cur + 1}`);
        btn.innerHTML =
          `<div class="ic">${info.icon}</div>` +
          `<div><div class="nm">${info.name}<span class="lv">${lvText}</span></div>` +
          `<div class="ds">${info.desc}</div></div>`;
        btn.addEventListener('click', () => handlers.onChoose(id));
        el.choices.appendChild(btn);
      }
      el.levelup.classList.remove('hidden');
    },

    showResult(posterUrl) {
      clearTimeout(bannerTimer);
      el.bossBanner.classList.add('hidden');
      el.poster.src = posterUrl;
      el.result.classList.remove('hidden');
      el.levelup.classList.add('hidden');
      el.pause.classList.add('hidden');
      el.btnPause.classList.add('hidden');
    },

    clearBossBanner() {
      clearTimeout(bannerTimer);
      el.bossBanner.classList.add('hidden');
    },

    flashBossBanner() {
      el.bossBanner.classList.remove('hidden');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => el.bossBanner.classList.add('hidden'), 2600);
    },
  };
}
