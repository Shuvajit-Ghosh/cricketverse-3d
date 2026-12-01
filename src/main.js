import * as THREE from 'three';
import { Stadium } from './stadium/Stadium.js';
import { Seating } from './stadium/Seating.js';
import { Lighting } from './stadium/Lighting.js';
import { Environment } from './stadium/Environment.js';
import { CameraController } from './camera/CameraController.js';
import { MatchAnimation } from './animation/MatchAnimation.js';
import { CrowdAudio } from './audio/CrowdAudio.js';
import { Booking } from './components/Booking.js';
import { initUI } from './components/ui.js';

const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
let quality = coarse ? (mem <= 3 || cores <= 4 ? 'low' : 'medium') : cores >= 8 ? 'high' : 'medium';
const Q = { low: { pr: 1, sh: 0, crowd: 0 }, medium: { pr: 1.5, sh: 1024, crowd: 1 }, high: { pr: 2, sh: 2048, crowd: 1 } };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: !coarse, powerPreference: 'high-performance' }); }
catch (e) { $('#msg').textContent = 'WebGL is not available on this device.'; throw e; }
// if the GPU context is lost (low memory, driver reset) stop drawing and recover by reloading
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); renderer.setAnimationLoop(null); $('#loader').classList.remove('done'); $('#msg').textContent = 'Graphics were interrupted. Reloading…'; });
renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = quality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.5, 5000);
const tick = (p, t) => new Promise((r) => { $('#bar').style.width = p + '%'; $('#msg').textContent = t; setTimeout(r, 40); });

(async () => {
  try {
    await tick(8, 'Raising the hills…'); const env = new Environment(); scene.add(env.group);
    await tick(30, 'Building the club house…'); const stadium = new Stadium(); scene.add(stadium.group);
    await tick(50, 'Generating seats…'); const seating = new Seating(); scene.add(seating.group);
    await tick(75, 'Setting the field…');
    const booking = new Booking(seating), score = { runs: 142, w: 3, balls: 110, recent: [1, 0, 4, 1, 0, 2] }; stadium.drawBoards(score);
    const audio = new CrowdAudio(); let matchOn = true;
    const match = new MatchAnimation(stadium, (r) => {
      if (r === 'W') score.w = (score.w + 1) % 10; else score.runs += r; score.balls++; score.recent = [...score.recent.slice(-5), r]; stadium.drawBoards(score);
      if (r === 'W') audio.cheer(0.75); else if (r === 6) audio.cheer(1); else if (r === 4) audio.cheer(0.7); else if (r > 0) audio.cheer(0.3);
    });
    await tick(92, 'Switching on the floodlights…'); const lighting = new Lighting(scene, stadium, env);

    let pr = 1, cap = 1;
    const resize = () => { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
    const setQuality = (q) => { quality = q; const c = Q[q]; cap = pr = Math.min(devicePixelRatio, c.pr); lighting.setShadows(c.sh); env.setDetail(q === 'low'); seating.setCrowd(!!c.crowd && !reduce); match.setEnabled(matchOn && !reduce); resize(); };

    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), fp = () => document.body.classList.contains('fp');
    const select = (s) => { seating.setSelected(s); ui.showSeat(s); };
    const deselect = () => { seating.setSelected(null); ui.hideSeat(); };
    const clearHover = () => { seating.setHover(null); ui.tip(null); renderer.domElement.style.cursor = ''; };
    const goSeat = (s) => { clearHover(); seating.setSelected(s); seating.marker.visible = false; ui.showSeat(s); ui.fpInfo(s); document.body.classList.add('fp'); audio.setBoost(1.6); cam.enterSeat(s); };
    const leaveFp = () => { document.body.classList.remove('fp'); audio.setBoost(1); seating.marker.visible = !!seating.sel; };
    const exitFp = () => { if (fp()) { leaveFp(); cam.view('overview'); } };
    const enterFp = () => { if (seating.sel) goSeat(seating.sel); };
    const stepSeat = (d) => { const n = seating.seats[seating.seats.indexOf(seating.sel) + d]; if (fp() && n) goSeat(n); };
    const goView = (n) => { leaveFp(); cam.view(n); };

    // Tap a stand from afar -> fly in close; tap a seat when close -> select; tap a seat in seat view -> move there.
    const cam = new CameraController(camera, renderer.domElement, (x, y) => {
      ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects([seating.mesh, stadium.bowl], false)[0], seat = hit && hit.object === seating.mesh ? seating.seats[hit.instanceId] : null;
      if (fp()) { if (seat) goSeat(seat); return; }
      if (!hit) { deselect(); return; }
      if (camera.position.distanceTo(hit.point) > 45) { clearHover(); cam.focus(hit.point); } else if (seat) select(seat);
    });
    // hover a seat (in seat view, or when close) to preview it
    let hoverT = 0;
    renderer.domElement.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons || cam.mode === 'fly' || e.timeStamp - hoverT < 40) return; hoverT = e.timeStamp;
      if (!fp() && cam.sph.radius > 90) { if (seating.hs) clearHover(); return; }   // too far away to pick a single seat: skip the raycast
      ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
      const h = ray.intersectObject(seating.mesh, false)[0], s = h ? seating.seats[h.instanceId] : null, ok = s && s !== seating.sel && (fp() || camera.position.distanceTo(h.point) <= 60);
      seating.setHover(ok ? s : null); ui.tip(ok ? s : null, e.clientX, e.clientY); renderer.domElement.style.cursor = ok ? 'pointer' : '';
    });
    renderer.domElement.addEventListener('pointerleave', clearHover);
    const ui = initUI({
      cam, seating, lighting, booking, quality, soundOn: audio.on, goView, exitFp, enterFp, stepSeat, deselect, setQuality, reset: () => goView('overview'),
      toggleMatch: () => { matchOn = !matchOn; match.setEnabled(matchOn && !reduce); return matchOn; }, toggleSound: () => { audio.setOn(!audio.on); return audio.on; }
    });
    addEventListener('resize', resize);
    const unlock = () => { if (audio.on) audio.start(); }; addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { const m = document.querySelector('.modal:not(.hidden)'); if (m) m.classList.add('hidden'); else if (fp()) exitFp(); else deselect(); }
      else if (fp() && e.key === 'ArrowRight') stepSeat(1); else if (fp() && e.key === 'ArrowLeft') stepSeat(-1);
    });
    setQuality(quality); $('#match').classList.toggle('on', matchOn);

    await tick(97, 'Compiling shaders…'); try { await renderer.compileAsync(scene, camera); } catch { renderer.render(scene, camera); }
    const clock = new THREE.Clock(), STEP = 1000 / 30 - 3; let acc = 0, frames = 0, lastDraw = 0;   // capped at 30 fps 
    const frame = (now) => {
      if (now - lastDraw < STEP) return; lastDraw = now;
      const dt = Math.min(clock.getDelta(), 0.1);
      try {
        cam.update(dt); seating.update(clock.elapsedTime); stadium.update(clock.elapsedTime); match.update(dt); env.update(dt); renderer.render(scene, camera);
      } catch (e) { console.error(e); renderer.setAnimationLoop(null); $('#loader').classList.remove('done'); $('#msg').style.color = '#ff9b9b'; $('#msg').textContent = 'Render error: ' + e.message + ' (press F12 for details)'; return; }
      acc += dt; frames++;
      if (acc > 2.5) { const fps = frames / acc; acc = frames = 0; if (fps < 24 && pr > 0.75) { pr = Math.max(0.75, pr - 0.25); resize(); } else if (fps > 27 && pr < cap) { pr = Math.min(cap, pr + 0.25); resize(); } }
    };
    renderer.setAnimationLoop(frame);
    document.addEventListener('visibilitychange', () => { audio.suspend(document.hidden); if (document.hidden) renderer.setAnimationLoop(null); else { clock.getDelta(); renderer.setAnimationLoop(frame); } });
    addEventListener('pagehide', () => { scene.traverse((o) => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m?.map?.dispose(); m?.dispose(); }); }); renderer.dispose(); });
    await tick(100, 'Ready'); $('#loader').classList.add('done');
  } catch (e) { console.error(e); $('#loader').classList.remove('done'); $('#msg').style.color = '#ff9b9b'; $('#msg').textContent = 'Startup error: ' + (e && e.message ? e.message : e) + ' (open the browser console with F12 for details)'; }
})();
