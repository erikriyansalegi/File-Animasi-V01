// Fisika & tabrakan (dipisah dari kamera/animasi). Capsule collider karakter vs kotak environment (AABB).
// Semua fungsi murni: posisi skrip -> posisi terkoreksi (deterministik, aman untuk seek).
import * as THREE from 'three';
export const DT_MAX = 0.05;                  // clamp delta waktu (anti-tunneling)
export class Colliders {
  constructor() { this.boxes = []; this.meshes = []; this.floors = []; }
  // kotak dunia: pusat (x,y,z) ukuran (w,h,d); y = pusat. block=false => hanya raycast kamera.
  box(x, y, z, w, h, d, opt = {}) {
    const b = { minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2, walk: !!opt.walk };
    this.boxes.push(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); m.visible = false; m.updateMatrixWorld(true);
    m.userData.col = true; this.meshes.push(m); return b;
  }
  floor(x0, x1, z0, z1, y) { this.floors.push({ x0, x1, z0, z1, y }); }
  groundY(x, z) { let y = this.base ?? 0; for (const f of this.floors) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) y = Math.max(y, f.y); return y; }
}
// dorong lingkaran (kapsul dilihat dari atas) keluar dari kotak yang beririsan secara vertikal
export function pushOut(p, r, h, col) {
  let hit = false;
  for (let it = 0; it < 3; it++) for (const b of col.boxes) {
    if (b.walk) continue;
    if (p.y + h < b.minY + 0.05 || p.y > b.maxY - 0.05) continue;
    const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
    let dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
    else { // pusat di dalam kotak: keluar lewat sisi terdekat
      const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bt = b.maxZ - p.z, m = Math.min(l, rr, t, bt);
      if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r;
    }
  }
  return hit;
}
// gerak dari 'a' ke 'b' dengan sub-step (anti-tunneling); mengembalikan posisi akhir + kunci lantai
export function moveCapsule(a, b, r, h, col, out = new THREE.Vector3()) {
  const dist = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(dist / (r * 0.5)));
  out.copy(a);
  for (let i = 1; i <= n; i++) { out.x = a.x + (b.x - a.x) * i / n; out.z = a.z + (b.z - a.z) * i / n; out.y = a.y + (b.y - a.y) * i / n; pushOut(out, r, h, col); }
  const g = col.groundY(out.x, out.z); if (out.y < g) out.y = g;
  return out;
}
