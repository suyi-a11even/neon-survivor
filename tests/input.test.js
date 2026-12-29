import test from 'node:test';
import assert from 'node:assert/strict';
import { Joystick } from '../src/input.js';
import { JOY_RADIUS } from '../src/config.js';

const mag = (v) => Math.hypot(v.x, v.y);

test('joystick radius is 60px', () => {
  assert.equal(JOY_RADIUS, 60);
});

test('dragging 120px gives a unit-length vector', () => {
  const j = new Joystick();
  j.down(1, 100, 100);
  j.move(1, 220, 100);
  assert.ok(Math.abs(mag(j.vector) - 1) < 1e-9);
  assert.ok(j.vector.x > 0.99);
});

test('dragging half radius gives half magnitude', () => {
  const j = new Joystick();
  j.down(1, 0, 0);
  j.move(1, 0, 30);
  assert.ok(Math.abs(mag(j.vector) - 0.5) < 1e-9);
});

test('second finger does not affect the vector', () => {
  const j = new Joystick();
  j.down(1, 100, 100);
  j.move(1, 160, 100);
  j.down(2, 300, 300);
  j.move(2, 0, 0);
  assert.ok(j.vector.x > 0.99 && Math.abs(j.vector.y) < 1e-9);
  j.up(2);
  assert.ok(j.active);
});

test('releasing the tracked finger zeroes the vector', () => {
  const j = new Joystick();
  j.down(7, 10, 10);
  j.move(7, 80, 10);
  j.up(7);
  assert.deepEqual(j.vector, { x: 0, y: 0 });
  assert.equal(j.active, false);
});

test('tiny jitter inside dead zone is ignored', () => {
  const j = new Joystick();
  j.down(1, 50, 50);
  j.move(1, 52, 51);
  assert.deepEqual(j.vector, { x: 0, y: 0 });
});
