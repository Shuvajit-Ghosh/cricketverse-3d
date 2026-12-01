import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Himalayan backdrop (Dhauladhar-style): snow-capped ridge ring, forested foothills, deodar trees, sky dome, clouds, stars.
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const sn = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * sn(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return s; };
export function terrainH(x, z) {
  const r = Math.hypot(x, z), S = THREE.MathUtils.smoothstep, t = S(r, 220, 1250);
  const hills = fbm(x * 0.012, z * 0.012) * 22 * S(r, 150, 450), ridge = Math.pow(fbm(x * 0.0035 + 3, z * 0.0035 + 7), 1.6);
  return hills * (1 - t * 0.7) + t * t * (30 + ridge * 380);
}
const STOPS = [[0, '#5a7d3c'], [10, '#4b6b34'], [55, '#35502d'], [120, '#5b5f4c'], [170, '#807b70'], [215, '#a3a29d'], [265, '#eef2f5']].map(([h, c]) => [h, new THREE.Color(c)]);
const ramp = (h, o) => { let i = 0; while (i < STOPS.length - 2 && h > STOPS[i + 1][0]) i++; const [h0, c0] = STOPS[i], [h1, c1] = STOPS[i + 1]; return o.copy(c0).lerp(c1, THREE.MathUtils.clamp((h - h0) / (h1 - h0), 0, 1)); };
const tint = (geo, hex) => { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };

export class Environment {
  constructor() {
    const g = (this.group = new THREE.Group());
    // terrain: polar grid from under the stadium out to the snow ridge
    const A = 256, R = 56, pos = new Float32Array((A + 1) * R * 3), col = new Float32Array(pos.length), idx = [], c = new THREE.Color();
    for (let k = 0; k < R; k++) {
      const r = 60 + 1540 * Math.pow(k / (R - 1), 1.7);
      for (let i = 0; i <= A; i++) {
        const a = (i / A) * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a), h = terrainH(x, z) - 0.1, o = (k * (A + 1) + i) * 3;
        pos.set([x, h, z], o); ramp(h, c).multiplyScalar(0.85 + 0.3 * hash(x * 0.3, z * 0.3)).toArray(col, o);
      }
    }
    for (let k = 0; k < R - 1; k++) for (let i = 0; i < A; i++) { const p = k * (A + 1) + i, q = p + A + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setIndex(idx); tg.computeVertexNormals();
    g.add(new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ vertexColors: true })));

    // deodar / pine forest (one instanced mesh)
    const tree = mergeGeometries([tint(new THREE.CylinderGeometry(0.5, 0.7, 3, 5).translate(0, 1.5, 0), 0x4a3220), tint(new THREE.ConeGeometry(3.6, 6, 7).translate(0, 6, 0), 0xffffff), tint(new THREE.ConeGeometry(2.9, 5, 7).translate(0, 9.5, 0), 0xffffff), tint(new THREE.ConeGeometry(2.1, 4.5, 7).translate(0, 13, 0), 0xffffff)]);
    const N = 1500; this.trees = new THREE.InstancedMesh(tree, new THREE.MeshLambertMaterial({ vertexColors: true }), N);
    const T = new THREE.Object3D(); let n = 0;
    while (n < N) {
      const r = 135 + Math.pow(Math.random(), 1.5) * 620, a = Math.random() * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a), h = terrainH(x, z); if (h > 110) continue;
      const s = 0.38 + Math.random() * 0.34; T.position.set(x, h - 0.2, z); T.scale.set(s, s * (0.9 + Math.random() * 0.4), s); T.rotation.y = Math.random() * 6; T.updateMatrix();
      this.trees.setMatrixAt(n, T.matrix); this.trees.setColorAt(n, c.setHSL(0.31 + Math.random() * 0.04, 0.32, 0.13 + Math.random() * 0.07)); n++;
    }
    g.add(this.trees);

    // sun / moon disc
    const sdc = document.createElement('canvas'); sdc.width = sdc.height = 128; const sdx = sdc.getContext('2d'), sdg = sdx.createRadialGradient(64, 64, 0, 64, 64, 64);
    sdg.addColorStop(0, 'rgba(255,255,255,1)'); sdg.addColorStop(0.18, 'rgba(255,255,255,.95)'); sdg.addColorStop(0.3, 'rgba(255,255,255,.25)'); sdg.addColorStop(1, 'rgba(255,255,255,0)'); sdx.fillStyle = sdg; sdx.fillRect(0, 0, 128, 128);
    this.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(sdc), transparent: true, depthWrite: false, fog: false })); g.add(this.sun);
    // sky dome with horizon gradient
    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 top,bot;varying vec3 vP;void main(){float h=clamp(normalize(vP).y*1.6,0.,1.);gl_FragColor=vec4(mix(bot,top,pow(h,.7)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3500, 24, 16), this.sky); dome.renderOrder = -1; g.add(dome);

    // stars (night) and soft clouds
    const sp = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) { const y = 0.05 + Math.random() * 0.95, rr = Math.sqrt(1 - y * y), v = Math.random() * 6.283; sp.set([3300 * rr * Math.cos(v), 3300 * y, 3300 * rr * Math.sin(v)], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); g.add(this.stars);
    const cc = document.createElement('canvas'); cc.width = cc.height = 128; const cx = cc.getContext('2d'), gr = cx.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
    const ct = new THREE.CanvasTexture(cc); this.clouds = []; this.cg = new THREE.Group(); g.add(this.cg);
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, opacity: 0.8 })), a = Math.random() * 6.283, r = 1300 + Math.random() * 1200;
      s.position.set(r * Math.cos(a), 350 + Math.random() * 500, r * Math.sin(a)); s.scale.set(500 + Math.random() * 500, 160 + Math.random() * 120, 1); this.cg.add(s); this.clouds.push(s);
    }
  }
  apply(c) {
    this.sky.uniforms.top.value.copy(c.skyTop); this.sky.uniforms.bot.value.copy(c.skyBot);
    this.sun.position.set(...c.sunPos).normalize().multiplyScalar(3000); this.sun.material.color.copy(c.sun); this.sun.scale.setScalar(c.sunI > 1 ? 800 : 380);
    this.stars.material.opacity = c.star; this.stars.visible = c.star > 0.02; for (const s of this.clouds) s.material.color.copy(c.cloud);
  }
  setDetail(low) { this.trees.count = low ? 450 : 1500; }
  update(dt) { this.cg.rotation.y += dt * 0.002; }
}
