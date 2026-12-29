import test from 'node:test';
import assert from 'node:assert/strict';
import { chainTargets, ringCount, updateWeapons } from '../src/weapons.js';
import { createGame } from '../src/game.js';
import { applySkill } from '../src/skills.js';

const E = (x, y) => ({ x, y, r: 10, dead: false });

test('ring weapon scales emitter ports and fires radial ring volley', () => {
  assert.equal(ringCount(1), 4);
  assert.equal(ringCount(3), 8);
  assert.equal(ringCount(5), 12);
  const g = createGame(1);
  applySkill(g.player, 'ring');
  applySkill(g.player, 'ring'); // Lv.2 -> 6 ports
  updateWeapons(g, 0.3, () => {});
  assert.equal(g.weapons.ringPorts.length, 6);
  assert.equal(g.bullets.active.length, 6);
  assert.ok(g.bullets.active.every((b) => b.ring === true && b.pierce >= 1));
});

test('chainTargets hops nearest-first without repeats', () => {
  const a = E(50, 0), b = E(120, 0), c = E(190, 0), d = E(60, 5);
  const out = chainTargets({ x: 0, y: 0 }, [c, b, a, d], 3, 150);
  assert.equal(out[0], a);
  assert.equal(out.length, 3);
  assert.equal(new Set(out).size, 3);
});

test('chainTargets stops when next hop is out of range', () => {
  const a = E(50, 0), far = E(500, 0);
  assert.deepEqual(chainTargets({ x: 0, y: 0 }, [a, far], 5, 150), [a]);
});

test('chainTargets with no enemies returns []', () => {
  assert.deepEqual(chainTargets({ x: 0, y: 0 }, [], 3, 150), []);
});

test('chainTargets skips dead enemies and respects firstRange', () => {
  const dead = E(10, 0); dead.dead = true;
  const a = E(200, 0);
  assert.deepEqual(chainTargets({ x: 0, y: 0 }, [dead, a], 3, 150), []);
  assert.deepEqual(chainTargets({ x: 0, y: 0 }, [dead, a], 3, 150, 220), [a]);
});
