import test from 'node:test';
import assert from 'node:assert/strict';
import { Sound } from '../src/audio.js';

function fakeCtx(state = 'running') {
  let resumed = 0, oscCount = 0;
  return {
    state,
    currentTime: 0,
    destination: {},
    get resumed() { return resumed; },
    get oscCount() { return oscCount; },
    resume() { resumed++; this.state = 'running'; return Promise.resolve(); },
    createOscillator() {
      oscCount++;
      return {
        type: '',
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}, start() {}, stop() {},
      };
    },
    createGain() {
      return {
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      };
    },
  };
}

test('unlock resumes interrupted AudioContext (iOS background/call)', () => {
  const s = new Sound();
  const ctx = fakeCtx('interrupted');
  s.ctx = ctx;
  const origWin = globalThis.window;
  globalThis.window = { AudioContext: function () { return ctx; } };
  try {
    s.unlock();
    assert.equal(ctx.resumed, 1);
    assert.equal(ctx.state, 'running');
  } finally {
    if (origWin === undefined) delete globalThis.window;
    else globalThis.window = origWin;
  }
});

test('kill sound is throttled within 55ms, while killBig bypasses throttle', () => {
  const s = new Sound();
  const ctx = fakeCtx('running');
  s.ctx = ctx;
  s.play('kill');
  s.play('kill');
  s.play('kill');
  assert.equal(ctx.oscCount, 1);
  s.play('killBig');
  assert.equal(ctx.oscCount, 2);
});
