// Surga: cahaya tanpa bayangan (tidak ada castShadow, tidak ada blob shadow), marmer, awan, taman keemasan, Kehadiran Suci di ujung.
import * as THREE from 'three';
import { Colliders } from './phys.js';
import * as TX from './tex.js';
import { rng } from './util.js';
import { motes, shaft, skyDome } from './fx.js';
export function buildHeaven(app) {
  const scene = new THREE.Scene(), col = new Colliders(), r = rng(21), W = { scene, col, tint: new THREE.Color(0xfff7ea), anim: [], noShadow: true };
  scene.environment = app.env; scene.environmentIntensity = .35; scene.fog = new THREE.FogExp2(0xf1d7a6, .0075); scene.background = new THREE.Color(0xf1d7a6);
  scene.add(skyDome(0x86bdee, 0xf5d9a8, 0xf0d29c)); const add = (o) => { scene.add(o); return o; };
  const M = TX.marble(); const floorM = new THREE.MeshStandardMaterial({ map: M.map, normalMap: M.normal, normalScale: new THREE.Vector2(.6, .6), roughness: .38, metalness: .05, color: 0xdccfb8, envMapIntensity: .8 });
  const fl = add(new THREE.Mesh(new THREE.CircleGeometry(95, 96), floorM)); fl.rotation.x = -Math.PI / 2; M.map.repeat.set(26, 26); M.bump.repeat.set(26, 26);
  for (const [rad, w] of [[16, .18], [34, .24], [58, .3]]) { const rg = new THREE.Mesh(new THREE.RingGeometry(rad, rad + w, 96), new THREE.MeshStandardMaterial({ color: 0xe8c36a, metalness: .9, roughness: .25, emissive: 0x8a6a1a, emissiveIntensity: .35 })); rg.rotation.x = -Math.PI / 2; rg.position.y = .01; add(rg); }
  // awan rendah mengelilingi tepi
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xfff0d0, emissiveIntensity: .22 });
  for (let i = 0; i < 160; i++) { const a = r() * 6.283, rr = 92 + r() * 70, s = 7 + r() * 16; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(s, app.q.geo + 1), cm); c.position.set(Math.cos(a) * rr, -s * .55 + r() * 3, Math.sin(a) * rr); c.scale.y = .45; add(c); }
  // pilar marmer dua baris menuju Kehadiran Suci (z negatif)
  const colM = new THREE.MeshStandardMaterial({ map: M.map, roughness: .3, metalness: .05, color: 0xffffff });
  for (let z = -2; z >= -52; z -= 8) for (const x of [-10, 10]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.55, .62, 11, 48), colM); c.position.set(x, 5.5, z); add(c); const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, .5, 1.7), colM); cap.position.set(x, 11.2, z); add(cap); const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, .5, 1.7), colM); base.position.set(x, .25, z); add(base); col.box(x, 5.5, z, 1.3, 11, 1.3);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(21, .7, 1.2), colM); lintel.position.set(0, 11.7, z); if (z % 16 === -2 % 16 || true) add(lintel); }
  const gate = new THREE.Mesh(new THREE.TorusGeometry(16, .45, 16, 96, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf6dc8a, metalness: .85, roughness: .25, emissive: 0xc9a13b, emissiveIntensity: .5 })); gate.position.set(0, 0, -34); add(gate);
  // pohon emas-putih
  const trunkM = new THREE.MeshStandardMaterial({ color: 0xcdbfa6, roughness: .8 }), leafM = [0xfff1b8, 0xffe08a, 0xfff8e0].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .7, emissive: c, emissiveIntensity: .12 }));
  const spots = []; for (let i = 0; i < 46; i++) { const a = r() * 6.283, rr = 18 + r() * 62; const x = Math.cos(a) * rr, z = Math.sin(a) * rr - 6; if (Math.abs(x) < 13 && z < 6 && z > -60) continue; spots.push([x, z]); }
  for (const [x, z] of spots) { const h = 3 + r() * 3.2; const t = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, h, 8), trunkM); t.position.set(x, h / 2, z); add(t); col.box(x, 1.4, z, .7, 2.8, .7); for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + r() * 1.1, app.q.geo), leafM[k % 3]); l.position.set(x + (r() - .5) * 2.4, h + r() * 1.8, z + (r() - .5) * 2.4); add(l); W.anim.push(tt => { l.position.y += Math.sin(tt * .7 + x) * .0008; }); } }
  // air mancur & bangku & pedestal
  for (const [x, z] of [[-22, 10], [24, 6], [0, 14]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, .8, 36), colM); b.position.set(x, .4, z); add(b); const w = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, .1, 36), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: .02, metalness: .3, emissive: 0x6fb2e0, emissiveIntensity: .25 })); w.position.set(x, .78, z); add(w);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.3, .45, 3.4, 12), colM); p.position.set(x, 2.1, z); add(p); const j = new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xaee0ff, emissiveIntensity: 1.5 })); j.position.set(x, 4.0, z); add(j); col.box(x, 1, z, 7.2, 2, 7.2); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, rr = 26, x = Math.cos(a) * rr, z = Math.sin(a) * rr + 4; if (Math.abs(x) < 11 && z < 0) continue; const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, .5, .7), colM); b.position.set(x, .3, z); b.rotation.y = -a + Math.PI / 2; add(b); col.box(x, .3, z, 2.2, .6, .8); }
  // lentera melayang (aditif)
  const gt = TX.glowTex('rgba(255,240,200,1)', 'rgba(255,200,120,0)'); const lan = [];
  for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0xffe2a0, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.8 + r() * 1.6); const bx = (r() - .5) * 90, by = 2 + r() * 14, bz = -r() * 70 + 10; s.position.set(bx, by, bz); add(s); W.anim.push(tt => { s.position.y = by + Math.sin(tt * .5 + i) * .6; s.position.x = bx + Math.sin(tt * .3 + i * 2) * .5; }); }
  // Kehadiran Suci: bola cahaya hangat + halo + berkas radial
  const hp = new THREE.Group(); hp.position.set(0, 7.5, -66); add(hp);
  const core = new THREE.Mesh(new THREE.SphereGeometry(3.4, 48, 32), new THREE.MeshBasicMaterial({ color: 0xfff7e0, fog: false })); hp.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTex('rgba(255,244,214,1)', 'rgba(255,214,140,0)', 256), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55, fog: false })); halo.scale.setScalar(34); hp.add(halo);
  const halo2 = halo.clone(); halo2.material = halo.material.clone(); halo2.material.opacity = .1; halo2.scale.setScalar(80); hp.add(halo2);
  const rays = []; for (let i = 0; i < 14; i++) { const s = shaft(70, .4, 5 + r() * 5, 0xffe3a6, .1); s.rotation.x = Math.PI / 2 + (r() - .5) * .5; s.rotation.z = (r() - .5) * 1.4; s.position.set(0, 0, 0); hp.add(s); rays.push(s); }
  const hl = new THREE.PointLight(0xffe2b0, 160, 140, 1.6); hp.add(hl); W.holy = hp; W.holyCore = core; W.holyHalo = [halo, halo2]; W.holyLight = hl; W.holyRays = rays;
  scene.add(new THREE.HemisphereLight(0xfff6e4, 0xe6d6b8, .8)); const d = new THREE.DirectionalLight(0xffeccc, .7); d.position.set(10, 30, 40); scene.add(d);
  W.motes = motes(320, [60, 22, 60], 0xfff0c0, .12, .7, 9); W.motes.material.uniforms.uDrift.value.set(.12, -.1, .02); scene.add(W.motes);
  W.update = (t, wt, cam, k = {}) => { const p = 1 + .03 * Math.sin(t * 1.7); hp.scale.setScalar(p * (k.holyScale ?? 1)); halo.material.opacity = Math.min(1, .55 * (k.holyGlow ?? 1)); halo2.material.opacity = Math.min(.6, .1 * (k.holyGlow ?? 1)); hl.intensity = 160 * (k.holyGlow ?? 1);
    W.motes.material.uniforms.uT.value = t; W.motes.material.uniforms.uCam.value.copy(cam.position); W.motes.material.uniforms.uPx.value = app.px; for (const a of W.anim) a(t); for (const s of rays) s.material.uniforms.uT.value = t; };
  return W;
}
export function buildAlley(app) {
  const scene = new THREE.Scene(), col = new Colliders(), r = rng(33), W = { scene, col, tint: new THREE.Color(0x98a4c8), anim: [], night: true };
  scene.environment = app.env; scene.environmentIntensity = .3; scene.background = new THREE.Color(0x05070c); scene.fog = new THREE.FogExp2(0x070a12, .045);
  const std = o => new THREE.MeshStandardMaterial(o), add = (o, c = true) => { o.castShadow = c; o.receiveShadow = true; scene.add(o); return o; };
  const A = TX.asphalt([5, 3], 4), br = TX.brick([5, 3.2], 8, "#4a2a22"), br2 = TX.brick([5, 3.2], 9, '#5a4a40');
  const gm = std({ map: A.map, normalMap: A.normal, normalScale: new THREE.Vector2(1.3, 1.3), roughnessMap: A.rough, roughness: .25, metalness: .1, color: 0x8a8a96 }); const g = new THREE.Mesh(new THREE.PlaneGeometry(40, 4.6), gm); g.rotation.x = -Math.PI / 2; g.position.set(2, 0, 0); add(g, false);
  const wallA = std({ map: br.map, normalMap: br.normal, normalScale: new THREE.Vector2(1.6, 1.6), roughness: .8 }), wallB = std({ map: br2.map, normalMap: br2.normal, normalScale: new THREE.Vector2(1.6, 1.6), roughness: .8 });
  const wN = new THREE.Mesh(new THREE.BoxGeometry(40, 16, .6), wallA); wN.position.set(2, 8, -2.6); add(wN); col.box(2, 8, -2.6, 40, 16, .6);
  const wS = new THREE.Mesh(new THREE.BoxGeometry(40, 16, .6), wallB); wS.position.set(2, 8, 2.6); add(wS); col.box(2, 8, 2.6, 40, 16, .6);
  const endW = new THREE.Mesh(new THREE.BoxGeometry(.6, 16, 5.6), wallA); endW.position.set(-17.8, 8, 0); add(endW); col.box(-17.8, 8, 0, .6, 16, 5.6);
  col.box(2, 17, 0, 40, .4, 5.6, { }); // atap imajiner (hanya raycast kamera)
  const metal = std({ color: 0x3a3f46, metalness: .8, roughness: .45 });
  // tempat sampah besar, tong, kardus, pipa, tangga darurat, kabel
  for (const [x, z, w, c] of [[-9, -1.9, 2.4, 0x2f5d3a], [9, 1.9, 2.4, 0x2d4a6a], [13, -1.9, 2, 0x5a2d2d]]) { const d = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, 1.1), std({ color: c, roughness: .55, metalness: .3 })); d.position.set(x, .68, z); add(d); col.box(x, .68, z, w, 1.4, 1.1); const lid = new THREE.Mesh(new THREE.BoxGeometry(w + .05, .08, 1.15), metal); lid.position.set(x, 1.4, z); add(lid); }
  for (const [x, z] of [[-3, -2.1], [5, 2.1], [-13, 2.0], [16, -2.0]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .9, 14), std({ color: 0x555, metalness: .7, roughness: .5 })); b.position.set(x, .46, z); add(b); col.box(x, .46, z, .7, .9, .7); }
  for (let i = 0; i < 18; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(.5 + r() * .4, .3 + r() * .3, .4 + r() * .3), std({ color: 0xa88a5a, roughness: .95 })); k.position.set(-14 + r() * 8, .2, (r() < .5 ? -1 : 1) * (1.2 + r())); k.rotation.y = r() * 3; add(k); }
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 14, 8), metal); p.position.set(-14 + i * 6 + r() * 2, 7, -2.25); add(p); const p2 = p.clone(); p2.position.z = 2.25; add(p2); }
  for (let i = 0; i < 3; i++) { const fx = -9 + i * 9, fe = new THREE.Group(); for (let k = 0; k < 4; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(3, .08, 1.0), metal); pl.position.set(fx, 4 + k * 3, 1.95); fe.add(pl); const rail = new THREE.Mesh(new THREE.BoxGeometry(3, .06, .05), metal); rail.position.set(fx, 4.9 + k * 3, 1.5); fe.add(rail); } scene.add(fe); }
  const wire = new THREE.LineBasicMaterial({ color: 0x05050a }); for (let i = 0; i < 7; i++) { const pts = []; const x = -14 + i * 5; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(new THREE.Vector3(x + u * 4, 11 - Math.sin(u * Math.PI) * 1.1, -2.3 + u * 4.6)); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire)); }
  // talang berkarat meneteskan air (di atas titik merosot)
  const gut = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 6, 10), std({ color: 0x7a4a2a, roughness: .9, metalness: .5 })); gut.rotation.z = Math.PI / 2; gut.position.set(0, 8.6, -2.2); add(gut);
  const drips = new THREE.InstancedMesh(new THREE.SphereGeometry(.025, 6, 6), new THREE.MeshBasicMaterial({ color: 0xbfd6ff }), 14), dm = new THREE.Matrix4(); W.anim.push(tt => { for (let i = 0; i < 14; i++) { const ph = ((tt * .9 + i * .37) % 1.4) / 1.4; dm.makeTranslation(-1.4 + i * .22, 8.55 - ph * ph * 8.4, -2.0); drips.setMatrixAt(i, dm); } drips.instanceMatrix.needsUpdate = true; }); scene.add(drips);
  // puddles + riak
  const pud = std({ color: 0x03050a, roughness: .03, metalness: .3, transparent: true, opacity: .8, envMapIntensity: 1.6 }); for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(.5 + r() * 1.1, 24), pud); p.rotation.x = -Math.PI / 2; p.position.set(-14 + r() * 28, .012, (r() - .5) * 3.4); p.scale.x = 1.5; scene.add(p); }
  // papan neon berkedip & lampu dinding & cahaya kota di ujung gang
  const neon = new THREE.Mesh(new THREE.BoxGeometry(1.8, .5, .08), new THREE.MeshStandardMaterial({ color: 0x110011, emissive: 0xff2a8a, emissiveIntensity: 3 })); neon.position.set(7, 5.2, 2.28); scene.add(neon); const nl = new THREE.PointLight(0xff2a8a, 30, 14, 1.6); nl.position.set(7, 5.0, 1.6); scene.add(nl);
  const lamp = new THREE.PointLight(0xffc98a, 22, 18, 1.5); lamp.position.set(-2, 5.5, -1.2); lamp.castShadow = true; lamp.shadow.mapSize.set(app.q.shadow / 2, app.q.shadow / 2); lamp.shadow.bias = -.0005; scene.add(lamp); const lh = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); lh.position.copy(lamp.position); scene.add(lh);
  const blue = new THREE.PointLight(0x5a78d8, 18, 16, 1.5); blue.position.set(-9, 3.5, 0); scene.add(blue);
  scene.add(new THREE.HemisphereLight(0x3a4a78, 0x14161e, .55)); const cityGlow = new THREE.Mesh(new THREE.PlaneGeometry(12, 14), new THREE.MeshBasicMaterial({ color: 0xffb86a, transparent: true, opacity: .75, fog: false })); cityGlow.position.set(24, 7, 0); cityGlow.rotation.y = -Math.PI / 2; scene.add(cityGlow);
  const sh = shaft(10, .3, 3, 0xffcf8a, .2); sh.position.set(-2, 8.6, -1.2); scene.add(sh);
  const steam = motes(90, [16, 5, 6], 0xcfd8e8, .35, .18, 4); steam.material.uniforms.uDrift.value.set(.1, .3, 0); scene.add(steam);
  const {rain} = require_fx(); W.rain = rain(4200, [24, 18, 12], 17, .6, 0x9db6e8, .32); scene.add(W.rain);
  W.motes = motes(120, [22, 9, 6], 0xffe2b0, .05, .5, 8); scene.add(W.motes);
  W.update = (t, wt, cam) => { W.rain.material.uniforms.uT.value = wt; W.rain.material.uniforms.uCam.value.copy(cam.position); for (const m of [W.motes, steam]) { m.material.uniforms.uT.value = t; m.material.uniforms.uCam.value.copy(cam.position); m.material.uniforms.uPx.value = app.px; } sh.material.uniforms.uT.value = t;
    const fl = (Math.sin(t * 37) > .8 && Math.sin(t * 3.1) > .5) ? .25 : 1; neon.material.emissiveIntensity = 3 * fl; nl.intensity = 30 * fl; for (const a of W.anim) a(t); };
  return W;
}
import { rain as _rain } from './fx.js'; function require_fx() { return { rain: _rain }; }
