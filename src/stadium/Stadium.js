import * as THREE from 'three';
import { GROUND as G, ROWS, rowGeom, MATCH, SUPPORT } from '../data/stadiumConfig.js';

const L = (c) => new THREE.MeshLambertMaterial({ color: c }), mats = {}, M = (c) => mats[c] || (mats[c] = L(c)), DS = THREE.DoubleSide;
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.ctx = x; return t; };

// Elliptical strip: profile = [[offsetFromRope, height], ...] swept around the ground. uS = texture repeats (negative mirrors).
function ring(profile, seg = 96, a0 = 0, a1 = Math.PI * 2, uS = 1) {
  const pos = [], uv = [], idx = [], m = profile.length;
  for (let i = 0; i <= seg; i++) { const a = a0 + ((a1 - a0) * i) / seg; profile.forEach(([o, y], j) => { pos.push((G.rx + o) * Math.cos(a), y, (G.rz + o) * Math.sin(a)); uv.push((i / seg) * uS, j / (m - 1)); }); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < m - 1; j++) { const p = i * m + j, q = p + m; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const grass = () => tex(512, 512, (x) => {
  for (let i = 16; i >= 0; i--) { x.fillStyle = i % 2 ? '#2f8f46' : '#37a04f'; x.beginPath(); x.arc(256, 256, i * 16, 0, 7); x.fill(); }
  for (let i = 0; i < 6000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,40,0,.07)' : 'rgba(180,255,150,.05)'; x.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 4, 2 + Math.random() * 4); }
});

const FLAG_W = 3.6, REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const torsoG = new THREE.CapsuleGeometry(0.22, 0.45, 2, 8), legG = new THREE.CylinderGeometry(0.09, 0.08, 0.82, 6), armG = new THREE.CapsuleGeometry(0.06, 0.5, 2, 5);
const headG = new THREE.SphereGeometry(0.17, 8, 6), capG = new THREE.SphereGeometry(0.19, 8, 5, 0, 6.283, 0, 1.4), skin = L(0xd9a06b);
function person(c, pants = 0xf4f4f0, hat = null) {
  const g = new THREE.Group(), m = (geo, mat, x, y, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, 0); o.rotation.z = rz; o.castShadow = true; g.add(o); return o; };
  m(torsoG, M(c), 0, 1.13); m(legG, M(pants), -0.1, 0.41); m(legG, M(pants), 0.1, 0.41); m(armG, M(c), -0.3, 1.1, 0.12); m(armG, M(c), 0.3, 1.1, -0.12); m(headG, skin, 0, 1.7);
  if (hat !== null) m(capG, M(hat), 0, 1.74); return g;
}

export class Stadium {
  constructor() {
    const g = (this.group = new THREE.Group()); this.glow = []; this.spots = [];
    const add = (o, cast, recv, p) => { o.castShadow = !!cast; o.receiveShadow = !!recv; if (p) o.position.set(...p); g.add(o); return o; };
    const glow = (c, b) => { const m = new THREE.MeshLambertMaterial({ color: 0x10151f, emissive: c, side: DS }); m.userData.base = b; this.glow.push(m); return m; };
    const flat = (geo) => geo.rotateX(-Math.PI / 2), GH = SUPPORT.github;

    // outfield, rope
    const gr = add(new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshLambertMaterial({ map: grass() })), 0, 1);
    gr.rotation.x = -Math.PI / 2; gr.scale.set(G.rx + 9, G.rz + 9, 1);
    const pts = []; for (let i = 0; i < 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(G.rx * Math.cos(a), 0.15, G.rz * Math.sin(a))); }
    add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 256, 0.12, 5, true), M(0xffffff)));

    // advertising boards: readable from the field (inner ring) and from the stands (outer, mirrored ring)
    const labels = ['CRICKETVERSE 3D', 'FOLLOW @' + GH, 'github.com/' + GH, '© 2026 ' + GH];
    const bt = tex(1024, 96, (x) => {
      x.textAlign = 'center'; x.textBaseline = 'middle';
      ['#12355b', '#a3261f', '#1b1f24', '#17603a'].forEach((col, i) => { x.fillStyle = col; x.fillRect(i * 256, 0, 256, 96); x.fillStyle = '#fff'; x.font = '700 40px sans-serif'; const w = x.measureText(labels[i]).width; x.font = `700 ${Math.min(40, (40 * 236) / w)}px sans-serif`; x.fillText(labels[i], i * 256 + 128, 50); });
    });
    bt.wrapS = THREE.RepeatWrapping;
    const bm = () => { const m = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: bt, side: DS }); m.userData.base = 0.7; this.glow.push(m); return m; };
    add(new THREE.Mesh(ring([[7.5, 0], [7.5, 1.4]], 192, 0, Math.PI * 2, 30), bm()));
    add(new THREE.Mesh(ring([[7.65, 0], [7.65, 1.4]], 192, 0, Math.PI * 2, -30), bm()));

    // pitch (runs along X), creases, stumps, 30-yard circle, sight screens
    add(new THREE.Mesh(flat(new THREE.PlaneGeometry(22.8, 3.2)), M(0xc8b27d)), 0, 1, [0, 0.02, 0]);
    add(new THREE.Mesh(flat(new THREE.RingGeometry(27.1, 27.4, 72)), M(0xffffff)), 0, 0, [0, 0.03, 0]);
    for (const s of [1, -1]) {
      for (const [x, z, w, d] of [[s * 10.06, 0, 0.06, 2.64], [s * 8.84, 0, 0.06, 7.3], [s * 9.45, 1.32, 1.4, 0.06], [s * 9.45, -1.32, 1.4, 0.06]]) add(new THREE.Mesh(flat(new THREE.PlaneGeometry(w, d)), M(0xffffff)), 0, 0, [x, 0.035, z]);
      for (const dz of [-0.11, 0, 0.11]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.71, 6), M(0xf1e2b5)), 1, 0, [s * 10.06, 0.37, dz]);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.5, 12), M(0xf5f5f5)), 1, 0, [s * (G.rx + 3.5), 3.8, 0]);
      for (const dz of [-5, 5]) add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.4), M(0x222222)), 0, 0, [s * (G.rx + 3.5), 0.5, dz]);
    }

    // two-tier concrete bowl
    const prof = []; for (let r = 0; r < ROWS; r++) { const { off, y } = rowGeom(r); prof.push([off, y - 0.55], [off, y]); }
    const last = rowGeom(ROWS - 1); prof.push([last.off + 1.2, last.y], [last.off + 1.2, 0]);
    this.bowl = add(new THREE.Mesh(ring(prof, 128), new THREE.MeshLambertMaterial({ color: 0xb3ada1, side: DS, flatShading: true })), 1, 1);

    // full cantilever roof (translucent so seats stay visible) with a ring of LED floodlight panels on its inner edge, as at Eden Gardens
    add(new THREE.Mesh(ring([[18, 17], [38, 20.5]], 96), new THREE.MeshLambertMaterial({ color: 0xc9d1d6, transparent: true, opacity: 0.38, side: DS, depthWrite: false })));
    add(new THREE.Mesh(ring([[18, 16.4], [18, 17.2]], 96), new THREE.MeshLambertMaterial({ color: 0x4b4f55, side: DS })));
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 20.2, 6), M(0xa9adb2)), 1, 0, [(G.rx + 37) * Math.cos(a), 10.1, (G.rz + 37) * Math.sin(a)]); }
    const T = new THREE.Object3D(), lights = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 1.3, 0.5), glow(0xfff6d8, 2.2), 48);
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; T.position.set((G.rx + 18.2) * Math.cos(a), 16.6, (G.rz + 18.2) * Math.sin(a)); T.lookAt(0, 3, 0); T.updateMatrix(); lights.setMatrixAt(i, T.matrix); }
    g.add(lights);
    for (let i = 0; i < 6; i++) {
      const a = i * (Math.PI / 3) + Math.PI / 6, sp = new THREE.SpotLight(0xfff2dd, 0, 0, 0.85, 0.5, 2);
      sp.position.set((G.rx + 18) * Math.cos(a), 16.5, (G.rz + 18) * Math.sin(a)); sp.target.position.set(0, 0, 0); g.add(sp, sp.target); this.spots.push(sp);
    }

    // modern pavilion: curved glass-and-concrete hospitality block built into the back of the stand, with a cantilever canopy
    const flagTex = tex(600, 400, (x, w, h) => {
      x.fillStyle = '#ff9933'; x.fillRect(0, 0, w, 134); x.fillStyle = '#ffffff'; x.fillRect(0, 133, w, 134); x.fillStyle = '#138808'; x.fillRect(0, 266, w, 134);
      const cx = 300, cy = 200, R = 54; x.strokeStyle = x.fillStyle = '#000080'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.lineWidth = 2.2;
      for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, b = a + Math.PI / 24; x.beginPath(); x.moveTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); x.lineTo(cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3)); x.stroke(); x.beginPath(); x.arc(cx + Math.cos(b) * (R - 8), cy + Math.sin(b) * (R - 8), 2.6, 0, 7); x.fill(); }
      x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill();
      for (let i = 0; i < w; i += 2) { x.fillStyle = `rgba(0,0,0,${0.05 + 0.05 * Math.sin(i * 0.045)})`; x.fillRect(i, 0, 2, h); }   // cloth shading
    });
    const fm = new THREE.MeshLambertMaterial({ map: flagTex, emissive: 0xffffff, emissiveMap: flagTex, side: DS }); fm.emissiveIntensity = 0.55;
    const glassTex = (em) => {
      const t = tex(512, 512, (x, w, h) => {
        x.fillStyle = em ? '#000' : '#1d2733'; x.fillRect(0, 0, w, h);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
          const px = c * 128 + 8, py = r * 128 + 10;
          if (em) { x.fillStyle = (r * 5 + c * 3) % 7 < 4 ? '#ffd9a0' : '#000'; x.fillRect(px, py, 112, 96); }
          else { const gr2 = x.createLinearGradient(px, py, px, py + 96); gr2.addColorStop(0, '#3c566f'); gr2.addColorStop(1, '#16202b'); x.fillStyle = gr2; x.fillRect(px, py, 112, 96); }
        }
      }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); return t;
    };
    const gm = new THREE.MeshPhongMaterial({ map: glassTex(0), emissive: 0xffffff, emissiveMap: glassTex(1), specular: 0x8899aa, shininess: 60 }); gm.userData.base = 0.9; this.glow.push(gm);
    const conc = M(0xe9e6df), dark = M(0x2b2f35), bodyG2 = new THREE.BoxGeometry(13.6, 30, 15), glassG = new THREE.PlaneGeometry(13.2, 25), finG = new THREE.BoxGeometry(0.7, 30.4, 1.6), roofG = new THREE.BoxGeometry(13.6, 0.8, 25), lipG = new THREE.BoxGeometry(13.6, 0.5, 0.5);
    const SEG = 11, pa0 = 1.3 * Math.PI, pa1 = 1.7 * Math.PI;
    for (let i = 0; i < SEG; i++) {
      const a = pa0 + ((pa1 - pa0) * (i + 0.5)) / SEG, seg = new THREE.Group(); seg.position.set((G.rx + 38.5) * Math.cos(a), 0, (G.rz + 38.5) * Math.sin(a)); seg.lookAt(0, 0, 0); g.add(seg);
      const part = (geo, mat, x, y, z, cast) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !!cast; seg.add(m); };
      part(bodyG2, conc, 0, 15, 0, 1); part(glassG, gm, 0, 15, 7.52); part(finG, conc, -6.8, 15.2, 7.6); part(finG, conc, 6.8, 15.2, 7.6); part(roofG, conc, 0, 30.4, 5, 1); part(lipG, dark, 0, 30.2, 17.5);
    }
    const sign = tex(1024, 96, (x, w, h) => { x.fillStyle = '#15171a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '700 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PAVILION · CRICKETVERSE 3D', w / 2, h / 2 + 2); });
    sign.wrapS = THREE.RepeatWrapping;
    const signM = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: sign, side: DS }); signM.userData.base = 1.1; this.glow.push(signM);
    add(new THREE.Mesh(ring([[30.6, 27.2], [30.6, 30]], 32, 1.36 * Math.PI, 1.64 * Math.PI, 3), signM));   // curved fascia sign following the block
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 5), M(0xdddddd)), 0, 0, [0, 35.3, -97]);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), M(0xb8913a)), 0, 0, [0, 39.9, -97]);
    const fg = new THREE.PlaneGeometry(FLAG_W, 2.4, 16, 10).translate(FLAG_W / 2, 0, 0);
    this.flag = add(new THREE.Mesh(fg, fm), 0, 0, [0.12, 38.4, -97]); this.flag0 = Float32Array.from(fg.attributes.position.array);

    // player dugouts and entrance gates
    for (const s of [-1, 1]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(9, 2.4, 3), M(0x3a3f47)), 1, 1, [s * 26, 1.2, -61.5]);
      add(new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.25, 3.8), M(0x23527f)), 0, 0, [s * 26, 2.55, -61.5]);
    }
    for (const a of [0, Math.PI, Math.PI / 2, Math.PI / 4]) {
      const m = add(new THREE.Mesh(new THREE.BoxGeometry(3, 10, 9), M(0x6b665c)), 1, 0, [(G.rx + 34) * Math.cos(a), 5, (G.rz + 34) * Math.sin(a)]); m.rotation.y = -a;
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6, 3.4), glow(0xffd88a, 0.8)); d.position.set(-1.55, -1, 0); m.add(d);
    }

    // large LED scoreboards on the roof at both ends
    const bd = tex(1024, 384, () => { }); this.tex = bd; this.cx = bd.userData.ctx;
    const sm = new THREE.MeshBasicMaterial({ map: bd, toneMapped: false });
    for (const s of [1, -1]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(40, 15), sm); b.position.set(s * (G.rx + 33), 30, 0); b.lookAt(0, 8, 0); g.add(b);
      const back = new THREE.Mesh(new THREE.BoxGeometry(41.5, 16.5, 1), M(0x15171a)); back.position.copy(b.position); back.quaternion.copy(b.quaternion); back.translateZ(-0.7); g.add(back);
      for (const dz of [-12, 12]) add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 12, 1.5), M(0x4b4f55)), 1, 0, [s * (G.rx + 35.6), 24, dz]);
    }

    // players, umpires, ball (bowler-end umpire stands dead centre behind the stumps; bowler runs up wide of him)
    const P = (c, x, z, fx, fz, hat = null, pants = 0xf4f4f0) => { const p = person(c, pants, hat); p.position.set(x, 0, z); p.rotation.y = Math.atan2(fx - x, fz - z); g.add(p); return p; };
    const bat = 0x1f6feb, fld = 0xf2c230, ump = 0x15171c;
    this.batsman = P(bat, 9.5, 0.45, -10, 0, 0x16328f);
    const wood = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.04), M(0xd9b779)); wood.position.set(0.28, 0.45, 0.3); wood.rotation.x = 0.3; this.batsman.add(wood); this.wood = wood;
    P(bat, -9.4, -0.6, 10, 0, 0x16328f);
    this.bowler = P(fld, -19, 1.35, 10, 0, 0xb88a00); P(fld, 13, -0.1, 9.5, 0.45);
    P(ump, -12.4, 0, 10, 0, 0xffffff, 0x1c1f26); P(ump, 10, 19, 10, 0, 0xffffff, 0x1c1f26);
    this.fielders = [];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.3, r = 0.45 + 0.16 * (i % 3); this.fielders.push(P(fld, r * G.rx * Math.cos(a), r * G.rz * Math.sin(a), 9.5, 0.45, 0xb88a00)); }
    this.ball = add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), M(0xc1121f)), 1);
  }
  update(t) {   // the pavilion flag ripples in the breeze
    if (REDUCE) return;
    const p = this.flag.geometry.attributes.position, b = this.flag0;
    for (let i = 0; i < p.count; i++) { const x = b[i * 3], w = x / FLAG_W; p.setZ(i, (Math.sin(x * 2.4 - t * 4.5) * 0.3 + Math.sin(x * 1.2 + b[i * 3 + 1] * 1.5 - t * 2.6) * 0.1) * w); }
    p.needsUpdate = true; this.flag.geometry.computeVertexNormals();
  }
  drawBoards(s) {
    const x = this.cx; x.textAlign = 'left'; x.fillStyle = '#0b0c0e'; x.fillRect(0, 0, 1024, 384); x.fillStyle = '#c8322f'; x.fillRect(0, 0, 1024, 14);
    x.fillStyle = '#bdb7a8'; x.font = '600 34px sans-serif'; x.fillText(`${MATCH.fixture} · ${MATCH.format.toUpperCase()}`, 36, 70);
    x.fillStyle = '#ffb347'; x.font = '800 160px sans-serif'; x.fillText(`${s.runs}/${s.w}`, 36, 230);
    x.fillStyle = '#fff'; x.font = '700 54px sans-serif'; x.fillText(`OVERS ${Math.floor(s.balls / 6)}.${s.balls % 6}`, 600, 150);
    x.fillStyle = '#bdb7a8'; x.font = '600 34px sans-serif'; x.fillText('RUN RATE ' + (s.balls ? ((s.runs / s.balls) * 6).toFixed(2) : '0.00'), 600, 205);
    (s.recent || []).forEach((r, i) => {
      const cx = 70 + i * 78, cy = 318; x.fillStyle = r === 'W' ? '#d62f2f' : r === 6 ? '#ffb347' : r === 4 ? '#2f6fd0' : r === 0 ? '#4a4d52' : '#3a9d5d'; x.beginPath(); x.arc(cx, cy, 28, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = '700 30px sans-serif'; x.textAlign = 'center'; x.fillText(r === 0 ? '•' : r, cx, cy + 11); x.textAlign = 'left';
    });
    x.fillStyle = '#ffb347'; x.font = '600 28px sans-serif'; x.textAlign = 'right'; x.fillText('CRICKETVERSE 3D', 990, 350); x.textAlign = 'left';
    this.tex.needsUpdate = true;
  }
}
