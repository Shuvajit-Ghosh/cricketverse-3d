import * as THREE from 'three';
import gsap from 'gsap';
const C = (h) => new THREE.Color(h), SPOT = 4200;
export const MODES = {
  day: { bg: C(0x8ec5ee), fog: C(0xa9d3f0), sun: C(0xfff3dc), sunI: 2.6, sunPos: [80, 140, 50], hemiSky: C(0xbfe0ff), hemiGnd: C(0x4a6a3a), hemiI: 1.1, spot: 0, glow: 0.1, skyTop: C(0x2f7fd6), skyBot: C(0xbfe0f7), cloud: C(0xffffff), star: 0 },
  sunset: { bg: C(0xf08a5d), fog: C(0xf3a77d), sun: C(0xffa25a), sunI: 1.9, sunPos: [150, 38, -20], hemiSky: C(0xffc89a), hemiGnd: C(0x6a4a3a), hemiI: 0.75, spot: 0.35, glow: 0.6, skyTop: C(0x3a4a8f), skyBot: C(0xff9d6b), cloud: C(0xffc7a0), star: 0 },
  night: { bg: C(0x050a18), fog: C(0x07102a), sun: C(0x8aa4ff), sunI: 0.12, sunPos: [-60, 120, 40], hemiSky: C(0x31508f), hemiGnd: C(0x0a1020), hemiI: 0.55, spot: 1, glow: 1, skyTop: C(0x02040c), skyBot: C(0x0b1a3a), cloud: C(0x1a2540), star: 1 },
};
const clone = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.isColor ? v.clone() : Array.isArray(v) ? [...v] : v]));
const mix = (a, b, t, o) => { for (const k in b) { const v = b[k]; if (v.isColor) o[k].lerpColors(a[k], v, t); else if (Array.isArray(v)) o[k] = v.map((x, i) => a[k][i] + (x - a[k][i]) * t); else o[k] = a[k] + (v - a[k]) * t; } };

export class Lighting {
  constructor(scene, st, env) {
    this.scene = scene; this.st = st; this.env = env; this.p = { t: 0 };
    scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0, 260, 2400);
    this.sun = new THREE.DirectionalLight(); const s = this.sun.shadow;
    s.camera.left = s.camera.bottom = -135; s.camera.right = s.camera.top = 135; s.camera.near = 20; s.camera.far = 500; s.bias = -0.0004; s.normalBias = 0.5;
    this.hemi = new THREE.HemisphereLight(); scene.add(this.sun, this.hemi);
    this.cur = clone(MODES.day); this.apply();
  }
  apply() {
    const c = this.cur, sc = this.scene;
    sc.background.copy(c.bg); sc.fog.color.copy(c.fog);
    this.sun.color.copy(c.sun); this.sun.intensity = c.sunI; this.sun.position.set(...c.sunPos);
    this.hemi.color.copy(c.hemiSky); this.hemi.groundColor.copy(c.hemiGnd); this.hemi.intensity = c.hemiI;
    for (const s of this.st.spots) s.intensity = c.spot * SPOT;
    for (const m of this.st.glow) m.emissiveIntensity = c.glow * m.userData.base;
    this.env?.apply(c);
  }
  set(name, anim = true) {
    const to = MODES[name], from = clone(this.cur);
    gsap.killTweensOf(this.p); this.p.t = 0;
    gsap.to(this.p, { t: 1, duration: anim ? 1.6 : 0.01, ease: 'power1.inOut', onUpdate: () => { mix(from, to, this.p.t, this.cur); this.apply(); } });
  }
  setShadows(size) {
    this.sun.castShadow = size > 0; if (size) this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
  }
}
