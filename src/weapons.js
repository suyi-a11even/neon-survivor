import { segDist2 } from './math.js';

export const ORBIT = { radius: 70, speed: 3, dmg: 8, hitGap: 0.3, bladeR: 9 };
export const CHAIN = { interval: 1.5, range: 150, firstRange: 220, dmg: 12 };
export const LASER = { interval: 3, length: 600, width: 16, dmg: 25, life: 0.25 };

// 从 origin 开始，每次跳到距上一目标最近且未命中的敌人
export function chainTargets(origin, enemies, count, range = 150, firstRange = range) {
  const out = [];
  const used = new Set();
  let cur = origin;
  for (let k = 0; k < count; k++) {
    const r = k === 0 ? firstRange : range;
    let best = null, bd = r * r;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.dead || used.has(e)) continue;
      const dx = e.x - cur.x, dy = e.y - cur.y;
      const d = dx * dx + dy * dy;
      if (d <= bd) { bd = d; best = e; }
    }
    if (!best) break;
    out.push(best);
    used.add(best);
    cur = best;
  }
  return out;
}

export function createWeaponState() {
  return { orbitAngle: 0, chainTimer: 0.5, laserTimer: 1, blades: [], bolts: [], beams: [] };
}

// hit(e, dmg) 由 game.js 提供；所有特殊武器伤害随「强化」等比例提升
export function updateWeapons(g, dt, hit) {
  const p = g.player, w = g.weapons, s = p.skills;
  const mult = p.damage / 10;
  const scratch = [];

  // 环绕光刃
  const n = s.orbit || 0;
  w.orbitAngle += ORBIT.speed * dt;
  w.blades.length = 0;
  for (let i = 0; i < n; i++) {
    const a = w.orbitAngle + (i * Math.PI * 2) / n;
    const bx = p.x + Math.cos(a) * ORBIT.radius;
    const by = p.y + Math.sin(a) * ORBIT.radius;
    w.blades.push({ x: bx, y: by, a });
    scratch.length = 0;
    g.hash.query(bx, by, ORBIT.bladeR, scratch);
    for (const e of scratch) {
      if (e.dead || g.time - e.lastOrbitHit < ORBIT.hitGap) continue;
      e.lastOrbitHit = g.time;
      hit(e, ORBIT.dmg * mult);
    }
  }

  // 闪电链
  const c = s.chain || 0;
  if (c > 0) {
    w.chainTimer -= dt;
    if (w.chainTimer <= 0) {
      const ts = chainTargets(p, g.enemies, 2 + c, CHAIN.range, CHAIN.firstRange);
      if (ts.length) {
        w.chainTimer = CHAIN.interval;
        const pts = [{ x: p.x, y: p.y }, ...ts.map((e) => ({ x: e.x, y: e.y }))];
        w.bolts.push({ pts, life: 0.18, max: 0.18 });
        for (const e of ts) hit(e, CHAIN.dmg * c * mult);
        g.events.push({ type: 'zap' });
      } else {
        w.chainTimer = 0.2;
      }
    }
  }

  // 激光
  const L = s.laser || 0;
  if (L > 0) {
    w.laserTimer -= dt;
    if (w.laserTimer <= 0) {
      w.laserTimer = LASER.interval;
      const f = p.facing;
      const ax = p.x, ay = p.y;
      const bx = ax + f.x * LASER.length, by = ay + f.y * LASER.length;
      const half = LASER.width / 2;
      for (const e of g.enemies) {
        if (e.dead) continue;
        const rr = half + e.r;
        if (segDist2(e.x, e.y, ax, ay, bx, by) <= rr * rr) hit(e, LASER.dmg * L * mult);
      }
      w.beams.push({ ax, ay, bx, by, life: LASER.life, max: LASER.life });
      g.events.push({ type: 'laser' });
    }
  }

  for (const b of w.bolts) b.life -= dt;
  for (const b of w.beams) b.life -= dt;
  if (w.bolts.length) w.bolts = w.bolts.filter((b) => b.life > 0);
  if (w.beams.length) w.beams = w.beams.filter((b) => b.life > 0);
}
