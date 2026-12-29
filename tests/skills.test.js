import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, rollChoices, applySkill } from '../src/skills.js';
import { xpToNext } from '../src/gems.js';
import { createPlayer } from '../src/player.js';
import { mulberry32 } from '../src/math.js';

test('xpToNext(level) = floor(4 * level^1.25)', () => {
  assert.equal(xpToNext(1), 4);
  assert.equal(xpToNext(10), Math.floor(4 * 10 ** 1.25));
});

test('there are 13 skills including ring emitter and shield with expected max levels', () => {
  const max = Object.fromEntries(SKILLS.map((s) => [s.id, s.max]));
  assert.deepEqual(max, { ring: 5, multishot: 5, rapid: 5, power: 5, pierce: 3, orbit: 5, chain: 5, laser: 5, shield: 5, swift: 3, magnet: 3, regen: 3, vital: 3 });
});

test('rollChoices guarantees at least 2 offense skills when available', () => {
  const rng = mulberry32(42);
  const offenseIds = new Set(SKILLS.filter((s) => s.kind === 'offense').map((s) => s.id));
  for (let i = 0; i < 80; i++) {
    const c = rollChoices({}, rng, 3);
    const offCount = c.filter((id) => offenseIds.has(id)).length;
    assert.ok(offCount >= 2, `expected >=2 offense skills, got ${c}`);
  }
});

test('rollChoices returns 3 distinct non-maxed ids', () => {
  const rng = mulberry32(9);
  for (let i = 0; i < 100; i++) {
    const owned = { multishot: 5, rapid: 2 };
    const c = rollChoices(owned, rng, 3);
    assert.equal(c.length, 3);
    assert.equal(new Set(c).size, 3);
    assert.ok(!c.includes('multishot'));
  }
});

test('rollChoices returns the remainder when fewer than n available', () => {
  const owned = Object.fromEntries(SKILLS.map((s) => [s.id, s.max]));
  owned.swift = 2;
  assert.deepEqual(rollChoices(owned, mulberry32(1), 3), ['swift']);
});

test('rollChoices returns heal when everything is maxed', () => {
  const owned = Object.fromEntries(SKILLS.map((s) => [s.id, s.max]));
  assert.deepEqual(rollChoices(owned, mulberry32(1), 3), ['heal']);
});

test('applySkill rapid multiplies cooldown by 0.88', () => {
  const p = createPlayer();
  applySkill(p, 'rapid');
  assert.ok(Math.abs(p.fireCooldown - 0.38 * 0.88) < 1e-9);
  assert.equal(p.skills.rapid, 1);
});

test('applySkill vital raises maxHp by 20 and heals fully', () => {
  const p = createPlayer();
  p.hp = 30;
  applySkill(p, 'vital');
  assert.equal(p.maxHp, 120);
  assert.equal(p.hp, 120);
});

test('applySkill heal restores 30 hp capped and is not recorded', () => {
  const p = createPlayer();
  p.hp = 90;
  applySkill(p, 'heal');
  assert.equal(p.hp, 100);
  assert.equal(p.skills.heal, undefined);
});

test('stat skills apply expected effects', () => {
  const p = createPlayer();
  applySkill(p, 'multishot'); applySkill(p, 'power'); applySkill(p, 'pierce');
  applySkill(p, 'swift'); applySkill(p, 'magnet'); applySkill(p, 'regen');
  assert.equal(p.projectiles, 2);
  assert.equal(p.damage, 15);
  assert.equal(p.pierce, 1);
  assert.ok(Math.abs(p.speed - 220) < 1e-9);
  assert.ok(Math.abs(p.magnet - 105 * 1.3) < 1e-9);
  assert.equal(p.regen, 0.5);
});
