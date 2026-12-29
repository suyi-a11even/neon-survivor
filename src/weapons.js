import { segDist2 } from './math.js';
import { fireRing } from './bullets.js';

export const ORBIT = { radius: 78, speed: 3.4, dmg: 12, hitGap: 0.25, bladeR: 11 };
export const CHAIN = { interval: 1.35, range: 165, firstRange: 240, dmg: 16 };
export const LASER = { interval: 2.4, length: 600, width: 18, dmg: 28, life: 0.28 };
export const RING = { baseInterval: 1.85, stepInterval: 0.2, minInterval: 0.85, dmg: 11, radius: 24 };

export const ringCount = (lvl) => (lvl > 0 ? 2 + lvl * 2 : 0);
export const ringInterval = (lvl) => Math.max(RING.minInterval, +(RING.baseInterval - lvl * RING.stepInterval).toFixed(2));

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
  return {
    orbitAngle: 0, chainTimer: 0.4, laserTimer: 0.8,
    ringTimer: 0.25, ringAngle: 0, ringFlash: 0,
    blades: [], ringPorts: [], bolts: [], beams: [],
  };
}

// hit(e, dmg) 由 game.js 提供；所有特殊武器伤害随「奶酪能量」等比例提升
export function updateWeapons(g, dt, hit) {
  const p = g.player, w = g.weapons, s = p.skills;
  const mult = p.damage / 12;
  const scratch = [];

  // 环状多发射口齐射
  const rLvl = s.ring || 0;
  w.ringPorts.length = 0;
  if (w.ringFlash > 0) w.ringFlash = Math.max(0, w.ringFlash - dt);
  if (rLvl > 0) {
    const count = ringCount(rLvl);
    w.ringAngle += 1.4 * dt;
    for (let i = 0; i < count; i++) {
      const a = w.ringAngle + (i * Math.PI * 2) / count;
      w.ringPorts.push({
        x: p.x + Math.cos(a) * RING.radius,
        y: p.y + Math.sin(a) * RING.radius,
        a,
      });
    }
    w.ringTimer -= dt;
    if (w.ringTimer <= 0) {
      w.ringTimer = ringInterval(rLvl);
      w.ringFlash = 0.16;
      fireRing(p, count, w.ringAngle, RING.dmg * mult, g.bullets, RING.radius);
      g.events.push({ type: 'ring', x: p.x, y: p.y });
    }
  }

  // 旋转饼干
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

  // 冬日静电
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

  // 彩虹冲击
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
