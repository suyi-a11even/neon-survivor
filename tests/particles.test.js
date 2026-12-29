import test from 'node:test';
import assert from 'node:assert/strict';
import { Particles } from '../src/particles.js';
import { MAX_PARTICLES } from '../src/config.js';

test('particle cap is 600 and bursts beyond it are dropped', () => {
  assert.equal(MAX_PARTICLES, 600);
  const ps = new Particles();
  for (let i = 0; i < 200; i++) ps.burst(0, 0, '#fff', 8);
  assert.equal(ps.count, 600);
});

test('particles expire and are recycled', () => {
  const ps = new Particles();
  ps.burst(0, 0, '#fff', 10, 100, 0.2);
  ps.update(0.1);
  assert.equal(ps.count, 10);
  ps.update(0.2);
  assert.equal(ps.count, 0);
  ps.burst(0, 0, '#fff', 5);
  assert.equal(ps.count, 5);
});

test('clear removes all particles', () => {
  const ps = new Particles();
  ps.burst(0, 0, '#fff', 10);
  ps.clear();
  assert.equal(ps.count, 0);
});
