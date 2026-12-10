/* puppet.js - Stickman Polos Putih (badan putih, tanpa baju & rambut, mata + mulut hitam). Menghasilkan SVG dari state pose.
   Kepala = bola 3D hitam; wajah, rambut spiky & telinga "dibungkus" ke bola lalu diproyeksikan.
   Badan = hoodie merah sederhana (tampak depan/samping/belakang), tangan & kaki = garis stick.
   Parameter pose sama dengan Karakter Merah v3, jadi pustaka pose-nya kompatibel.
   Dipakai di browser (<script>) dan Node (require). */
(function (g) {
'use strict';
const R = 130, HS = .754, RW = R * HS;                 // R = jari-jari kepala (satuan lokal kepala), HS = skala kepala ke dunia
const BX = 179, BASE = 527, LEG = 207, BL = 190, W0 = 76, W1 = 66, HD = 90, SW = 3.6, SWH = SW / HS, HR = 22, LA = 196, DEP = .78, D = Math.PI / 180;
const HC = [BX, BASE - LEG - BL - HD];                 // pusat kepala saat istirahat
const K = '#000', WH = '#fff', FXL = '#8d96a8', OLW = 3.2, LW = 10.5;   // K = hitam (mata, mulut, garis tepi) · WH = putih badan · FXL = garis efek kecepatan/kejut · OLW = tebal garis tepi · LW = tebal garis badan
const f = n => Math.round(n * 100) / 100;
const f1 = n => Math.round(n * 10) / 10;
const pd = (P, c) => P.length > 1 ? 'M' + P.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + (c ? 'Z' : '') : '';
const area2 = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i+1)%P.length]; a += p[0]*q[1] - q[0]*p[1]; } return a; };
const pd1 = P => { if (area2(P) < 0) P = P.slice().reverse(); return 'M' + P.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z'; };
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const circ = (cx, cy, r, n = 40) => [...Array(n)].map((_, i) => [cx + r*Math.cos(i/n*2*Math.PI), cy + r*Math.sin(i/n*2*Math.PI)]);

function defaults() {
  return { x: 0, jh: 0, by: 0, lean: 0, bend: 0, sq: 0,              // badan
    hy: 0, hp: 0, hr: 0,                                              // kepala: putar, angguk, miring
    hLx: -100, hLy: 12, hLz: 100, hRx: 100, hRy: 12, hRz: 100,        // tangan (kiri/kanan layar pada tampak depan)
    px: 0, py: 0, lidL: .52, lidR: .52, lt: 0,                        // mata
    bLy: 0, bLa: 0, bRy: 0, bRa: 0,                                   // alis (samar)
    sm: 0, op: 0, mw: 1, sk: 0, cx: 0, ps: 1,                         // mulut
    rz: 0, es: 0, etype: 0, vein: 0, pale: 0, teeth: 0, tongue: 0, mz: 0, my: 0,
    sweat: 0, tear: 0, blush: 0, mark: '', ft: 0,
    spd: 0, shock: 0, dust: 0, feet: 0, fp: 0 };
}

const ph_ = a => a - Math.floor(a);
const ell = (cx, cy, rx, ry, n = 28) => [...Array(n)].map((_, i) => [cx + rx*Math.cos(i/n*2*Math.PI), cy + ry*Math.sin(i/n*2*Math.PI)]);
const heartPts = (cx, cy, s, n = 36) => [...Array(n)].map((_, i) => { const t = i/n*2*Math.PI; return [cx + s*16*Math.sin(t)**3/16, cy - s*(13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t))/16]; });
function hull2(P) {
  P = P.slice().sort((a, b) => a[0]-b[0] || a[1]-b[1]);
  const cr = (o, a, b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length > 1 && cr(lo[lo.length-2], lo[lo.length-1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.slice().reverse()) { while (up.length > 1 && cr(up[up.length-2], up[up.length-1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
const dens = (P, c, st = 4) => { const o = [], n = P.length;
  for (let i = 0; i < (c ? n : n-1); i++) { const a = P[i], b = P[(i+1)%n], k = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1])/st));
    for (let j = 0; j < k; j++) o.push([a[0]+(b[0]-a[0])*j/k, a[1]+(b[1]-a[1])*j/k]); }
  if (!c) o.push(P[n-1]); return o; };
const lerp3 = (a, b) => { const t = a[2]/(a[2]-b[2]); return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, 0]; };
function clipPoly(P) { const o = [];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i+1)%P.length], ia = a[2] >= 0, ib = b[2] >= 0;
    if (ia) o.push(a); if (ia !== ib) o.push(lerp3(a, b)); } return o; }
function clipLine(P) { const runs = []; let c = [];
  for (let i = 0; i < P.length; i++) { const a = P[i];
    if (a[2] >= 0) { if (!c.length && i > 0) c.push(lerp3(P[i-1], a)); c.push(a); }
    else if (c.length) { c.push(lerp3(P[i-1], a)); runs.push(c); c = []; } }
  if (c.length) runs.push(c); return runs; }

/* ======================= RAMBUT: geometri statis pada bola kepala (koordinat kepala, Y ke bawah, Z ke penonton) ======================= */
const uv = (th, ph) => { th *= D; ph *= D; return [Math.sin(th)*Math.sin(ph), -Math.cos(th), Math.sin(th)*Math.cos(ph)]; };
const rho = th => R * (1.075 + .16 * Math.exp(-((th/52)**2)));
const edgeTh = ph => 47 + 82 * (1 - Math.cos(ph*D)) / 2;
const TOOTH = [8, 5, 10, 6, 11, 5, 9, 7, 11, 5, 8, 10];
const STRIPS = (() => { const out = [], dph = 7.5, ns = 360/dph;
  const th_e = j => { const ph = -180 + j*dph, front = Math.abs(ph) < 62, deep = front ? TOOTH[j % TOOTH.length] : 8 + TOOTH[(j*5) % TOOTH.length]*.8;
    return edgeTh(ph) + (j % 2 ? deep : -2); };
  for (let i = 0; i < ns; i++) { const p0 = -180 + i*dph, p1 = p0 + dph, e0 = th_e(i), e1 = th_e(i+1), P = [];
    for (let k = 0; k <= 3; k++) { const t = e0*k/3; P.push(uv(t, p0).map(a => a*rho(t))); }
    for (let k = 3; k >= 0; k--) { const t = e1*k/3; P.push(uv(t, p1).map(a => a*rho(t))); }
    const mt = (e0 + e1)/4, c = uv(mt, (p0 + p1)/2).map(a => a*rho(mt)); out.push({ P, c }); }
  return out; })();
const SPIKE_DEF = (() => { const o = [], add = (th, ph, h, r, up) => o.push({ th, ph, h, r, up });
  for (let k = 0; k < 7; k++) add(26, k*51 + 14, 48 + (k*7 % 4)*5, 22, .3);                 // mahkota (spiky mengembang)
  for (let k = 0; k < 9; k++) { const ph = k*40 + 6, a = Math.abs(((ph + 180) % 360) - 180); if (a > 70) add(50, ph, 42 + (k*5 % 3)*5, 20, .15); }   // lingkar tengah (bukan di depan)
  for (const p of [-88, 88]) add(84, p, 40, 20, -.35);                                          // jambul samping
  for (const p of [-118, 118]) add(104, p, 34, 16, -.6);
  for (let k = 0; k < 5; k++) add(114, 140 + k*20, 32 + (k*3 % 3)*4, 15, -.6);                  // tengkuk
  return o; })();
const SPIKES = SPIKE_DEF.map(s => { const n = uv(s.th, s.ph), B = n.map(a => a*R*1.03), d = nrm([n[0], n[1] - s.up, n[2]]), ax = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0],
  e1 = nrm(cross(d, ax)), e2 = cross(d, e1), ring = (c, r, k = 16) => [...Array(k)].map((_, j) => { const q = j/k*2*Math.PI; return c.map((a, i) => a + r*(Math.cos(q)*e1[i] + Math.sin(q)*e2[i])); });
  let P3 = [B.map((a, i) => a + d[i]*s.h)]; for (let k = 0; k < 3; k++) P3 = P3.concat(ring(B.map((a, i) => a + d[i]*s.h*k/3), s.r*(1 - k/3)**.8));
  return { P3, B }; });

const bodyPtFn = null;

function svgRaw(st0, o = {}) {
  const st = Object.assign(defaults(), st0);
  const yw = st.hy*D, pt = st.hp*D, cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt);
  const rot = ([X, Y, Z]) => { let x = X*cy + Z*sy, z = -X*sy + Z*cy; const y = Y*cp + z*sp; z = -Y*sp + z*cp; return [x, y, z]; };
  const sph = (X, Y) => rot([X, Y, Math.sqrt(Math.max(0, R*R - X*X - Y*Y))]);
  const wp = P => pd(clipPoly(dens(P, 1).map(p => sph(p[0], p[1]))), 1);
  const wl = P => clipLine(dens(P, 0).map(p => sph(p[0], p[1]))).map(r => pd(r, 0)).join('');
  const pa = (d, a) => d ? `<path d="${d}" ${a}/>` : '';

  const palA = st.pale*.5, OUT = !(o && o.outline === false), SK = palA > 0 ? `rgb(${255 - Math.round(80*palA)},${255 - Math.round(70*palA)},${255 - Math.round(55*palA)})` : WH;   // warna badan (putih; pucat = abu kebiruan)
  const byw = st.by*D, cb = Math.cos(byw), sb = Math.sin(byw);

  /* ---------- badan: tulang punggung lentur + penampang oval (hoodie) ---------- */
  const N = 24, s = 1 + st.sq, L = BL*s, wk = 1/Math.sqrt(s), bx = BX + st.x, legH = LEG*(1 + .5*st.sq), hipY = BASE - st.jh - legH;
  const halfW = t => (W0 + (W1 - W0)*t)*wk, sil = t => Math.hypot(halfW(t)*cb, halfW(t)*DEP*sb);
  const sp_ = []; let px = bx, py = hipY;
  for (let i = 0; i <= N; i++) { const t = i/N, a = (st.lean*t + st.bend*t*t)*D;
    if (i) { const am = (st.lean*(t-.5/N) + st.bend*(t-.5/N)**2)*D; px += L/N*Math.sin(am); py -= L/N*Math.cos(am); }
    sp_.push({ x: px, y: py, a, r: sil(t) }); }
  const at = t => sp_[Math.max(0, Math.min(N, Math.round(t*N)))];
  // titik pada permukaan badan: t = tinggi (0 pinggang..1 bahu), X lateral, Z kedepan (koordinat badan) -> [x, y, kedalaman]
  const bpt = (t, X, Z) => { const p = at(t), u = (X*cb + Z*sb)*wk; return [p.x + Math.cos(p.a)*u, p.y + Math.sin(p.a)*u, -X*sb + Z*cb]; };
  const surfZ = (t, X) => { const W = W0 + (W1 - W0)*t; return DEP*W*Math.sqrt(Math.max(0, 1 - (X/W)**2)); };
  const Lf = sp_.map(p => [p.x - Math.cos(p.a)*p.r, p.y - Math.sin(p.a)*p.r]);
  const Rt = sp_.map(p => [p.x + Math.cos(p.a)*p.r, p.y + Math.sin(p.a)*p.r]);
  const r0 = sp_[0].r, bodyD = pd(Lf.concat(Rt.slice().reverse()), 0) + `A${f(r0)} 9 0 0 1 ${f(Lf[0][0])} ${f(Lf[0][1])}Z`;
  const top = sp_[N], hs = 1 + st.sq*.5, ang = top.a/D + st.hr;
  const hcx = top.x + HD*hs*Math.sin(top.a), hcy = top.y - HD*hs*Math.cos(top.a);

  /* ---------- rambut, telinga ---------- */
  const earsSVG = '';

  /* ---------- wajah (mata & mulut hitam di atas kepala putih; tanpa alis) ---------- */
  const lidEff = v => v <= 0 ? 0 : Math.min(1, v + .45*Math.min(1, v/.52));   // nilai kelopak .52 (normal di rig lama) = mata oval terbuka penuh
  const eye = sg => { const et = st.etype | 0, small = st.ps < .95 && et !== 4, wEye = et === 1 || et === 2 || et === 3 || small, bs = wEye ? 33 : 35,
      k_ = 1 + st.es, rx = (wEye ? 50 : 27)*k_, ry = bs*k_, E = [sg*((wEye ? 56 : 46) + st.es*40), -2], id = sg < 0 ? 'L' : 'R';
    const lid = et === 1 ? 1 : lidEff(sg < 0 ? st.lidL : st.lidR), closed = et === 0 && !wEye && lid < .12;
    const ly = (bs + 2 - lid*(2*bs + 4))*k_ - st.es*38 + (wEye ? 0 : Math.abs(st.lt)*16), yl = x => ly - sg*st.lt*(wEye ? .4 : .95)*x, c = ell(E[0], E[1], rx, ry, 36);   // mata hitam lebih sempit, jadi kemiringan kelopak diperkuat
    const lidP = [[E[0]-56*k_, E[1]+yl(-56*k_)], [E[0]+56*k_, E[1]+yl(56*k_)], [E[0]+56*k_, E[1]-60*k_], [E[0]-56*k_, E[1]-60*k_]];
    const pc = [E[0] + (st.px + (sg < 0 ? st.cx : -st.cx))*14, E[1] + st.py*12];
    if (et === 5 || et === 6 || closed) { const d = 24*k_; let Pe;
      if (et === 5) Pe = sg < 0 ? [[E[0]-d, E[1]-d*.9], [E[0]+d*.55, E[1]], [E[0]-d, E[1]+d*.9]] : [[E[0]+d, E[1]-d*.9], [E[0]-d*.55, E[1]], [E[0]+d, E[1]+d*.9]];
      else Pe = [...Array(13)].map((_, i) => { const u = i/12; return [E[0] - 30 + 60*u, E[1] - 8 + 18*(1 - (2*u - 1)**2)]; });
      return `<g id="eye-${id}">` + pa(wl(Pe), `fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"`) + `</g>`; }
    let inner = '';
    if (st.vein > 0) { const n = 9; for (let i = 0; i < n; i++) { const an = (i/n)*2*Math.PI + .4 + sg*.3, len = (.3 + .35*((i*7)%5)/4)*st.vein*ry*1.1, p0 = [E[0] + Math.cos(an)*rx*.98, E[1] + Math.sin(an)*ry*.98],
        pm = [p0[0] + Math.cos(an+Math.PI+.12)*len*.55, p0[1] + Math.sin(an+Math.PI+.12)*len*.55], p1 = [p0[0] + Math.cos(an+Math.PI-.05)*len, p0[1] + Math.sin(an+Math.PI-.05)*len];
      inner += pa(wl([p0, pm, p1]), `fill="none" stroke="#e53b3b" stroke-width="2.4" stroke-linecap="round"`); } }
    if (et === 1) { const d = 24*k_; inner += pa(wl([[E[0]-d, E[1]-d], [E[0]+d, E[1]+d]]), `fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"`) + pa(wl([[E[0]+d, E[1]-d], [E[0]-d, E[1]+d]]), `fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"`); }
    else if (et === 2) { const pts = [], dir = sg < 0 ? 1 : -1, rot0 = st.ft*6*dir; for (let i = 0; i <= 70; i++) { const th = i/70*3.4*2*Math.PI, rr = th/(3.4*2*Math.PI)*36*k_; pts.push([E[0] + Math.cos(th*dir + rot0)*rr, E[1] + Math.sin(th*dir + rot0)*rr]); }
      inner += pa(wl(pts), `fill="none" stroke="${K}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"`); }
    else if (et === 3) { const pu = 1 + .14*Math.sin(st.ft*9); inner += pa(wp(heartPts(pc[0], pc[1] + 3, 34*pu)), `fill="#ff2a55" stroke="${K}" stroke-width="3"`) + pa(wp(circ(pc[0]-9, pc[1]-8, 5, 12)), 'fill="#fff" opacity=".9"'); }
    else { const look = Math.hypot(st.px, st.py) > .35;
      if (et === 4) { const pr = 36*st.ps, pup = circ(pc[0], pc[1], pr); inner += pa(wp(pup), `fill="${K}"`) + pa(wp(circ(pc[0]-pr*.32, pc[1]-pr*.34, pr*.26, 16)), 'fill="#fff"') + pa(wp(circ(pc[0]+pr*.3, pc[1]+pr*.3, pr*.13, 12)), 'fill="#fff"'); }
      else if (small) inner += pa(wp(circ(pc[0], pc[1], 28*st.ps)), `fill="${K}"`);                       // mata melotot: bola putih + pupil kecil hitam
      else if (look) inner += pa(wp(circ(pc[0], pc[1] - 4, 9, 14)), 'fill="#fff"'); }                   // melirik: kilau putih di mata hitam
    const ring = (et === 3 || small) ? pa(wp(c), `fill="none" stroke="${K}" stroke-width="9"`) + pa(wl([[E[0]-56*k_, E[1]+yl(-56*k_)], [E[0]+56*k_, E[1]+yl(56*k_)]]), `fill="none" stroke="${K}" stroke-width="6"`) : '';
    return `<g id="eye-${id}"><clipPath id="ce${id}">${pa(wp(c), '')}</clipPath><g clip-path="url(#ce${id})">` +
      pa(wp(c), `fill="${wEye ? '#fff' : K}"`) + inner + ring + pa(wp(lidP), `fill="${SK}"`) + `</g></g>`; };
  const mouth = () => { const w = 36*st.mw, sm = st.sm, op = st.op, sk = st.sk, lift = op > 1 ? (op-1)*22 : 0, cyc = 70 + st.my - lift, hgt = op <= 1 ? op*34 : 34 + (op-1)*26,
      cl = cyc - 9*sm + 3*sk, cr = cyc - 9*sm - 7*sk, mid = cyc + 5*sm, Cy = 2*mid - (cl + cr)/2, up = [], lo = [], zz = i => (st.mz === 1 && i > 0 && i < 14) ? (i % 2 ? 2.8 : -2.8) : 0;
    for (let i = 0; i <= 14; i++) { const t = i/14, y = (1-t)**2*cl + 2*t*(1-t)*Cy + t*t*cr + zz(i), x = 1 - w + 2*w*t;
      up.push([x, y]); lo.push([x, y + hgt*Math.sin(Math.PI*t)**.7]); }
    if (op <= .04) return pa(wl(up), `id="mouth" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"`);
    const M = up.concat(lo.slice().reverse()), Mw = wp(M); let ins = '';
    if (st.tongue > 0) { const tg = Math.min(1, st.tongue), ym = (cl + 2*Cy + cr)/4 + hgt, ry = Math.max(6, hgt*.42*tg), pts = ell(1, ym - ry*.45, Math.min(w*.7, 12 + hgt*.3), ry);
      ins += pa(wp(pts), `fill="#ee4f78" stroke="${K}" stroke-width="2.2"`) + pa(wl([[1, ym - ry*1.35], [1, ym - ry*.35]]), `fill="none" stroke="#a82244" stroke-width="2" stroke-linecap="round"`); }
    if (st.teeth > 0) { const th = 11*Math.min(1.3, st.teeth), top_ = up.map(p => [p[0], p[1] + th]);
      ins += pa(wp(up.concat(top_.slice().reverse())), `fill="#fff"`);
      if (hgt > 36) { const bot = lo.map(p => [p[0], p[1] - th*.85]); ins += pa(wp(lo.concat(bot.slice().reverse())), `fill="#fff"`); } }
    return `<g id="mouth">` + pa(Mw, `fill="${K}"`) + (ins ? `<clipPath id="mclip">${pa(Mw, '')}</clipPath><g clip-path="url(#mclip)">${ins}</g>` : '') +
      pa(Mw, `fill="none" stroke="${K}" stroke-width="4" stroke-linejoin="round"`) + `</g>`; };
  const cheeks = () => st.blush > 0 ? [-1, 1].map(sg => pa(wp(ell(sg*86, 52, 21, 11.5)), `fill="#ff8fa6" opacity="${f(Math.min(1, st.blush)*.6)}"`)).join('') : '';
  const face = `<g id="face">${cheeks()}${eye(-1)}${eye(1)}${mouth()}</g>`;

  /* ---------- efek v3: keringat, air mata, simbol, garis kecepatan/kejut, debu ---------- */
  const fxs = (() => { const R = RW;
  /* ---------- efek v3: keringat, air mata, simbol (di kepala), garis kecepatan/kejut/debu (di belakang), kaki ---------- */
  const ft = st.ft, drop = (x, y, sc = 1, o = 1) => o <= .02 ? '' : `<g transform="translate(${f(x)} ${f(y)}) scale(${f(sc)})" opacity="${f(o)}"><path d="M0 -15C6 -6 11 0 11 6A11 11 0 1 1 -11 6C-11 0 -6 -6 0 -15Z" fill="#8fdcff" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="-4" cy="6" r="3" fill="#fff" opacity=".85"/></g>`;
  const outl = (d, wOut, wIn) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${wOut}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${wIn}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dotO = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r + 4}" fill="${K}"/><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="#fff"/>`;
  const starP = (cx, cy, s) => { const q = []; for (let i = 0; i < 10; i++) { const a_ = -Math.PI/2 + i*Math.PI/5, r_ = i % 2 ? s*.42 : s; q.push([cx + Math.cos(a_)*r_, cy + Math.sin(a_)*r_]); } return pd(q, 1); };
  const fxHead = () => { let o = '';
    const sw = st.sweat;
    if (sw > 0 && sw < 1.5) { const spots = [[-96, -58, 0], [100, -34, .37], [72, -92, .7], [-70, -92, .55]], n = sw < .75 ? 1 : (sw < 1.2 ? 3 : 4);
      for (let i = 0; i < n; i++) { const [x, y, p0] = spots[i], u = ph_(ft*.45 + p0); o += drop(x, y + u*60, 1 - .25*u, Math.min(1, u*7)*(1 - Math.max(0, u - .7)*3.3)); } }
    if (sw >= 1.5) for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, u = ph_(ft*1.7 + i*.19), al = side > 0 ? -.45 - (i >> 1)*.38 : Math.PI + .45 + (i >> 1)*.38, r_ = 120 + u*95;
      o += drop(Math.cos(al)*r_, Math.sin(al)*r_ + 70*u*u, .9 - .3*u, 1 - u*u); }
    if (st.tear > 0 && st.tear < 1.5) for (const sg of [-1, 1]) for (let k = 0; k < 2; k++) { const u = ph_(ft*.8 + k*.5 + (sg > 0 ? .27 : 0)); o += drop(sg*(66 + u*10), 56 + u*88, .85, Math.min(1, u*8)*(1 - Math.max(0, u - .8)*5)); }
    if (st.tear >= 1.5) for (const sg of [-1, 1]) for (let k = 0; k < 6; k++) { const u = ph_(ft*1.4 + k/6 + (sg > 0 ? .08 : 0)); o += drop(sg*(72 + u*105), 58 - 70*u + 150*u*u, .85, 1 - u*.7); }
    const mk = st.mark, bob = 6*Math.sin(ft*5), my0 = -232 + bob;
    if (mk === '?') o += `<g transform="translate(26 ${f(my0)}) rotate(8)">${outl('M-24 -22C-24 -58 24 -58 24 -24C24 0 0 2 0 24', 20, 10)}${dotO(0, 50, 8)}</g>`;
    else if (mk === '!' || mk === '!!') { const one = (x, sc) => `<g transform="translate(${x} ${f(my0)}) scale(${sc})"><path d="M-11 -54L11 -54L6 18L-6 18Z" fill="#fff" stroke="${K}" stroke-width="5" stroke-linejoin="round"/>${dotO(0, 42, 8)}</g>`; o += mk === '!' ? one(24, 1) : one(-8, .9) + one(40, .9); }
    else if (mk === 'bulb') { let r_ = ''; for (let i = 0; i < 7; i++) { const a_ = (-150 + i*20)*D; r_ += `<path d="M${f(Math.cos(a_)*46)} ${f(Math.sin(a_)*46 - 8)}L${f(Math.cos(a_)*66)} ${f(Math.sin(a_)*66 - 8)}" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`; }
      o += `<g transform="translate(0 ${f(my0 + 10)})" opacity="${f(.72 + .28*(Math.sin(ft*22) > -.3 ? 1 : 0))}">${r_}<rect x="-13" y="14" width="26" height="20" rx="4" fill="#cfcfcf" stroke="${K}" stroke-width="3.5"/><circle cx="0" cy="-8" r="28" fill="#ffe14d" stroke="${K}" stroke-width="3.5"/><path d="M-10 6L-5 -8L0 2L5 -8L10 6" fill="none" stroke="#c98a00" stroke-width="2.6" stroke-linejoin="round"/></g>`; }
    else if (mk === 'zzz') for (let k = 0; k < 3; k++) { const u = ph_(ft*.35 + k/3), sc = .55 + u*.55; o += `<g transform="translate(${f(34 + u*60 + k*6)} ${f(-170 - u*80)}) scale(${f(sc)})" opacity="${f(Math.min(1, u*5)*(1 - Math.max(0, u - .75)*4))}">${outl('M-16 -15H16L-16 15H16', 13, 6)}</g>`; }
    else if (mk === 'hati') for (let k = 0; k < 3; k++) { const u = ph_(ft*.5 + k/3); o += `<g opacity="${f(Math.min(1, u*6)*(1 - Math.max(0, u - .7)*3.3))}">` + pa(pd(heartPts([-70, 10, 78][k], -175 - u*90, 22 + 6*Math.sin(ft*6 + k)), 1), `fill="#ff5a8a" stroke="${K}" stroke-width="3" stroke-linejoin="round"`) + `</g>`; }
    else if (mk === 'bintang') { const arr = []; for (let k = 0; k < 4; k++) { const an = ft*3 + k*Math.PI/2; arr.push([Math.cos(an)*115, -150 + Math.sin(an)*28, Math.sin(an)]); } arr.sort((a, b) => a[2] - b[2]);
      for (const [x, y, z] of arr) o += `<path d="${starP(x, y, 17 + z*4)}" fill="#ffe14d" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`; }
    else if (mk === 'marah') { const sc = 1 + .15*Math.sin(ft*14); let cl = ''; for (let k = 0; k < 4; k++) cl += `<path transform="rotate(${k*90})" d="M5 5C22 3 32 14 32 32C21 21 14 15 5 5Z" fill="#e00000" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/>`; o += `<g transform="translate(98 -108) scale(${f(sc)})">${cl}</g>`; }
    else if (mk === 'gloom') for (let k = 0; k < 5; k++) o += `<path d="M${-74 + k*20} -84L${-74 + k*20} ${-40 + ((k*37) % 5)*9 + 5*Math.sin(ft*3 + k)}" stroke="#9fb0ff" stroke-width="4.2" stroke-linecap="round" opacity=".85"/>`;
    return o; };
  const fxBack = () => { let o = '';
    if (st.shock > 0) { for (let i = 0; i < 14; i++) { const a_ = i/14*2*Math.PI + .1, pu = 6*Math.sin(ft*30 + i*1.7), r1 = R + 30 + pu, r2 = R + 58 + pu*1.6 + (i % 3)*10;
      o += `<path d="M${f(hcx + Math.cos(a_)*r1)} ${f(hcy + Math.sin(a_)*r1)}L${f(hcx + Math.cos(a_)*r2)} ${f(hcy + Math.sin(a_)*r2)}" stroke="${FXL}" stroke-width="4.2" stroke-linecap="round" opacity="${f(Math.min(1, st.shock))}"/>`; } }
    if (st.spd) { const sgn = Math.sign(st.spd), a_ = Math.min(1, Math.abs(st.spd)); for (let i = 0; i < 8; i++) { const u = ph_(ft*3.2 + i*.29), y = 120 + i*49 + ((i*53) % 17), len = 70 + ((i*37) % 60), x0 = bx - sgn*(70 + u*190 + (i % 3)*20);
      o += `<path d="M${f(x0)} ${f(y)}L${f(x0 - sgn*len)} ${f(y)}" stroke="${FXL}" stroke-width="${f(3 + (i % 2)*1.5)}" stroke-linecap="round" opacity="${f(a_*.55*(1 - u*.6))}"/>`; } }
    if (st.dust > 0) { const sgn = st.spd ? Math.sign(st.spd) : 1; for (let k = 0; k < 3; k++) { const u = ph_(ft*2.2 + k/3);
      o += `<circle cx="${f(bx - sgn*(46 + k*38 + u*34))}" cy="${f(BASE - 2 - u*16)}" r="${f(13 + u*17)}" fill="#f2e9d6" stroke="${K}" stroke-width="2.4" opacity="${f(Math.min(1, st.dust)*.9*(1 - u))}"/>`; } }
    return o; };

    return { fxHead, fxBack }; })();
  const { fxHead, fxBack } = fxs;

  /* ---------- badan stickman: kaki, lengan, tulang punggung = garis putih bulat; garis tepi hitam tipis (opsi outline:false untuk mematikan) ---------- */
  const limbD = (A, B, Ln, dx, dy, bendK = 1.6) => { const vx = B[0] - A[0], vy = B[1] - A[1], d = Math.hypot(vx, vy) || 1;
    if (d >= Ln) return `M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}`;
    const h = Math.sqrt(Ln*Ln/4 - d*d/4)*Math.min(1, (Ln - d)/(Ln*.05)); let nx = -vy/d, ny = vx/d; if (nx*dx + ny*dy < 0) { nx = -nx; ny = -ny; }
    const Cx = (A[0] + B[0])/2 + nx*h*bendK, Cy = (A[1] + B[1])/2 + ny*h*bendK;
    return `M${f(A[0])} ${f(A[1])}Q${f(Cx)} ${f(Cy)} ${f(B[0])} ${f(B[1])}`; };
  const ln = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const OW = LW + 2*OLW;
  const legs_ = [-1, 1].map(sg => { const fa = st.feet, p_ = st.fp + (sg > 0 ? Math.PI : 0), swg = fa ? Math.sin(p_)*36*fa : 0, lf = fa ? Math.max(0, Math.cos(p_))*28*fa : 0,
      A = [bx + sg*3*cb*wk + sg*2*sb, hipY - 2], FX = bx + sg*28*cb + sg*2*sb + swg, FY = BASE - st.jh*.8 - lf;
    return { id: 'leg-' + (sg < 0 ? 'L' : 'R'), z: -sg*sb, d: limbD(A, [FX, FY - 5], (LEG - 6)*1.012, sb + sg*.35*cb, .1) }; }).sort((a, b) => a.z - b.z);

  const shT = .9, chS = at(shT), RESTD = 185;
  const arms = o.noHands ? [] : [['L', -1, st.hLx, st.hLy, st.hLz], ['R', 1, st.hRx, st.hRy, st.hRz]].map(([id, sg, X, Y, Z]) => {
    const Ze = (Z - 100)*1.2 + 24, S = bpt(shT, sg*3, 0), sx = X*cb + Ze*sb, sz = -X*sb + Ze*cb;
    let H = [chS.x + sx, chS.y + (Y < 12 ? (Y - 12)*1.4 : (Y - 12)) + RESTD]; const vx = H[0] - S[0], vy = H[1] - S[1], dd = Math.hypot(vx, vy); if (dd > LA) H = [S[0] + vx/dd*LA, S[1] + vy/dd*LA];
    return { id, sg, z: sz, S, H, d: limbD(S, H, LA, sg*cb - .9*sb, .35, 1.1) }; });
  const nearArms = arms.filter(a => a.z >= 0), farArms = arms.filter(a => a.z < 0);
  const tip = a => `<circle id="hand-${a.id}" cx="${f(a.H[0])}" cy="${f(a.H[1])}" r="${LW/2}" fill="${SK}"/>`;   // ujung lengan membulat (tanpa telapak)
  const armW = a => `<g id="arm-${a.id}">${ln(a.d, LW, SK)}${tip(a)}</g>`;
  const spineD = pd(sp_.map(p => [p.x, p.y]), 0);

  const floorK = Math.min(1, st.jh/180), frx = 95*(1 - .5*floorK);
  const floor = `<ellipse id="floor-shadow" cx="${f(bx)}" cy="${BASE + 4}" rx="${f(frx)}" ry="${f(frx*.14)}" fill="url(#fs)" opacity="${f(1 - .6*floorK)}"/>`;
  const hxc = top.x + HD*hs*Math.sin(ang*D), hyc = top.y - HD*hs*Math.cos(ang*D);
  const defs = `<defs><radialGradient id="fs"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".6" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><clipPath id="hd"><circle r="${R}"/></clipPath><clipPath id="hclip"><circle cx="${f(hxc)}" cy="${f(hyc)}" r="${f(R*HS + OLW + 1.5)}"/></clipPath></defs>`;

  /* ---------- kepala (lapisan: garis tepi -> bola putih -> wajah -> efek) ---------- */
  const head = `<g id="head" transform="translate(${f(top.x)} ${f(top.y)}) rotate(${f(ang)}) translate(0 ${f(-HD*hs)}) scale(${HS})">` +
    (OUT ? `<circle id="head-outline" r="${f(R + OLW/HS)}" fill="${K}"/>` : '') +
    `<circle id="head-sphere" r="${R}" fill="${SK}"/>` +
    `<g clip-path="url(#hd)">${face}</g>` +
    (h_ => h_ ? `<g id="fx-head">${h_}</g>` : '')(fxHead()) + `</g>`;

  const outlineLayer = OUT ? `<g id="outline">${legs_.map(l => ln(l.d, OW, K)).join('')}${arms.map(a => ln(a.d, OW, K)).join('')}${ln(spineD, OW, K)}</g>` : '';
  const whiteBack = `<g id="legs">${legs_.map(l => `<g id="${l.id}">${ln(l.d, LW, SK)}</g>`).join('')}</g>${farArms.map(armW).join('')}<g id="body">${ln(spineD, LW, SK)}</g>`;
  const armOverHead = OUT && nearArms.length ? `<g id="arm-outline-on-head" clip-path="url(#hclip)">${nearArms.map(a => ln(a.d, OW, K)).join('')}</g>` : '';   // lengan di depan kepala tetap terlihat (putih di atas putih)
  const fb = fxBack(), rig_ = `${outlineLayer}${whiteBack}${head}${armOverHead}${nearArms.map(armW).join('')}`;
  return defs + `<g id="puppet">${o.noFloor ? '' : floor}${fb}${st.rz ? `<g id="rig" transform="translate(${f(-Math.sin(st.rz*D)*110)} ${f(Math.abs(Math.sin(st.rz*D))*(legH - 70))}) rotate(${f(st.rz)} ${f(bx)} ${f(hipY)})">${rig_}</g>` : rig_}</g>`;
}
// uid: awalan id unik. WAJIB dipakai bila ada lebih dari satu karakter di satu halaman (id clip-path/gradien bentrok).
function svg(st0, o) {
  const s = svgRaw(st0, o); if (!o || !o.uid) return s;
  const ids = new Set(); s.replace(/ id="([^"]+)"/g, (m_, i) => { ids.add(i); return m_; });
  let r = s; for (const i of ids) r = r.split(` id="${i}"`).join(` id="${o.uid}-${i}"`).split(`url(#${i})`).join(`url(#${o.uid}-${i})`);
  return r;
}
const doc = (st, o = {}) => `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.vb || '-30 -130 420 700'}" width="${o.w || 420}" height="${o.h || 700}">${o.title ? `<title>${o.title}</title>` : ''}${svg(st, o)}</svg>`;
const api = { svg, doc, defaults, consts: { R, HS, HC, BASE, BL, LEG, W0, W1, HD, HR, LA }, VB_WIDE: '-150 -300 660 880', version: 5 };
if (typeof module !== 'undefined') module.exports = api; else g.Puppet = api;
})(this);
