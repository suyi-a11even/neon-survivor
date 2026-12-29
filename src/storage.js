// 最高分存储：localStorage 不可用（隐私模式、部分内置浏览器）时回退到内存
const KEY = 'neon-survivor-best-v1';
let mem = null;

export function _resetMemory() { mem = null; }

function ls() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

export function loadBest() {
  if (mem) return { ...mem };
  try {
    const s = ls()?.getItem(KEY);
    if (s) {
      const v = JSON.parse(s);
      if (v && typeof v.time === 'number' && typeof v.kills === 'number') {
        mem = { time: v.time, kills: v.kills };
        return { ...mem };
      }
    }
  } catch { /* 忽略损坏数据或访问异常 */ }
  return null;
}

export function saveBest(r) {
  mem = { time: r.time, kills: r.kills };
  try { ls()?.setItem(KEY, JSON.stringify(mem)); } catch { /* 忽略 */ }
}

export function isBetter(a, b) {
  if (!b) return true;
  if (a.time !== b.time) return a.time > b.time;
  return a.kills > b.kills;
}
