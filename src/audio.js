// Web Audio API 实时合成音效：零音频资源文件，首次手势解锁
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
        this._tone('triangle', 680, 260, 0.055, 0.045);
        break;
      case 'hit':
        if (now - this.lastHit < 45) return;
        this.lastHit = now;
        this._tone('square', 220, 110, 0.04, 0.03);
        break;
      case 'kill':
        if (now - this.lastKill < 55) return;
        this.lastKill = now;
        this._tone('sawtooth', 320, 65, 0.11, 0.065);
        break;
      case 'killBig':
        this._tone('sawtooth', 260, 45, 0.28, 0.11);
        break;
      case 'gem':
        if (now - this.lastGem < 45) return;
        this.lastGem = now;
        this._tone('sine', 880, 1320, 0.06, 0.04);
        break;
      case 'hurt':
        this._tone('sawtooth', 160, 55, 0.22, 0.12);
        break;
      case 'zap':
        this._tone('sawtooth', 1200, 340, 0.1, 0.055);
        break;
      case 'laser':
        this._tone('sawtooth', 520, 140, 0.22, 0.08);
        this._tone('sine', 1040, 280, 0.22, 0.05);
        break;
      case 'levelup':
        this._tone('triangle', 523, 523, 0.12, 0.08, 0);
        this._tone('triangle', 659, 659, 0.12, 0.08, 0.08);
        this._tone('triangle', 784, 1046, 0.22, 0.09, 0.16);
        break;
      case 'boss':
        this._tone('sawtooth', 220, 110, 0.25, 0.1, 0);
        this._tone('sawtooth', 220, 110, 0.25, 0.1, 0.28);
        break;
      case 'win':
        [523, 659, 784, 1046].forEach((f, i) => this._tone('triangle', f, f, 0.22, 0.09, i * 0.1));
        break;
      case 'lose':
        [330, 277, 220, 147].forEach((f, i) => this._tone('sawtooth', f, f * 0.9, 0.2, 0.07, i * 0.12));
        break;
    }
  }
}
