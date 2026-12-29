export const SKILLS = [
  { id: 'ring', name: '环状瓜子炮', icon: '🎇', color: '#ff6b6b', max: 5, kind: 'offense', desc: '多个发射口向四周环状齐射瓜子，等级越高发射口越多' },
  { id: 'multishot', name: '多重瓜子', icon: '🌻', color: '#f59f00', max: 5, kind: 'offense', desc: '每次多吐 1 颗瓜子' },
  { id: 'rapid', name: '手速拉满', icon: '⚡', color: '#e8a500', max: 5, kind: 'offense', desc: '吐瓜子冷却 -12%' },
  { id: 'power', name: '奶酪能量', icon: '🧀', color: '#ff922b', max: 5, kind: 'offense', desc: '全部伤害 +25%' },
  { id: 'pierce', name: '穿甲瓜子', icon: '🎯', color: '#e8590c', max: 3, kind: 'offense', desc: '瓜子多穿透 1 只猫' },
  { id: 'orbit', name: '旋转饼干', icon: '🍪', color: '#a0522d', max: 5, kind: 'offense', desc: '多 1 块绕身旋转的饼干' },
  { id: 'chain', name: '冬日静电', icon: '✨', color: '#7950f2', max: 5, kind: 'offense', desc: '定时放出连锁静电，等级越高跳得越多' },
  { id: 'laser', name: '彩虹冲击', icon: '🌈', color: '#e64980', max: 5, kind: 'offense', desc: '每 2.4 秒朝前方发射彩虹光束' },
  { id: 'shield', name: '福气护盾', icon: '🛡️', color: '#0ca678', max: 5, kind: 'support', desc: '立即补充 45 点护盾并回复 40% 生命' },
  { id: 'swift', name: '溜冰鞋', icon: '⛸️', color: '#1c7ed6', max: 3, kind: 'support', desc: '移动速度 +10%' },
  { id: 'magnet', name: '灵敏鼻子', icon: '👃', color: '#2f9e44', max: 3, kind: 'support', desc: '奶酪拾取范围 +30%' },
  { id: 'regen', name: '热可可', icon: '☕', color: '#c2255c', max: 3, kind: 'support', desc: '每秒回复 0.5 生命' },
  { id: 'vital', name: '加厚羽绒', icon: '🧥', color: '#1098ad', max: 3, kind: 'support', desc: '生命上限 +20 并回满' },
];

export const HEAL = { id: 'heal', name: '暖暖包', icon: '♨️', color: '#f03e3e', max: Infinity, kind: 'support', desc: '回复 30 生命' };

export function skillInfo(id) {
  return id === 'heal' ? HEAL : SKILLS.find((s) => s.id === id);
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 升级三选一：保底至少出现 2 个进攻技能（若可选进攻技能足够），避免清不动怪
export function rollChoices(owned, rng, n = 3) {
  const avail = SKILLS.filter((s) => (owned[s.id] || 0) < s.max);
  if (avail.length === 0) return ['heal'];
  if (avail.length <= n) return shuffle(avail.map((s) => s.id), rng);

  const offense = shuffle(avail.filter((s) => s.kind === 'offense').map((s) => s.id), rng);
  const support = shuffle(avail.filter((s) => s.kind !== 'offense').map((s) => s.id), rng);

  const guaranteed = Math.min(2, offense.length, n);
  const picked = offense.slice(0, guaranteed);
  const rest = shuffle([...offense.slice(guaranteed), ...support], rng);
  picked.push(...rest.slice(0, n - picked.length));
  return shuffle(picked, rng);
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
    case 'shield':
      p.maxShield += 35;
      p.shield = Math.min(p.maxShield, p.shield + 45);
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.4));
      break;
    case 'heal': p.hp = Math.min(p.maxHp, p.hp + 30); p.shield = Math.min(p.maxShield, p.shield + 20); return;
    case 'ring': case 'orbit': case 'chain': case 'laser': break;
    default: return;
  }
  p.skills[id] = (p.skills[id] || 0) + 1;
}
