// 纯逻辑：不依赖 DOM，可在 Node 中测试。渲染/音效通过 g.events 消费。
import { GAME_DURATION, BOSS_TIMES, MAX_ENEMIES, AD_EXTRA_PICKS } from './config.js';
import { clampDt, mulberry32 } from './math.js';
import { createPlayer, updatePlayer, damagePlayer } from './player.js';
import { createEnemy, updateEnemy, separate, splitChildren } from './enemies.js';
import { Spawner, pickEnemyType, spawnPositionAround } from './spawner.js';
import { SpatialHash } from './collision.js';
import { Pool } from './pool.js';
import { newBullet, newEnemyBullet, findNearest, fireVolley, fireRing, updateBullets } from './bullets.js';
import { newGem, dropGem, updateGems, xpToNext } from './gems.js';
import { rollChoices, applySkill } from './skills.js';
import { createWeaponState, updateWeapons } from './weapons.js';
import { createBoss, updateBossAttack, BOSS } from './boss.js';

export const FIRE_RANGE = 420;

export function createGame(seed = (Date.now() & 0x7fffffff), stage = 1) {
  const player = createPlayer();
  // 第 3 关（奇幻射击风大魔导师）：超强满配开局，火力与护盾直接拉满
  if (stage === 3) {
    player.damage = 22;
    player.fireCooldown = 0.24;
    player.projectiles = 3;
    player.pierce = 1;
    player.magnet = 130;
    player.maxShield = 100;
    player.shield = 60;
    player.skills.ring = 2;
    player.skills.chain = 2;
  }
  return {
    stage,
    phase: 'playing',
    time: 0,
    win: false,
    player,
    enemies: [],
    newEnemies: [],
    bullets: new Pool(newBullet, 600),
    enemyBullets: new Pool(newEnemyBullet, 400),
    gems: new Pool(newGem, 400),
    hash: new SpatialHash(64),
    spawner: new Spawner(),
    rng: mulberry32(seed),
    kills: 0,
    level: 1,
    xp: 0,
    pendingLevels: 0,
    choices: [],
    bossesSpawned: 0,
    revived: false,
    adPicksLeft: AD_EXTRA_PICKS,
    pickups: [],
    pickupTimer: 22,
    ultCharge: 0,
    ultActive: 0,
    ultTick: 0,
    events: [],
    weapons: createWeaponState(),
    view: { w: 400, h: 720 },
  };
}

function hitEnemy(g, e, dmg) {
  if (e.dead) return;
  e.hp -= dmg;
  e.hitFlash = 0.08;
  if (e.hp <= 0) killEnemy(g, e, dmg);
  else g.events.push({ type: 'hit', x: e.x, y: e.y, dmg });
}

function killEnemy(g, e, dmg = 0) {
  e.dead = true;
  g.kills++;
  if (g.ultActive <= 0) {
    const gain = e.type === 'boss' ? 35 : (g.stage === 3 ? 5 : 3);
    g.ultCharge = Math.min(100, g.ultCharge + gain);
  }
  if (e.type === 'boss') {
    for (let i = 0; i < BOSS.gemCount; i++) {
      const a = g.rng() * Math.PI * 2, d = 10 + g.rng() * 50;
      dropGem(g.gems, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, e.minute);
    }
    g.pickups.push({ kind: 'dumpling', x: e.x, y: e.y, r: 16, t: 0 });
  } else {
    dropGem(g.gems, e.x, e.y, e.xp);
  }
  g.events.push({ type: 'kill', x: e.x, y: e.y, color: e.color, big: e.type === 'boss', dmg, enemy: e.type });
  for (const k of splitChildren(e, g.time, g.rng)) {
    if (g.enemies.length + g.newEnemies.length < MAX_ENEMIES) g.newEnemies.push(k);
  }
}

function endGame(g, win) {
  g.phase = 'over';
  g.win = win;
  g.events.push({ type: win ? 'win' : 'lose' });
}

function openLevelUp(g) {
  const entering = g.phase !== 'levelup';
  g.phase = 'levelup';
  g.choices = rollChoices(g.player.skills, g.rng, 3);
  if (entering) g.events.push({ type: 'levelup' });
}

// 看广告复活：每局一次
export const REVIVE_CLEAR_RADIUS = 180;

export function revive(g) {
  if (g.phase !== 'revive' || g.revived) return false;
  const p = g.player;
  g.revived = true;
  p.alive = true;
  p.hp = p.maxHp;
  p.invuln = 2.5;
  const r2 = REVIVE_CLEAR_RADIUS * REVIVE_CLEAR_RADIUS;
  g.enemies = g.enemies.filter((e) => {
    if (e.type === 'boss') return true;
    const dx = e.x - p.x, dy = e.y - p.y;
    return dx * dx + dy * dy > r2;
  });
  g.enemyBullets.clear();
  g.phase = 'playing';
  g.events.push({ type: 'revive', x: p.x, y: p.y });
  return true;
}

export function giveUp(g) {
  if (g.phase !== 'revive') return false;
  endGame(g, false);
  return true;
}

// 看广告：升级时额外再选一次，每局有限次数
export function grantExtraPick(g) {
  if (g.phase !== 'levelup' || g.adPicksLeft <= 0) return false;
  g.adPicksLeft--;
  g.pendingLevels++;
  return true;
}

// 主动大招：新春爆竹无双（3.5s 无敌 + 射速翻倍 + 360° 烟花瓜子齐射）
export function triggerUlt(g) {
  if (g.phase !== 'playing' || g.ultCharge < 100 || g.ultActive > 0) return false;
  g.ultCharge = 0;
  g.ultActive = 3.5;
  g.ultTick = 0;
  g.player.invuln = Math.max(g.player.invuln, 3.8);
  g.enemyBullets.clear();
  g.events.push({ type: 'ult', x: g.player.x, y: g.player.y });
  return true;
}

const PICKUP_KINDS = ['dumpling', 'magnet', 'bomb'];

function collectPickup(g, pk) {
  const p = g.player;
  if (pk.kind === 'dumpling') {
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.4));
    p.shield = Math.min(p.maxShield, p.shield + 25);
    g.events.push({ type: 'pickup', kind: 'dumpling', x: pk.x, y: pk.y });
  } else if (pk.kind === 'magnet') {
    for (const gm of g.gems.active) gm.pulled = true;
    g.events.push({ type: 'pickup', kind: 'magnet', x: pk.x, y: pk.y });
  } else if (pk.kind === 'bomb') {
    for (const e of g.enemies) {
      if (e.dead) continue;
      if (e.type === 'boss') hitEnemy(g, e, 160);
      else killEnemy(g, e, e.hp);
    }
    g.enemyBullets.clear();
    g.events.push({ type: 'pickup', kind: 'bomb', x: pk.x, y: pk.y });
  }
}

export function chooseSkill(g, id) {
  if (g.phase !== 'levelup' || !g.choices.includes(id)) return false;
  applySkill(g.player, id);
  g.pendingLevels--;
  if (g.pendingLevels > 0) openLevelUp(g);
  else { g.phase = 'playing'; g.choices = []; }
  return true;
}

const nb = [];

export function step(g, dtRaw, input) {
  if (g.phase !== 'playing') return;
  const dt = clampDt(dtRaw);
  if (dt === 0) return;
  g.time += dt;
  if (g.time >= GAME_DURATION) {
    g.time = GAME_DURATION;
    endGame(g, true);
    return;
  }
  const p = g.player;
  updatePlayer(p, input, dt);

  // 刷怪
  const n = g.spawner.update(dt, g.time, g.enemies.length, MAX_ENEMIES);
  for (let i = 0; i < n; i++) {
    const pos = spawnPositionAround(p.x, p.y, g.view.w, g.view.h, g.rng);
    const en = createEnemy(pickEnemyType(g.time, g.rng), pos.x, pos.y, g.time);
    if (g.stage === 3) { en.hp *= 1.45; en.maxHp = en.hp; }
    g.enemies.push(en);
  }
  while (g.bossesSpawned < BOSS_TIMES.length && g.time >= BOSS_TIMES[g.bossesSpawned]) {
    g.bossesSpawned++;
    const pos = spawnPositionAround(p.x, p.y, g.view.w, g.view.h, g.rng, 60);
    const boss = createBoss(g.bossesSpawned, pos.x, pos.y);
    if (g.stage === 3) { boss.hp *= 1.5; boss.maxHp = boss.hp; }
    g.enemies.push(boss);
    g.events.push({ type: 'boss' });
  }

  // 敌人移动；跑太远的普通怪重新安置到视野边缘
  const farX = g.view.w / 2 + 220, farY = g.view.h / 2 + 220;
  const fireEnemyBullet = (x, y, vx, vy) => {
    const b = g.enemyBullets.get();
    if (!b) return;
    b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.life = 5;
  };
  for (const e of g.enemies) {
    updateEnemy(e, p, dt);
    if (e.type === 'boss') {
      if (updateBossAttack(e, dt, fireEnemyBullet)) g.events.push({ type: 'bossfire' });
    } else if (Math.abs(e.x - p.x) > farX || Math.abs(e.y - p.y) > farY) {
      const pos = spawnPositionAround(p.x, p.y, g.view.w, g.view.h, g.rng);
      e.x = pos.x; e.y = pos.y;
    }
  }

  g.hash.clear();
  for (const e of g.enemies) g.hash.insert(e);
  for (const e of g.enemies) {
    if (e.type === 'boss') continue;
    nb.length = 0;
    g.hash.query(e.x, e.y, e.r, nb);
    separate(e, nb, dt);
  }

  // 接触伤害
  nb.length = 0;
  g.hash.query(p.x, p.y, p.r, nb);
  for (const e of nb) {
    if (!e.dead && damagePlayer(p, e.dmg)) { g.events.push({ type: 'hurt' }); break; }
  }

  // Boss 弹幕
  g.enemyBullets.releaseWhere((b) => {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0) return true;
    const dx = b.x - p.x, dy = b.y - p.y, rr = b.r + p.r;
    if (dx * dx + dy * dy <= rr * rr) {
      if (damagePlayer(p, b.dmg)) g.events.push({ type: 'hurt' });
      return true;
    }
    return false;
  });

  // 自动射击（大招期间射速翻倍 + 每 0.28s 释放 10 发 360° 金色烟花瓜子）
  if (g.ultActive > 0) {
    g.ultActive = Math.max(0, g.ultActive - dt);
    g.ultTick -= dt;
    if (g.ultTick <= 0) {
      g.ultTick = 0.28;
      fireRing(p, 10, g.time * 2.5, p.damage * 1.1, g.bullets, 20);
      g.events.push({ type: 'ring', x: p.x, y: p.y });
    }
  }
  p.fireTimer -= dt * (g.ultActive > 0 ? 2 : 1);
  if (p.fireTimer <= 0) {
    const target = findNearest(p.x, p.y, g.enemies, FIRE_RANGE);
    if (target) {
      fireVolley(p, target, g.bullets);
      p.fireTimer = p.fireCooldown;
      g.events.push({ type: 'shoot' });
    } else {
      p.fireTimer = 0;
    }
  }

  // 地图喜庆随机道具（大饺子回血护盾 / 吸金葫芦全屏吸奶酪 / 大爆竹清屏）
  g.pickupTimer -= dt;
  if (g.pickupTimer <= 0 && g.pickups.length < 3) {
    g.pickupTimer = 24;
    const kind = PICKUP_KINDS[Math.floor(g.rng() * PICKUP_KINDS.length)];
    const a = g.rng() * Math.PI * 2;
    const d = 150 + g.rng() * 140;
    g.pickups.push({ kind, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r: 16, t: 0 });
  }
  for (let i = g.pickups.length - 1; i >= 0; i--) {
    const pk = g.pickups[i];
    pk.t += dt;
    const dx = p.x - pk.x, dy = p.y - pk.y, rr = p.r + pk.r + 10;
    if (dx * dx + dy * dy <= rr * rr) {
      g.pickups.splice(i, 1);
      collectPickup(g, pk);
    }
  }

  const hit = (e, d) => hitEnemy(g, e, d);
  updateBullets(g.bullets, dt, g.hash, hit);
  updateWeapons(g, dt, hit);

  // 清理死亡敌人，加入分裂出的小怪
  let w = 0;
  for (let i = 0; i < g.enemies.length; i++) {
    const e = g.enemies[i];
    if (!e.dead) g.enemies[w++] = e;
  }
  g.enemies.length = w;
  if (g.newEnemies.length) {
    for (const k of g.newEnemies) g.enemies.push(k);
    g.newEnemies.length = 0;
  }

  // 经验与升级
  const gained = updateGems(g.gems, p, dt);
  if (gained) {
    g.xp += gained;
    g.events.push({ type: 'gem' });
    while (g.xp >= xpToNext(g.level)) {
      g.xp -= xpToNext(g.level);
      g.level++;
      g.pendingLevels++;
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.1));
    }
  }

  if (!p.alive) {
    if (!g.revived) {
      g.phase = 'revive';
      g.events.push({ type: 'dead' });
    } else {
      endGame(g, false);
    }
    return;
  }
  if (g.pendingLevels > 0) openLevelUp(g);
}
