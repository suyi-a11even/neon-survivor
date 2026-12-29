export const SKILLS = [
  { id: 'multishot', name: '多重弹', icon: '✦', color: '#fffb00', max: 5, desc: '每次多发射 1 颗子弹' },
  { id: 'rapid', name: '急速', icon: '⚡', color: '#00f0ff', max: 5, desc: '射击冷却 -12%' },
  { id: 'power', name: '强化', icon: '✸', color: '#ff2b6a', max: 5, desc: '全部伤害 +25%' },
  { id: 'pierce', name: '穿透', icon: '➶', color: '#ffd740', max: 3, desc: '子弹多穿透 1 个敌人' },
  { id: 'orbit', name: '环绕光刃', icon: '◎', color: '#18ffff', max: 5, desc: '多 1 把绕身旋转的光刃' },
  { id: 'chain', name: '闪电链', icon: 'ϟ', color: '#b388ff', max: 5, desc: '定时释放连锁闪电，等级越高跳得越多' },
  { id: 'laser', name: '激光', icon: '☄', color: '#ff2bd6', max: 5, desc: '每 3 秒朝前进方向发射贯穿激光' },
  { id: 'swift', name: '疾行', icon: '»', color: '#69f0ae', max: 3, desc: '移动速度 +10%' },
  { id: 'magnet', name: '磁吸', icon: '◉', color: '#39ff14', max: 3, desc: '经验拾取范围 +30%' },
  { id: 'regen', name: '再生', icon: '✚', color: '#ff80ab', max: 3, desc: '每秒回复 0.5 生命' },
  { id: 'vital', name: '护盾', icon: '⬢', color: '#40c4ff', max: 3, desc: '生命上限 +20 并回满' },
];

export const HEAL = { id: 'heal', name: '能量补给', icon: '♥', color: '#ff2b6a', max: Infinity, desc: '回复 30 生命' };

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
