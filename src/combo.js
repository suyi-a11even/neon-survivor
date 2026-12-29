export const COMBO_WINDOW = 2;

export const MILESTONES = new Map([
  [10, '鼠鼠发威！'],
  [25, '势不可挡！'],
  [50, '鼠鼠无双！'],
  [100, '超神啦！！'],
  [200, '鼠王降临！！！'],
  [400, '猫猫都吓哭了！'],
]);

// 连杀计数：窗口内持续击杀累加，返回里程碑文案或 null
export class Combo {
  constructor() {
    this.count = 0;
    this.best = 0;
    this.last = -Infinity;
  }

  add(t) {
    if (t - this.last > COMBO_WINDOW) this.count = 0;
    this.count++;
    this.last = t;
    if (this.count > this.best) this.best = this.count;
    return MILESTONES.get(this.count) || null;
  }

  update(t) {
    if (this.count && t - this.last > COMBO_WINDOW) this.count = 0;
  }

  // 0..1，距离上次击杀越近越大，用于数字弹跳
  pop(t) {
    return Math.max(0, 1 - (t - this.last) * 5);
  }

  reset() {
    this.count = 0;
    this.best = 0;
    this.last = -Infinity;
  }
}
