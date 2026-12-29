import test from 'node:test';
import assert from 'node:assert/strict';
import { clampDt, norm, len, dist2, mulberry32 } from '../src/math.js';

test('clampDt caps large frame gaps at 0.05s (tab resume)', () => {
  assert.equal(clampDt(1), 0.05);
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(NaN), 0);
});

test('norm returns unit vector and zero for zero input', () => {
  assert.deepEqual(norm(0, 0), { x: 0, y: 0 });
  const v = norm(3, 4);
  assert.ok(Math.abs(len(v.x, v.y) - 1) < 1e-9);
});

test('dist2 is squared distance', () => {
  assert.equal(dist2({ x: 0, y: 0 }, { x: 3, y: 4 }), 25);
});

test('mulberry32 is deterministic and in [0,1)', () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 100; i++) {
    const x = a();
    assert.equal(x, b());
    assert.ok(x >= 0 && x < 1);
  }
});
