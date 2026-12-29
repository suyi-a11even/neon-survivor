// 均匀网格空间哈希：按中心点入格，查询时按最大半径扩展
export class SpatialHash {
  constructor(cell = 64) {
    this.cell = cell;
    this.map = new Map();
    this.maxR = 0;
  }

  clear() {
    this.map.clear();
    this.maxR = 0;
  }

  _key(cx, cy) {
    return (cx + 50000) * 100000 + (cy + 50000);
  }

  insert(e) {
    const c = this.cell;
    const k = this._key(Math.floor(e.x / c), Math.floor(e.y / c));
    let bucket = this.map.get(k);
    if (!bucket) { bucket = []; this.map.set(k, bucket); }
    bucket.push(e);
    if (e.r > this.maxR) this.maxR = e.r;
  }

  // 返回与圆 (x,y,r) 相交的所有元素
  query(x, y, r, out = []) {
    const c = this.cell;
    const reach = r + this.maxR;
    const x0 = Math.floor((x - reach) / c), x1 = Math.floor((x + reach) / c);
    const y0 = Math.floor((y - reach) / c), y1 = Math.floor((y + reach) / c);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const bucket = this.map.get(this._key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const e = bucket[i];
          const dx = e.x - x, dy = e.y - y, rr = r + e.r;
          if (dx * dx + dy * dy <= rr * rr) out.push(e);
        }
      }
    }
    return out;
  }
}
