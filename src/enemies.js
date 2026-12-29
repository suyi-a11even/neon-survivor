// tri=小橘猫(快) sq=奶牛胖猫(厚) hex=三花猫(分裂) boss=猫老大
export const ENEMY_TYPES = {
  tri: { hp: 8, speed: 92, dmg: 8, r: 10, xp: 1, color: '#ff9f43', name: '小橘猫' },
  sq: { hp: 22, speed: 50, dmg: 12, r: 14, xp: 3, color: '#868e96', name: '奶牛胖猫' },
  hex: { hp: 16, speed: 68, dmg: 10, r: 13, xp: 2, color: '#f08c00', name: '三花猫', splitInto: 'tri', splitCount: 2 },
  boss: { hp: 400, speed: 58, dmg: 20, r: 40, xp: 20, color: '#ff922b', name: '猫老大' },
};

export const hpScale = (t) => 1 + t / 180;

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
    name: d.name,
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

// 较宽的视觉分离：贴图不扎堆重叠，告别密集恐惧症
export function separate(e, neighbours, dt) {
  for (let i = 0; i < neighbours.length; i++) {
    const o = neighbours[i];
    if (o === e || o.type === 'boss') continue;
    const dx = e.x - o.x, dy = e.y - o.y;
    const d2 = dx * dx + dy * dy;
    const min = (e.r + o.r) * 1.45;
    if (d2 > 0 && d2 < min * min) {
      const d = Math.sqrt(d2);
      const push = (min - d) * 0.65 * Math.min(1, dt * 26);
      e.x += (dx / d) * push;
      e.y += (dy / d) * push;
    }
  }
}
