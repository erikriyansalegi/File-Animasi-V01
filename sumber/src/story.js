// Naskah adegan Act 1-5: lokasi, lintasan aktor (fungsi murni waktu SRT 's'), pose, kamera, efek.
import * as THREE from 'three';
import { clamp, lerp, sstep, inv, ease } from './util.js';
export const INTRO = 3, OUTRO = 3, NARR = 555.68;
export const ACTS = [   // batas act = nomor cue SRT (lihat README)
  { n: 1, name: 'Act 1: Jalan, Surga, Kembali', cue: [1, 59], s0: 0.08, s1: 150.02 },
  { n: 2, name: 'Act 2: Terbang ke Cygnus X-1', cue: [60, 86], s0: 150.94, s1: 221.78 },
  { n: 3, name: 'Act 3: Menyelam ke Lubang Hitam', cue: [87, 138], s0: 223.12, s1: 340.22 },
  { n: 4, name: 'Act 4: Inti Singularitas', cue: [139, 187], s0: 341.26, s1: 457.82 },
  { n: 5, name: 'Act 5: Keluar & Gang', cue: [188, 229], s0: 458.48, s1: 555.22 },
];
export const LOCS = [['day', -3, 16.6], ['void', 16.6, 25.96], ['heaven', 25.96, 118.38], ['night', 118.38, 168.6], ['space', 168.6, 229.34], ['core', 229.34, 472.66], ['space', 472.66, 505.9], ['alley', 505.9, NARR], ['night', NARR, NARR + OUTRO + .1]];
export const locAt = s => { let l = LOCS[0][0]; for (const x of LOCS) if (s >= x[1]) l = x[0]; return l; };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// interpolasi kunci [s,x,y,z] dengan smoothstep antar segmen
export function path(keys, s) { if (s <= keys[0][0]) return V(keys[0][1], keys[0][2], keys[0][3]); for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (s <= b[0]) { const u = sstep(a[0], b[0], s); return V(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)); } } const e = keys[keys.length - 1]; return V(e[1], e[2], e[3]); }
export const lin = (keys, s) => { if (s <= keys[0][0]) return V(keys[0][1], keys[0][2], keys[0][3]); for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (s <= b[0]) { const u = inv(a[0], b[0], s); return V(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)); } } const e = keys[keys.length - 1]; return V(e[1], e[2], e[3]); };
const tab = (T, s) => { let r = T[0]; for (const x of T) if (s >= x[0]) r = x; return r; };
export const wtime = s => s < 5.4 ? s : s < 15 ? 5.4 + (s - 5.4) * .35 : 8.76 + (s - 15) * .8;   // waktu dunia (slow-mo 5,4-15 dtk)

// ---------- TRUK ----------
const TRUCK = [[-3, 86], [0, 60], [2.5, 42], [5.4, 22], [9, 9], [12, 3.4], [14.8, .9], [15.0, .4], [16.5, -.6], [30, -.8]];
export function truckX(s) { let a = TRUCK[0]; for (let i = 0; i < TRUCK.length - 1; i++) { const x = TRUCK[i], y = TRUCK[i + 1]; if (s <= y[0]) return lerp(x[1], y[1], sstep(x[0], y[0], s)) + 2.3; } return TRUCK[TRUCK.length - 1][1] + 2.3; }

// ---------- TOKOH UTAMA ----------
const RAYDAY = [[-3, 8.5, .15, -5.9], [8.24, 8.5, .15, -5.9], [9.9, 3.2, .15, -5.4], [11.3, .55, 0, -3.25], [15.0, .55, 0, -3.25], [16.5, -3.6, 1.6, -3.0]];
const RAYHV = [[25.96, 0, 3.2, 18], [30.3, 0, 0, 18], [41, -6, 0, 14], [50, -14, 0, 6], [55.8, -12, 0, 4], [58.7, -12, 0, 4], [66, 6, 0, -4], [71.7, 0, 0, -8], [82.0, 0, 0, -30], [118.4, 0, 0, -30.5]];
const RAYNT = [[118.38, -1, 7, .8], [119.2, -1, 0, .8], [150.9, -1, 0, .8], [156, 2.5, 0, 1.6], [160, -3, 0, 1.2], [164.4, -1, 0, .8]];
const RAYSP = [[168.6, 0, 331, 0], [170, 60, 335, 0], [172, 420, 340, 4], [173.5, 760, 336, -6], [175.9, 2150, 322, -4], [177.2, 3100, 328, 6], [180, 4250, 324, 0], [181.8, 4800, 330, 3], [183.5, 5550, 325, -3], [190, 7300, 326, 0], [222.9, 7300, 326, 0], [229.34, 11705, 20, 0]];
const RAYAL = [[505.9, 4, 3.5, 0], [506.5, 4, 0, 0], [516.3, 4, 0, 0], [518.0, 1.0, 0, -1.7], [548.0, 1.0, 0, -1.7]];
const RAYEXIT = [[472.66, 11800, 326, 0], [479.3, 11700, 326, 0], [483, 11300, 345, 22], [486.28, 11150, 345, 22], [505, 11150, 345, 22]];
export function rayPos(s) {
  const L = locAt(s);
  if (L === 'day') return lin(RAYDAY, s);
  if (L === 'void') return V(0, 1.2 + .1 * Math.sin(s), 0);
  if (L === 'heaven') return path(RAYHV, s);
  if (L === 'night' && s > 500) { const u = inv(NARR, NARR + 3, s); return V(lerp(-4.5, 2.2, u), .15, -5.9); }
  if (L === 'night') { const p = path(RAYNT, s); if (s > 166.2) p.y += .5 * 5.5 * (s - 166.2) ** 2 * (s > 166.2); return p; }
  if (L === 'core') { const p = V(0, 1.2 + .12 * Math.sin(s * .8), 0); if (s > 458.5) { const u = inv(458.5, 472.5, s), a = u * u * 22; p.x = Math.sin(a) * 3 * (1 - u * .2); p.z = Math.cos(a) * 3 * (1 - u * .2) - 3; } return p; }
  if (L === 'space') return s >= 472 ? lin(RAYEXIT, s) : lin(RAYSP, s);
  if (L === 'alley') return path(RAYAL, s);
  return V(0, 0, 0);
}
export const rayHeadingFD = (s) => { const a = rayPos(s - .06), b = rayPos(s + .06); const dx = b.x - a.x, dz = b.z - a.z; return Math.hypot(dx, dz) > .02 ? Math.atan2(dx, dz) : null; };
const PI = Math.PI;
// tabel pose: [s, id, over, headingDunia?]
const POSE = {
  day: [[-3, 'santai', {}, -PI / 2], [4, 'kaget', {}, -PI / 2], [8.24, 'RUN'], [11.3, 'santai', { lean: 16, hLz: 170, hRz: 170, hLy: -10, hRy: -10, hLx: -40, hRx: 40 }, Math.atan2(-.3, -1)], [13.5, 'kaget', {}, PI / 2], [15.0, 'jerit', {}, PI / 2]],
  void: [[16.6, 'melayang', {}, 0]],
  heaven: [[25.96, 'melayang', {}, 0], [30.3, 'santai', {}, 0], [36.3, 'kaget', {}, 0], [41.1, 'WALK'], [55.84, 'ngantuk', {}, 0], [58.7, 'WALK'], [65.3, 'pikir', {}, 0], [71.0, 'ide', {}, 0], [73.3, 'WALK'], [82.4, 'santai', { hp: 28, lean: 13 }, -PI], [97.8, 'curiga', {}, -PI], [102, 'terharu', {}, -PI], [112, 'bicara', {}, -PI]],
  night: [[118.38, 'kaget_loncat', {}, 0], [121.2, 'POWER', 'aura'], [132.3, 'santai', {}, 0], [135.26, 'sorak', {}, 0], [140.76, 'bicara', {}, 0], [150.94, 'pikir', {}, 0], [156, 'WALK'], [160.5, 'pikir', {}, 0], [163.5, 'santai', { hp: -22 }, 0], [164.4, 'POWER', 'terbang'], [166.4, 'melayang', {}, 0]],
  space: [[168.6, 'FLY'], [190, 'FLYIDLE'], [202.76, 'merinding', {}, PI / 2], [213.5, 'FLYIDLE'], [223.12, 'FLY']],
  core: [[229.34, 'melayang', {}, 0], [232.04, 'kesakitan', {}, 0], [245.4, 'kaget', {}, 0], [247.6, 'tutup_mata', { hLx: -80, hLy: -130, hRx: 80, hRy: -130 }, 0], [253.3, 'kesakitan', { hLx: -170, hRx: 170, hLy: -40, hRy: -40 }, 0], [261.58, 'marah', { lean: 8 }, 0], [271.0, 'bangga', {}, 0], [272.88, 'ngakak', {}, 0], [278.86, 'datar', {}, PI], [289.58, 'kaget', {}, PI], [305.0, 'pikir', {}, PI], [317.72, 'jerit', {}, 0], [326.4, 'sedih', {}, 0], [335.2, 'jerit_lebay', {}, 0], [341.26, 'angkat_tangan', { hRy: -120, hRx: 120 }, 0], [345.88, 'bingung', {}, 0], [347.3, 'pusing', {}, 0], [360.0, 'jerit', {}, 0], [363.88, 'kesakitan', { hLy: -70, hRy: -70 }, 0], [374.4, 'takut', {}, 0], [380.5, 'malu', {}, 0], [384.12, 'santai', { etype: 6, lidL: 0, lidR: 0 }, 0], [405.78, 'terharu', {}, 0], [425.9, 'ide', {}, 0], [445.0, 'sedih', { hp: 25 }, 0], [458.48, 'santai', { lean: 6 }, 0], [472.2, 'kaget_loncat', {}, 0]],
  alley: [[505.9, 'kaget_loncat', {}, 0], [508, 'capek', {}, 0], [516.3, 'WALK'], [518.0, 'capek', { sq: .22, lean: 10 }, PI / 2 * 0 + 0], [520.5, 'capek', { sq: .32, lean: 6 }, 0], [527.64, 'santai', { hp: -28, sq: .3 }, 0], [530.5, 'tawa', { sq: .3 }, 0], [533, 'santai', { sq: .3, hRy: -110, hRx: 60, hRz: 60 }, 0], [535.16, 'lega', { sq: .3 }, 0], [540.38, 'datar', { sq: .3 }, 0], [547.8, 'bangga', { sq: .12 }, 0], [551, 'bangga', {}, PI / 2]],
  outro: [[NARR, 'TIRED']],
};
export function rayPose(s) { const L = (locAt(s) === 'night' && s > 500) ? 'outro' : locAt(s); return { L, e: tab(POSE[L], s) }; }
export function aliveRay(s) { return !((s >= 16.6 && s < 17 && false)); }
// ---------- GADIS CILIK ----------
export function girlState(s) {
  const L = locAt(s);
  if (L === 'day') {
    if (s < 11.3) return { p: V(-1.0, 0, -3.0), pose: 'menangis_keras', head: PI / 2 - .4 };
    if (s < 13.5) { const u = inv(11.3, 13.5, s); return { p: V(lerp(-.6, -1.8, u), (1 - Math.pow(2 * u - 1, 2)) * 1.0 + .15 * u, lerp(-3.1, -6.6, u)), pose: 'jerit_lebay', head: Math.atan2(-1.2, -3.5) }; }
    return { p: V(-1.8, .15, -6.6), pose: s < 15 ? 'kaget' : 'menangis_keras', head: PI / 2 };
  }
  if (L === 'core') { if ((s > 326 && s < 335) || (s > 395 && s < 404)) return { p: V(-2.4, 1.0, 1.2), pose: 'sedih', head: 0, ghost: s < 335 ? sstep(326, 328, s) * (1 - sstep(333, 335, s)) : sstep(395, 397, s) * (1 - sstep(402, 404, s)) }; }
  return null;
}
// ---------- KEADAAN INTERIOR LUBANG HITAM ----------
export function coreState(s) {
  const k = (a, b, c, d) => lerp(c, d, sstep(a, b, s));
  let ring = s < 238 ? k(229.34, 238, 2.3, 1.2) : s < 289.6 ? k(238, 289.6, 1.2, .8) : s < 305 ? k(289.6, 305, .8, .2) : k(305, 340, .2, .1);
  const spin = s < 289 ? k(229, 289, .4, 3) : s < 305 ? k(289, 305, 3, 14) : k(305, 340, 14, 6);
  let heat = s < 350 ? 0 : s < 366 ? k(350, 366, 0, 1) : s < 384 ? 1 : k(384, 392, 1, 0);
  const flick = s > 289 && s < 342 ? 1 : 0;
  const hum = s > 405.78 && s < 458 ? sstep(405.78, 412, s) : 0;
  const thr = k(425.9, 436, 0, 1) * (1 - sstep(472, 472.66, s)); let gold = s > 414 ? sstep(414, 430, s) : 0;
  if (s > 340) ring = Math.min(ring, .1 + .02 * Math.sin(s));
  if (s > 458) ring = k(458, 472, .1, .9);       // ring melebar saat melontar keluar
  return { ring, spin, heat, flick, hum, thr, gold, tt: s < 289 ? s : 289 + (s - 289) * (1 + 2 * sstep(289, 305, s)) };
}
export function auraState(s) {   // aura emas (perisai) di sekitar tokoh utama (hanya dalam lubang hitam & sesudahnya)
  if (s >= 238.84 && s < 384) { let int = .85 + .15 * Math.sin(s * 9), flick = 0, crack = 0;
    if (s >= 238.84 && s < 245.4) flick = sstep(238.84, 245, s); if (s >= 245.4 && s < 261.58) { flick = .6; crack = sstep(245.4, 246.6, s) * .55; }
    if (s >= 261.58 && s < 271) { int = 1.7; crack = .15; flick = 0; } if (s >= 271 && s < 363.88) { int = 1.0; crack = 0; }
    if (s >= 363.88) { crack = sstep(363.88, 376, s); flick = .5; int = lerp(1, .7, sstep(363.88, 384, s)); }
    if (s >= 380) int *= 1 - sstep(380, 384, s); return { on: true, int, flick, crack, col: [1, .8, .25], size: 3.4 }; }
  if (s >= 405.78 && s < 472.2) { const w = sstep(405.78, 425, s); const sz = s > 465 ? lerp(3, .5, sstep(465, 472, s)) : 3; return { on: true, int: .25 + .35 * w + (s > 465 ? 2 * sstep(465, 472, s) : 0), flick: 0, crack: 0, col: [1, .78, .3], size: sz }; }
  if (s >= 486 && s < 500.5) return { on: true, int: .5 * (1 - sstep(496, 500.5, s)), flick: .3, crack: .6, col: [.35, .35, .38], size: 3.2 };
  return { on: false };
}
export function bhExit(s) { return { flash: s >= 472.66 && s < 480 ? (s < 473.5 ? sstep(472.66, 473.2, s) : 1 - sstep(473.5, 479, s)) : 0, jets: s >= 474.6 && s < 485 ? sstep(474.6, 476, s) * (1 - sstep(479, 485, s)) : 0 }; }
// ---------- EFEK LAYAR (fade) ----------
const FADES = [ [[0, 0, 0], [[-3, 1], [-2.0, 0]]], [[1, 1, 1], [[14.9, 0], [15.05, .85], [15.6, 0]]], [[0, 0, 0], [[15.6, 0], [16.6, 1], [18.6, .0]]], [[0, 0, 0], [[24.6, 0], [25.9, 1], [26.4, 1], [27.8, 0]]],
  [[1, 1, 1], [[116.6, 0], [117.38, .8], [118.4, .85], [119.0, 0]]], [[1, 1, 1], [[167.9, 0], [168.4, .8], [169.0, 0]]], [[1, 1, 1], [[229.0, 0], [229.4, .7], [230.2, 0]]],
  [[1, .9, .6], [[472.4, 0], [472.8, .85], [473.9, 0]]], [[.6, .85, 1], [[503.0, 0], [503.4, .8], [504.2, 0]]], [[1, 1, 1], [[500.4, 0], [500.7, .85], [501.2, 0]]], [[0, 0, 0], [[NARR + OUTRO - 1.4, 0], [NARR + OUTRO, 1]]], [[0, 0, 0], [[505.5, 0], [505.9, .9], [506.6, 0]]],
  [[1, 1, 1], [[245.3, 0], [245.45, .6], [245.8, 0]]], [[1, 1, 1], [[246.4, 0], [246.55, .6], [246.9, 0]]] ];
export function fadeAt(s) { let best = { a: 0, c: [0, 0, 0] }; for (const [c, k] of FADES) { let a = 0; if (s >= k[0][0] && s <= k[k.length - 1][0]) { for (let i = 0; i < k.length - 1; i++) if (s <= k[i + 1][0]) { a = lerp(k[i][1], k[i + 1][1], inv(k[i][0], k[i + 1][0], s)); break; } } if (a > best.a) best = { a, c }; } return best; }

// ---------- KAMERA ----------
// bentuk: [t0,t1,{p:[..],l:[..],fov:[a,b],rel,shake,cut,damp,...}]
const P = (...a) => a;
export const SHOTS = {
  day: [
    [-3, 0.08, { p: [P(26, 9, 14), P(14, 5.5, 11)], l: [P(0, 1.5, -3), P(1, 1.4, -3.5)], fov: [55, 50], shake: .2 }],
    [0.08, 3.0, { cut: true, p: [P(5.5, 1.0, -3.1), P(5.0, 1.0, -3.1)], l: [P(34, 1.8, -2.4), P(26, 1.6, -2.4)], fov: [38, 34], shake: 1 }],
    [3.0, 5.4, { p: [P(2, .7, -2.4), P(.6, .7, -2.3)], l: [P(-1, 1.0, -3.0)], fov: [40, 34], shake: 1 }],
    [5.4, 8.2, { cut: true, p: [P(5.6, 1.5, -3.5), P(6.4, 1.5, -3.8)], l: [P(8.5, 1.4, -5.9)], fov: [34, 26], shake: .8 }],
    [8.2, 11.3, { cut: true, rel: 'ray', relL: 'ray', p: [P(2.5, .1, 4.2), P(-1.5, .1, 4.2)], l: [P(-2, -.2, 0)], fov: [38, 36], shake: 1.4, damp: 5 }],
    [11.3, 13.5, { cut: true, p: [P(3.8, 1.2, 2.2), P(3.0, 1.3, 1.4)], l: [P(-.5, 1.3, -4.2)], fov: [38, 34], shake: 1.2 }],
    [13.5, 15.0, { cut: true, p: [P(-3.4, .8, -3.6)], l: [P(1.6, 1.5, -3.2)], fov: [34, 27], shake: 1.2 }],
    [15.0, 16.7, { cut: true, p: [P(-3.0, 1.2, 4.0)], l: [P(.6, 1.2, -3.2), P(-1, 1.2, -3.4)], fov: [42, 40], shake: 4 }]],
  void: [[16.6, 26, { cut: true, rel: 'ray', p: [P(.4, .2, 5), P(1.5, .6, 11)], l: [P(0, 0, 0)], fov: [32, 40], shake: .4, noclip: true }]],
  heaven: [
    [25.96, 30.3, { cut: true, p: [P(-16, 7, 32), P(-10, 4, 28)], l: [P(0, 4, -6)], fov: [58, 54], shake: .2 }],
    [30.3, 36.3, { p: [P(-3, 1.6, 23), P(1.5, 1.5, 22)], l: [P(0, 1.2, 18)], fov: [36, 32], shake: .2 }],
    [36.3, 41.1, { cut: true, p: [P(-14, 5, 10), P(-8, 3, 12)], l: [P(0, 2, 0)], fov: [60, 52], shake: .2 }],
    [41.1, 55.8, { p: [P(8, 2.2, 21), P(-2, 2.0, 14), P(-18, 2.5, 12)], l: [P(-12, 1.2, 8), P(-12, 1.2, 4)], fov: [48, 44], shake: .3 }],
    [55.8, 58.7, { cut: true, rel: 'ray', p: [P(2.6, .2, 3.2), P(2.2, .1, 2.6)], l: [P(0, 0, 0)], fov: [32, 28], shake: .2 }],
    [58.7, 71.0, { cut: true, p: [P(16, 4.5, 20), P(2, 3.5, 10)], l: [P(0, 1.4, -2)], fov: [52, 46], shake: .2 }],
    [71.0, 73.3, { cut: true, rel: 'ray', p: [P(-.4, .1, 3.0), P(-.2, .2, 2.2)], l: [P(0, 0, 0)], fov: [30, 26], shake: .2 }],
    [73.3, 82.4, { cut: true, rel: 'ray', p: [P(0, -.6, 7), P(1.5, -.4, 5.5), P(2, -.2, 4.5)], l: [P(0, 6, -20), P(0, 7, -30)], fov: [50, 54], shake: .3, damp: 3 }],
    [82.4, 97.8, { cut: true, p: [P(5, 1.2, -22), P(1, .9, -23), P(-4, 1.0, -22)], l: [P(0, 2.4, -50)], fov: [58, 50], shake: .2 }],
    [97.8, 102, { cut: true, rel: 'ray', p: [P(.4, 0, 2.6)], l: [P(0, .1, 0)], fov: [30, 26], shake: .3 }],
    [102, 112, { rel: 'ray', p: [P(.4, 0, 2.6), P(2.5, .6, 3.6), P(-1.8, .8, 3.8)], l: [P(0, .15, 0)], fov: [30, 36], shake: .3, damp: 4 }],
    [112, 118.4, { cut: true, p: [P(-9, 2.2, -14), P(-6, 1.8, -20)], l: [P(0, 3.6, -33)], fov: [55, 48], shake: .2 }]],
  night: [
    [118.38, 121.2, { cut: true, p: [P(-7.6, .6, 5.4), P(-5.5, .9, 4.4)], l: [P(-1, 1.2, .8)], fov: [48, 38], shake: 3 }],
    [121.2, 126.2, { cut: true, p: [P(4.4, .8, 3.8), P(2.6, 1.0, 3.0)], l: [P(-1, 1.2, .8)], fov: [40, 30], shake: 1.2 }],
    [126.2, 132.3, { cut: true, p: [P(-4.2, 1.0, 3.2), P(.6, 2.2, 4.2)], l: [P(-1, 1.5, .8)], fov: [44, 36], shake: 2.4 }],
    [132.3, 140.76, { cut: true, p: [P(11, 6, 12), P(8, 4, 9)], l: [P(-1, 1.5, .8)], fov: [54, 48], shake: .4 }],
    [140.76, 150.94, { cut: true, rel: 'ray', p: [P(2.2, .2, 3.2), P(1.0, .3, 2.6)], l: [P(0, 0, 0)], fov: [34, 28], shake: .5 }],
    [150.94, 163.5, { cut: true, p: [P(6, 1.7, 8.5), P(1, 1.6, 7.5)], l: [P(0, 1.2, 1)], fov: [44, 40], shake: .5 }],
    [163.5, 164.4, { cut: true, p: [P(-3.2, .7, 3.2)], l: [P(-1, 1.5, .8)], fov: [38, 34], shake: .5 }],
    [164.4, 168.6, { cut: true, p: [P(-2.5, .5, 4.5), P(-3.2, .9, 5.4)], l: [P(-1, 1.6, .8), P(-1, 9, .8)], fov: [46, 60], shake: 3.2, damp: 4, noclip: true }]],
  space: [
    [168.6, 171.4, { cut: true, rel: 'ray', p: [P(-6, -1.5, 11), P(-15, 1, 22)], l: [P(5, 0, 0)], fov: [42, 50], shake: 1.5, noclip: true }],
    [171.4, 176.5, { rel: 'ray', p: [P(-4, 1, 16), P(5, 1.5, 12), P(10, 1.4, 14)], l: [P(10, 0, 0)], fov: [52, 44], shake: 1.6, damp: 6, noclip: true }],
    [176.5, 183, { rel: 'ray', p: [P(2, 2, 18), P(-6, -1, 16), P(8, 1.5, 13)], l: [P(14, 0, 0)], fov: [48, 40], shake: 1.8, damp: 6, noclip: true }],
    [183, 190, { rel: 'ray', p: [P(-4, 2, 20), P(6, 2, 26)], l: [P(25, 0, 0)], fov: [55, 50], shake: 1.2, damp: 6, noclip: true }],
    [190, 202.76, { cut: true, p: [P(7000, 380, 130), P(7150, 350, 90)], l: [P(12000, 0, 0), P(12000, 0, 0)], fov: [62, 52], shake: .3, noclip: true }],
    [202.76, 213.5, { cut: true, rel: 'ray', p: [P(3.2, .3, 6), P(2.2, .2, 4.4)], l: [P(5, 0, 0)], fov: [34, 28], shake: .6, noclip: true }],
    [213.5, 221.78, { cut: true, p: [P(7260, 330, 22), P(7340, 328, 16)], l: [P(7300, 326.2, 0), P(11000, 100, 0)], fov: [46, 36], shake: .5, noclip: true }],
    [221.78, 229.34, { cut: true, rel: 'ray', p: [P(-9, 1, 12), P(-4, 2, 8), P(18, 1.5, 12)], l: [P(8, 0, 0), P(20, 0, 0)], fov: [50, 46], shake: 2.4, damp: 5, noclip: true }],
    [472.66, 479.3, { cut: true, p: [P(10800, 80, 160), P(10950, 60, 120)], l: [P(11900, 0, 0)], fov: [58, 50], shake: 3, noclip: true }],
    [479.3, 486.7, { rel: 'ray', p: [P(-4, 2, 12), P(2, 1, 11)], l: [P(0, 0, 0)], fov: [46, 38], shake: 2.6, damp: 5, noclip: true }],
    [486.7, 494.4, { cut: true, rel: 'ray', p: [P(1.4, .1, 4.4), P(1, .2, 3.6)], l: [P(0, 0, 0)], fov: [34, 28], shake: 2, noclip: true }],
    [494.4, 498.66, { cut: true, rel: 'ray', p: [P(.3, .5, 2.2)], l: [P(.3, .5, 0)], fov: [32, 28], shake: 1.5, noclip: true }],
    [498.66, 502.6, { cut: true, rel: 'ray', p: [P(2.5, .2, 6.5), P(1.5, .3, 5)], l: [P(-2, 0, 0)], fov: [36, 32], shake: 1, noclip: true }],
    [502.6, 505.9, { cut: true, p: [P(-120, 120, 1100), P(-120, 110, 900)], l: [P(-60, 40, 100)], fov: [34, 34], shake: .6, noclip: true }]],
  core: [
    [229.34, 232, { cut: true, rel: 'ray', p: [P(-3, .5, 7), P(0, .4, 6)], l: [P(0, 0, 0)], fov: [54, 48], shake: 3, noclip: true }],
    [232, 245.4, { cut: true, rel: 'ray', p: [P(.2, .1, 5.2), P(.1, .1, 3.6)], l: [P(0, 0, 0)], fov: [40, 30], shake: 2.5, noclip: true }],
    [245.4, 253.3, { cut: true, rel: 'ray', p: [P(1.8, .4, 4), P(-1.8, .4, 4)], l: [P(0, 0, 0)], fov: [40, 36], shake: 3.2, noclip: true }],
    [253.3, 261.58, { cut: true, rel: 'ray', p: [P(-2, -.6, 6), P(-.4, -.2, 5)], l: [P(0, .1, 0)], fov: [48, 40], shake: 2.8, noclip: true }],
    [261.58, 271, { cut: true, rel: 'ray', p: [P(.2, -.5, 3.8), P(.2, -.3, 2.6)], l: [P(0, .1, 0)], fov: [36, 26], shake: 2.2, noclip: true }],
    [271, 278.86, { cut: true, rel: 'ray', p: [P(2.6, .3, 5), P(1.4, .2, 4.4)], l: [P(0, 0, 0)], fov: [42, 38], shake: 1, noclip: true }],
    [278.86, 289.58, { cut: true, rel: 'ray', p: [P(.8, .5, 3.2), P(-.2, .4, 2.6)], l: [P(0, 0, 0)], fov: [46, 52], shake: 1, noclip: true }],
    [289.58, 305, { cut: true, rel: 'ray', p: [P(.4, .3, 4.4), P(.1, .1, 3.2)], l: [P(0, .1, 0)], fov: [44, 56], shake: 1.2, noclip: true }],
    [305, 317.72, { cut: true, rel: 'ray', p: [P(-1.4, 0, 5), P(-1.4, 0, 4.2)], l: [P(0, 0, 0)], fov: [36, 32], shake: 1, noclip: true }],
    [317.72, 326.4, { cut: true, rel: 'ray', p: [P(.2, .1, 3.8), P(.2, .1, 2.2)], l: [P(0, 0, 0)], fov: [30, 54], shake: 2.2, noclip: true }],
    [326.4, 335.2, { cut: true, rel: 'ray', p: [P(2.5, .2, 5)], l: [P(-1, .4, 0)], fov: [34, 30], shake: .6, noclip: true }],
    [335.2, 341.26, { cut: true, rel: 'ray', p: [P(0, .3, 2.2), P(0, .3, 1.8)], l: [P(0, .3, 0)], fov: [30, 24], shake: 2.4, noclip: true }],
    [341.26, 347.3, { cut: true, rel: 'ray', p: [P(1.4, .3, 3.6), P(1.2, .2, 3.2)], l: [P(.4, .3, 0)], fov: [34, 30], shake: .8, noclip: true }],
    [347.3, 360, { cut: true, rel: 'ray', p: [P(-3, .6, 6), P(2, .6, 6)], l: [P(0, 0, 0)], fov: [46, 46], shake: 1.2, noclip: true }],
    [360, 363.88, { cut: true, rel: 'ray', p: [P(.1, .2, 2.6), P(.1, .2, 2.2)], l: [P(0, .2, 0)], fov: [30, 24], shake: 3, noclip: true }],
    [363.88, 384.12, { cut: true, rel: 'ray', p: [P(-1.2, .1, 4.2), P(1.2, .3, 3.2)], l: [P(0, .1, 0)], fov: [38, 30], shake: 3.4, noclip: true }],
    [384.12, 405.78, { cut: true, rel: 'ray', p: [P(.4, .2, 5), P(.1, .1, 3.4)], l: [P(0, .1, 0)], fov: [36, 26], shake: .3, noclip: true }],
    [405.78, 425.9, { cut: true, rel: 'ray', p: [P(2, .2, 5.5), P(-2, .3, 5.5)], l: [P(0, 0, 0)], fov: [40, 38], shake: .3, noclip: true }],
    [425.9, 445, { cut: true, rel: 'ray', p: [P(-3, .6, 8), P(0, 1.2, 12)], l: [P(0, 0, 0)], fov: [50, 56], shake: .4, noclip: true }],
    [445, 458.48, { cut: true, rel: 'ray', p: [P(.5, .1, 4), P(.2, .1, 3)], l: [P(0, 0, 0)], fov: [36, 28], shake: .3, noclip: true }],
    [458.48, 472.66, { cut: true, rel: 'ray', p: [P(0, 1.5, 9), P(0, .6, 7)], l: [P(0, 0, -1)], fov: [50, 44], shake: 2.5, damp: 4, noclip: true }]],
  alley: [
    [505.9, 508, { cut: true, p: [P(8.5, .8, 1.4), P(7, 1, 1.2)], l: [P(4, 1, 0)], fov: [40, 34], shake: 3 }],
    [508, 516.3, { cut: true, p: [P(-5, 1.4, 1.5), P(-2, 1.3, 1.4)], l: [P(3.5, 1, 0)], fov: [36, 32], shake: .4 }],
    [516.3, 520.5, { cut: true, p: [P(5, 1.1, 1.3), P(4, .9, 1.1)], l: [P(1, .9, -1.8)], fov: [36, 30], shake: .5 }],
    [520.5, 527.64, { cut: true, p: [P(-2.2, 1.0, .9), P(-1.4, .9, .9)], l: [P(1, .9, -1.8)], fov: [32, 28], shake: .3 }],
    [527.64, 535.16, { cut: true, p: [P(3.2, .6, 1.2), P(2.4, .8, 1.2)], l: [P(1, 1.6, -1.9), P(1, 1.1, -1.9)], fov: [34, 30], shake: .3 }],
    [535.16, 547.8, { cut: true, p: [P(-3, 1.9, 1.7), P(1.5, 1.6, 1.8)], l: [P(1, .8, -1.8)], fov: [36, 32], shake: .3 }],
    [547.8, NARR, { cut: true, p: [P(-.6, .9, 1.7), P(-.9, 1.1, 1.8)], l: [P(1, 1.0, -1.8), P(1.4, 1.1, -1.8)], fov: [34, 30], shake: .3 }]],
  outro: [[NARR, NARR + OUTRO + .2, { cut: true, rel: 'ray', p: [P(-2.5, .6, 4.6), P(-5.5, 2.2, 9)], l: [P(.9, .5, 0)], fov: [38, 50], shake: .15, damp: 4 }]],
};
