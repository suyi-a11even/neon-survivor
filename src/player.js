export function createPlayer() {
  return {
    x: 0, y: 0, r: 12,
    hp: 100, maxHp: 100,
    shield: 0, maxShield: 40,
    speed: 200,
    invuln: 0,
    fireCooldown: 0.38, fireTimer: 0,
    projectiles: 1,
    damage: 12,
    pierce: 0,
    magnet: 105,
    regen: 0,
    skills: {},
    facing: { x: 0, y: -1 },
    alive: true,
  };
}

export function updatePlayer(p, v, dt) {
  p.x += v.x * p.speed * dt;
  p.y += v.y * p.speed * dt;
  if (v.x || v.y) {
    const l = Math.hypot(v.x, v.y);
    p.facing = { x: v.x / l, y: v.y / l };
  }
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
  if (p.regen > 0 && p.alive) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
}

// 返回是否真的受到了伤害（优先消耗护盾，无敌时间 0.75s 防止被连撞秒杀）
export function damagePlayer(p, amount) {
  if (p.invuln > 0 || !p.alive) return false;
  let rem = amount;
  if (p.shield > 0) {
    const absorbed = Math.min(p.shield, rem);
    p.shield -= absorbed;
    rem -= absorbed;
  }
  if (rem > 0) p.hp = Math.max(0, p.hp - rem);
  p.invuln = 0.75;
  if (p.hp <= 0) p.alive = false;
  return true;
}
