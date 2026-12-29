export const xpToNext = (level) => Math.floor(4 * level ** 1.25);

const PULL_SPEED = 560;

export function newGem() {
  return { x: 0, y: 0, r: 4, value: 1, pulled: false, t: 0 };
}

// 掉落经验晶体；池满时把经验并入已有晶体，经验不丢失
export function dropGem(pool, x, y, value) {
  const g = pool.get();
  if (!g) {
    const a = pool.active;
    if (a.length) a[(Math.random() * a.length) | 0].value += value;
    return null;
  }
  g.x = x; g.y = y;
  g.value = value;
  g.r = value >= 3 ? 6 : 4;
  g.pulled = false;
  g.t = Math.random() * 6;
  return g;
}

// 返回本帧获得的经验
export function updateGems(pool, player, dt) {
  let gained = 0;
  const m2 = player.magnet * player.magnet;
  pool.releaseWhere((g) => {
    g.t += dt;
    const dx = player.x - g.x, dy = player.y - g.y;
    const d2 = dx * dx + dy * dy;
    const pr = player.r + g.r;
    if (d2 <= pr * pr) { gained += g.value; return true; }
    if (g.pulled || d2 <= m2) {
      g.pulled = true;
      const d = Math.sqrt(d2);
      const stepLen = PULL_SPEED * dt;
      if (stepLen >= d - pr) { gained += g.value; return true; }
      g.x += (dx / d) * stepLen;
      g.y += (dy / d) * stepLen;
    }
    return false;
  });
  return gained;
}
