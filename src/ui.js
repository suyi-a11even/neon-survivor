import { formatTime } from './format.js';
import { skillInfo } from './skills.js';
import { drawMouse, drawPoopHero, drawMageHero } from './sprites.js';
import { AD_EXTRA_PICKS } from './config.js';

const $ = (id) => document.getElementById(id);

function paintHeroCanvas(canvas, stage = 1, crown = false) {
  if (!canvas) return;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.save();
  c.scale(canvas.width / 128, canvas.height / 128);
  if (stage === 3) drawMageHero(c, { crown });
  else if (stage === 2) drawPoopHero(c, { crown });
  else drawMouse(c, { crown });
  c.restore();
}

export function createUI(handlers) {
  const el = {
    menu: $('menu'),
    menuBest: $('menu-best'),
    menuTitle: $('menu-title'),
    menuSub: $('menu-sub'),
    heroTag: $('hero-tag'),
    btnStart: $('btn-start'),
    tabS1: $('tab-s1'),
    tabS2: $('tab-s2'),
    tabS3: $('tab-s3'),
    btnNextStage: $('btn-next-stage'),
    heroMouse: $('hero-mouse'),
    levelup: $('levelup'),
    choices: $('choices'),
    btnAdPick: $('btn-ad-pick'),
    revive: $('revive'),
    btnRevive: $('btn-revive'),
    btnGiveup: $('btn-giveup'),
    pause: $('pause'),
    result: $('result'),
    poster: $('poster'),
    btnPause: $('btn-pause'),
    btnUlt: $('btn-ult'),
    ultTxt: $('ult-txt'),
    btnSound: $('btn-sound'),
    bossBanner: $('boss-banner'),
    adModal: $('ad-modal'),
    adBadge: $('ad-badge'),
    adClose: $('ad-close'),
    adCanvas: $('ad-canvas'),
    adBar: $('ad-bar'),
    adTip: $('ad-tip'),
    adClaim: $('ad-claim'),
  };

  paintHeroCanvas(el.heroMouse, 1, false);
  paintHeroCanvas(el.adCanvas, 1, true);

  function syncMenuStage(stage) {
    const s2 = stage === 2;
    const s3 = stage === 3;
    el.tabS1.classList.toggle('active', stage === 1);
    el.tabS2.classList.toggle('active', s2);
    el.tabS3.classList.toggle('active', s3);
    paintHeroCanvas(el.heroMouse, stage, false);
    paintHeroCanvas(el.adCanvas, stage, true);
    el.heroTag.textContent = s3 ? '🧙 满配星辰大魔导师 · 超强' : (s2 ? '🦸 卫生间大便超人' : '😎 潮酷墨镜金鼠');
    el.menuTitle.textContent = '别碰我！';
    el.menuTitle.style.color = s3 ? '#5f3dc4' : (s2 ? '#1c7ed6' : '#e63946');
    el.menuSub.textContent = s3
      ? '🔮 第 3 关 · 奇幻射击风满配法师无双 🔮'
      : (s2 ? '🚽 第 2 关 · 大便超人躲卷纸 🫧' : '🏮 第 1 关 · 墨镜金鼠躲猫猫 🏮');
    el.btnStart.textContent = s3 ? '开始第 3 关 🔮' : (s2 ? '开始第 2 关 💩' : '开始第 1 关 🚀');
    el.bossBanner.textContent = s3
      ? '👑 暗黑大魔王降临！奥术全开 👑'
      : (s2 ? '👑 黄金马桶王来袭！小心泡泡 👑' : '👑 猫老大来袭！小心毛线球 👑');
  }

  el.tabS1.addEventListener('click', () => { syncMenuStage(1); handlers.onSelectStage(1); });
  el.tabS2.addEventListener('click', () => { syncMenuStage(2); handlers.onSelectStage(2); });
  el.tabS3.addEventListener('click', () => { syncMenuStage(3); handlers.onSelectStage(3); });
  $('btn-start').addEventListener('click', handlers.onStart);
  $('btn-pause').addEventListener('click', handlers.onPause);
  el.btnUlt.addEventListener('click', handlers.onUlt);
  $('btn-resume').addEventListener('click', handlers.onResume);
  $('btn-restart').addEventListener('click', handlers.onStart);
  $('btn-menu').addEventListener('click', handlers.onMenu);
  $('btn-res-menu').addEventListener('click', handlers.onMenu);
  el.btnNextStage.addEventListener('click', handlers.onNextStage);
  $('btn-again').addEventListener('click', handlers.onStart);
  el.btnAdPick.addEventListener('click', handlers.onAdExtraPick);
  el.btnRevive.addEventListener('click', handlers.onAdRevive);
  el.btnGiveup.addEventListener('click', handlers.onGiveUp);

  el.btnSound.addEventListener('click', () => {
    const on = handlers.onToggleSound();
    el.btnSound.textContent = `音效：${on ? '开 🔊' : '关 🔇'}`;
  });

  let bannerTimer = 0;

  // H5 模拟激励视频（5 秒倒计时；提前点 ✕ 不发奖励，符合抖音流量主规范）
  function showMockAd(placement) {
    return new Promise((resolve) => {
      const DURATION = 5;
      let done = false;
      let settled = false;
      const start = performance.now();
      let raf = 0;

      const label = placement === 'revive' ? '满血复活' : '额外再选一次装备';
      el.adTip.textContent = `看完 5 秒即可获得【${label}】奖励`;
      el.adClaim.classList.add('hidden');
      el.adBar.style.width = '0%';
      el.adBadge.textContent = '激励视频演示 · 5s 后可领奖';
      el.adModal.classList.remove('hidden');

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        cancelAnimationFrame(raf);
        el.adClose.onclick = null;
        el.adClaim.onclick = null;
        el.adModal.classList.add('hidden');
        resolve(ok);
      };

      const tick = (now) => {
        const elapsed = (now - start) / 1000;
        const pct = Math.min(100, (elapsed / DURATION) * 100);
        el.adBar.style.width = `${pct.toFixed(1)}%`;
        const rem = Math.max(0, Math.ceil(DURATION - elapsed));
        if (elapsed >= DURATION) {
          done = true;
          el.adBadge.textContent = '✓ 已达成奖励条件';
          el.adTip.textContent = `已解锁【${label}】，点击下方按钮继续！`;
          el.adClaim.classList.remove('hidden');
          return;
        }
        el.adBadge.textContent = `激励视频演示 · ${rem}s 后可领奖`;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      el.adClose.onclick = () => {
        if (done) { finish(true); return; }
        el.adTip.textContent = '⚠️ 还没看完哦，再等几秒就能拿奖励（再点一次 ✕ 放弃奖励）';
        el.adClose.onclick = () => finish(false);
      };
      el.adClaim.onclick = () => finish(true);
    });
  }

  function hideOverlays() {
    el.menu.classList.add('hidden');
    el.levelup.classList.add('hidden');
    el.revive.classList.add('hidden');
    el.pause.classList.add('hidden');
    el.result.classList.add('hidden');
  }

  return {
    showMockAd,
    syncMenuStage,

    showMenu(best, stage = 1) {
      syncMenuStage(stage);
      el.menuBest.textContent = best
        ? `🏅 最高纪录：${formatTime(best.time)} · 击退 ${best.kills} 只怪`
        : '🌱 还没有纪录，快选个角色打第一局！';
      hideOverlays();
      el.menu.classList.remove('hidden');
      el.btnPause.classList.add('hidden');
      el.btnUlt.classList.add('hidden');
    },

    showPlaying() {
      hideOverlays();
      el.btnPause.classList.remove('hidden');
      el.btnUlt.classList.remove('hidden');
    },

    updateUlt(charge, active) {
      const pct = Math.min(100, Math.round(charge));
      el.btnUlt.style.setProperty('--p', `${pct}%`);
      if (active > 0) {
        el.btnUlt.classList.add('ready');
        el.ultTxt.textContent = '无双!';
      } else if (pct >= 100) {
        el.btnUlt.classList.add('ready');
        el.ultTxt.textContent = '大招!';
      } else {
        el.btnUlt.classList.remove('ready');
        el.ultTxt.textContent = `${pct}%`;
      }
    },

    showPause() {
      el.pause.classList.remove('hidden');
    },

    showRevive() {
      hideOverlays();
      el.btnPause.classList.add('hidden');
      el.revive.classList.remove('hidden');
      el.btnUlt.classList.add('hidden');
    },

    showLevelUp(ids, owned, adPicksLeft = 0, adUsedThisModal = false) {
      el.choices.innerHTML = '';
      for (const id of ids) {
        const info = skillInfo(id);
        if (!info) continue;
        const cur = owned[id] || 0;
        const btn = document.createElement('button');
        btn.className = 'card';
        btn.style.setProperty('--c', info.color);
        const lvText = id === 'heal' ? '补给' : (cur === 0 ? '新装备' : `Lv.${cur} → ${cur + 1}`);
        btn.innerHTML =
          `<div class="ic">${info.icon}</div>` +
          `<div><div class="nm">${info.name}<span class="lv">${lvText}</span></div>` +
          `<div class="ds">${info.desc}</div></div>`;
        btn.addEventListener('click', () => handlers.onChoose(id));
        el.choices.appendChild(btn);
      }
      if (adPicksLeft > 0 && !adUsedThisModal) {
        el.btnAdPick.classList.remove('hidden');
        el.btnAdPick.disabled = false;
        el.btnAdPick.textContent = `🎬 看广告额外再选一次 (${adPicksLeft}/${AD_EXTRA_PICKS})`;
      } else if (adUsedThisModal) {
        el.btnAdPick.classList.remove('hidden');
        el.btnAdPick.disabled = true;
        el.btnAdPick.textContent = '✓ 已解锁额外一次选择，请依次点选上方装备';
      } else {
        el.btnAdPick.classList.add('hidden');
      }
      el.levelup.classList.remove('hidden');
    },

    showResult(posterUrl, nextStage = 0) {
      clearTimeout(bannerTimer);
      el.bossBanner.classList.add('hidden');
      hideOverlays();
      el.poster.src = posterUrl;
      if (nextStage === 2) {
        el.btnNextStage.textContent = '🚀 进入第 2 关：大便超人！';
        el.btnNextStage.classList.remove('hidden');
      } else if (nextStage === 3) {
        el.btnNextStage.textContent = '🔮 进入第 3 关：奇幻大魔导师！';
        el.btnNextStage.classList.remove('hidden');
      } else {
        el.btnNextStage.classList.add('hidden');
      }
      el.result.classList.remove('hidden');
      el.btnPause.classList.add('hidden');
      el.btnUlt.classList.add('hidden');
    },

    flashBossBanner() {
      el.bossBanner.classList.remove('hidden');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => el.bossBanner.classList.add('hidden'), 2600);
    },

    clearBossBanner() {
      clearTimeout(bannerTimer);
      el.bossBanner.classList.add('hidden');
    },
  };
}
