// Simulasi kerumunan NPC (di-bake saat load, deterministik, 30 Hz) -> pencarian posisi/aksi per waktu => timeline bisa di-seek.
import * as THREE from 'three';
import { rng } from './util.js';
import { pushOut } from './phys.js';
export function simulate(cfg) {
  const R = rng(cfg.seed), F = Math.ceil((cfg.t1 - cfg.t0) * 30) + 2, n = cfg.n, S = 5, buf = new Float32Array(n * F * S), tmp = new THREE.Vector3();
  const ag = []; const acts = cfg.acts;                    // acts: daftar nama aksi idle
  for (let i = 0; i < n; i++) { const [x, z] = cfg.spawn(R, i); ag.push({ x, z, gx: x, gz: z, vx: 0, vz: 0, head: R() * 6.283, sp: cfg.speed[0] + R() * (cfg.speed[1] - cfg.speed[0]), wait: R() * 3, act: Math.floor(R() * acts.length), dist: R() * 10, state: 0, lookT: 0 }); }
  const pos = new THREE.Vector3();
  for (let f = 0; f < F; f++) {
    const t = cfg.t0 + f / 30, dt = 1 / 30;
    for (let i = 0; i < n; i++) {
      const a = ag[i]; let frozen = false, fx = 0, fz = 0;
      for (const e of cfg.events || []) if (t >= e.t0 && t <= e.t1) { const d = Math.hypot(a.x - e.x, a.z - e.z); if (d < e.r) { frozen = true; fx = e.x; fz = e.z; a.reac = e.act || 'kaget'; } }
      let tx = 0, tz = 0, moving = false;
      if (frozen) { a.wait = .5; const ang = Math.atan2(fx - a.x, fz - a.z); a.head += Math.atan2(Math.sin(ang - a.head), Math.cos(ang - a.head)) * Math.min(1, dt * 8); a.vx *= .8; a.vz *= .8; }
      else { a.reac = null;
        if (a.wait > 0) { a.wait -= dt; a.vx *= .85; a.vz *= .85; if (a.wait <= 0) { const g = cfg.goal(R, a, t); a.gx = g[0]; a.gz = g[1]; a.sp = cfg.speed[0] + R() * (cfg.speed[1] - cfg.speed[0]); } }
        else { const dx = a.gx - a.x, dz = a.gz - a.z, d = Math.hypot(dx, dz); if (d < .35) { a.wait = cfg.pause[0] + R() * (cfg.pause[1] - cfg.pause[0]); a.act = Math.floor(R() * acts.length); } else { tx = dx / d * a.sp; tz = dz / d * a.sp; moving = true; } }
        a.vx += (tx - a.vx) * Math.min(1, dt * 6); a.vz += (tz - a.vz) * Math.min(1, dt * 6);
        // pemisahan antar-NPC
        for (let j = 0; j < n; j++) if (j !== i) { const b = ag[j], dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz; if (d2 < .5 && d2 > 1e-6) { const d = Math.sqrt(d2), k = (.7 - d) / d * .9; a.vx += dx * k * dt * 6; a.vz += dz * k * dt * 6; } }
      }
      const px = a.x, pz = a.z; pos.set(a.x + a.vx * dt, 0, a.z + a.vz * dt); pushOut(pos, .26, 1.75, cfg.col); if (cfg.clamp) { const c = cfg.clamp(pos.x, pos.z); pos.x = c[0]; pos.z = c[1]; }
      a.x = pos.x; a.z = pos.z; const sp = Math.hypot(a.x - px, a.z - pz) / dt; a.dist += sp * dt;
      if (sp > .25 && !frozen) { const h = Math.atan2(a.vx, a.vz); a.head += Math.atan2(Math.sin(h - a.head), Math.cos(h - a.head)) * Math.min(1, dt * 10); a.state = 100; }
      else { a.state = a.reac ? 200 + (a.reac === 'takut' ? 1 : 0) : a.act; if (!frozen && cfg.lookAt) { const l = cfg.lookAt(a, t); if (l) { const ang = Math.atan2(l[0] - a.x, l[1] - a.z); a.head += Math.atan2(Math.sin(ang - a.head), Math.cos(ang - a.head)) * Math.min(1, dt * 2.5); } } }
      const o = (i * F + f) * S; buf[o] = a.x; buf[o + 1] = a.z; buf[o + 2] = a.head; buf[o + 3] = a.state; buf[o + 4] = a.dist;
    }
  }
  return { n, F, S, buf, t0: cfg.t0, t1: cfg.t1, acts, y: cfg.y || 0 };
}
// ambil keadaan agen i pada waktu t (interpolasi linear; heading interpolasi sudut)
export function sample(sim, i, t, out = {}) {
  const f = Math.max(0, Math.min(sim.F - 2, (t - sim.t0) * 30)), f0 = Math.floor(f), k = f - f0, a = (i * sim.F + f0) * sim.S, b = a + sim.S, B = sim.buf;
  out.x = B[a] + (B[b] - B[a]) * k; out.z = B[a + 1] + (B[b + 1] - B[a + 1]) * k; let dh = B[b + 2] - B[a + 2]; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); out.head = B[a + 2] + dh * k; out.state = B[a + 3]; out.dist = B[a + 4] + (B[b + 4] - B[a + 4]) * k; return out;
}
