import test from 'node:test';
import assert from 'node:assert/strict';
import { SpatialHash } from '../src/collision.js';
import { Pool } from '../src/pool.js';

test('SpatialHash finds items in range and excludes far ones', () => {
  const h = new SpatialHash(64);
  const a = { x: 10, y: 10, r: 5 };
  const b = { x: 500, y: 500, r: 5 };
  const c = { x: 70, y: 10, r: 10 }; // across a cell border, edge within range
  h.insert(a); h.insert(b); h.insert(c);
  const found = h.query(0, 0, 70);
  assert.ok(found.includes(a));
  assert.ok(found.includes(c));
  assert.ok(!found.includes(b));
});

test('SpatialHash accounts for big radius items (boss) in neighbour cells', () => {
  const h = new SpatialHash(64);
  const boss = { x: 200, y: 0, r: 40 };
  h.insert(boss);
  assert.ok(h.query(150, 0, 12).includes(boss));
});

test('SpatialHash handles negative coordinates and clear()', () => {
  const h = new SpatialHash(64);
  const e = { x: -300, y: -900, r: 10 };
  h.insert(e);
  assert.ok(h.query(-305, -905, 5).includes(e));
  h.clear();
  assert.equal(h.query(-305, -905, 5).length, 0);
});

test('Pool reuses released objects', () => {
  let made = 0;
  const p = new Pool(() => ({ id: made++ }));
  const a = p.get();
  p.release(a);
  const b = p.get();
  assert.equal(a, b);
  assert.equal(made, 1);
  assert.equal(p.active.length, 1);
});

test('Pool respects max and releaseWhere', () => {
  const p = new Pool(() => ({ v: 0 }), 3);
  const xs = [p.get(), p.get(), p.get()];
  assert.equal(p.get(), null);
  xs[0].v = 1; xs[2].v = 1;
  p.releaseWhere((o) => o.v === 1);
  assert.deepEqual(p.active, [xs[1]]);
});
