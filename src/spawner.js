export const spawnIntervalAt = (t) => Math.max(0.38, +(1.05 - t * 0.0022).toFixed(4));

// 每次刷怪的数量（保持清爽节奏，不密集堆叠）
export const spawnCountAt = (t) => 1 + Math.floor(t / 120);

const WEIGHTS = { tri: 5, sq: 2, hex: 2 };

export function pickEnemyType(t, rng) {
  const pool = ['tri'];
  if (t >= 30) pool.push('sq');
  if (t >= 90) pool.push('hex');
  let total = 0;
  for (const k of pool) total += WEIGHTS[k];
  let r = rng() * total;
  for (const k of pool) {
    r -= WEIGHTS[k];
    if (r < 0) return k;
  }
  return pool[pool.length - 1];
}

// 在可见矩形外 40 单位处随机选一点
export function spawnPositionAround(px, py, viewW, viewH, rng, margin = 40) {
  const hw = viewW / 2 + margin, hh = viewH / 2 + margin;
  const perim = 4 * (hw + hh);
  let d = rng() * perim;
  if (d < 2 * hw) return { x: px - hw + d, y: py - hh };
  d -= 2 * hw;
  if (d < 2 * hh) return { x: px + hw, y: py - hh + d };
  d -= 2 * hh;
  if (d < 2 * hw) return { x: px + hw - d, y: py + hh };
  d -= 2 * hw;
  return { x: px - hw, y: py + hh - d };
}

export class Spawner {
  constructor() { this.timer = 0; }

  // 返回本帧应生成的敌人数量（不超过剩余容量）
  update(dt, t, count, max) {
    this.timer += dt;
    const iv = spawnIntervalAt(t);
    let n = 0;
    while (this.timer >= iv) {
      this.timer -= iv;
      n += spawnCountAt(t);
    }
    return Math.max(0, Math.min(n, max - count));
  }
}
