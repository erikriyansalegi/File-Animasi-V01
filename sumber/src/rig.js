// Rig kamera sinematik: shot list sinkron SRT, CatmullRomCurve3, damping eksponensial, handheld shake (noise),
// anti-clipping (obstacle raycast + floor clamp, lerp halus). Terpisah dari fisika karakter & animasi.
import * as THREE from 'three';
import { clamp, lerp, ease, noise1 } from './util.js';
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
export class Shot {
  // o: {p:[[x,y,z]..] posisi, l:[[x,y,z]..] titik tatap, fov:[a,b], shake, rel:'ray'|'girl'|..., ease:bool, dutch, focus}
  constructor(t0, t1, o) { this.t0 = t0; this.t1 = t1; this.o = o; this.cp = new THREE.CatmullRomCurve3(o.p.map(V3), false, 'centripetal'); this.cl = new THREE.CatmullRomCurve3(o.l.map(V3), false, 'centripetal'); if (o.p.length < 2) { this.cp = { getPoint: (u, v) => v.copy(V3(o.p[0])) }; } if (o.l.length < 2) { this.cl = { getPoint: (u, v) => v.copy(V3(o.l[0])) }; } }
  at(t, rel) {
    let u = clamp((t - this.t0) / (this.t1 - this.t0)); if (this.o.ease !== false) u = ease(u);
    const p = new THREE.Vector3(), l = new THREE.Vector3(); this.cp.getPoint(u, p); this.cl.getPoint(u, l);
    if (this.o.rel) { const r = rel(this.o.rel, t); p.add(r); l.add(rel(this.o.relL || this.o.rel, t)); }
    const f = this.o.fov || [50, 50];
    return { pos: p, look: l, fov: lerp(f[0], f[1], u), shake: this.o.shake ?? 0, focusK: this.o.focusK, aperture: this.o.ap, dutch: this.o.dutch || 0 };
  }
}
export class CameraRig {
  constructor(camera, shots, colliders, relFn) {
    this.cam = camera; this.shots = shots.sort((a, b) => a.t0 - b.t0); this.col = colliders; this.rel = relFn;
    this.p = new THREE.Vector3(); this.l = new THREE.Vector3(); this.fov = 50; this.init = false; this.ray = new THREE.Raycaster(); this.dbg = { hit: false, from: new THREE.Vector3(), to: new THREE.Vector3() };
    this.focus = 6; this.lastT = null; this.off = new THREE.Vector3();
  }
  shotAt(t) { let s = this.shots[0]; for (const x of this.shots) if (t >= x.t0) s = x; return s; }
  raw(t) { return this.shotAt(t).at(Math.min(t, this.shotAt(t).t1), this.rel); }
  // satu langkah damping (dt<=0.05)
  step(t, dt, snap) {
    const sh0 = this.shotAt(t); if (sh0 !== this.lastShot) { if (sh0.o.cut) snap = true; this.lastShot = sh0; }
    const r = this.raw(t), k = snap || !this.init ? 1e6 : 1;
    const lam = (this.shotAt(t).o.damp ?? 7);
    this.p.x = THREE.MathUtils.damp(this.p.x, r.pos.x, lam * k, dt); this.p.y = THREE.MathUtils.damp(this.p.y, r.pos.y, lam * k, dt); this.p.z = THREE.MathUtils.damp(this.p.z, r.pos.z, lam * k, dt);
    this.l.x = THREE.MathUtils.damp(this.l.x, r.look.x, lam * 1.4 * k, dt); this.l.y = THREE.MathUtils.damp(this.l.y, r.look.y, lam * 1.4 * k, dt); this.l.z = THREE.MathUtils.damp(this.l.z, r.look.z, lam * 1.4 * k, dt);
    this.fov = THREE.MathUtils.damp(this.fov, r.fov, 6 * k, dt); this.cur = r; this.init = true;
  }
  // seek: jalankan ulang damping dari ~1,2 dtk sebelumnya (deterministik)
  settle(t) { this.init = false; const n = 36, dt = 1 / 30; for (let i = n; i >= 0; i--) { this.step(Math.max(0, t - i * dt), dt, i === n); } this.lastT = t; }
  update(t, dt) {
    dt = Math.min(dt, 0.05); if (this.lastT === null || Math.abs(t - this.lastT) > 0.25) this.settle(t); else this.step(t, dt, false);
    this.lastT = t; const r = this.cur;
    // anti-clipping: sinar dari titik fokus ke posisi ideal kamera
    const ideal = this.p.clone(), focus = this.l.clone(); const dir = ideal.clone().sub(focus), dist = dir.length(); dir.normalize();
    this.ray.set(focus, dir); this.ray.far = dist; this.ray.near = 0.05;
    const hits = this.ray.intersectObjects(this.col.meshes, false); let target = ideal.clone(); this.dbg.hit = false;
    if (hits.length && !this.shotAt(t).o.noclip) { const h = hits[0]; target = focus.clone().addScaledVector(dir, Math.max(0.25, h.distance - 0.28)); this.dbg.hit = true; }
    this.off.lerp(target.clone().sub(ideal), 1 - Math.exp(-14 * dt)); if (this.lastHit !== this.dbg.hit && this.dbg.hit) this.off.copy(target.clone().sub(ideal));
    this.lastHit = this.dbg.hit; const cp = ideal.add(this.off);
    // floor clamp: raycast ke bawah dari kamera
    const g = this.col.groundY(cp.x, cp.z); let floorY = g; this.ray.set(new THREE.Vector3(cp.x, cp.y + 0.5, cp.z), new THREE.Vector3(0, -1, 0)); this.ray.far = 60;
    const fh = this.ray.intersectObjects(this.col.meshes, false); if (fh.length) floorY = Math.max(floorY, fh[0].point.y);
    const minY = floorY + (this.shotAt(t).o.minH ?? 0.35); if (cp.y < minY) cp.y = lerp(cp.y, minY, 0.85);
    this.dbg.from.copy(focus); this.dbg.to.copy(cp);
    // handheld shake (noise frekuensi rendah pada rotasi)
    const c = this.cam, sh = (r.shake || 0);
    c.position.copy(cp); c.fov = this.fov; c.updateProjectionMatrix(); c.lookAt(this.l);
    if (sh > 0) { const e = new THREE.Euler(noise1(t * 1.3 + 7) * 0.006 * sh, noise1(t * 1.1 + 31) * 0.008 * sh, noise1(t * .9 + 53) * 0.004 * sh); c.quaternion.multiply(new THREE.Quaternion().setFromEuler(e)); c.position.x += noise1(t * 2.1 + 3) * 0.012 * sh; c.position.y += noise1(t * 1.7 + 9) * 0.01 * sh; }
    if (r.dutch) c.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r.dutch));
    c.updateMatrixWorld(true);
    this.focus = clamp(c.position.distanceTo(this.l), 0.8, 400);
  }
}
