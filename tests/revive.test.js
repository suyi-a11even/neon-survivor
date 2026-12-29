import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, chooseSkill, revive, giveUp, grantExtraPick } from '../src/game.js';
import { createEnemy } from '../src/enemies.js';
import { createBoss } from '../src/boss.js';
import { AD_EXTRA_PICKS } from '../src/config.js';

const still = { x: 0, y: 0 };

function killPlayer(g) {
  g.player.hp = 1;
  g.player.invuln = 0;
  g.enemies.push(createEnemy('sq', 0, 0, 0));
  step(g, 0.016, still);
}

test('first death offers a revive instead of ending', () => {
  const g = createGame(1);
  killPlayer(g);
  assert.equal(g.phase, 'revive');
  assert.ok(g.events.some((e) => e.type === 'dead'));
  assert.ok(!g.events.some((e) => e.type === 'lose'));
});

test('revive restores hp, grants invulnerability and clears nearby minions but not bosses', () => {
  const g = createGame(1);
  killPlayer(g);
  const near = createEnemy('tri', 50, 0, 0);
  const far = createEnemy('tri', 600, 0, 0);
  const boss = createBoss(1, 80, 0);
  g.enemies.push(near, far, boss);
  g.enemyBullets.get();
  assert.equal(revive(g), true);
  assert.equal(g.phase, 'playing');
  assert.equal(g.player.hp, g.player.maxHp);
  assert.equal(g.player.alive, true);
  assert.ok(g.player.invuln >= 2);
  assert.ok(!g.enemies.includes(near));
  assert.ok(g.enemies.includes(far));
  assert.ok(g.enemies.includes(boss));
  assert.equal(g.enemyBullets.active.length, 0);
  assert.equal(g.revived, true);
});

test('second death ends the game', () => {
  const g = createGame(1);
  killPlayer(g);
  revive(g);
  g.enemies.length = 0;
  killPlayer(g);
  assert.equal(g.phase, 'over');
  assert.equal(g.win, false);
});

test('revive is rejected outside the revive phase', () => {
  const g = createGame(1);
  assert.equal(revive(g), false);
  assert.equal(g.revived, false);
});

test('giveUp from revive ends the game as a loss', () => {
  const g = createGame(1);
  killPlayer(g);
  giveUp(g);
  assert.equal(g.phase, 'over');
  assert.equal(g.win, false);
  assert.ok(g.events.some((e) => e.type === 'lose'));
});

test('ad extra pick adds one more level-up choice, limited per run', () => {
  assert.equal(AD_EXTRA_PICKS, 3);
  const g = createGame(1);
  g.phase = 'levelup';
  g.pendingLevels = 1;
  g.choices = ['rapid', 'power', 'swift'];
  assert.equal(grantExtraPick(g), true);
  assert.equal(g.adPicksLeft, 2);
  g.events.length = 0; // initial levelup event was already consumed when modal opened
  chooseSkill(g, 'rapid');
  assert.equal(g.phase, 'levelup');
  chooseSkill(g, g.choices[0]);
  assert.equal(g.phase, 'playing');
  assert.equal(g.events.some((e) => e.type === 'levelup'), false);
});

test('ad extra pick fails when exhausted or not leveling up', () => {
  const g = createGame(1);
  assert.equal(grantExtraPick(g), false);
  g.phase = 'levelup';
  g.pendingLevels = 1;
  g.adPicksLeft = 0;
  assert.equal(grantExtraPick(g), false);
  assert.equal(g.pendingLevels, 1);
});

test('hit and kill events carry position and damage for damage numbers', () => {
  const g = createGame(1);
  g.enemies.push(createEnemy('sq', 0, -100, 0));
  for (let i = 0; i < 30 && !g.events.some((e) => e.type === 'hit'); i++) step(g, 1 / 60, still);
  const hit = g.events.find((e) => e.type === 'hit');
  assert.ok(hit);
  assert.equal(typeof hit.x, 'number');
  assert.equal(hit.dmg, 10);
});
