import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, chooseSkill } from '../src/game.js';
import { createEnemy } from '../src/enemies.js';
import { xpToNext } from '../src/gems.js';
import { MAX_ENEMIES } from '../src/config.js';

const still = { x: 0, y: 0 };

test('surviving to 300s ends the game with a win', () => {
  const g = createGame(1);
  g.time = 299.99;
  step(g, 0.05, still);
  assert.equal(g.phase, 'over');
  assert.equal(g.win, true);
  assert.equal(g.time, 300);
});

test('dying after the revive was used ends the game without a win', () => {
  const g = createGame(1);
  g.revived = true;
  g.player.hp = 1;
  const e = createEnemy('sq', 0, 0, 0);
  g.enemies.push(e);
  step(g, 0.016, still);
  assert.equal(g.phase, 'over');
  assert.equal(g.win, false);
});

test('a huge dt (tab resumed) is clamped', () => {
  const g = createGame(1);
  step(g, 30, still);
  assert.ok(g.time <= 0.05 + 1e-9);
});

test('auto-fire kills an enemy and drops a gem', () => {
  const g = createGame(1);
  g.enemies.push(createEnemy('tri', 0, -100, 0));
  for (let i = 0; i < 60 && g.kills === 0; i++) step(g, 1 / 60, still);
  assert.equal(g.kills, 1);
  assert.ok(g.gems.active.length >= 1);
});

test('collecting enough xp enters levelup with choices; choosing resumes', () => {
  const g = createGame(1);
  g.xp = xpToNext(1) - 1;
  g.gems.get();
  Object.assign(g.gems.active[0], { x: 0, y: 0, value: 1, r: 4, vx: 0, vy: 0 });
  step(g, 0.016, still);
  assert.equal(g.phase, 'levelup');
  assert.equal(g.level, 2);
  assert.equal(g.choices.length, 3);
  chooseSkill(g, g.choices[0]);
  assert.equal(g.phase, 'playing');
});

test('multiple pending level ups are offered one after another', () => {
  const g = createGame(1);
  g.xp = xpToNext(1) + xpToNext(2) - 1;
  g.gems.get();
  Object.assign(g.gems.active[0], { x: 0, y: 0, value: 1, r: 4, vx: 0, vy: 0 });
  step(g, 0.016, still);
  assert.equal(g.level, 3);
  chooseSkill(g, g.choices[0]);
  assert.equal(g.phase, 'levelup');
  chooseSkill(g, g.choices[0]);
  assert.equal(g.phase, 'playing');
});

test('chooseSkill ignores ids not offered', () => {
  const g = createGame(1);
  g.phase = 'levelup';
  g.choices = ['rapid', 'power', 'swift'];
  chooseSkill(g, 'laser');
  assert.equal(g.phase, 'levelup');
});

test('a boss spawns at 60s with hp 320', () => {
  const g = createGame(1);
  g.time = 59.99;
  step(g, 0.05, still);
  const boss = g.enemies.find((e) => e.type === 'boss');
  assert.ok(boss);
  assert.equal(boss.maxHp, 320);
  assert.ok(g.events.some((ev) => ev.type === 'boss'));
});

test('enemy count never exceeds MAX_ENEMIES', () => {
  const g = createGame(1);
  g.time = 280;
  g.player.invuln = 1e9;
  g.player.fireCooldown = 1e9;
  for (let i = 0; i < 600; i++) { step(g, 0.05, still); g.player.hp = 100; }
  // 普通怪与分裂怪受上限约束；只有 4 个 Boss 可以额外出现
  assert.ok(g.enemies.length <= MAX_ENEMIES + 4, `count ${g.enemies.length}`);
});

test('step does nothing when not playing', () => {
  const g = createGame(1);
  g.phase = 'paused';
  step(g, 0.05, still);
  assert.equal(g.time, 0);
});
