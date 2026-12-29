export const SKILLS = [
  { id: 'multishot', name: '多重瓜子', icon: '🌻', color: '#f59f00', max: 5, desc: '每次多吐 1 颗瓜子' },
  { id: 'rapid', name: '手速拉满', icon: '⚡', color: '#e8a500', max: 5, desc: '吐瓜子冷却 -12%' },
  { id: 'power', name: '奶酪能量', icon: '🧀', color: '#ff922b', max: 5, desc: '全部伤害 +25%' },
  { id: 'pierce', name: '穿甲瓜子', icon: '🎯', color: '#e8590c', max: 3, desc: '瓜子多穿透 1 只猫' },
  { id: 'orbit', name: '旋转饼干', icon: '🍪', color: '#a0522d', max: 5, desc: '多 1 块绕身旋转的饼干' },
  { id: 'chain', name: '冬日静电', icon: '✨', color: '#7950f2', max: 5, desc: '定时放出连锁静电，等级越高跳得越多' },
  { id: 'laser', name: '彩虹冲击', icon: '🌈', color: '#e64980', max: 5, desc: '每 3 秒朝前方发射彩虹光束' },
  { id: 'swift', name: '溜冰鞋', icon: '⛸️', color: '#1c7ed6', max: 3, desc: '移动速度 +10%' },
  { id: 'magnet', name: '灵敏鼻子', icon: '👃', color: '#2f9e44', max: 3, desc: '奶酪拾取范围 +30%' },
  { id: 'regen', name: '热可可', icon: '☕', color: '#c2255c', max: 3, desc: '每秒回复 0.5 生命' },
  { id: 'vital', name: '加厚羽绒', icon: '🧥', color: '#1098ad', max: 3, desc: '生命上限 +20 并回满' },
];

export const HEAL = { id: 'heal', name: '暖暖包', icon: '♨️', color: '#f03e3e', max: Infinity, desc: '回复 30 生命' };

export function skillInfo(id) {
  return id === 'heal' ? HEAL : SKILLS.find((s) => s.id === id);
}

export function rollChoices(owned, rng, n = 3) {
  const avail = SKILLS.filter((s) => (owned[s.id] || 0) < s.max).map((s) => s.id);
  if (avail.length === 0) return ['heal'];
  for (let i = avail.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [avail[i], avail[j]] = [avail[j], avail[i]];
  }
  return avail.slice(0, n);
}

export function applySkill(p, id) {
  switch (id) {
    case 'multishot': p.projectiles += 1; break;
    case 'rapid': p.fireCooldown *= 0.88; break;
    case 'power': p.damage *= 1.25; break;
    case 'pierce': p.pierce += 1; break;
    case 'swift': p.speed *= 1.1; break;
    case 'magnet': p.magnet *= 1.3; break;
    case 'regen': p.regen += 0.5; break;
    case 'vital': p.maxHp += 20; p.hp = p.maxHp; break;
    case 'heal': p.hp = Math.min(p.maxHp, p.hp + 30); return;
    case 'orbit': case 'chain': case 'laser': break;
    default: return;
  }
  p.skills[id] = (p.skills[id] || 0) + 1;
}
