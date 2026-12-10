// Karakter 2D (puppet SVG) -> sprite billboard. Karakter dari zip dipakai APA ADANYA; putaran hanya lewat parameter rig (by/hy).
import * as THREE from 'three';
import V from '../vendor/load.js';
export const K = 0.003;                       // meter per unit SVG (tinggi tokoh utama ~1,7 m)
export const FLOOR = 527;                     // y lantai di ruang SVG
export const Ray = V.U, Npc = V.N, Girl = V.G;
const strip = s => s.replace(/<ellipse id="[^"]*floor-shadow"[^>]*\/>/, '');
const imgCache = { n: 0 };
export async function rasterize(svg, w, h, cv) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const img = new Image(); img.decoding = 'sync'; img.src = url;
  try { await img.decode(); } catch (e) { await new Promise(r => { img.onload = r; img.onerror = r; }); }
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(url);
}
export const VIEWS = [0, 45, 90, 135, 180, -135, -90, -45];   // by/hy per tampak (0 depan, 90 samping kanan layar, 180 belakang)
// sudut tampak di layar: 0 = menuju kamera, 90 = ke kanan layar, 180 = menjauhi kamera, 270 = ke kiri layar
export function viewIndex(screenAngleDeg) { const a = ((screenAngleDeg % 360) + 360) % 360; return Math.round(a / 45) % 8; }
// arah hadap di layar dari vektor kecepatan DUNIA dikurangi orientasi kamera (tiap frame): (vx,vz) dunia
export function screenAngle(vx, vz, cam) {
  const fx = cam.fwd.x, fz = cam.fwd.z, rx = cam.right.x, rz = cam.right.z;      // kamera pada bidang tanah
  const sx = vx * rx + vz * rz, sz = vx * fx + vz * fz;                          // sx: ke kanan layar, sz: menjauhi kamera
  return Math.atan2(sx, -sz) * 180 / Math.PI;                                    // 0 = menuju kamera
}
// ---------- builder state pose ----------
export function locoState(C, by, ph, spd, over = {}) {
  const S = C.Poses.state('santai', ph, { blink: true }); const m = Math.min(1, spd);
  Object.assign(S, { by, hy: by, feet: spd, fp: ph, lean: spd > 1 ? 9 : 1.5, sq: 0, hLz: 100 + 52 * Math.sin(ph + Math.PI) * m, hRz: 100 + 52 * Math.sin(ph) * m }, over);
  return S;
}
export function poseState(C, id, t, by, over = {}, opt = {}) {
  const S = C.Poses.state(id, t, Object.assign({ lt: t }, opt)); if (by !== undefined && by !== null) { S.by = by; S.hy = by; } Object.assign(S, over); return S;
}
export function puppetSVG(C, S, vb, w, h, uid) { return strip(C.Puppet.doc(S, { vb, w, h, uid })); }

// ---------- sprite tunggal (tokoh utama, gadis cilik) ----------
export class Sprite {
  constructor(name, color = 0xffffff) {
    this.name = name; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 8;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.3, transparent: false, color, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    this.vb = [0, 0, 1, 1]; this.busy = false; this.mesh.name = name;
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.55 }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.renderOrder = 1; this.shadow.scale.set(1, 0.55, 1);
  }
  async draw(svg, vb, pxW) {
    const q64 = v => Math.ceil(v / 64) * 64, w = q64(Math.max(16, pxW)), h = q64(Math.max(16, pxW * vb[3] / vb[2]));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; this.tex.dispose(); }
    await rasterize(svg, w, h, this.cv); this.tex.needsUpdate = true; this.vb = vb;
  }
  place(feet, cam, scale = 1, pivotX = 179) {
    const [x, y, w, h] = this.vb; const cx = x + w / 2, cy = y + h / 2;
    const off = new THREE.Vector3().addScaledVector(cam.rightV, (cx - pivotX) * K * scale).addScaledVector(cam.upV, (FLOOR - cy) * K * scale);
    this.mesh.position.copy(feet).add(off); this.mesh.quaternion.copy(cam.quat); this.mesh.scale.set(w * K * scale, h * K * scale, 1);
    this.shadow.position.set(feet.x, feet.y + 0.012, feet.z);
  }
}
let _st; export function shadowTex() {
  if (_st) return _st; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(.55, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _st = new THREE.CanvasTexture(c); return _st;
}
// info kamera untuk menaruh billboard (tegak lurus menghadap kamera)
export function camInfo(camera) {
  camera.updateMatrixWorld(true);
  const q = camera.quaternion.clone(), r = new THREE.Vector3(1, 0, 0).applyQuaternion(q), u = new THREE.Vector3(0, 1, 0).applyQuaternion(q), f = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
  const fg = new THREE.Vector3(f.x, 0, f.z).normalize(), rg = new THREE.Vector3(r.x, 0, r.z).normalize();
  return { quat: q, rightV: r, upV: u, fwd: fg, right: rg, pos: camera.position.clone() };
}

// ---------- atlas NPC putih (di-bake sekali, lalu instancing) ----------
export const NPC_VB = [-40, -130, 440, 690];
const ACTS = {   // aksi -> [pose id | 'walk', jumlah fase, kecepatan fase]
  walk: ['walk', 8], idle: ['santai', 2], kaget: ['kaget', 2], tepuk: ['tepuk_tangan', 4], bicara: ['bicara', 4], halo: ['halo', 4], sorak: ['sorak', 4], bosan: ['ngantuk', 2], takut: ['takut', 2], pikir: ['pikir', 2],
};
export const ACT_LIST = Object.keys(ACTS);
export async function bakeNPC(fw = 160, onProgress = () => {}) {
  const fh = Math.round(fw * NPC_VB[3] / NPC_VB[2]), cols = Math.floor(4096 / fw);
  const total = ACT_LIST.reduce((a, k) => a + ACTS[k][1] * 8, 0), rows = Math.ceil(total / cols);
  const cv = document.createElement('canvas'); cv.width = cols * fw; cv.height = rows * fh; const cx = cv.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = fw; tmp.height = fh;
  const map = {}; let n = 0;
  for (const k of ACT_LIST) {
    const [id, ph] = ACTS[k]; map[k] = [];
    for (let p = 0; p < ph; p++) { map[k][p] = [];
      for (let v = 0; v < 8; v++) {
        const by = VIEWS[v]; const S = id === 'walk' ? locoState(Npc, by, p * Math.PI * 2 / ph, 1) : poseState(Npc, id, p * (id === 'bicara' ? 0.27 : 0.5) + 0.2, by, {});
        await rasterize(puppetSVG(Npc, S, NPC_VB.join(' '), fw, fh, 'n'), fw, fh, tmp);
        const col = n % cols, row = Math.floor(n / cols); cx.drawImage(tmp, col * fw, row * fh);
        map[k][p][v] = new THREE.Vector4(col * fw / cv.width, 1 - (row + 1) * fh / cv.height, fw / cv.width, fh / cv.height); n++;
      } }
    onProgress(n / total);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex, map, fw, fh };
}
export class Crowd {
  constructor(atlas, max, color = 0xffffff, shadows = true) {
    this.atlas = atlas; this.max = max; this.n = 0;
    const g = new THREE.PlaneGeometry(1, 1); this.rect = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('aRect', this.rect);
    const m = new THREE.MeshBasicMaterial({ map: atlas.tex, alphaTest: 0.35, color, side: THREE.DoubleSide, fog: true });
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRect;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = uv * aRect.zw + aRect.xy;\n#endif'); };
    this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 2; this.mat = m;
    this.shadow = null; if (shadows) { this.shadow = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 16), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.5 }), max); this.shadow.count = 0; this.shadow.renderOrder = 1; this.shadow.frustumCulled = false; }
    this._m = new THREE.Matrix4(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3(); this._q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  }
  group() { const g = new THREE.Group(); g.add(this.mesh); if (this.shadow) g.add(this.shadow); return g; }
  begin() { this.n = 0; }
  push(x, y, z, act, view, phase, scale, cam) {
    const i = this.n++; if (i >= this.max) { this.n = this.max; return; }
    const [vx, vy, vw, vh] = NPC_VB; const cx = vx + vw / 2, cy = vy + vh / 2, a = this.atlas.map[act]; const ph = a[((Math.floor(phase) % a.length) + a.length) % a.length];
    const r = ph[view]; this.rect.setXYZW(i, r.x, r.y, r.z, r.w);
    this._p.set(x, y, z).addScaledVector(cam.rightV, (cx - 179) * K * scale).addScaledVector(cam.upV, (FLOOR - cy) * K * scale);
    this._s.set(vw * K * scale, vh * K * scale, 1); this._m.compose(this._p, cam.quat, this._s); this.mesh.setMatrixAt(i, this._m);
    if (this.shadow) { this._p.set(x, y + 0.012, z); this._s.set(scale * 0.95, scale * 0.55, 1); this._m.compose(this._p, this._q2, this._s); this.shadow.setMatrixAt(i, this._m); }
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.rect.needsUpdate = true; if (this.shadow) { this.shadow.count = this.n; this.shadow.instanceMatrix.needsUpdate = true; } }
}
