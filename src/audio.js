// Web Audio API 实时合成音效：零音频资源文件，首次手势解锁（萌系轻快音色）
export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastShoot = -Infinity;
    this.lastHit = -Infinity;
    this.lastKill = -Infinity;
    this.lastGem = -Infinity;
  }

  unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch { /* 静默 */ }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  _tone(type, f0, f1, dur, vol = 0.08, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t0);
      if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.01);
    } catch { /* 静默 */ }
  }

  play(type) {
    if (!this.enabled || !this.ctx) return;
    const now = performance.now();
    switch (type) {
      case 'shoot':
        if (now - this.lastShoot < 60) return;
        this.lastShoot = now;
        this._tone('sine', 780, 420, 0.045, 0.045);
        break;
      case 'hit':
        if (now - this.lastHit < 45) return;
        this.lastHit = now;
        this._tone('triangle', 360, 200, 0.04, 0.035);
        break;
      case 'kill':
        if (now - this.lastKill < 55) return;
        this.lastKill = now;
        this._tone('sine', 520, 920, 0.085, 0.065);
        break;
      case 'killBig':
        this._tone('triangle', 420, 980, 0.26, 0.11);
        break;
      case 'gem':
        if (now - this.lastGem < 45) return;
        this.lastGem = now;
        this._tone('sine', 988, 1480, 0.065, 0.045);
        break;
      case 'hurt':
        this._tone('sawtooth', 240, 110, 0.18, 0.09);
        break;
      case 'dead':
        [392, 330, 262].forEach((f, i) => this._tone('triangle', f, f * 0.92, 0.16, 0.08, i * 0.1));
        break;
      case 'revive':
      case 'reward':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone('sine', f, f, 0.14, 0.085, i * 0.065));
        break;
      case 'combo':
        this._tone('triangle', 660, 990, 0.12, 0.07, 0);
        this._tone('triangle', 990, 1320, 0.16, 0.08, 0.07);
        break;
      case 'zap':
        this._tone('triangle', 1300, 480, 0.09, 0.055);
        break;
      case 'ring':
        this._tone('sine', 860, 1280, 0.09, 0.055);
        this._tone('triangle', 520, 780, 0.08, 0.04, 0.03);
        break;
      case 'laser':
        this._tone('sine', 640, 1280, 0.2, 0.075);
        this._tone('triangle', 320, 640, 0.2, 0.055);
        break;
      case 'levelup':
        this._tone('sine', 587, 587, 0.11, 0.08, 0);
        this._tone('sine', 740, 740, 0.11, 0.08, 0.075);
        this._tone('sine', 880, 1175, 0.2, 0.09, 0.15);
        break;
      case 'boss':
        this._tone('sawtooth', 260, 150, 0.22, 0.085, 0);
        this._tone('sawtooth', 260, 150, 0.22, 0.085, 0.26);
        break;
      case 'win':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone('triangle', f, f, 0.22, 0.09, i * 0.09));
        break;
      case 'lose':
        [330, 294, 247, 196].forEach((f, i) => this._tone('triangle', f, f * 0.92, 0.2, 0.07, i * 0.11));
        break;
    }
  }
}
