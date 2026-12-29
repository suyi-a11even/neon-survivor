// 简单对象池：避免频繁创建对象导致 GC 卡顿
export class Pool {
  constructor(factory, max = Infinity) {
    this.factory = factory;
    this.max = max;
    this.free = [];
    this.active = [];
  }

  get() {
    if (this.active.length >= this.max) return null;
    const o = this.free.pop() || this.factory();
    this.active.push(o);
    return o;
  }

  release(o) {
    const i = this.active.indexOf(o);
    if (i < 0) return;
    this.active[i] = this.active[this.active.length - 1];
    this.active.pop();
    this.free.push(o);
  }

  releaseWhere(pred) {
    const a = this.active;
    for (let i = a.length - 1; i >= 0; i--) {
      const o = a[i];
      if (pred(o)) {
        a[i] = a[a.length - 1];
        a.pop();
        this.free.push(o);
      }
    }
  }

  clear() {
    while (this.active.length) this.free.push(this.active.pop());
  }
}
