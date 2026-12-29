// 激励视频广告适配层
// - 在抖音小游戏运行时（存在 tt.createRewardedVideoAd）且配置了广告位 ID：播放真实激励视频
// - 否则（H5 网页版）：走 mockShow 演示广告
// show(placement) 始终返回 Promise<boolean>：true = 看完、应发放奖励；绝不会一直挂起
export function createAds({ tt = globalThis.tt, adUnitId = '', mockShow } = {}) {
  if (tt && typeof tt.createRewardedVideoAd === 'function' && adUnitId) {
    const ad = tt.createRewardedVideoAd({ adUnitId });
    let pending = null;
    const settle = (ok) => {
      const r = pending;
      pending = null;
      if (r) r(ok);
    };
    ad.onClose((res) => settle(!!(res && res.isEnded)));
    ad.onError(() => settle(false));
    return {
      kind: 'douyin',
      show() {
        if (pending) return Promise.resolve(false);
        return new Promise((resolve) => {
          pending = resolve;
          ad.show()
            .catch(() => ad.load().then(() => ad.show()))
            .catch(() => settle(false));
        });
      },
    };
  }

  let busy = false;
  return {
    kind: 'mock',
    show(placement) {
      if (busy || typeof mockShow !== 'function') return Promise.resolve(false);
      busy = true;
      return Promise.resolve()
        .then(() => mockShow(placement))
        .then((ok) => !!ok, () => false)
        .finally(() => { busy = false; });
    },
  };
}
