import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnIntervalAt, spawnCountAt, pickEnemyType, spawnPositionAround, Spawner } from '../src/spawner.js';
import { mulberry32 } from '../src/math.js';

test('spawn interval goes from 1.05s to 0.38s floor (anti-crowding)', () => {
  assert.equal(spawnIntervalAt(0), 1.05);
  assert.equal(spawnIntervalAt(300), 0.39);
  assert.equal(spawnIntervalAt(1000), 0.38);
});

test('group size grows over time', () => {
  assert.equal(spawnCountAt(0), 1);
  assert.ok(spawnCountAt(300) > spawnCountAt(0));
});

test('only triangles before 30s; squares from 30s; hexagons from 90s', () => {
  const rng = mulberry32(1);
  const at = (t) => new Set(Array.from({ length: 400 }, () => pickEnemyType(t, rng)));
  assert.deepEqual([...at(10)], ['tri']);
  const mid = at(60);
  assert.ok(mid.has('sq') && !mid.has('hex'));
  assert.ok(at(120).has('hex'));
});

test('spawn position is outside the visible rect by ~40 units', () => {
  const rng = mulberry32(3);
  for (let i = 0; i < 200; i++) {
    const p = spawnPositionAround(100, 50, 400, 700, rng);
    const outX = Math.abs(p.x - 100) >= 200 + 39.9;
    const outY = Math.abs(p.y - 50) >= 350 + 39.9;
    assert.ok(outX || outY, `inside view: ${p.x},${p.y}`);
  }
});

test('spawner stops at MAX enemies', () => {
  const s = new Spawner();
  assert.equal(s.update(10, 0, 300, 300), 0);
  assert.ok(s.update(10, 0, 0, 300) > 0);
});

test('spawner never exceeds remaining capacity', () => {
  const s = new Spawner();
  assert.equal(s.update(100, 300, 298, 300), 2);
});
