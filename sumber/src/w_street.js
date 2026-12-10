// Dunia jalan kota basah (siang mendung = intro/kecelakaan; malam = kembali ke Bumi & penutup). PBR, bayangan lembut, kabel, genangan, debu.
import * as THREE from 'three';
import { Colliders } from './phys.js';
import * as TX from './tex.js';
import { rng } from './util.js';
import { rain, motes, shaft } from './fx.js';

export function buildStreet(app, night) {
  const scene = new THREE.Scene(), col = new Colliders(), r = rng(night ? 11 : 7), W = { scene, col, night, tint: new THREE.Color(night ? 0xa9b4d6 : 0xe4e9f0), anim: [] };
  scene.environment = app.env; scene.environmentIntensity = night ? .35 : .55;
  scene.background = new THREE.Color(night ? 0x070a12 : 0x9aa6b2); scene.fog = new THREE.FogExp2(night ? 0x0a0f1c : 0x9aa6b2, night ? .017 : .013);
  const add = (o, cast = true, rec = true) => { o.castShadow = cast; o.receiveShadow = rec; scene.add(o); return o; };
  const box = (w, h, d, mat, x, y, z, solid = false, cast = true) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), cast); m.position.set(x, y, z); if (solid) col.box(x, y, z, w, h, d); return m; };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  // ---- permukaan ----
  const A = TX.asphalt([14, 2.2]), CN = TX.concrete([22, 2]);
  const road = std({ map: A.map, normalMap: A.normal, normalScale: new THREE.Vector2(1.2, 1.2), roughnessMap: A.rough, roughness: night ? .45 : .55, metalness: .05, color: night ? 0x9a9aa4 : 0xbfc4cc });
  const rd = add(new THREE.Mesh(new THREE.PlaneGeometry(220, 9.2), road), false); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0, 0);
  const sw = std({ map: CN.map, normalMap: CN.normal, normalScale: new THREE.Vector2(1, 1), roughness: .7, color: night ? 0x9aa0b0 : 0xd0d4da });
  for (const s of [-1, 1]) { box(220, .15, 3.9, sw, 0, .075, s * 6.55, false, false); box(220, .22, .22, std({ color: 0x777b80, roughness: .8 }), 0, .09, s * 4.7, false, false); col.floor(-110, 110, s > 0 ? 4.6 : -8.5, s > 0 ? 8.5 : -4.6, .15); }
  // marka jalan + zebra cross (di x=0)
  const [mc, g] = (() => { const c = document.createElement('canvas'); c.width = 2048; c.height = 256; return [c, c.getContext('2d')]; })();
  g.clearRect(0, 0, 2048, 256); g.fillStyle = 'rgba(235,235,225,.85)'; for (let i = 0; i < 40; i++) g.fillRect(i * 51 + 5, 124, 30, 8); g.fillStyle = 'rgba(240,200,60,.85)'; g.fillRect(0, 8, 2048, 4); g.fillRect(0, 244, 2048, 4);
  const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace; const mk = add(new THREE.Mesh(new THREE.PlaneGeometry(220, 9.0), new THREE.MeshStandardMaterial({ map: mt, transparent: true, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), false); mk.rotation.x = -Math.PI / 2; mk.position.y = .006;
  const [zc, zg] = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; return [c, c.getContext('2d')]; })(); zg.fillStyle = 'rgba(240,240,232,.86)'; for (let i = 0; i < 8; i++) zg.fillRect(8, i * 64 + 6, 240, 38);
  const zt = new THREE.CanvasTexture(zc); zt.colorSpace = THREE.SRGBColorSpace; const zb = add(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9), new THREE.MeshStandardMaterial({ map: zt, transparent: true, roughness: .45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })), false); zb.rotation.x = -Math.PI / 2; zb.rotation.z = Math.PI / 2; zb.rotation.z = 0; zb.rotation.x = -Math.PI / 2; zb.position.set(0, .008, 0);
  zb.geometry = new THREE.PlaneGeometry(3.4, 9.0); zb.rotation.set(-Math.PI / 2, 0, 0);
  // ---- gedung ----
  const sides = [-1, 1], bmats = [];
  for (let k = 0; k < 4; k++) { const F = TX.facade(night, 30 + k, ['#8a8f98', '#9a8f84', '#7c8794', '#a09a90'][k], 6, 11), bm = TX.noiseMap(40 + k, [3, 6]);
    bmats.push(std({ map: F.map, emissiveMap: F.emi, emissive: night ? 0xffffff : 0x111111, emissiveIntensity: night ? 1.0 : .25, bumpMap: bm, bumpScale: 1.6, roughness: .75, metalness: .05 })); }
  const brk = TX.brick([6, 4], 5, '#7a4535'); const brickM = std({ map: brk.map, normalMap: brk.normal, normalScale: new THREE.Vector2(1.6, 1.6), roughness: .85 });
  for (const s of sides) { let x = -104; while (x < 104) { const w = 9 + r() * 6, h = 13 + r() * 28, tall = r() < .7; const m = tall ? bmats[Math.floor(r() * 4)].clone() : brickM.clone();
      if (tall) { m.map = m.map.clone(); m.map.repeat.set(Math.max(1, Math.round(w / 8)) / 1, Math.max(1, Math.round(h / 12))); m.emissiveMap = m.map; m.map.needsUpdate = true; }
      const b = box(w - .4, h, 14, m, x + w / 2, h / 2, s * 16.2, true, true); if (!tall) { m.map.repeat.set(w / 4, h / 4); }
      // etalase toko di lantai dasar + papan neon
      const hue = r(), sg = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w - 2, 5), .7, .2), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color().setHSL(hue, .9, .55), emissiveIntensity: night ? 3.2 : .8 })); sg.position.set(x + w / 2, 3.6, s * 9.0); scene.add(sg);
      const aw = box(Math.min(w - 1, 7), .12, 1.5, std({ color: new THREE.Color().setHSL(hue, .5, .3), roughness: .8 }), x + w / 2, 3.1, s * 8.3, false, true);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w - 1.2, 6), 2.4, .1), new THREE.MeshStandardMaterial({ color: night ? 0x1b2433 : 0x5c6c7c, roughness: .1, metalness: .3, emissive: night ? 0xffd9a0 : 0x000000, emissiveIntensity: night ? .35 : 0 })); gl.position.set(x + w / 2, 1.5, s * 9.03); scene.add(gl);
      { const lm = std({ color: night ? 0x6a6e78 : 0xb7b9be, roughness: .8 }); for (let y = 3.2; y < h; y += app.q.ledge) { const lg = new THREE.Mesh(new THREE.BoxGeometry(w - .2, .16, .5), lm); lg.position.set(x + w / 2, y, s * 9.05); lg.castShadow = true; scene.add(lg); } for (const px of [-.46, .46]) { const pl = new THREE.Mesh(new THREE.BoxGeometry(.5, h, .4), lm); pl.position.set(x + w / 2 + px * (w - 1), h / 2, s * 9.1); scene.add(pl); } const cn = new THREE.Mesh(new THREE.BoxGeometry(w + .2, .7, 1.1), lm); cn.position.set(x + w / 2, h + .2, s * 9.3); cn.castShadow = true; scene.add(cn); }
      // AC, pipa, tangga darurat
      for (let i = 0; i < 3; i++) box(.9, .6, .6, std({ color: 0xbbbbbb, roughness: .6 }), x + 1 + r() * (w - 2), 6 + r() * (h - 8), s * 9.2, false, true);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, h, 20), std({ color: 0x555a60, metalness: .6, roughness: .5 })); pipe.position.set(x + .6, h / 2, s * 9.1); add(pipe);
      x += w; } }
  // gedung latar jauh (ujung jalan)
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) { const h = 30 + r() * 60, b = new THREE.Mesh(new THREE.BoxGeometry(14, h, 16), std({ color: night ? 0x141a2a : 0x7d8996, emissive: night ? 0x2a3350 : 0, emissiveIntensity: .6, roughness: .9 })); b.position.set(sx * (118 + i * 6), h / 2, (r() - .5) * 40); scene.add(b); }
  // ---- tiang lampu, pohon, tempat sampah, bangku, halte ----
  const metal = std({ color: 0x2a2d33, metalness: .7, roughness: .45 }), lampLights = [];
  for (let x = -66; x <= 66; x += 22) for (const s of sides) {
    const z = s * 4.95, pole = box(.14, 6.4, .14, metal, x, 3.2, z, false, true); col.box(x, 3, z, .35, 6, .35);
    const arm = box(.1, .1, 1.8, metal, x, 6.35, z - s * .9, false, true);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.5, .14, .9), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: night ? 0xffd9a0 : 0xdddddd, emissiveIntensity: night ? 6 : .5 })); head.position.set(x, 6.28, z - s * 1.7); scene.add(head);
    if (night) { const sh = shaft(6.2, .15, 2.6, 0xffcf8a, .22); sh.position.set(x, 6.2, z - s * 1.7); scene.add(sh); W.anim.push(t => { sh.material.uniforms.uT.value = t; });
      if (Math.abs(x) <= 22) { const pl = new THREE.SpotLight(0xffd9a0, 70, 28, 1.0, .7, 1.4); pl.position.set(x, 6.2, z - s * 1.7); pl.target.position.set(x, 0, z - s * 4); scene.add(pl, pl.target); pl.castShadow = Math.abs(x) < 1 && s < 0; if (pl.castShadow) { pl.shadow.mapSize.set(app.q.shadow / 2, app.q.shadow / 2); pl.shadow.bias = -.0003; } lampLights.push(pl); } }
  }
  const trunk = std({ color: 0x4a3a2c, roughness: .9 }), leaf = std({ color: night ? 0x1c3a24 : 0x3f6b3a, roughness: .85 });
  for (let x = -77; x <= 77; x += 14) for (const s of sides) { if (Math.abs(x) < 3) continue; const z = s * 7.9; const t = box(.28, 3.4, .28, trunk, x, 1.7, z, false, true); col.box(x, 1.5, z, .5, 3, .5);
    for (let k = 0; k < app.q.leaf; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25 + r() * .5, app.q.geo), leaf); l.position.set(x + (r() - .5) * 1.4, 4 + r() * 1.3, z + (r() - .5) * 1.4); l.castShadow = true; scene.add(l); W.anim.push(tt => { l.rotation.z = Math.sin(tt * .8 + x) * .05; l.position.y += 0; }); } }
  const bin = std({ color: 0x2f5d3a, roughness: .6, metalness: .3 });
  for (const [x, s] of [[-9, -1], [10, 1], [-30, 1], [26, -1], [41, 1], [-44, -1]]) { box(.6, .95, .6, bin, x, .62, s * 5.3, true); }
  for (const [x, s] of [[-6, 1], [13, -1], [-22, -1], [30, 1]]) { box(1.8, .08, .5, std({ color: 0x6b4a2f, roughness: .8 }), x, .55, s * 7.0, false, true); box(1.8, .5, .08, std({ color: 0x6b4a2f, roughness: .8 }), x, .85, s * 7.2, false, true); col.box(x, .5, s * 7.05, 1.9, 1, .6); }
  // halte bus (x=-14, sisi utara)
  { const gx = -14, gz = -7.6, gm = new THREE.MeshPhysicalMaterial({ color: 0x9fc4d8, transmission: .6, roughness: .05, thickness: .1, transparent: true, opacity: .35 });
    box(3.6, .1, 1.3, metal, gx, 2.6, gz, false, true); for (const dx of [-1.7, 1.7]) box(.08, 2.6, .08, metal, gx + dx, 1.3, gz + .5, false, true); const gl = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.2, .04), gm); gl.position.set(gx, 1.2, gz - .55); scene.add(gl);
    box(.7, 1.6, .12, new THREE.MeshStandardMaterial({ color: 0x111, emissive: night ? 0x6fa8ff : 0x88aadd, emissiveIntensity: night ? 2.2 : .5 }), gx + 2.1, 1.2, gz - .3, false, true); col.box(gx, 1.3, gz, 3.8, 2.6, 1.4); box(1.8, .08, .5, std({ color: 0x555a60, metalness: .6, roughness: .4 }), gx, .5, gz - .2, false, true); }
  // lampu lalu lintas & tiang rambu di zebra cross
  for (const [x, z] of [[-2.4, 4.9], [2.4, -4.9]]) { box(.12, 3.6, .12, metal, x, 1.8, z, false, true); col.box(x, 1.8, z, .3, 3.6, .3); const hd = box(.34, .9, .28, std({ color: 0x151515, roughness: .5 }), x, 3.4, z, false, true); for (let i = 0; i < 3; i++) { const lm = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0x000, emissive: [0xff2a1a, 0xffb400, 0x24ff6a][i], emissiveIntensity: i === 0 ? 5 : .15 })); lm.position.set(x, 3.65 - i * .25, z + (z > 0 ? -.15 : .15)); scene.add(lm); } }
  // hidran, tiang kabel & kabel menjuntai melintasi jalan
  for (const [x, s] of [[-12, 1], [18, -1], [-38, 1]]) { const h = box(.28, .7, .28, std({ color: 0xaa2a22, roughness: .5, metalness: .4 }), x, .5, s * 8.1, true); }
  const wireM = new THREE.LineBasicMaterial({ color: 0x0b0b0e });
  for (let i = 0; i < 9; i++) { const x = -60 + i * 15 + r() * 5, y0 = 7.5 + r() * 2.5, pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(new THREE.Vector3(x + (r() - .5) * .02, y0 - 1.1 * Math.sin(u * Math.PI) , -8.9 + u * 17.8)); } const g = new THREE.BufferGeometry().setFromPoints(pts); scene.add(new THREE.Line(g, wireM)); }
  // ---- mobil parkir (sisi selatan jalur) ----
  const carM = (c) => std({ color: c, roughness: .35, metalness: .6 });
  for (const [x, c] of [[-20, 0x7a1f26], [-9, 0x23407a], [14, 0xcfcfd4], [32, 0x2b2b30], [-40, 0x4b6b4a]]) {
    const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(4.2, .8, 1.8), carM(c)); b.position.y = .72; const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, .66, 1.6), new THREE.MeshStandardMaterial({ color: 0x0c1218, roughness: .08, metalness: .6 })); cab.position.set(-.1, 1.4, 0); g.add(b, cab);
    for (const [dx, dz] of [[-1.4, .9], [1.4, .9], [-1.4, -.9], [1.4, -.9]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .24, 32), std({ color: 0x0a0a0a, roughness: .9 })); w.rotation.x = Math.PI / 2; w.position.set(dx, .34, dz); g.add(w); }
    for (const dz of [-.65, .65]) { const tl = new THREE.Mesh(new THREE.BoxGeometry(.06, .2, .35), new THREE.MeshStandardMaterial({ color: 0x300, emissive: 0xff1a1a, emissiveIntensity: night ? 1.6 : .4 })); tl.position.set(-2.12, .85, dz); g.add(tl); }
    g.position.set(x, 0, 3.4); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(g); col.box(x, .9, 3.4, 4.4, 1.8, 2.0); }
  // ---- sampah & micro-details (instancing): daun gugur, kerikil, kertas, gelas ----
  const inst = (geo, mat, n, fn) => { const im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); for (let i = 0; i < n; i++) { fn(p, e, s, i); q.setFromEuler(e); m.compose(p, q, s); im.setMatrixAt(i, m); } im.receiveShadow = true; scene.add(im); return im; };
  const zs = () => { const z = (r() - .5) * 17; return Math.abs(z) < 4.5 ? (z < 0 ? -4.2 : 4.2) + (r() - .5) * 1.4 : z; };
  inst(new THREE.CircleGeometry(.06, 5), new THREE.MeshStandardMaterial({ color: 0x8a5a22, roughness: .9, side: THREE.DoubleSide }), 700, (p, e, s) => { const z = zs(); p.set((r() - .5) * 150, (Math.abs(z) > 4.6 ? .16 : .012), z); e.set(-Math.PI / 2, 0, r() * 6.28); s.setScalar(.6 + r() * 1.2); });
  inst(new THREE.IcosahedronGeometry(.035, 0), std({ color: 0x777777, roughness: .9 }), 500, (p, e, s) => { const z = zs(); p.set((r() - .5) * 150, (Math.abs(z) > 4.6 ? .17 : .02), z); e.set(r() * 3, r() * 3, r() * 3); s.setScalar(.5 + r() * 1.5); });
  inst(new THREE.PlaneGeometry(.14, .1), new THREE.MeshStandardMaterial({ color: 0xdddad0, roughness: .95, side: THREE.DoubleSide }), 90, (p, e, s) => { const z = zs(); p.set((r() - .5) * 140, (Math.abs(z) > 4.6 ? .16 : .012), z); e.set(-Math.PI / 2 + (r() - .5) * .5, 0, r() * 6.28); s.setScalar(.8 + r()); });
  inst(new THREE.CylinderGeometry(.03, .025, .08, 8), new THREE.MeshStandardMaterial({ color: 0xcc3a3a, roughness: .6 }), 40, (p, e, s) => { p.set((r() - .5) * 130, .2, (r() < .5 ? -1 : 1) * (5.2 + r() * 2.5)); e.set(r() * 1.2, 0, r() * 3); s.setScalar(1); });
  // genangan (pantulan) & lubang got
  const pud = new THREE.MeshStandardMaterial({ color: night ? 0x05070c : 0x4b5560, roughness: .04, metalness: .2, transparent: true, opacity: .78, envMapIntensity: 1.6 });
  for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(.6 + r() * 1.6, 28), pud); p.rotation.x = -Math.PI / 2; p.position.set((r() - .5) * 90, .012 + i * .0002, (r() - .5) * 8.2); p.scale.set(1.5 + r(), 1, 1); p.renderOrder = 1; scene.add(p); }
  for (const x of [-18, 6, 24]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .02, 24), std({ color: 0x1b1c1f, metalness: .8, roughness: .5 })); c.position.set(x, .012, 1.0); c.receiveShadow = true; scene.add(c); }
  // ---- cahaya ----
  if (night) { const hl = new THREE.HemisphereLight(0x3a4a78, 0x14161e, .85); scene.add(hl); const key = new THREE.DirectionalLight(0x6a7fc0, .7); key.position.set(-14, 22, 10); scene.add(key); const rim = new THREE.DirectionalLight(0xff9d5c, .5); rim.position.set(18, 10, -12); scene.add(rim); }
  else { const hl = new THREE.HemisphereLight(0xcfdcec, 0x4a4f55, 1.25); scene.add(hl); const key = new THREE.DirectionalLight(0xfff4e2, 1.7); key.position.set(-18, 30, 12); key.castShadow = true; key.shadow.mapSize.set(app.q.shadow, app.q.shadow); key.shadow.camera.left = -34; key.shadow.camera.right = 34; key.shadow.camera.top = 22; key.shadow.camera.bottom = -22; key.shadow.camera.far = 90; key.shadow.bias = -.0004; key.shadow.radius = 5; key.shadow.blurSamples = 12; scene.add(key);
    const fill = new THREE.DirectionalLight(0xb7c9e6, .55); fill.position.set(16, 8, -10); scene.add(fill); const back = new THREE.DirectionalLight(0xffffff, .5); back.position.set(0, 12, -22); scene.add(back); }
  // truk (dipakai adegan kecelakaan di siang hari)
  W.truck = null;
  if (!night) { const g = new THREE.Group(), body = std({ color: 0xc9702b, roughness: .5, metalness: .4 }), cabM = std({ color: 0xe9e9ea, roughness: .35, metalness: .5 });
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 2.5), body); cargo.position.set(2.9, 2.2, 0); const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.3, 2.4), cabM); cab.position.set(-1.1, 1.85, 0);
    const wnd = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.0, 2.1), new THREE.MeshStandardMaterial({ color: 0x0e1a24, roughness: .05, metalness: .8 })); wnd.position.set(-2.2, 2.35, 0); const bump = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, 2.5), std({ color: 0x333, metalness: .7, roughness: .4 })); bump.position.set(-2.3, .62, 0); const chassis = new THREE.Mesh(new THREE.BoxGeometry(7.8, .5, 1.8), std({ color: 0x1a1a1a, roughness: .8 })); chassis.position.set(1.6, .75, 0);
    g.add(cargo, cab, wnd, bump, chassis); const wm = std({ color: 0x0a0a0a, roughness: .9 }); for (const [x, z] of [[-1.4, 1.1], [-1.4, -1.1], [3.2, 1.1], [3.2, -1.1], [4.4, 1.1], [4.4, -1.1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .4, 40), wm); w.rotation.x = Math.PI / 2; w.position.set(x, .55, z); g.add(w); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .42, 12), std({ color: 0x999, metalness: .9, roughness: .3 })); hub.rotation.x = Math.PI / 2; hub.position.set(x, .55, z); g.add(hub); }
    W.headL = []; for (const z of [-.8, .8]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(.1, .3, .4), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 1.6 })); hl.position.set(-2.32, 1.0, z); g.add(hl); const sp = new THREE.SpotLight(0xfff2d0, 60, 40, .5, .6, 1.4); sp.position.set(-2.3, 1.0, z); sp.target.position.set(-14, .2, z); g.add(sp, sp.target); }
    W.brake = []; for (const z of [-1, 1]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(.1, .3, .3), new THREE.MeshStandardMaterial({ color: 0x400, emissive: 0xff1010, emissiveIntensity: 3 })); bl.position.set(6.45, .95, z * .9); g.add(bl); }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.position.set(60, 0, -2.4); scene.add(g); W.truck = g;
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(1, .35), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); sk.rotation.x = -Math.PI / 2; sk.position.y = .012; scene.add(sk); W.skid = sk; W.skid2 = sk.clone(); scene.add(W.skid2); }
  // ---- atmosfer ----
  W.rain = rain(night ? 5200 : 3200, [36, 22, 36], 17, .6, night ? 0x9db6e8 : 0xcfd9e6, night ? .3 : .22); scene.add(W.rain);
  W.motes = motes(night ? 260 : 160, [34, 12, 34], night ? 0xffe2b0 : 0xe6eef7, .05, night ? .55 : .3, 3); scene.add(W.motes);
  W.update = (t, wt, cam) => { W.rain.material.uniforms.uT.value = wt; W.rain.material.uniforms.uCam.value.copy(cam.position); W.motes.material.uniforms.uT.value = t; W.motes.material.uniforms.uCam.value.copy(cam.position); W.motes.material.uniforms.uPx.value = app.px;
    for (const a of W.anim) a(t); if (night) for (const l of lampLights) l.intensity = 70 * (1 + .06 * Math.sin(t * 30 + l.position.x) * (Math.sin(t * 2.3 + l.position.x) > .93 ? 4 : 0.3)); };
  return W;
}
