import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMY_TYPES, createEnemy, splitChildren, hpScale } from '../src/enemies.js';
import { findNearest } from '../src/bullets.js';
import { mulberry32 } from '../src/math.js';

test('enemy type stats match spec', () => {
  assert.deepEqual(
    { hp: ENEMY_TYPES.tri.hp, speed: ENEMY_TYPES.tri.speed, dmg: ENEMY_TYPES.tri.dmg, r: ENEMY_TYPES.tri.r, xp: ENEMY_TYPES.tri.xp },
    { hp: 8, speed: 120, dmg: 10, r: 10, xp: 1 });
  assert.equal(ENEMY_TYPES.sq.hp, 30);
  assert.equal(ENEMY_TYPES.hex.splitCount, 2);
});

test('enemy hp scales with time 1 + t/120', () => {
  assert.equal(hpScale(120), 2);
  assert.equal(createEnemy('tri', 0, 0, 120).hp, 16);
});

test('hexagon splits into 2 triangles; triangle does not split', () => {
  const rng = mulberry32(5);
  const kids = splitChildren(createEnemy('hex', 10, 20, 0), 0, rng);
  assert.equal(kids.length, 2);
  assert.ok(kids.every((k) => k.type === 'tri'));
  assert.deepEqual(splitChildren(createEnemy('tri', 0, 0, 0), 0, rng), []);
});

test('findNearest returns closest alive enemy within range', () => {
  const es = [createEnemy('tri', 100, 0, 0), createEnemy('tri', 50, 0, 0), createEnemy('tri', 10, 0, 0)];
  es[2].dead = true;
  assert.equal(findNearest(0, 0, es, 450), es[1]);
  assert.equal(findNearest(0, 0, es, 20), null);
  assert.equal(findNearest(0, 0, [], 450), null);
});
