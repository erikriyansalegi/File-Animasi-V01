/* puppet.js - Karakter Gadis Kecil (stickman anak perempuan: rambut bob cokelat tua, gaun pink, pita merah). Menghasilkan SVG dari state pose.
   Kepala = bola 3D putih berkontur; wajah & rambut bob "dibungkus" ke bola lalu diproyeksikan (bisa menoleh depan/samping/belakang).
   Badan = gaun A-line pink (bisa mengembang saat berputar), tangan & kaki = tabung putih berkontur hitam.
   Nama parameter pose sama dengan Karakter Orange / Merah v3 (+ parameter baru `fl` = gaun mengembang), jadi kode & SRT lama tetap jalan.
   Dipakai di browser (<script>) dan Node (require). */
(function (g) {
'use strict';
const R = 130, HS = .69, RW = R * HS;                  // R = jari-jari kepala (satuan lokal kepala), HS = skala kepala ke dunia
const BX = 179, BASE = 527, LEG = 110, BL = 181, W0 = 87, W1 = 46, HD = 82, SW = 4.2, SWH = SW / HS, HR = 17, LA = 132, DEP = .95, D = Math.PI / 180;
const HC = [BX, BASE - LEG - BL - HD];                 // pusat kepala saat istirahat
const K = '#000', HAIR = '#3e2c2c', DRESS = '#ff9eb4', DRESSD = '#ff8fa9', BOW = '#b3202f', PINK = '#ff8aa8', WHITE = '#fff';
const f = n => Math.round(n * 100) / 100;
const f1 = n => Math.round(n * 10) / 10;
const pd = (P, c) => P.length > 1 ? 'M' + P.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + (c ? 'Z' : '') : '';
const area2 = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i+1)%P.length]; a += p[0]*q[1] - q[0]*p[1]; } return a; };
const pd1 = P => { if (area2(P) < 0) P = P.slice().reverse(); return 'M' + P.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z'; };
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const circ = (cx, cy, r, n = 40) => [...Array(n)].map((_, i) => [cx + r*Math.cos(i/n*2*Math.PI), cy + r*Math.sin(i/n*2*Math.PI)]);

function defaults() {
  return { x: 0, jh: 0, by: 0, lean: 0, bend: 0, sq: 0, fl: 0,         // badan (fl = gaun mengembang 0..1)
    hy: 0, hp: 0, hr: 0,                                              // kepala: putar, angguk, miring
    hLx: -100, hLy: 12, hLz: 100, hRx: 100, hRy: 12, hRz: 100,        // tangan (kiri/kanan layar pada tampak depan)
    px: 0, py: 0, lidL: .52, lidR: .52, lt: 0,                        // mata (lid .52 = mata bulat normal)
    bLy: 0, bLa: 0, bRy: 0, bRa: 0,                                   // alis (muncul otomatis saat dipakai)
    sm: 1, op: 0, mw: 1, sk: 0, cx: 0, ps: 1,                         // mulut (sm 1 = senyum manis seperti desain asli)
    rz: 0, es: 0, etype: 0, vein: 0, pale: 0, teeth: 0, tongue: 0, mz: 0, my: 0,
    sweat: 0, tear: 0, blush: 0, mark: '', ft: 0,
    spd: 0, shock: 0, dust: 0, feet: 0, fp: 0,
    aura: 0, auraD: 0, crack: 0 };                                    // aura emas (0..2), aura gosong (0..1), retak (0..1)
}

const ph_ = a => a - Math.floor(a);
const ell = (cx, cy, rx, ry, n = 28) => [...Array(n)].map((_, i) => [cx + rx*Math.cos(i/n*2*Math.PI), cy + ry*Math.sin(i/n*2*Math.PI)]);
const heartPts = (cx, cy, s, n = 36) => [...Array(n)].map((_, i) => { const t = i/n*2*Math.PI; return [cx + s*16*Math.sin(t)**3/16, cy - s*(13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t))/16]; });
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

/* ======================= RAMBUT BOB: cangkang 3D di sekeliling kepala (koordinat kepala, Y ke bawah, Z ke penonton) =======================
   Cangkang lebih tebal di belakang (1.4R) & tipis di depan (1.1R). Garis bawah bob di theta = 131 derajat.
   Poni miring (ada belahan di kiri layar + ujung lancip) dihitung dari kurva layar FR lalu dipetakan ke cangkang. */
const uv = (th, ph) => { th *= D; ph *= D; return [Math.sin(th)*Math.sin(ph), -Math.cos(th), Math.sin(th)*Math.cos(ph)]; };
const smt = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a)/(b - a))); return u*u*(3 - 2*u); };
const Y0 = 12;                                                       // pusat cangkang rambut naik sedikit dari pusat kepala
const rhoF = (th, ph) => R*(1.4 - .34*(1 - smt(25, 125, Math.abs(ph)))*smt(10, 70, th));
const shellPt = (th, ph) => { const r = rhoF(th, ph), u = uv(th, ph); return [u[0]*r, -Y0 + u[1]*r, u[2]*r]; };
const FR = [[-1.15,-.26],[-.97,-.34],[-.86,-.60],[-.70,-.82],[-.52,-.95],[-.40,-.80],[-.22,-.62],[0,-.52],[.12,-.49],[.19,-.46],[.265,-.27],[.34,-.42],[.46,-.41],[.62,-.37],[.93,-.34],[1.15,-.27]];
const fy = x => { if (x <= FR[0][0]) return FR[0][1]; for (let i = 1; i < FR.length; i++) if (x <= FR[i][0]) { const a = FR[i-1], b = FR[i], u = (x - a[0])/(b[0] - a[0]); return a[1] + (b[1] - a[1])*u; } return FR[FR.length-1][1]; };
const fringeTh = ph => { let prev = null; for (let th = 30; th <= 110; th += .25) { const p = shellPt(th, ph), v = p[1]/R - fy(p[0]/R); if (prev !== null && prev < 0 && v >= 0) return th; prev = v; } return 78; };
const PHIN = 80, BOBTH = a => 131 + 6*Math.exp(-(((a - 89)/9)**2));
const edgeTh = ph => { const a = Math.abs(ph); return a < PHIN ? fringeTh(ph) : BOBTH(a); };
const STRIPS = (() => { const out = [], dph = 3, ns = 360/dph;
  for (let i = 0; i < ns; i++) { const p0 = -180 + i*dph, p1 = p0 + dph, e0 = edgeTh(p0), e1 = edgeTh(p1), P = [], n = 14;
    for (let k = 0; k <= n; k++) { const t = e0*k/n; P.push(shellPt(t, p0)); }
    for (let k = n; k >= 0; k--) { const t = e1*k/n; P.push(shellPt(t, p1)); }
    const mt = (e0 + e1)/4, c = shellPt(mt, (p0 + p1)/2); out.push({ P, c }); }
  return out; })();

// tambalan datar pada cangkang rambut (dipakai untuk jepit rambut): pusat (th, ph), polygon 2D (u kanan, v bawah) dalam satuan lokal
const patchOn = (th, ph, poly, lift = 2) => { const c = shellPt(th, ph), n = nrm(uv(th, ph)), eP = nrm(cross([0, 1, 0], n)), eT = nrm(cross(n, eP)), cc = c.map((a, i) => a + n[i]*lift);
  return poly.map(([u, v]) => [cc[0] + eP[0]*u + eT[0]*v, cc[1] + eP[1]*u + eT[1]*v, cc[2] + eP[2]*u + eT[2]*v]); };
const CLIP_AT = (() => { let best = [58, -47], bd = 1e9; for (let th = 30; th <= 100; th += .5) for (let ph = -100; ph <= -10; ph += .5) { const p = shellPt(th, ph); if (p[2] < 20) continue; const d = Math.hypot(p[0]/R + .80, p[1]/R + .66); if (d < bd) { bd = d; best = [th, ph]; } } return best; })();
const CLIP_POLY = (() => { const a = 36*D, ca = Math.cos(a), sa = Math.sin(a), P = []; for (let i = 0; i < 28; i++) { const t = i/28*2*Math.PI, x = Math.cos(t)*33, y = Math.sin(t)*13*(1 + .5*Math.cos(t)); P.push([x*ca - y*sa, x*sa + y*ca]); } return P; })();

function svgRaw(st0, o = {}) {
  const st = Object.assign(defaults(), st0);
  const yw = st.hy*D, pt = st.hp*D, cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt);
  const rot = ([X, Y, Z]) => { let x = X*cy + Z*sy, z = -X*sy + Z*cy; const y = Y*cp + z*sp; z = -Y*sp + z*cp; return [x, y, z]; };
  const sph = (X, Y) => rot([X, Y, Math.sqrt(Math.max(0, R*R - X*X - Y*Y))]);
  const wp = P => pd(clipPoly(dens(P, 1).map(p => sph(p[0], p[1]))), 1);
  const wl = P => clipLine(dens(P, 0).map(p => sph(p[0], p[1]))).map(r => pd(r, 0)).join('');
  const pa = (d, a) => d ? `<path d="${d}" ${a}/>` : '';

  const palA = st.pale*.5, vg = Math.round(255 - 60*palA), SK = palA > 0 ? `rgb(${vg},${Math.min(255, vg + 6)},${Math.min(255, vg + 4)})` : WHITE;   // warna kulit (putih; pucat = abu kehijauan)
  const dressC = palA > 0 ? `rgb(${Math.round(255 - 38*palA)},${Math.round(158 + 28*palA)},${Math.round(180 + 10*palA)})` : DRESS;
  const byw = st.by*D, cb = Math.cos(byw), sb = Math.sin(byw);

  /* ---------- badan: tulang punggung lentur + penampang oval (gaun A-line) ---------- */
  const N = 24, s = 1 + st.sq, L = BL*s, wk = 1/Math.sqrt(s), bx = BX + st.x, legH = LEG*(1 + .5*st.sq), hipY = BASE - st.jh - legH;
  const flr = Math.max(-.3, Math.min(1.2, st.fl)), W0f = W0*(1 + .5*flr);
  const halfW = t => (W0f + (W1 - W0f)*t)*wk, sil = t => Math.hypot(halfW(t)*cb, halfW(t)*DEP*sb);
  const sp_ = []; let px = bx, py = hipY;
  for (let i = 0; i <= N; i++) { const t = i/N, a = (st.lean*t + st.bend*t*t)*D;
    if (i) { const am = (st.lean*(t-.5/N) + st.bend*(t-.5/N)**2)*D; px += L/N*Math.sin(am); py -= L/N*Math.cos(am); }
    sp_.push({ x: px, y: py, a, r: sil(t) }); }
  const at = t => sp_[Math.max(0, Math.min(N, Math.round(t*N)))];
  // titik pada permukaan badan: t = tinggi (0 pinggul..1 bahu), X lateral, Z kedepan (koordinat badan) -> [x, y, kedalaman]
  const bpt = (t, X, Z) => { const p = at(t), u = (X*cb + Z*sb)*wk; return [p.x + Math.cos(p.a)*u, p.y + Math.sin(p.a)*u, -X*sb + Z*cb]; };
  const surfZ = (t, X) => { const W = W0f + (W1 - W0f)*t; return DEP*W*Math.sqrt(Math.max(0, 1 - (X/W)**2)); };
  const Lf = sp_.map(p => [p.x - Math.cos(p.a)*p.r, p.y - Math.sin(p.a)*p.r]);
  const Rt = sp_.map(p => [p.x + Math.cos(p.a)*p.r, p.y + Math.sin(p.a)*p.r]);
  const r0 = sp_[0].r, hemRy = 7 + 14*Math.max(0, flr), bodyD = pd(Lf.concat(Rt.slice().reverse()), 0) + `A${f(r0)} ${f(hemRy)} 0 0 1 ${f(Lf[0][0])} ${f(Lf[0][1])}Z`;
  const top = sp_[N], hs = 1 + st.sq*.5, ang = top.a/D + st.hr;
  const hcx = top.x + HD*hs*Math.sin(top.a), hcy = top.y - HD*hs*Math.cos(top.a);

  /* ---------- rambut ---------- */
  const hairBack = [], hairFront = [];
  for (const s_ of STRIPS) { const c = rot(s_.c), d = pd1(s_.P.map(rot)); (c[2] >= -10 ? hairFront : hairBack).push(d); }
  const HB = hairBack.join(''), HF = hairFront.join('');
  const clipP = patchOn(CLIP_AT[0], CLIP_AT[1], CLIP_POLY, 2.5).map(rot), clipC = rot(shellPt(CLIP_AT[0], CLIP_AT[1]));
  const clipSVG = clipC[2] > 6 ? `<path id="hair-clip" d="${pd1(clipP.map(p => [p[0], p[1]]))}" fill="${PINK}" stroke="${K}" stroke-width="${f(SWH*.95)}" stroke-linejoin="round"/>` : '';

  /* ---------- wajah ---------- */
  const eye = sg => { const k_ = 1 + st.es, id = sg < 0 ? 'L' : 'R', et = st.etype | 0, lid = et === 1 ? 1 : (sg < 0 ? st.lidL : st.lidR);
    const E = [sg*(56 + st.es*10), -4], ox = (st.px + (sg < 0 ? st.cx : -st.cx))*6, oy = st.py*5;
    const sy_ = Math.max(0, Math.min(1.3, (lid - .12)/.4)), wide = et === 0 && (st.es > 0 || st.ps < .95);
    const stk = (P, w) => pa(wl(P), `fill="none" stroke="${K}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
    if (et === 5) { const d = 14*k_; const Pe = sg < 0 ? [[E[0]-d, E[1]-d*.9], [E[0]+d*.55, E[1]], [E[0]-d, E[1]+d*.9]] : [[E[0]+d, E[1]-d*.9], [E[0]-d*.55, E[1]], [E[0]+d, E[1]+d*.9]];
      return `<g id="eye-${id}">${stk(Pe, 5.4)}</g>`; }
    if (et === 6 || et === 7) { const up = et === 7, Pe = [...Array(13)].map((_, i) => { const u = i/12, c_ = 1 - (2*u - 1)**2; return [E[0] - 17 + 34*u, E[1] + (up ? 5 - 13*c_ : -7 + 12*c_)]; }); return `<g id="eye-${id}">${stk(Pe, 5.4)}</g>`; }
    if (et === 1) { const d = 13*k_; return `<g id="eye-${id}">${stk([[E[0]-d, E[1]-d], [E[0]+d, E[1]+d]], 5.2)}${stk([[E[0]+d, E[1]-d], [E[0]-d, E[1]+d]], 5.2)}</g>`; }
    if (et === 2) { const pts = [], dir = sg < 0 ? 1 : -1, rot0 = st.ft*6*dir; for (let i = 0; i <= 70; i++) { const th = i/70*3.2*2*Math.PI, rr = th/(3.2*2*Math.PI)*19*k_; pts.push([E[0] + Math.cos(th*dir + rot0)*rr, E[1] + Math.sin(th*dir + rot0)*rr]); }
      return `<g id="eye-${id}">${stk(pts, 3.6)}</g>`; }
    if (et === 3) { const pu = 1 + .14*Math.sin(st.ft*9); return `<g id="eye-${id}">` + pa(wp(heartPts(E[0], E[1] + 2, 22*pu)), `fill="#ff2a55" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"`) + pa(wp(circ(E[0]-6, E[1]-5, 3.4, 12)), 'fill="#fff" opacity=".9"') + `</g>`; }
    if (et === 4) { const pr = 19*st.ps*k_; return `<g id="eye-${id}">` + pa(wp(ell(E[0] + ox*.4, E[1] + oy*.4, pr*.92, pr)), `fill="${K}"`) + pa(wp(circ(E[0] - pr*.3 + ox*.4, E[1] - pr*.34 + oy*.4, pr*.3, 16)), 'fill="#fff"') + pa(wp(circ(E[0] + pr*.3 + ox*.4, E[1] + pr*.32 + oy*.4, pr*.15, 12)), 'fill="#fff"') + `</g>`; }
    if (sy_ < .16) { const Pe = [...Array(11)].map((_, i) => { const u = i/10, c_ = 1 - (2*u - 1)**2; return [E[0] - 14 + 28*u, E[1] - 3 + 6*c_]; }); return `<g id="eye-${id}">${stk(Pe, 5)}</g>`; }
    let body, inner = '';
    if (wide) { const rx = 20*k_, ry = 23*k_*Math.min(1.1, sy_), c = ell(E[0], E[1], rx, ry, 32), pr = (6 + 7*Math.max(.3, st.ps))*(st.ps < .95 ? 1 : .8);
      body = pa(wp(c), `fill="#fff" stroke="${K}" stroke-width="3"`);
      inner += pa(wp(circ(E[0] + ox*1.6, E[1] + oy*1.6, pr, 20)), `fill="${K}"`) + pa(wp(circ(E[0] + ox*1.6 - pr*.3, E[1] + oy*1.6 - pr*.32, pr*.28, 10)), 'fill="#fff"');
      if (st.vein > 0) { const n = 8; for (let i = 0; i < n; i++) { const an = (i/n)*2*Math.PI + .4 + sg*.3, len = (.3 + .35*((i*7)%5)/4)*st.vein*ry*1.0, p0 = [E[0] + Math.cos(an)*rx*.97, E[1] + Math.sin(an)*ry*.97], p1 = [p0[0] + Math.cos(an+Math.PI-.05)*len, p0[1] + Math.sin(an+Math.PI-.05)*len];
        inner += pa(wl([p0, p1]), `fill="none" stroke="#d11a1a" stroke-width="2" stroke-linecap="round"`); } }
      var shape = c;
    } else { const rx = 12.8*k_, ry = 14.8*k_*sy_, c = ell(E[0] + ox, E[1] + oy, rx, ry, 28); body = pa(wp(c), `fill="${K}"`); var shape = c; }
    let lidCut = ''; if (Math.abs(st.lt) > .05) { const ry0 = wide ? 23*k_ : 14.8*k_*sy_, sl = -sg*st.lt*.62, h = Math.abs(st.lt)*ry0*.55, yl = x => E[1] + oy - ry0 + h + sl*(x - E[0]);
      lidCut = pa(wp([[E[0]-34, yl(E[0]-34)], [E[0]+34, yl(E[0]+34)], [E[0]+34, E[1]-60], [E[0]-34, E[1]-60]]), `fill="${SK}"`); }
    return `<g id="eye-${id}"><clipPath id="ce${id}">${pa(wp(shape), '')}</clipPath><g clip-path="url(#ce${id})">${body}${inner}${lidCut}</g>${wide ? pa(wp(shape), `fill="none" stroke="${K}" stroke-width="3"`) : ''}</g>`; };
  const brow = (sg, dy, a) => { const c = Math.cos(a*D), sn = Math.sin(a*D), P0 = [-19, 2], Q = [0, -6], P2 = [19, 2], pts = [];
    for (let i = 0; i <= 10; i++) { const t = i/10, x = (1-t)**2*P0[0] + 2*t*(1-t)*Q[0] + t*t*P2[0], y = (1-t)**2*P0[1] + 2*t*(1-t)*Q[1] + t*t*P2[1]; let X = x*c - y*sn, Y = x*sn + y*c; if (sg > 0) X = -X; pts.push([sg*57 + X, -37 + dy*.55 + Y]); }
    const op_ = Math.min(1, (Math.abs(dy)*.6 + Math.abs(a))/9); if (op_ < .04) return '';
    return pa(wl(pts), `id="brow-${sg < 0 ? 'L' : 'R'}" fill="none" stroke="${HAIR}" stroke-width="4" stroke-linecap="round" opacity="${f(op_)}"`); };
  const mouth = () => { const w = 36*st.mw, sm = st.sm, op = st.op, sk = st.sk, lift = op > 1 ? (op-1)*20 : 0, cyc = 52 + st.my - lift, hgt = op <= 1 ? op*30 : 30 + (op-1)*24,
      cl = cyc - 9*sm + 3*sk, cr = cyc - 9*sm - 7*sk, mid = cyc + 5*sm, Cy = 2*mid - (cl + cr)/2, up = [], lo = [], zz = i => (st.mz === 1 && i > 0 && i < 14) ? (i % 2 ? 2.4 : -2.4) : 0;
    for (let i = 0; i <= 14; i++) { const t = i/14, y = (1-t)**2*cl + 2*t*(1-t)*Cy + t*t*cr + zz(i), x = 1 - w + 2*w*t;
      up.push([x, y]); lo.push([x, y + hgt*Math.sin(Math.PI*t)**.7]); }
    if (op <= .04) return pa(wl(up), `id="mouth" fill="none" stroke="${K}" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"`);
    const M = up.concat(lo.slice().reverse()), Mw = wp(M); let ins = '';
    const tg = st.tongue > 0 ? Math.min(1, st.tongue) : Math.max(0, Math.min(.65, (op - .45)*.9));
    if (tg > 0) { const ym = (cl + 2*Cy + cr)/4 + hgt, ry = Math.max(5, hgt*.45*tg + 3), pts = ell(1, ym - ry*.25, Math.min(w*.62, 11 + hgt*.3), ry);
      ins += pa(wp(pts), `fill="#ff7a9c" stroke="#b0284a" stroke-width="1.8"`) + (tg > .5 ? pa(wl([[1, ym - ry*1.0], [1, ym - ry*.1]]), `fill="none" stroke="#c23a5c" stroke-width="1.8" stroke-linecap="round"`) : ''); }
    if (st.teeth > 0) { const th = 9*Math.min(1.3, st.teeth), top_ = up.map(p => [p[0], p[1] + th]);
      ins += pa(wp(up.concat(top_.slice().reverse())), `fill="#fff"`);
      if (hgt > 34) { const bot = lo.map(p => [p[0], p[1] - th*.8]); ins += pa(wp(lo.concat(bot.slice().reverse())), `fill="#fff"`); } }
    return `<g id="mouth">` + pa(Mw, `fill="#7a2233"`) + `<clipPath id="mclip">${pa(Mw, '')}</clipPath><g clip-path="url(#mclip)">${ins}</g>` +
      pa(Mw, `fill="none" stroke="${K}" stroke-width="4.6" stroke-linejoin="round"`) + `</g>`; };
  const cheeks = () => st.blush > 0 ? [-1, 1].map(sg => pa(wp(ell(sg*82, 36, 21, 12)), `fill="#ff7f9d" opacity="${f(Math.min(1, st.blush)*.55)}"`)).join('') : '';
  const face = `<g id="face">${cheeks()}${eye(-1)}${eye(1)}${brow(-1, st.bLy, st.bLa)}${brow(1, st.bRy, st.bRa)}${mouth()}</g>`;

  const rigT = st.rz ? `translate(${f(-Math.sin(st.rz*D)*110)} ${f(Math.abs(Math.sin(st.rz*D))*(legH - 70))}) rotate(${f(st.rz)} ${f(bx)} ${f(hipY)})` : '';
  /* ---------- efek: keringat, air mata, simbol, garis kecepatan/kejut, debu ---------- */
  const fxs = (() => { const R = RW;
  /* ---------- efek v3: keringat, air mata, simbol (di kepala), garis kecepatan/kejut/debu (di belakang), kaki ---------- */
  const ft = st.ft, drop = (x, y, sc = 1, o = 1) => o <= .02 ? '' : `<g transform="translate(${f(x)} ${f(y)}) scale(${f(sc)})" opacity="${f(o)}"><path d="M0 -15C6 -6 11 0 11 6A11 11 0 1 1 -11 6C-11 0 -6 -6 0 -15Z" fill="#8fdcff" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="-4" cy="6" r="3" fill="#fff" opacity=".85"/></g>`;
  const outl = (d, wOut, wIn) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${wOut}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${wIn}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dotO = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r + 4}" fill="${K}"/><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="#fff"/>`;
  const starP = (cx, cy, s) => { const q = []; for (let i = 0; i < 10; i++) { const a_ = -Math.PI/2 + i*Math.PI/5, r_ = i % 2 ? s*.42 : s; q.push([cx + Math.cos(a_)*r_, cy + Math.sin(a_)*r_]); } return pd(q, 1); };
  const fxHead = () => { let o = '';
    const sw = st.sweat;
    if (sw > 0 && sw < 1.5) { const spots = [[-98, -18, 0], [100, 2, .37], [72, -58, .7], [-86, -46, .55]], n = sw < .75 ? 1 : (sw < 1.2 ? 3 : 4);
      for (let i = 0; i < n; i++) { const [x, y, p0] = spots[i], u = ph_(ft*.45 + p0); o += drop(x, y + u*60, 1 - .25*u, Math.min(1, u*7)*(1 - Math.max(0, u - .7)*3.3)); } }
    if (sw >= 1.5) for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, u = ph_(ft*1.7 + i*.19), al = side > 0 ? -.45 - (i >> 1)*.38 : Math.PI + .45 + (i >> 1)*.38, r_ = 120 + u*95;
      o += drop(Math.cos(al)*r_, Math.sin(al)*r_ + 70*u*u, .9 - .3*u, 1 - u*u); }
    if (st.tear > 0 && st.tear < 1.5) for (const sg of [-1, 1]) for (let k = 0; k < 2; k++) { const u = ph_(ft*.8 + k*.5 + (sg > 0 ? .27 : 0)); o += drop(sg*(58 + u*8), 16 + u*88, .85, Math.min(1, u*8)*(1 - Math.max(0, u - .8)*5)); }
    if (st.tear >= 1.5) for (const sg of [-1, 1]) for (let k = 0; k < 6; k++) { const u = ph_(ft*1.4 + k/6 + (sg > 0 ? .08 : 0)); o += drop(sg*(64 + u*105), 20 - 70*u + 150*u*u, .85, 1 - u*.7); }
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
    else if (mk === 'halo') o += `<ellipse cx="0" cy="${f(-214 + bob*.5)}" rx="52" ry="13" fill="none" stroke="${K}" stroke-width="13"/><ellipse cx="0" cy="${f(-214 + bob*.5)}" rx="52" ry="13" fill="none" stroke="#ffd84a" stroke-width="6.5"/>`;
    else if (mk === 'jam') { const ma = ft*720*D, ha = ft*60*D; o += `<g transform="translate(0 ${f(my0 + 6)})"><circle r="34" fill="#fff" stroke="${K}" stroke-width="5"/>${[0, 3, 6, 9].map(k => `<path d="M${f(Math.sin(k*Math.PI/6)*26)} ${f(-Math.cos(k*Math.PI/6)*26)}L${f(Math.sin(k*Math.PI/6)*30)} ${f(-Math.cos(k*Math.PI/6)*30)}" stroke="${K}" stroke-width="3"/>`).join('')}<path d="M0 0L${f(Math.sin(ma)*26)} ${f(-Math.cos(ma)*26)}" stroke="${K}" stroke-width="4" stroke-linecap="round"/><path d="M0 0L${f(Math.sin(ha)*16)} ${f(-Math.cos(ha)*16)}" stroke="#d11a1a" stroke-width="5" stroke-linecap="round"/></g>`; }
    else if (mk === 'gloom') for (let k = 0; k < 5; k++) o += `<path d="M${-74 + k*20} -48L${-74 + k*20} ${-8 + ((k*37) % 5)*9 + 5*Math.sin(ft*3 + k)}" stroke="#9fb0ff" stroke-width="4.2" stroke-linecap="round" opacity=".85"/>`;
    return o; };
  const fxBack = () => { let o = '';
    if (st.aura > 0) { const a = st.aura, dk = Math.max(0, Math.min(1, st.auraD)), cr = Math.max(0, Math.min(1, st.crack)), col = `rgb(${Math.round(255 - 150*dk)},${Math.round(205 - 95*dk)},${Math.round(70 + 20*dk)})`,
        cx = bx, cyA = (hcy + BASE)/2 - st.jh*.5, rx = 125 + 22*Math.min(1.6, a), ry = 285; let A = '';
      A += `<radialGradient id="au"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset=".62" stop-color="${col}" stop-opacity="${f(Math.min(.8, a*.5))}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient><ellipse id="aura" cx="${f(cx)}" cy="${f(cyA)}" rx="${f(rx*1.15)}" ry="${f(ry*1.08)}" fill="url(#au)"/>`;
      for (let i = 0; i < 16; i++) { const an = i/16*2*Math.PI + .2, pu = 8*Math.sin(ft*9 + i*2.3), r1 = .86 + .04*Math.sin(i*1.7), r2 = r1 + .12 + (i % 3)*.04 + pu/300, hide = cr > 0 && (i*7 + 3) % 10 < cr*8;
        if (hide || a < .5) continue; A += `<path d="M${f(cx + Math.cos(an)*rx*r1)} ${f(cyA + Math.sin(an)*ry*r1)}L${f(cx + Math.cos(an)*rx*r2)} ${f(cyA + Math.sin(an)*ry*r2)}" stroke="${col}" stroke-width="4" stroke-linecap="round" opacity="${f(Math.min(.95, a*.6))}"/>`; }
      if (a >= .55) A += `<ellipse cx="${f(cx)}" cy="${f(cyA)}" rx="${f(rx*.9)}" ry="${f(ry*.88)}" fill="none" stroke="${col}" stroke-width="3.2" opacity="${f(Math.min(.9, a*.55))}"${cr > 0 ? ` stroke-dasharray="${f(34*(1 - cr*.7))} ${f(6 + 34*cr)}"` : ''}/>`;
      for (let i = 0; i < Math.floor(cr*6); i++) { const ph0 = (i*61 + 20)/100*2*Math.PI, x0 = cx + Math.cos(ph0)*rx*.9, y0 = cyA + Math.sin(ph0)*ry*.88, dx = Math.cos(ph0), dy = Math.sin(ph0);
        A += `<path d="M${f(x0 + dx*16)} ${f(y0 + dy*16)}L${f(x0 - dx*8 + dy*9)} ${f(y0 - dy*8 - dx*9)}L${f(x0 - dx*20 - dy*5)} ${f(y0 - dy*20 + dx*5)}L${f(x0 - dx*34 + dy*8)} ${f(y0 - dy*34 - dx*8)}" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`; }
      o += rigT ? `<g transform="${rigT}">${A}</g>` : A; }
    if (st.mark === 'hujan') for (let i = 0; i < 30; i++) { const x = -130 + ((i*97) % 640), y = -230 + ((ft*430 + i*61) % 780); o += `<path d="M${x} ${f(y)}l-5 20" stroke="#7fa6c9" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>`; }

    if (st.shock > 0) { for (let i = 0; i < 14; i++) { const a_ = i/14*2*Math.PI + .1, pu = 6*Math.sin(ft*30 + i*1.7), r1 = R*1.45 + 16 + pu, r2 = R*1.45 + 44 + pu*1.6 + (i % 3)*10;
      o += `<path d="M${f(hcx + Math.cos(a_)*r1)} ${f(hcy + Math.sin(a_)*r1)}L${f(hcx + Math.cos(a_)*r2)} ${f(hcy + Math.sin(a_)*r2)}" stroke="${K}" stroke-width="4.2" stroke-linecap="round" opacity="${f(Math.min(1, st.shock))}"/>`; } }
    if (st.spd) { const sgn = Math.sign(st.spd), a_ = Math.min(1, Math.abs(st.spd)); for (let i = 0; i < 8; i++) { const u = ph_(ft*3.2 + i*.29), y = 120 + i*49 + ((i*53) % 17), len = 70 + ((i*37) % 60), x0 = bx - sgn*(70 + u*190 + (i % 3)*20);
      o += `<path d="M${f(x0)} ${f(y)}L${f(x0 - sgn*len)} ${f(y)}" stroke="${K}" stroke-width="${f(3 + (i % 2)*1.5)}" stroke-linecap="round" opacity="${f(a_*.55*(1 - u*.6))}"/>`; } }
    if (st.dust > 0) { const sgn = st.spd ? Math.sign(st.spd) : 1; for (let k = 0; k < 3; k++) { const u = ph_(ft*2.2 + k/3);
      o += `<circle cx="${f(bx - sgn*(46 + k*38 + u*34))}" cy="${f(BASE - 2 - u*16)}" r="${f(13 + u*17)}" fill="#f2e9d6" stroke="${K}" stroke-width="2.4" opacity="${f(Math.min(1, st.dust)*.9*(1 - u))}"/>`; } }
    return o; };

    return { fxHead, fxBack }; })();
  const { fxHead, fxBack } = fxs;

  /* ---------- kaki & sepatu (tabung putih berkontur) ---------- */
  const OLW = SW;
  const limbD = (A, B, Ln, dx, dy, bendK = 1.6) => { const vx = B[0] - A[0], vy = B[1] - A[1], d = Math.hypot(vx, vy) || 1;
    if (d >= Ln) return `M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}`;
    const h = Math.sqrt(Ln*Ln/4 - d*d/4)*Math.min(1, (Ln - d)/(Ln*.05)); let nx = -vy/d, ny = vx/d; if (nx*dx + ny*dy < 0) { nx = -nx; ny = -ny; }
    const Cx = (A[0] + B[0])/2 + nx*h*bendK, Cy = (A[1] + B[1])/2 + ny*h*bendK;
    return `M${f(A[0])} ${f(A[1])}Q${f(Cx)} ${f(Cy)} ${f(B[0])} ${f(B[1])}`; };
  const tubeO = (d, sw) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${f(sw + 2*OLW)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const tubeW = (d, sw) => `<path d="${d}" fill="none" stroke="${SK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const legsSVG = () => [-1, 1].map(sg => { const fa = st.feet, p_ = st.fp + (sg > 0 ? Math.PI : 0), swg = fa ? Math.sin(p_)*30*fa : 0, lf = fa ? Math.max(0, Math.cos(p_))*24*fa : 0,
      A = [bx + sg*27*cb*wk, hipY - 6], FX = bx + sg*27*cb + swg, FY = BASE - st.jh*.8 - lf,
      so = sg*17*cb + 15*sb, sx = FX + so, sy = FY - 12.5, rx = 26 + 3*Math.abs(sb), ry = 12.5, d = limbD(A, [FX, FY - 12], (LEG - 6)*1.012, sb + sg*.35*cb, .1);
    return { z: -sg*sb, d: `<g id="leg-${sg < 0 ? 'L' : 'R'}">` + tubeO(d, 15) +
      `<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(rx + OLW)}" ry="${f(ry + OLW)}" fill="${K}"/><ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${SK}"/>` + tubeW(d, 15) + `</g>` }; }).sort((a, b) => a.z - b.z).map(l => l.d).join('');

  /* ---------- tangan: lengan tabung + telapak bulat bertapak jempol ---------- */
  const shT = .93, chS = at(shT), shH = W0f + (W1 - W0f)*shT, RESTD = 126, KX = 1.16, KU = .9, KD = .62;
  const arms = [['L', -1, st.hLx, st.hLy, st.hLz], ['R', 1, st.hRx, st.hRy, st.hRz]].map(([id, sg, X, Y, Z]) => {
    const Ze = (Z - 100)*1.0 + 20, S = bpt(shT, sg*(shH*.97 + 2.5), 0), sx = X*KX*cb + Ze*sb, sz = -X*sb + Ze*cb;
    let H = [chS.x + sx, chS.y + (Y < 12 ? (Y - 12)*KU : (Y - 12)*KD) + RESTD]; const vx = H[0] - S[0], vy = H[1] - S[1], dd = Math.hypot(vx, vy); if (dd > LA) H = [S[0] + vx/dd*LA, S[1] + vy/dd*LA];
    return { id, sg, z: sz, S, H }; });
  const armSVG = a => { const d = limbD(a.S, a.H, LA, a.sg*cb - .9*sb, .35, .5); return `<g id="arm-${a.id}">` + tubeO(d, 12) + tubeW(d, 12) + `</g>`; };
  const handSVG = a => { const q = [[0, 0, HR], [-a.sg*12*Math.abs(cb) - a.sg*5*Math.abs(sb), 12, 9]], c1 = q.map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + OLW)}" fill="${K}"/>`).join(''), c2 = q.map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${SK}"/>`).join('');
    return `<g id="hand-${a.id}" transform="translate(${f(a.H[0])} ${f(a.H[1])})">${c1}${c2}</g>`; };

  /* ---------- gaun A-line pink, pita merah di leher ---------- */
  const bodyGrad = `<linearGradient id="bs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${palA > 0 ? dressC : '#ffa5ba'}"/><stop offset="1" stop-color="${palA > 0 ? dressC : DRESSD}"/></linearGradient>`;
  const body = `<g id="body"><path d="${bodyD}" fill="url(#bs)"/><path d="${bodyD}" fill="none" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/></g>`;
  const bowP = bpt(.82, 0, surfZ(.82, 0) + .5), bowSX = Math.max(.2, Math.abs(cb));
  const bow = () => { if (bowP[2] < 1.5) return '';
    const c = pa('M0 0C-5 -13 -21 -15 -22 -6C-23 3 -9 4 0 0C9 4 23 3 22 -6C21 -15 5 -13 0 0', `fill="none" stroke="${BOW}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"`),
      t_ = pa('M-1 2C-5 10 -8 17 -10 25M1 2C5 10 9 18 11 26', `fill="none" stroke="${BOW}" stroke-width="3.4" stroke-linecap="round"`);
    return `<g id="bow" transform="translate(${f(bowP[0])} ${f(bowP[1])}) rotate(${f(top.a/D)}) scale(${f(bowSX)} 1)">${c}${t_}</g>`; };
  const neck = () => `<path id="neck" d="M${f(top.x - 11)} ${f(top.y + 8)}L${f(top.x - 11)} ${f(hcy)}L${f(top.x + 11)} ${f(hcy)}L${f(top.x + 11)} ${f(top.y + 8)}Z" fill="${SK}" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  const floorK = Math.min(1, st.jh/180), frx = 80*(1 - .5*floorK);
  const floor = `<ellipse id="floor-shadow" cx="${f(bx)}" cy="${BASE + 4}" rx="${f(frx)}" ry="${f(frx*.15)}" fill="url(#fs)" opacity="${f(1 - .6*floorK)}"/>`;
  const defs = `<defs><radialGradient id="fs"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".65" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>${bodyGrad}<clipPath id="hd"><circle r="${R}"/></clipPath></defs>`;

  /* ---------- kepala (lapisan: rambut belakang -> bola kepala -> wajah -> rambut depan -> jepit -> efek) ---------- */
  const OL = `stroke="${K}" stroke-width="${f(SWH*2)}" stroke-linejoin="round" fill="none"`;
  const head = `<g id="head" transform="translate(${f(top.x)} ${f(top.y)}) rotate(${f(ang)}) translate(0 ${f(-HD*hs)}) scale(${HS})">` +
    `<defs><path id="hbp" d="${HB}"/><path id="hfp" d="${HF}"/></defs><use href="#hbp" ${OL}/><use id="hair-back" href="#hbp" fill="${HAIR}"/>` +
    `<circle id="head-sphere" r="${R}" fill="${SK}" stroke="${K}" stroke-width="${f(SWH)}"/>` +
    `<g clip-path="url(#hd)">${face}</g>` +
    `<mask id="hm" maskUnits="userSpaceOnUse" x="-320" y="-320" width="640" height="640"><rect x="-320" y="-320" width="640" height="640" fill="#fff"/><use href="#hbp" fill="#000"/><circle r="${R}" fill="#fff"/></mask>` +
    `<use href="#hfp" ${OL} mask="url(#hm)"/><use id="hair-front" href="#hfp" fill="${HAIR}"/>` + clipSVG +
    (h_ => h_ ? `<g id="fx-head">${h_}</g>` : '')(fxHead()) + `</g>`;

  const legs = legsSVG(), nearArms = arms.filter(a => a.z >= 0), farArms = arms.filter(a => a.z < 0);
  const armsL = a => armSVG(a) + handSVG(a);
  const nearHand = o.noHands ? '' : nearArms.map(armsL).join(''), farHand = o.noHands ? '' : farArms.map(armsL).join('');
  const shp = nearArms.filter(a => Math.abs(a.S[0] - chS.x)/Math.max(1, chS.r) > .85).map(a => `<g clip-path="url(#shc${a.id})"><path d="${bodyD}" fill="url(#bs)"/><path d="${bodyD}" fill="none" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/></g>`).join('');
  const shDefs = nearArms.map(a => `<clipPath id="shc${a.id}"><circle cx="${f(a.S[0])}" cy="${f(a.S[1])}" r="13"/></clipPath>`).join('');
  const fb = fxBack(), rig_ = `${legs}${farHand}${neck()}${body}${bow()}${head}${shDefs}${nearHand}${shp}`;
  return defs + `<g id="puppet">${o.noFloor ? '' : floor}${fb}${st.rz ? `<g id="rig" transform="${rigT}">${rig_}</g>` : rig_}</g>`;
}
// uid: awalan id unik. WAJIB dipakai bila ada lebih dari satu karakter di satu halaman (id clip-path/gradien bentrok).
function svg(st0, o) {
  const s = svgRaw(st0, o); if (!o || !o.uid) return s;
  const ids = new Set(); s.replace(/ id="([^"]+)"/g, (m_, i) => { ids.add(i); return m_; });
  let r = s; for (const i of ids) r = r.split(` id="${i}"`).join(` id="${o.uid}-${i}"`).split(`url(#${i})`).join(`url(#${o.uid}-${i})`).split(`href="#${i}"`).join(`href="#${o.uid}-${i}"`);
  return r;
}
const doc = (st, o = {}) => `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.vb || '-30 -10 420 580'}" width="${o.w || 420}" height="${o.h || 580}">${o.title ? `<title>${o.title}</title>` : ''}${svg(st, o)}</svg>`;
const api = { svg, doc, defaults, consts: { R, HS, HC, BASE, BL, LEG, W0, W1, HD, HR, LA }, VB_WIDE: '-150 -250 660 830', version: 5 };
if (typeof module !== 'undefined') module.exports = api; else g.Puppet = api;
})(this);
