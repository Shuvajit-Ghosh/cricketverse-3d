import * as THREE from 'three';
import gsap from 'gsap';
import { VIEWS } from '../data/stadiumConfig.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V = (a) => new THREE.Vector3(...a);

// Orbit (overview) + first-person (seat) camera with GSAP fly-to transitions.
export class CameraController {
  constructor(camera, dom, onTap) {
    this.cam = camera; this.mode = 'orbit'; this.look = new THREE.Vector3(); this.sph = new THREE.Spherical(190, 1, 0); this.goal = this.sph.clone(); this.goalLook = this.look.clone();
    this.yaw = 0; this.pitch = 0; this.fov = 50; this.ptrs = new Map(); this.moved = 0;
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    dom.addEventListener('pointerdown', (e) => { dom.setPointerCapture(e.pointerId); this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.ptrs.size === 1) this.moved = 0; });
    dom.addEventListener('pointermove', (e) => {
      const p = this.ptrs.get(e.pointerId); if (!p || this.mode === 'fly') return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y); p.x = e.clientX; p.y = e.clientY; this.zoom(d0 / Math.hypot(a.x - b.x, a.y - b.y)); this.moved = 99; return; }
      p.x = e.clientX; p.y = e.clientY; this.moved += Math.abs(dx) + Math.abs(dy); this.rotate(dx, dy);
    });
    const up = (e) => { const had = this.ptrs.delete(e.pointerId); if (had && e.type === 'pointerup' && this.ptrs.size === 0 && this.moved < 6 && this.mode !== 'fly') onTap(e.clientX, e.clientY); };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
    dom.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(1 + clamp(e.deltaY, -100, 100) * 0.001); }, { passive: false });
    this.flyTo(V(VIEWS.overview.p), V(VIEWS.overview.t), 'orbit', 0);
  }
  rotate(dx, dy) {
    if (this.mode === 'orbit') { this.goal.theta -= dx * 0.005; this.goal.phi = clamp(this.goal.phi - dy * 0.005, 0.1, 1.5); }
    else if (this.mode === 'fp') { this.yaw += dx * 0.004; this.pitch = clamp(this.pitch + dy * 0.004, -1, 1); }
  }
  zoom(f) {
    if (this.mode === 'orbit') this.goal.radius = clamp(this.goal.radius * f, 6, 450);
    else if (this.mode === 'fp') { this.fov = clamp(this.fov * f, 30, 85); this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); }
  }
  flyTo(pos, target, mode, dur = 1.8, fov = 50) {
    const c = this.cam, o = { x: c.position.x, y: c.position.y, z: c.position.z, tx: this.look.x, ty: this.look.y, tz: this.look.z, fov: c.fov };
    this.mode = 'fly'; gsap.killTweensOf(o);
    gsap.to(o, {
      x: pos.x, y: pos.y, z: pos.z, tx: target.x, ty: target.y, tz: target.z, fov, duration: this.reduce ? 0.01 : dur, ease: 'power2.inOut',
      onUpdate: () => { c.position.set(o.x, o.y, o.z); this.look.set(o.tx, o.ty, o.tz); c.fov = o.fov; c.updateProjectionMatrix(); c.lookAt(this.look); },
      onComplete: () => this.settle(mode, fov)
    });
  }
  settle(mode, fov) {
    this.mode = mode; this.fov = fov;
    if (mode === 'orbit') { this.sph.setFromVector3(this.cam.position.clone().sub(this.look)); this.goal.copy(this.sph); this.goalLook.copy(this.look); }
    else { const d = this.look.clone().sub(this.cam.position).normalize(); this.yaw = Math.atan2(d.x, d.z); this.pitch = Math.asin(d.y); }
  }
  focus(p) { const d = new THREE.Vector3(-p.x, 0, -p.z).normalize(); this.flyTo(p.clone().addScaledVector(d, 24).add(new THREE.Vector3(0, 11, 0)), p.clone(), 'orbit', 1.5); }
  view(name) { const v = VIEWS[name]; this.flyTo(V(v.p), V(v.t), 'orbit'); }
  enterSeat(seat) { this.flyTo(seat.pos.clone().add(new THREE.Vector3(0, 1.15, 0)), new THREE.Vector3(0, 1.2, 0), 'fp', 2.2, 70); }
  update(dt) {
    const c = this.cam;
    if (this.mode === 'orbit') {
      const k = 1 - Math.exp(-dt * 9), s = this.sph, g = this.goal;
      s.radius += (g.radius - s.radius) * k; s.theta += (g.theta - s.theta) * k; s.phi += (g.phi - s.phi) * k; this.look.lerp(this.goalLook, k);
      c.position.setFromSpherical(s).add(this.look); c.lookAt(this.look);
    } else if (this.mode === 'fp') {
      const cp = Math.cos(this.pitch); c.lookAt(c.position.x + Math.sin(this.yaw) * cp, c.position.y + Math.sin(this.pitch), c.position.z + Math.cos(this.yaw) * cp);
    }
  }
}
