import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTime } from '../src/format.js';
import { loadBest, saveBest, isBetter, _resetMemory } from '../src/storage.js';

test('formatTime m:ss', () => {
  assert.equal(formatTime(65), '1:05');
  assert.equal(formatTime(300), '5:00');
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(59.9), '0:59');
});

function withLocalStorage(ls, fn) {
  const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true, writable: true });
  try { fn(); } finally {
    if (desc) Object.defineProperty(globalThis, 'localStorage', desc);
    else delete globalThis.localStorage;
  }
}

test('storage survives a throwing localStorage (private mode / WeChat)', () => {
  _resetMemory();
  const throwing = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
  };
  withLocalStorage(throwing, () => {
    assert.doesNotThrow(() => saveBest({ time: 120, kills: 50 }));
    assert.deepEqual(loadBest(), { time: 120, kills: 50 });
  });
});

test('storage round-trips through a working localStorage', () => {
  _resetMemory();
  const m = new Map();
  const ls = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  withLocalStorage(ls, () => {
    assert.equal(loadBest(), null);
    saveBest({ time: 200, kills: 300 });
    _resetMemory();
    assert.deepEqual(loadBest(), { time: 200, kills: 300 });
  });
});

test('storage ignores corrupted JSON', () => {
  _resetMemory();
  const ls = { getItem: () => '{oops', setItem() {} };
  withLocalStorage(ls, () => assert.equal(loadBest(), null));
});

test('isBetter compares time first, then kills', () => {
  assert.equal(isBetter({ time: 10, kills: 1 }, null), true);
  assert.equal(isBetter({ time: 100, kills: 1 }, { time: 90, kills: 500 }), true);
  assert.equal(isBetter({ time: 100, kills: 5 }, { time: 100, kills: 4 }), true);
  assert.equal(isBetter({ time: 100, kills: 4 }, { time: 100, kills: 4 }), false);
});
