import * as THREE from 'three';
import { GROUND as G } from '../data/stadiumConfig.js';
const OUTCOMES = [0, 0, 1, 1, 1, 2, 4, 4, 6, 'W'];

// One delivery every 6 s: run-up, delivery with a bounce, shot (or keeper collect), walk back.
export class MatchAnimation {
  constructor(stadium, onBall) { this.s = stadium; this.onBall = onBall; this.t = 0; this.on = true; this.T = new THREE.Vector3(); this.next(); }
  next() {
    this.runs = OUTCOMES[Math.floor(Math.random() * OUTCOMES.length)];
    if (this.runs === 0 || this.runs === 'W') this.T.set(13, 0.15, 0.3);
    else { const a = Math.random() * Math.PI * 2; this.T.set(0.96 * G.rx * Math.cos(a), 0.15, 0.96 * G.rz * Math.sin(a)); }
  }
  setEnabled(v) { this.on = v; this.s.ball.visible = v; if (!v) this.s.bowler.position.set(-19, 0, 1.35); }
  update(dt) {
    this.k = (this.k || 0) + dt; this.s.fielders.forEach((f, i) => { f.rotation.z = Math.sin(this.k * 1.5 + i) * 0.03; });
    if (!this.on) return;
    this.t += dt; if (this.t >= 6) { this.t = 0; this.onBall(this.runs); this.next(); }
    const t = this.t, b = this.s.bowler, ball = this.s.ball, T = this.T; ball.visible = t < 3.8;
    this.s.wood.rotation.x = typeof this.runs === 'number' && this.runs > 0 && t > 2.15 && t < 2.7 ? 0.3 - Math.sin(((t - 2.15) / 0.55) * Math.PI) * 2.2 : 0.3;
    if (t < 1.6) { const u = t / 1.6; b.position.set(-19 + u * 8.5, Math.abs(Math.sin(t * 9)) * 0.08, 1.35); ball.position.set(b.position.x + 0.3, 1.5, 1.1); }
    else if (t < 2.3) { const u = (t - 1.6) / 0.7; ball.position.set(-10.2 + u * 19.4, 0.1 + 2.1 * (1 - u * 0.6) * Math.abs(Math.cos(u * Math.PI * 0.8)), 1.1 - 0.8 * u); }
    else if (t < 3.8) {
      const u = (t - 2.3) / 1.5, h = this.runs === 6 ? 10 : this.runs === 4 ? 0.3 : 1.5;
      ball.position.set(9.2 + (T.x - 9.2) * u, 0.1 + 0.7 * (1 - u) + Math.sin(u * Math.PI) * h, 0.3 + (T.z - 0.3) * u);
    } else b.position.set(-10.5 - ((t - 3.8) / 2.2) * 8.5, 0, 1.35);
  }
}
