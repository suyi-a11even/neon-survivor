export const BULLET_SPEED = 500;
export const BULLET_LIFE = 1.2;
export const SPREAD = (10 * Math.PI) / 180;

export function newBullet() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: 4, dmg: 0, pierce: 0, life: 0, ring: false, hits: new Set() };
}

export function newEnemyBullet() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: 6, dmg: 10, life: 0 };
}

export function findNearest(x, y, enemies, maxR = Infinity) {
  let best = null, bd = maxR * maxR;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y;
    const d = dx * dx + dy * dy;
    if (d <= bd) { bd = d; best = e; }
  }
  return best;
}

// 朝目标发射扇形弹幕，返回发射数量
export function fireVolley(player, target, pool) {
  const base = Math.atan2(target.y - player.y, target.x - player.x);
  const n = player.projectiles;
  let fired = 0;
  for (let i = 0; i < n; i++) {
    const b = pool.get();
    if (!b) break;
    const a = base + (i - (n - 1) / 2) * SPREAD;
    b.x = player.x; b.y = player.y;
    b.vx = Math.cos(a) * BULLET_SPEED;
    b.vy = Math.sin(a) * BULLET_SPEED;
    b.dmg = player.damage;
    b.pierce = player.pierce;
    b.life = BULLET_LIFE;
    b.ring = false;
    b.hits.clear();
    fired++;
  }
  return fired;
}

// 环状多发射口齐射：向四周均匀发射 count 颗带穿透的金色瓜子
export function fireRing(player, count, angleOffset, dmg, pool, radius = 22) {
  let fired = 0;
  for (let i = 0; i < count; i++) {
    const b = pool.get();
    if (!b) break;
    const a = angleOffset + (i * Math.PI * 2) / count;
    const ca = Math.cos(a), sa = Math.sin(a);
    b.x = player.x + ca * radius;
    b.y = player.y + sa * radius;
    b.vx = ca * (BULLET_SPEED * 0.9);
    b.vy = sa * (BULLET_SPEED * 0.9);
    b.dmg = dmg;
    b.pierce = 1 + player.pierce;
    b.life = BULLET_LIFE * 0.9;
    b.ring = true;
    b.hits.clear();
    fired++;
  }
  return fired;
}

// 移动子弹并与敌人碰撞；hit(e, dmg) 由调用者处理伤害
export function updateBullets(pool, dt, hash, hit) {
  const scratch = [];
  pool.releaseWhere((b) => {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0) return true;
    scratch.length = 0;
    hash.query(b.x, b.y, b.r, scratch);
    for (let i = 0; i < scratch.length; i++) {
      const e = scratch[i];
      if (e.dead || b.hits.has(e)) continue;
      b.hits.add(e);
      hit(e, b.dmg, b);
      if (b.pierce <= 0) return true;
      b.pierce--;
    }
    return false;
  });
}
