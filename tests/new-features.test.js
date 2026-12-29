import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer, damagePlayer } from '../src/player.js';
import { applySkill } from '../src/skills.js';
import { createGame, step, triggerUlt } from '../src/game.js';
import { createEnemy } from '../src/enemies.js';

const still = { x: 0, y: 0 };

test('shield skill restores both shield and hp, and shield absorbs damage before hp', () => {
  const p = createPlayer();
  p.hp = 50;
  applySkill(p, 'shield');
  assert.equal(p.shield, 45);
  assert.equal(p.hp, 90); // 50 + 40% of 100
  assert.equal(p.skills.shield, 1);

  assert.equal(damagePlayer(p, 30), true);
  assert.equal(p.shield, 15);
  assert.equal(p.hp, 90);

  p.invuln = 0;
  assert.equal(damagePlayer(p, 25), true);
  assert.equal(p.shield, 0);
  assert.equal(p.hp, 80); // 10 overflow taken from hp
});

test('triggerUlt activates when charge is full, grants invuln and fires firework volleys', () => {
  const g = createGame(1);
  assert.equal(triggerUlt(g), false);
  g.ultCharge = 100;
  assert.equal(triggerUlt(g), true);
  assert.equal(g.ultCharge, 0);
  assert.ok(g.ultActive > 3);
  assert.ok(g.player.invuln >= 3);
  step(g, 0.05, still);
  assert.ok(g.bullets.active.length >= 10);
});

test('picking up bomb clears non-boss enemies and magnet pulls all gems', () => {
  const g = createGame(1);
  g.enemies.push(createEnemy('tri', 100, 0, 0), createEnemy('sq', -120, 0, 0));
  g.pickups.push({ kind: 'bomb', x: 0, y: 0, r: 16, t: 0 });
  step(g, 0.016, still);
  assert.equal(g.enemies.length, 0);
  assert.equal(g.kills, 2);

  g.gems.get();
  Object.assign(g.gems.active[0], { x: 500, y: 500, value: 1, r: 4, pulled: false, t: 0 });
  g.pickups.push({ kind: 'magnet', x: 0, y: 0, r: 16, t: 0 });
  step(g, 0.016, still);
  assert.equal(g.gems.active[0].pulled, true);
});

test('picking up dumpling restores hp and adds shield', () => {
  const g = createGame(1);
  g.player.hp = 40;
  g.pickups.push({ kind: 'dumpling', x: 0, y: 0, r: 16, t: 0 });
  step(g, 0.016, still);
  assert.equal(g.player.hp, 80);
  assert.equal(g.player.shield, 25);
});
