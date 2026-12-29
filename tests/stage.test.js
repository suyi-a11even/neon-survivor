import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';

test('createGame supports stage 1, 2 and overpowered stage 3 archmage', () => {
  const g1 = createGame(1);
  assert.equal(g1.stage, 1);
  const g2 = createGame(1, 2);
  assert.equal(g2.stage, 2);

  const g3 = createGame(1, 3);
  assert.equal(g3.stage, 3);
  assert.equal(g3.player.damage, 22);
  assert.equal(g3.player.projectiles, 3);
  assert.equal(g3.player.pierce, 1);
  assert.equal(g3.player.shield, 60);
  assert.equal(g3.player.skills.ring, 2);
  assert.equal(g3.player.skills.chain, 2);
});
