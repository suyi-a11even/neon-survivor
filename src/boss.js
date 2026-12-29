import { createEnemy } from './enemies.js';

export const BOSS = { hpPerMinute: 320, fireInterval: 3.2, ringCount: 10, bulletSpeed: 115, gemCount: 20 };

export function createBoss(minute, x, y) {
  const b = createEnemy('boss', x, y, 0);
  b.hp = b.maxHp = BOSS.hpPerMinute * minute;
  b.minute = minute;
  b.fireTimer = BOSS.fireInterval;
  b.spin = 0.6;
  return b;
}

// 每 3 秒环形弹幕；fire(x, y, vx, vy)
export function updateBossAttack(b, dt, fire) {
  b.fireTimer -= dt;
  if (b.fireTimer > 0) return false;
  b.fireTimer = BOSS.fireInterval;
  for (let i = 0; i < BOSS.ringCount; i++) {
    const a = b.angle + (i * Math.PI * 2) / BOSS.ringCount;
    fire(b.x, b.y, Math.cos(a) * BOSS.bulletSpeed, Math.sin(a) * BOSS.bulletSpeed);
  }
  return true;
}
