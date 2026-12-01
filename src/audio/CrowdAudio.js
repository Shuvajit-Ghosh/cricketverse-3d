// Procedural stadium crowd (Web Audio, no files): a soft, slowly breathing murmur with gentle cheer swells on boundaries and wickets.
export class CrowdAudio {
  constructor() { this.on = true; this.ctx = null; this.boost = 1; }
  start() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (this.ctx) { if (this.on && this.ctx.state !== 'running') this.ctx.resume(); return; }
    const ctx = (this.ctx = new AC()), len = ctx.sampleRate * 6, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), fade = Math.floor(ctx.sampleRate * 0.5);
    let last = 0, peak = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last; peak = Math.max(peak, Math.abs(last)); }   // brown noise: naturally smooth and rumbly
    for (let i = 0; i < len; i++) d[i] *= 0.8 / (peak || 1);
    for (let i = 0; i < fade; i++) { const w = i / fade; d[i] = d[i] * w + d[len - fade + i] * (1 - w); }   // seamless loop
    const src = (rate) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * 5); return s; };
    const filt = (type, f) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = 0.5; return b; };
    const lfo = (rate, depth, target) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(target); o.start(); };
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
    // low wash + softer mid murmur, each swelling at its own slow rate
    const wash = ctx.createGain(); wash.gain.value = 0.5; lfo(0.11, 0.12, wash.gain);
    const lp = filt('lowpass', 700); lfo(0.07, 120, lp.frequency); src(1).connect(filt('highpass', 90)).connect(lp).connect(wash).connect(this.master);
    const mid = ctx.createGain(); mid.gain.value = 0.22; lfo(0.17, 0.08, mid.gain); src(1.3).connect(filt('bandpass', 520)).connect(mid).connect(this.master);
    this.cheerG = ctx.createGain(); this.cheerG.gain.value = 0; src(1.15).connect(filt('highpass', 250)).connect(filt('lowpass', 1500)).connect(this.cheerG).connect(this.master);
    this.level(); if (ctx.state !== 'running') ctx.resume();
  }
  cheer(k) {   // slow attack, long soft release
    if (!this.ctx || !this.on) return; const g = this.cheerG.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(k * 0.45, t, 0.5); g.setTargetAtTime(0, t + 1.6, 1.2);
  }
  level() { if (!this.ctx) return; const g = this.master.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(this.on ? 0.3 * Math.min(this.boost, 1.3) : 0, t, 0.6); }
  setOn(v) { this.on = v; if (v) this.start(); this.level(); }
  setBoost(b) { this.boost = b; this.level(); }
  suspend(hidden) { if (!this.ctx) return; if (hidden) this.ctx.suspend(); else if (this.on) this.ctx.resume(); }
}
