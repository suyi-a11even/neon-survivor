import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';

test('createGame defaults to stage 1 and supports stage 2', () => {
  const g1 = createGame(1);
  assert.equal(g1.stage, 1);
  const g2 = createGame(1, 2);
  assert.equal(g2.stage, 2);
});
