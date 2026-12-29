import test from 'node:test';
import assert from 'node:assert/strict';
import { Combo, COMBO_WINDOW } from '../src/combo.js';
import { FloatTexts } from '../src/fx.js';

test('combo counts kills inside the window and announces milestone at 10', () => {
  const c = new Combo();
  let msg = null;
  for (let i = 0; i < 10; i++) msg = c.add(i * 0.1);
  assert.equal(c.count, 10);
  assert.equal(typeof msg, 'string');
  assert.ok(msg.length > 0);
});

test('combo resets after a gap longer than the window', () => {
  const c = new Combo();
  c.add(0); c.add(0.5);
  assert.equal(c.add(0.5 + COMBO_WINDOW + 0.01), null);
  assert.equal(c.count, 1);
  assert.equal(c.best, 2);
});

test('combo update() drops the count when the window expires', () => {
  const c = new Combo();
  c.add(0); c.add(0.1);
  c.update(0.1 + COMBO_WINDOW - 0.01);
  assert.equal(c.count, 2);
  c.update(0.1 + COMBO_WINDOW + 0.01);
  assert.equal(c.count, 0);
});

test('non-milestone kills return null', () => {
  const c = new Combo();
  assert.equal(c.add(0), null);
});

test('float texts are capped at 60 and recycle the oldest', () => {
  const f = new FloatTexts(60);
  for (let i = 0; i < 100; i++) f.add(0, 0, i);
  assert.equal(f.count, 60);
  f.update(5);
  assert.equal(f.count, 0);
});
