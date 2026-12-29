import test from 'node:test';
import assert from 'node:assert/strict';
import { createAds } from '../src/ads.js';

function fakeTT({ showFails = 0, ended = true, errorOnShow = false } = {}) {
  const state = { created: 0, loads: 0, shows: 0 };
  const tt = {
    state,
    createRewardedVideoAd() {
      state.created++;
      let onClose = null, onError = null;
      let fails = showFails;
      return {
        onClose(fn) { onClose = fn; },
        onError(fn) { onError = fn; },
        load() { state.loads++; return Promise.resolve(); },
        show() {
          state.shows++;
          if (fails > 0) { fails--; return Promise.reject(new Error('not loaded')); }
          setTimeout(() => {
            if (errorOnShow) onError && onError({ errCode: 1004 });
            else onClose && onClose({ isEnded: ended });
          }, 0);
          return Promise.resolve();
        },
      };
    },
  };
  return tt;
}

test('without tt runtime it uses the mock and forwards the placement', async () => {
  const seen = [];
  const ads = createAds({ tt: undefined, mockShow: (p) => { seen.push(p); return Promise.resolve(true); } });
  assert.equal(ads.kind, 'mock');
  assert.equal(await ads.show('revive'), true);
  assert.deepEqual(seen, ['revive']);
});

test('tt runtime without ad unit id still falls back to mock', () => {
  const ads = createAds({ tt: fakeTT(), adUnitId: '', mockShow: () => Promise.resolve(true) });
  assert.equal(ads.kind, 'mock');
});

test('douyin rewarded ad resolves true only when watched to the end', async () => {
  const tt = fakeTT({ ended: true });
  const ads = createAds({ tt, adUnitId: 'abc', mockShow: () => Promise.resolve(false) });
  assert.equal(ads.kind, 'douyin');
  assert.equal(await ads.show('revive'), true);
  const tt2 = fakeTT({ ended: false });
  const ads2 = createAds({ tt: tt2, adUnitId: 'abc', mockShow: () => Promise.resolve(true) });
  assert.equal(await ads2.show('revive'), false);
});

test('douyin ad retries with load() when the first show fails', async () => {
  const tt = fakeTT({ showFails: 1 });
  const ads = createAds({ tt, adUnitId: 'abc', mockShow: () => Promise.resolve(false) });
  assert.equal(await ads.show('extraPick'), true);
  assert.equal(tt.state.loads, 1);
  assert.equal(tt.state.shows, 2);
});

test('douyin ad error or double failure resolves false (never hangs)', async () => {
  const ads = createAds({ tt: fakeTT({ errorOnShow: true }), adUnitId: 'abc', mockShow: () => Promise.resolve(true) });
  assert.equal(await ads.show('revive'), false);
  const ads2 = createAds({ tt: fakeTT({ showFails: 2 }), adUnitId: 'abc', mockShow: () => Promise.resolve(true) });
  assert.equal(await ads2.show('revive'), false);
});

test('a second show while one is playing resolves false', async () => {
  const ads = createAds({ tt: fakeTT(), adUnitId: 'abc', mockShow: () => Promise.resolve(true) });
  const a = ads.show('revive');
  const b = ads.show('revive');
  assert.equal(await b, false);
  assert.equal(await a, true);
});
