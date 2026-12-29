export const ENEMY_TYPES = {
  tri: { hp: 8, speed: 120, dmg: 10, r: 10, xp: 1, color: '#ff2bd6', sides: 3 },
  sq: { hp: 30, speed: 60, dmg: 15, r: 14, xp: 3, color: '#7c4dff', sides: 4 },
  hex: { hp: 20, speed: 80, dmg: 12, r: 13, xp: 2, color: '#ff8a00', sides: 6, splitInto: 'tri', splitCount: 2 },
  mini: { hp: 4, speed: 140, dmg: 6, r: 7, xp: 1, color: '#ff6be6', sides: 3 },
  boss: { hp: 400, speed: 70, dmg: 25, r: 40, xp: 20, color: '#ff1744', sides: 8 },
};

export const hpScale = (t) => 1 + t / 120;

export function createEnemy(type, x, y, t) {
  const d = ENEMY_TYPES[type];
  const hp = d.hp * hpScale(t);
  return {
    type, x, y,
    r: d.r,
    hp, maxHp: hp,
    speed: d.speed,
    dmg: d.dmg,
    xp: d.xp,
    color: d.color,
    sides: d.sides,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 2),
    hitFlash: 0,
    lastOrbitHit: -1,
    dead: false,
  };
}

// 六边形死亡时分裂出的小三角
export function splitChildren(e, t, rng) {
  const d = ENEMY_TYPES[e.type];
  if (!d.splitInto) return [];
  const kids = [];
  for (let i = 0; i < d.splitCount; i++) {
    const a = rng() * Math.PI * 2;
    const k = createEnemy(d.splitInto, e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 12, t);
    kids.push(k);
  }
  return kids;
}

export function updateEnemy(e, player, dt) {
  const dx = player.x - e.x, dy = player.y - e.y;
  const l = Math.hypot(dx, dy) || 1;
  e.x += (dx / l) * e.speed * dt;
  e.y += (dy / l) * e.speed * dt;
  e.angle += e.spin * dt;
  if (e.hitFlash > 0) e.hitFlash -= dt;
}

// 轻量分离：避免怪物完全重叠成一团
export function separate(e, neighbours, dt) {
  for (let i = 0; i < neighbours.length; i++) {
    const o = neighbours[i];
    if (o === e || o.type === 'boss') continue;
    const dx = e.x - o.x, dy = e.y - o.y;
    const d2 = dx * dx + dy * dy;
    const min = e.r + o.r;
    if (d2 > 0 && d2 < min * min) {
      const d = Math.sqrt(d2);
      const push = (min - d) * 0.5 * Math.min(1, dt * 20);
      e.x += (dx / d) * push;
      e.y += (dy / d) * push;
    }
  }
}
