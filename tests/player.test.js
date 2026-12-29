import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer, updatePlayer, damagePlayer } from '../src/player.js';

test('createPlayer has rebalanced base stats', () => {
  const p = createPlayer();
  assert.equal(p.hp, 100);
  assert.equal(p.maxHp, 100);
  assert.equal(p.speed, 200);
  assert.equal(p.r, 12);
  assert.equal(p.fireCooldown, 0.38);
  assert.equal(p.projectiles, 1);
  assert.equal(p.damage, 12);
  assert.equal(p.pierce, 0);
  assert.equal(p.magnet, 105);
});

test('updatePlayer moves by speed*dt along joystick vector', () => {
  const p = createPlayer();
  updatePlayer(p, { x: 1, y: 0 }, 0.5);
  assert.equal(p.x, 100);
  assert.equal(p.y, 0);
});

test('damagePlayer grants 0.75s invulnerability', () => {
  const p = createPlayer();
  assert.equal(damagePlayer(p, 10), true);
  assert.equal(p.hp, 90);
  assert.equal(damagePlayer(p, 10), false);
  assert.equal(p.hp, 90);
  updatePlayer(p, { x: 0, y: 0 }, 0.75);
  assert.equal(damagePlayer(p, 10), true);
  assert.equal(p.hp, 80);
});

test('player dies at 0 hp and hp never goes negative', () => {
  const p = createPlayer();
  damagePlayer(p, 999);
  assert.equal(p.hp, 0);
  assert.equal(p.alive, false);
});
