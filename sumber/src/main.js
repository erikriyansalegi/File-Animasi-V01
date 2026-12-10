import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import DATA from './data.json';
import { clamp, lerp, sstep, inv } from './util.js';
import { Colliders, moveCapsule } from './phys.js';
import { Sprite, camInfo, bakeNPC, Crowd, screenAngle, viewIndex, locoState, VIEWS, Ray, Girl, K, FLOOR, puppetSVG } from './chars.js';
import { makePost } from './post.js';
import { CameraRig, Shot } from './rig.js';
import { buildStreet } from './w_street.js';
import { buildHeaven, buildAlley } from './w_heaven.js';
import { buildSpace, buildCore, makeAura } from './w_space.js';
import { motes } from './fx.js';
import { simulate, sample } from './crowd.js';
import * as S from './story.js';
import * as TX from './tex.js';
const SSR = 'float ssr(float a,float b,float x){ float d=b-a; if(abs(d)<1e-6) return step(a,x); float t=clamp((x-a)/d,0.,1.); return t*t*(3.-2.*t); }\n#define smoothstep(a,b,x) ssr(a,b,x)\n';
function fixSmooth(root) { root.traverse(o => { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const mt of ms) if (mt && mt.isShaderMaterial && !mt.userData.ssr) { mt.userData.ssr = 1; mt.onBeforeCompile = sh => { sh.vertexShader = SSR + sh.vertexShader; sh.fragmentShader = SSR + sh.fragmentShader; }; mt.needsUpdate = true; } }); }

const qs = new URLSearchParams(location.search);
const QUAL = { low: { scale: .6, msaa: 0, ssao: false, dof: false, bloom: true, bhSteps: 60, sprite: .6, shadow: 1024, name: 'Rendah', tex: 1, aniso: 4, geo: 1, leaf: 3, ledge: 9, atlas: 128, fxaa: false, cap: [1280, 720] }, med: { scale: .85, msaa: 0, ssao: false, dof: true, bloom: true, bhSteps: 100, sprite: .9, shadow: 2048, name: 'Sedang', tex: 1.5, aniso: 8, geo: 2, leaf: 4, ledge: 6, atlas: 160, fxaa: true, cap: [1920, 1080] }, high: { scale: 1, msaa: 0, ssao: true, dof: true, bloom: true, bhSteps: 170, sprite: 1.5, shadow: 4096, name: 'Tertinggi', tex: 2, aniso: 16, geo: 3, leaf: 7, ledge: 3.2, atlas: 224, fxaa: true, cap: [2560, 1440] } };
const app = { q: QUAL[qs.get('q') || 'high'], px: 600, debug: false, W: 0, H: 0 };
window.app = app;
const $ = id => document.getElementById(id), TOTAL = S.INTRO + S.NARR + S.OUTRO;
const status = t => { $('load').querySelector('span').textContent = t; };

async function init() {
  const cv = $('c'); const fw = +qs.get('w') || 0, fh = +qs.get('h') || 0;
  const r = app.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.setClearColor(0x000000, 1);
  app.camera = new THREE.PerspectiveCamera(50, 16 / 9, .3, 40000);
  const pm = new THREE.PMREMGenerator(r); app.env = pm.fromScene(new RoomEnvironment(), .04).texture;
  const size = () => { let W = fw || Math.floor(innerWidth * app.q.scale), H = fh || Math.floor(innerHeight * app.q.scale); const k = fw ? 1 : Math.min(1, app.q.cap[0] / W, app.q.cap[1] / H); W = Math.max(64, Math.floor(W * k)); H = Math.max(64, Math.floor(H * k)); app.W = W; app.H = H; r.setSize(W, H, false); r.setViewport(0, 0, W, H); cv.style.width = fw ? fw + 'px' : '100vw'; cv.style.height = fh ? fh + 'px' : '100vh'; app.camera.aspect = W / H; app.camera.updateProjectionMatrix(); app.px = H * .9;
    if (app.post) { try { app.post.comp.renderTarget1.dispose(); app.post.comp.renderTarget2.dispose(); app.sceneRT.dispose(); } catch (e) { } app.post = makePost(app, W, H, app.q); } app.dirty = true; };
  let rzT = 0; size(); app.size = size; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(size, 200); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => location.reload());
  app.scene = new THREE.Scene(); app.post = makePost(app, app.W, app.H, app.q);
  status('Membangun dunia...'); await tick0();
  TX.Q.F = app.q.tex; TX.Q.aniso = Math.min(app.q.aniso, r.capabilities.getMaxAnisotropy());
  const wd = app.worlds = {};
  wd.day = buildStreet(app, false); wd.night = buildStreet(app, true); wd.heaven = buildHeaven(app); wd.alley = buildAlley(app); wd.space = buildSpace(app); wd.core = buildCore(app);
  { const sc = new THREE.Scene(); sc.background = new THREE.Color(0x010204); const m = motes(300, [26, 14, 26], 0x88aaff, .05, .5, 6); m.material.uniforms.uDrift.value.set(0, .02, 0); sc.add(m); sc.add(new THREE.HemisphereLight(0x405080, 0x101018, 1.2)); const pl = new THREE.PointLight(0x7aa0ff, 14, 14, 1.6); pl.position.set(1, 3, 3); sc.add(pl); wd.void = { scene: sc, col: new Colliders(), tint: new THREE.Color(0x8aa0d8), update: (t, wt, cam) => { m.material.uniforms.uT.value = t; m.material.uniforms.uCam.value.copy(cam.position); m.material.uniforms.uPx.value = app.px; } }; }
  wd.outro = wd.night;
  for (const k of ['space', 'core']) wd[k].col = new Colliders();
  status('Membuat sprite NPC (stickman putih)...'); await tick0();
  app.atlas = await bakeNPC(app.q.atlas, p => status('Membuat sprite NPC ' + Math.round(p * 100) + '%'));
  status('Mensimulasikan kerumunan...'); await tick0();
  const SW = (x, z) => Math.abs(z) < 5.0 ? [x, z < 0 ? -5.0 : 5.0] : [x, z];
  const sidewalkSpawn = (R) => { const s = R() < .5 ? -1 : 1; return [(R() - .5) * 90, s * (5.5 + R() * 2.6)]; };
  const sidewalkGoal = (R, a) => { const s = a.z < 0 ? -1 : 1, dx = (R() < .5 ? -1 : 1) * (4 + R() * 24); return [clamp(a.x + dx, -58, 58), s * (5.4 + R() * 2.5)]; };
  const cfgs = [
    { loc: 'day', win: [-3, 17], n: 26, seed: 1, acts: ['idle', 'bicara', 'idle', 'pikir'], spawn: sidewalkSpawn, goal: sidewalkGoal, speed: [.9, 1.5], pause: [1, 5], clamp: SW, events: [{ t0: 4.4, t1: 16.8, x: 0, z: -3, r: 13, act: 'kaget' }] },
    { loc: 'heaven', win: [25.9, 118.5], n: 85, seed: 2, acts: ['idle', 'tepuk', 'halo', 'bicara', 'pikir', 'sorak', 'idle', 'bosan', 'bicara'], spawn: R => { const a = R() * 6.283, d = 6 + R() * 48; return [Math.cos(a) * d, Math.sin(a) * d - 8]; }, goal: R => { const a = R() * 6.283, d = 6 + R() * 48; return [Math.cos(a) * d, clamp(Math.sin(a) * d - 8, -40, 40)]; }, speed: [.5, 1.1], pause: [2, 9], lookAt: (a, t) => (t > 80 ? [0, -46] : null) },
    { loc: 'night', win: [118.3, 170], n: 14, seed: 3, acts: ['idle', 'bicara', 'idle'], spawn: sidewalkSpawn, goal: sidewalkGoal, speed: [.9, 1.5], pause: [1, 5], clamp: SW, events: [{ t0: 118.6, t1: 133, x: -1, z: .8, r: 14, act: 'kaget' }] },
    { loc: 'outro', win: [S.NARR, S.NARR + 3.2], n: 16, seed: 4, acts: ['idle', 'bicara', 'idle'], spawn: sidewalkSpawn, goal: sidewalkGoal, speed: [.9, 1.5], pause: [1, 3], clamp: SW },
    { loc: 'alley', win: [505.9, 555.7], n: 3, seed: 5, acts: ['idle'], spawn: R => [17 + R() * 4, (R() - .5) * 3], goal: R => [15 + R() * 6, (R() - .5) * 3], speed: [.8, 1.2], pause: [3, 9], clamp: (x, z) => [Math.max(14, x), clamp(z, -1.7, 1.7)] },
  ];
  app.crowds = [];
  for (const c of cfgs) { const W = wd[c.loc]; const sim = simulate({ ...c, t0: c.win[0], t1: c.win[1], col: W.col }); const cr = new Crowd(app.atlas, c.n, 0xffffff, !W.noShadow); const g = cr.group(); g.visible = false; W.scene.add(g); app.crowds.push({ ...c, sim, cr, g, W }); }
  for (const k of ['day', 'night', 'heaven', 'alley', 'space', 'core', 'void']) fixSmooth(wd[k].scene);
  app.ray = new Sprite('ray'); app.girl = new Sprite('girl'); app.aura = makeAura(app); fixSmooth(app.aura.mesh);
  const dbg = app.dbg = new THREE.Group(); const cap = (c) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.3, 1.15, 4, 10), new THREE.MeshBasicMaterial({ color: c, wireframe: true, depthTest: false })); m.renderOrder = 20; m.userData.cap = 1; return m; };
  app.dbgRay = cap(0x00ff66); app.dbgGirl = cap(0xff66cc); app.dbgLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]), new THREE.LineBasicMaterial({ color: 0xffff00, depthTest: false })); app.dbgLine.renderOrder = 21; dbg.add(app.dbgRay, app.dbgGirl, app.dbgLine);
  const shots = []; for (const k in S.SHOTS) for (const [a, b, o] of S.SHOTS[k]) shots.push(new Shot(a, b, o));
  app.rig = new CameraRig(app.camera, shots, wd.day.col, (name, s) => { const p = S.rayPos(s); return name === 'ray' ? p.clone().add(new THREE.Vector3(0, S.locAt(s) === 'space' ? 1.8 : 1.0, 0)) : p; });
  app.curLoc = null; app.last = { ray: null };
  $('load').style.display = 'none';
}
const tick0 = () => new Promise(r => setTimeout(r, 20));

// ---------------- sprite tokoh ----------------
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function env(s) { const i = Math.floor(s * 50); if (i < 0 || i >= DATA.env.length) return 0; return (DATA.env.charCodeAt(i) - 48) / 74 * 1.2; }
const byFromHead = (head, cam) => { const a = screenAngle(Math.sin(head), Math.cos(head), cam); return Math.round(a / 15) * 15; };
function rayFrame(s, cam, pos) {
  const { L, e } = S.rayPose(s); let id = e[1], over = {}, head = e[3], by, state, vb = [-150, -300, 660, 880], svg;
  const sp = env(s), speak = { op: Math.min(2.2, sp * 2.1), mw: .5 + .3 * sp };
  const vel = S.rayHeadingFD(s);
  const wlk = (spd, ex = {}) => { const h = vel ?? app.lastHead ?? 0; app.lastHead = h; const b = byFromHead(h, cam); return locoState(Ray, b, s * Math.PI * 2 * (spd > 1 ? 2.6 : 1.6), spd, Object.assign({ speak }, ex)); };
  let St;
  if (s >= 472 && L === 'space') {   // setelah keluar lubang hitam
    const t0 = 479.3, u = inv(t0, 486.28, s); const tab = [[472.66, 'FLYTUMBLE'], [486.7, 'capek', {}, 0], [494.4, 'gemetar', { hLy: -30, hRy: -30, hLx: -50, hRx: 50 }, 0], [498.66, 'santai', {}, -PI2], [500.7, 'HIDE']];
    let x = tab[0]; for (const q of tab) if (s >= q[0]) x = q;
    if (x[1] === 'FLYTUMBLE') { St = Ray.Poses.state('melayang', s, { lt: s }); const fr = s < 479.3 ? 0 : 360 * 3 * Math.pow(1 - u, 2); Object.assign(St, { by: byFromHead(-PI2, cam), hy: byFromHead(-PI2, cam), fr: fr }); }
    else if (x[1] === 'HIDE') return null;
    else { St = Ray.Poses.state(x[1], s, { lt: s - x[0], speak }); const bb = byFromHead(x[3], cam); Object.assign(St, { by: bb, hy: bb }, x[2]); }
    return { svg: puppetSVG(Ray, St, vb.join(' '), 10, 10, 'r'), vb };
  }
  if (id === 'POWER') { const F = Ray.Powers.frame(e[2], s - e[0], { dir: 1, bg: 'transparan', bayangan: false }); const VB0 = Ray.Powers.VB.split(' ').map(Number), VB = [VB0[0] - 420, VB0[1] - 520, VB0[2] + 840, VB0[3] + 900]; return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB.join(' ')}" width="10" height="10">${F.svg}</svg>`, vb: VB }; }
  if (id === 'RUN') St = wlk(1.5, { lean: 14 }); else if (id === 'WALK') St = wlk(1);
  else if (id === 'TIRED') { const h = vel ?? PI2; const b = byFromHead(h, cam); St = locoState(Ray, b, s * Math.PI * 2 * 1.1, .55, { lean: 13, hp: 24, hLz: 100, hRz: 100, bend: .15, speak: { op: 0, mw: .5 }, lidL: .25, lidR: .25 }); }
  else if (id === 'FLY' || id === 'FLYIDLE') { const b = byFromHead(PI2, cam); St = Ray.Poses.state('melayang', s, { lt: s, speak }); Object.assign(St, { by: b, hy: b }); if (id === 'FLY') Object.assign(St, { fr: 88, hr: -80 }); }
  else { St = Ray.Poses.state(id, s, { lt: s - e[0], speak }); const b = byFromHead(head ?? 0, cam); Object.assign(St, { by: b, hy: b }, e[2] || {}); }
  Object.assign(St, over);
  return { svg: puppetSVG(Ray, St, vb.join(' '), 10, 10, 'r'), vb };
}
const PI = Math.PI, PI2 = Math.PI / 2;
function girlFrame(g, s, cam) { const St = Girl.Poses.state(g.pose, s, { lt: s - 11.3 }); const b = byFromHead(g.head, cam); Object.assign(St, { by: b, hy: b }); return { svg: puppetSVG(Girl, St, '-150 -250 660 830', 10, 10, 'g'), vb: [-150, -250, 660, 830] }; }

// ---------------- render satu frame pada waktu SRT 's' ----------------
let cur = null;
async function renderAt(s, dt = 1 / 30) {
  s = clamp(s, -S.INTRO, S.NARR + S.OUTRO); const L = S.locAt(s), W = app.worlds[L], cam = app.camera, rig = app.rig;
  if (app.curLoc !== L) { if (cur) { for (const m of [app.ray.mesh, app.ray.shadow, app.girl.mesh, app.girl.shadow, app.aura.mesh, app.dbg]) m.parent?.remove(m); } app.curLoc = L; cur = W; app.scene = W.scene; rig.col = W.col; for (const m of [app.ray.mesh, app.ray.shadow, app.girl.mesh, app.girl.shadow, app.aura.mesh, app.dbg]) W.scene.add(m); rig.lastT = null; for (const k of ['rayTex']) app[k] = null; }
  const P = app.post, q = app.q;
  rig.update(s, dt); const ci = camInfo(cam);
  const wt = S.wtime(s), tl = s + 3;
  // ---- tokoh utama (posisi skrip -> koreksi tabrakan capsule) ----
  let rp = S.rayPos(s); const flying = L === 'space' || L === 'core' || L === 'void' || rp.y > 1.2;
  if (!flying) { rp = moveCapsule(S.rayPos(s - 1 / 30), rp, .3, 1.75, W.col); }
  const rscale = L === 'space' ? 2.0 : 1, rf = rayFrame(s, ci, rp);
  const draws = [];
  const rayVis = !!rf && !(L === 'core' && false);
  app.ray.mesh.visible = rayVis; app.ray.shadow.visible = rayVis && !W.noShadow && !flying;
  if (rf) { const pxW = clamp(rf.vb[2] * K * (app.H * .5 / Math.tan(cam.fov * Math.PI / 360)) / Math.max(1, cam.position.distanceTo(rp)) * rscale * q.sprite * 1.1, 200, 1400 * q.sprite); draws.push(app.ray.draw(rf.svg.replace(/width="10" height="10"/, `width="${Math.round(pxW)}" height="${Math.round(pxW * rf.vb[3] / rf.vb[2])}"`), rf.vb, pxW)); app.ray.mat.color.copy(W.tint); app.ray.place(rp, ci, rscale); }
  // ---- gadis cilik ----
  const g = S.girlState(s); app.girl.mesh.visible = !!g; app.girl.shadow.visible = !!g && !W.noShadow;
  if (g) { const gf = girlFrame(g, s, ci); const pxW = clamp(gf.vb[2] * K * (app.H * .5 / Math.tan(cam.fov * Math.PI / 360)) / Math.max(1, cam.position.distanceTo(g.p)) * q.sprite * 1.1, 200, 1200 * q.sprite); draws.push(app.girl.draw(gf.svg.replace(/width="10" height="10"/, `width="${Math.round(pxW)}" height="${Math.round(pxW * gf.vb[3] / gf.vb[2])}"`), gf.vb, pxW)); app.girl.mat.color.copy(W.tint); app.girl.mat.transparent = g.ghost !== undefined; app.girl.mat.opacity = g.ghost ?? 1; app.girl.mat.alphaTest = g.ghost !== undefined ? .02 : .3; app.girl.place(g.p, ci, 1); }
  // ---- NPC ----
  for (const c of app.crowds) { const on = c.W === W && (L === 'outro' ? c.loc === 'outro' : c.loc === L) && s >= c.win[0] - .01 && s <= c.win[1]; c.g.visible = on; if (!on) continue;
    c.cr.begin(); const o = {}; for (let i = 0; i < c.n; i++) { sample(c.sim, i, s, o); const gy = W.col.groundY(o.x, o.z); if (Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < 1.7) continue; const a = screenAngle(Math.sin(o.head), Math.cos(o.head), ci), v = viewIndex(a), sc = .93 + .14 * ((i * 37) % 10) / 10;
      let act, ph; if (o.state === 100) { act = 'walk'; ph = Math.floor(o.dist / .78 * 8); } else if (o.state >= 200) { act = o.state === 201 ? 'takut' : 'kaget'; ph = Math.floor(s * 4 + i); } else { act = c.acts[o.state] || 'idle'; ph = Math.floor(s * 2.5 + i); }
      c.cr.push(o.x, gy, o.z, act, v, ph, sc, ci); } c.cr.end(); }
  // ---- aura emas ----
  const au = S.auraState(s), A = app.aura; A.mesh.visible = au.on && L === 'core' || (au.on && L === 'space');
  if (au.on) { A.u.uT.value = s; A.u.uInt.value = au.int * .45; A.u.uFlick.value = au.flick; A.u.uCrack.value = au.crack; A.u.uCol.value.setRGB(...au.col); A.mesh.position.copy(rp).add(new THREE.Vector3(0, .95 * rscale, 0)).addScaledVector(ci.fwd, .1).addScaledVector(new THREE.Vector3().subVectors(cam.position, rp).normalize(), .05); A.mesh.quaternion.copy(ci.quat); A.mesh.scale.set(au.size * 1.3 * 1.6, au.size * 1.5 * 1.6, 1); }
  // ---- dunia ----
  const cs = S.coreState(s), ex = S.bhExit(s);
  if (L === 'heaven') { const gl = s < 82 ? 1 : s < 102 ? 1 + sstep(82, 102, s) * .35 : 1.35 + sstep(102, 117.4, s) * .6; W.update(s, wt, cam, { holyGlow: gl, holyScale: 1 + (gl - 1) * .25 }); }
  else if (L === 'core') { const u = W.u; u.uRing.value = cs.ring; u.uSpin.value = cs.spin; u.uHeat.value = cs.heat; u.uFlick.value = cs.flick; u.uHum.value = cs.hum; u.uGold.value = cs.gold; u.uTT.value = cs.tt; W.threads.uniforms.uAmt.value = cs.thr; W.light.intensity = 10 + 30 * cs.gold + 30 * cs.heat; W.light.color.setHex(cs.heat > .3 ? 0xff5a20 : 0xffb060); W.update(s, wt, cam); }
  else if (L === 'space') { W.flash.h.material.opacity = ex.flash; W.flash.m.opacity = ex.jets * .12; W.bhU.uGold.value = ex.flash * .8; W.bhU.uDark.value = 0; const tr = W.trail; const u = inv(502.8, 504.7, s); tr.visible = s > 502.7 && s < 505.2; if (tr.visible) { const a = V3(900, 460, 500), b = V3(-30, 292, 150), p1 = a.clone().lerp(b, u), p0 = a.clone().lerp(b, Math.max(0, u - .35)), d = p1.clone().sub(p0), len = d.length() + 1; const x = d.clone().normalize(), z = cam.position.clone().sub(p1).normalize(), y = new THREE.Vector3().crossVectors(z, x).normalize(), z2 = new THREE.Vector3().crossVectors(x, y); tr.position.copy(p1.clone().add(p0).multiplyScalar(.5)); tr.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z2)); tr.scale.set(len * 1.5, 26, 1); tr.material.opacity = .95 * (1 - sstep(.88, 1, u)); }
    if (s >= 500.4 && s < 500.75) { /* kilat teleport */ } W.update(s, wt, cam); }
  else W.update(s, wt, cam);
  // ---- pasca-proses ----
  const preset = { day: [.35, .3], void: [.8, .6], heaven: [.5, .12], night: [.4, .35], space: [.95, .25], core: [.6, .55], alley: [.7, .5], outro: [.4, .35] }[L];
  P.bloom.strength = preset[0] * (L === 'heaven' ? (s > 100 ? 1.1 : 1) : 1); P.bloom.threshold = L === 'heaven' ? 1.0 : .82; P.vig.uniforms.uVig.value = preset[1]; P.vig.uniforms.uTime.value = s * 7;
  P.vig.uniforms.uTint.value.set(1, 1 - cs.heat * .12 * (L === 'core' ? 1 : 0), 1 - cs.heat * .22 * (L === 'core' ? 1 : 0));
  const fd = S.fadeAt(s); P.vig.uniforms.uFade.value = fd.a; P.vig.uniforms.uFadeCol.value.set(...fd.c);
  P.bokeh.uniforms.focus.value = rig.focus; P.bokeh.uniforms.aperture.value = (L === 'space' || L === 'core') ? .00004 : .00011; P.bokeh.uniforms.maxblur.value = .0065;
  P.ssao.enabled = q.ssao && ['day', 'night', 'alley', 'outro', 'heaven'].includes(L); P.ssao.uniforms.uNear.value = cam.near; P.ssao.uniforms.uFar.value = cam.far;
  app.renderer.toneMappingExposure = { heaven: .8, night: 1.15, alley: 1.2, day: 1.05 }[L] ?? 1.0;
  // debug
  app.dbg.visible = app.debug; if (app.debug) { app.dbgRay.visible = !flying; app.dbgRay.position.set(rp.x, rp.y + .875, rp.z); app.dbgGirl.visible = !!g; if (g) app.dbgGirl.position.set(g.p.x, g.p.y + .875, g.p.z); const gp = app.dbgLine.geometry.attributes.position; gp.setXYZ(0, rig.dbg.from.x, rig.dbg.from.y, rig.dbg.from.z); gp.setXYZ(1, rig.dbg.to.x, rig.dbg.to.y, rig.dbg.to.z); gp.needsUpdate = true; app.dbgLine.material.color.setHex(rig.dbg.hit ? 0xff3030 : 0xffff00); }
  await Promise.all(draws);
  P.comp.render(dt);
  app.s = s;
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
app.renderAt = renderAt;
app.still = async (s) => { app.dirty = false; while (app.busy) await new Promise(r => setTimeout(r, 20)); app.rig.lastT = null; await renderAt(s, 1 / 30); await renderAt(s, 1 / 30); return s; };

// ---------------- pemutar ----------------
let playing = false, T = 0, lastNow = 0, busy = false; app.dirty = true; const audio = () => $('au');
let cueI = 0, subOn = qs.get('sub') !== '0';
function sub(s) { const C = DATA.cues; if (!(C[cueI] && s >= C[cueI][1] - .05)) cueI = 0; let t = ''; for (let i = cueI; i < C.length; i++) { if (C[i][1] - .05 > s) break; cueI = i; if (s <= C[i][2] + .25) { t = C[i][3]; } } $('sub').textContent = subOn ? t : ''; }
function ui(s) { sub(s); $('scrub').value = s + S.INTRO; const a = S.ACTS.filter(x => s >= x.s0 - .5).pop(); const m = Math.floor((s + 3) / 60), sec = ((s + 3) % 60).toFixed(1).padStart(4, '0'); $('tl').textContent = `${m}:${sec} / SRT ${s.toFixed(2)}s · ${s < 0 ? 'INTRO' : s > S.NARR ? 'OUTRO' : (a ? a.name : '')}`; }
async function loop(now) {
  requestAnimationFrame(loop); if (busy || !app.rig || !(playing || app.dirty)) return; app.dirty = false; const dt = Math.min(.05, (now - lastNow) / 1000 || 0); lastNow = now; busy = app.busy = true;
  try { let s = app.s ?? -S.INTRO; if (playing) { const au = audio(); if (s >= 0 && s < S.NARR && au.readyState > 1) { if (au.paused) { au.currentTime = s; au.play().catch(() => { }); } else s = au.currentTime; } else { if (!au.paused) au.pause(); s += dt; } if (s >= S.NARR + S.OUTRO) { playing = false; s = S.NARR + S.OUTRO; $('pp').textContent = '▶'; } else if (s >= S.NARR && !audio().paused) audio().pause(); }
    await renderAt(s, dt); ui(s); } catch (e) { console.error(e); $('err').textContent = String(e && e.stack || e); }
  busy = app.busy = false;
}
app.seek = (s) => { const au = audio(); s = clamp(s, -S.INTRO, S.NARR + S.OUTRO); app.s = s; if (s >= 0 && s < S.NARR) au.currentTime = s; if (!playing) au.pause(); app.rig.lastT = null; app.dirty = true; };
function bind() {
  $('sb').onclick = () => { subOn = !subOn; $('sb').style.opacity = subOn ? 1 : .5; app.dirty = true; };
  $('pp').onclick = () => { playing = !playing; $('pp').textContent = playing ? '❚❚' : '▶'; if (!playing) audio().pause(); else if (app.s >= S.NARR + S.OUTRO - .1) app.seek(-S.INTRO); };
  $('scrub').max = TOTAL; $('scrub').step = .01; $('scrub').oninput = e => app.seek(+e.target.value - S.INTRO);
  const box = $('acts'); S.ACTS.forEach(a => { const b = document.createElement('button'); b.textContent = 'Act ' + a.n; b.onclick = () => app.seek(a.s0 - .3); box.appendChild(b); }); const bi = document.createElement('button'); bi.textContent = 'Intro'; bi.onclick = () => app.seek(-S.INTRO); box.prepend(bi); const bo = document.createElement('button'); bo.textContent = 'Outro'; bo.onclick = () => app.seek(S.NARR); box.appendChild(bo);
  $('q').value = qs.get('q') || 'high'; $('q').onchange = e => { const u = new URL(location.href); u.searchParams.set('q', e.target.value); location.href = u.toString(); };
  addEventListener('keydown', e => { if (e.key === 's' || e.key === 'S') { subOn = !subOn; $('sb').style.opacity = subOn ? 1 : .5; app.dirty = true; }
    if (e.key === 'g' || e.key === 'G') { app.debug = !app.debug; app.dirty = true; } if (e.code === 'Space') { e.preventDefault(); $('pp').click(); } if (e.key === 'ArrowRight') app.seek((app.s ?? 0) + 5); if (e.key === 'ArrowLeft') app.seek((app.s ?? 0) - 5); });
}
init().then(() => { bind(); app.ready = true; requestAnimationFrame(loop); }).catch(e => { $('err').textContent = String(e && e.stack || e); console.error(e); });
