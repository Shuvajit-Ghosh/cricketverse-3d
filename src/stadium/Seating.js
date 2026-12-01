import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GROUND as G, ROWS, SECTIONS, CATS, SOLD, rowGeom } from '../data/stadiumConfig.js';

const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const catOf = (s, r) => ([11, 12].includes(s) ? 'pavilion' : r < 4 && [10, 13].includes(s) ? 'vip' : [3, 4].includes(s) && r < 9 ? 'premium' : 'general');
const SHIRTS = [0x1f5fd0, 0x1f5fd0, 0x1f5fd0, 0x2a74e0, 0xf4f1ea, 0xf4f1ea, 0xff9933, 0x1b2a49, 0xf2c230];
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Seating {
  constructor() {
    const rand = rng(7), T = new THREE.Object3D(), seats = (this.seats = []);
    this.group = new THREE.Group(); this.sel = null; this.filter = null; this.cart = new Set(); this.crowdOn = true; this.cur = 0;
    for (let s = 0; s < SECTIONS; s++) for (let r = 0; r < ROWS; r++) {
      if ((s === 11 || s === 12) && r < 9) continue; // Club House stands here
      const { off, y } = rowGeom(r), n = 18 + Math.floor(r * 0.8), cat = catOf(s, r), L = String.fromCharCode(65 + s);
      for (let i = 0; i < n; i++) {
        const a = ((s + 0.04 + (0.92 * (i + 0.5)) / n) / SECTIONS) * Math.PI * 2;
        const x = (G.rx + off + 0.4) * Math.cos(a), z = (G.rz + off + 0.4) * Math.sin(a);
        seats.push({
          id: `${L}-${String(r + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`, section: `${CATS[cat].label} ${L}`, row: r + 1, num: i + 1, cat,
          price: Math.round((CATS[cat].price * (1 + (ROWS - r) * 0.02)) / 50) * 50, sold: rand() < 0.32, pos: new THREE.Vector3(x, y, z), yaw: Math.atan2(-x, -z)
        });
      }
    }
    const geo = mergeGeometries([new THREE.BoxGeometry(0.62, 0.12, 0.55).translate(0, 0.28, 0), new THREE.BoxGeometry(0.62, 0.5, 0.1).translate(0, 0.5, -0.26)]);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), seats.length);
    seats.forEach((p, i) => { T.position.copy(p.pos); T.rotation.set(0, p.yaw, 0); T.updateMatrix(); this.mesh.setMatrixAt(i, T.matrix); });
    const sold = seats.filter((s) => s.sold);
    this.crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.35, 2, 6), new THREE.MeshLambertMaterial(), sold.length);
    this.cb = new Float32Array(sold.length * 3); this.cy = new Float32Array(sold.length);
    const c = new THREE.Color();
    sold.forEach((s, i) => {
      this.cb.set([s.pos.x, s.pos.y + 0.62, s.pos.z], i * 3); this.cy[i] = s.yaw;
      T.position.set(s.pos.x, s.pos.y + 0.62, s.pos.z); T.rotation.set(0, s.yaw, 0); T.updateMatrix();
      this.crowd.setMatrixAt(i, T.matrix); this.crowd.setColorAt(i, c.set(SHIRTS[Math.floor(rand() * SHIRTS.length)]));
    });
    this.heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 5), new THREE.MeshLambertMaterial(), sold.length);
    const SKIN = [0xf1c27d, 0xd9a06b, 0xb07a4f, 0x8d5a3a];
    sold.forEach((s, i) => { T.position.set(s.pos.x, s.pos.y + 1.1, s.pos.z); T.rotation.set(0, s.yaw, 0); T.updateMatrix(); this.heads.setMatrixAt(i, T.matrix); this.heads.setColorAt(i, c.set(SKIN[i % 4])); });
    this.marker = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xe5b84b }));
    this.marker.visible = false; this.T = T;
    this.hover = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.05, 0.75).translate(0, 0.55, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); this.hover.visible = false;
    this.group.add(this.mesh, this.crowd, this.heads, this.marker, this.hover); this.paint();
  }
  paint() {
    const c = new THREE.Color(), dim = new THREE.Color(0x15181d), bi = [], bc = [];
    this.seats.forEach((s, i) => {
      c.set(s.mine ? '#e63946' : s.sold ? SOLD : CATS[s.cat].color);
      if (this.filter && s.cat !== this.filter && !s.mine) c.lerp(dim, 0.8);
      const blink = this.filter && s.cat === this.filter && !s.sold && !this.cart.has(s) && s !== this.sel;
      if (this.cart.has(s)) c.set('#ffd84d'); if (s === this.sel) c.set('#ffffff');
      this.mesh.setColorAt(i, c);
      if (blink) { bi.push(i); bc.push(c.r, c.g, c.b); }
    });
    this.mesh.instanceColor.needsUpdate = true; this.bi = bi; this.bc = bc;   // available seats of the picked category pulse in update()
  }
  pick(raycaster) { const h = raycaster.intersectObject(this.mesh)[0]; return h ? this.seats[h.instanceId] : null; }
  setSelected(s) { this.sel = s; this.marker.visible = !!s; if (s) this.marker.position.set(s.pos.x, s.pos.y + 2.4, s.pos.z); this.paint(); }
  setHover(s) { this.hs = s; this.hover.visible = !!s; if (s) { this.hover.position.copy(s.pos); this.hover.rotation.y = s.yaw; this.hover.material.color.set(s.sold && !s.mine ? '#ff5a4f' : '#ffffff'); } }
  setFilter(cat) { this.filter = cat; this.paint(); }
  setCrowd(on) { this.crowdOn = on; this.crowd.visible = this.heads.visible = on; }
  update(t) {
    if (this.hs) this.hover.material.opacity = 0.35 + 0.3 * Math.sin(t * 8);
    if (this.bi && this.bi.length && (this.bf = (this.bf || 0) + 1) % 2 === 0) {
      const m = REDUCE ? 0.4 : 0.15 + 0.6 * (0.5 + 0.5 * Math.sin(t * 5)), a = this.mesh.instanceColor.array, bi = this.bi, bc = this.bc;
      for (let k = 0; k < bi.length; k++) { const o = bi[k] * 3, q = k * 3; a[o] = bc[q] + (1 - bc[q]) * m; a[o + 1] = bc[q + 1] + (1 - bc[q + 1]) * m; a[o + 2] = bc[q + 2] + (1 - bc[q + 2]) * m; }
      this.mesh.instanceColor.needsUpdate = true;
    }
    if (this.sel) this.marker.position.y = this.sel.pos.y + 2.4 + Math.sin(t * 3) * 0.2;
    if (!this.crowdOn) return;
    const n = this.cy.length, k = Math.min(n, 300), T = this.T;
    for (let j = 0; j < k; j++) {
      const i = (this.cur + j) % n;
      T.position.set(this.cb[i * 3], this.cb[i * 3 + 1] + Math.max(0, Math.sin(t * 2.4 + i * 1.7)) * 0.07, this.cb[i * 3 + 2]);
      T.rotation.set(0, this.cy[i], 0); T.updateMatrix(); this.crowd.setMatrixAt(i, T.matrix); T.position.y += 0.48; T.updateMatrix(); this.heads.setMatrixAt(i, T.matrix);
    }
    this.cur = (this.cur + k) % n; this.crowd.instanceMatrix.needsUpdate = this.heads.instanceMatrix.needsUpdate = true;
  }
}
