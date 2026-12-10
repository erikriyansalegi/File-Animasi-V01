/* poses.js - pustaka pose & ekspresi Karakter Gadis Kecil (butuh puppet.js v5).
   Semua fungsi MURNI terhadap waktu: state(id, t) selalu menghasilkan pose yang sama untuk t yang sama
   (tanpa Math.random), jadi aman dipakai untuk render video frame demi frame.

   Pakai:
     const S = Poses.state('jerit_lebay', t, { lt: t - tMulai, dir: 1 });   // objek pose
     el.innerHTML = Puppet.svg(S);                                            // atau Poses.svg('jerit', t)
     Poses.mix(Poses.state('takut', t), Poses.state('jerit', t), 0.5)         // transisi antar pose
   opt: lt  = waktu sejak pose dimulai (untuk pose sekali-jalan: kaget_loncat, pingsan). default = t
        dir = 1 menghadap kanan layar, -1 cermin (kiri)
        look = [dx, dy] arah pandang (piksel) untuk pose yang tidak mengunci pandangan
        speak = { op, mw } bukaan mulut dari suara/teks (mulut = max(pose, bicara))
        blink = false untuk mematikan kedip
*/
(function (g) {
'use strict';
const P = (typeof module !== 'undefined' && typeof require === 'function' && !g.Puppet) ? require('./puppet.js') : g.Puppet;
const sn = Math.sin, cs = Math.cos, ab = Math.abs, mx = Math.max, mn = Math.min, PI = Math.PI;
const cl = (v, a = 0, b = 1) => mx(a, mn(b, v));
const sm = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const fr = (a) => a - Math.floor(a);
const ph = fr;

const CAT = {}, ORDER = [];
const add = (id, label, group, use, s, dyn, extra) => { CAT[id] = Object.assign({ id, label, group, use, s, dyn: dyn || null, tags: [id] }, extra); ORDER.push(id); };

// getaran halus (jumlah sinus dengan frekuensi tak sebanding => terlihat acak tapi deterministik)
const trem = (S, t, a, f) => { S.x += a * sn(t * f); S.hLx += a * 1.2 * sn(t * (f + 5)); S.hRx += a * 1.2 * sn(t * (f + 3) + 1); S.hLy += a * sn(t * (f - 4) + 2); S.hRy += a * sn(t * (f - 2) + 4); };
const eased = (u) => 1 - Math.pow(1 - cl(u), 3);

/* ============================ DASAR (12, id sama dengan penguji) ============================ */
add('santai', 'Santai (manis)', 'Dasar', 'netral, menunggu', { lidL: .52, lidR: .52, sm: .9, op: 0, hLx: -104, hRx: 104, hLy: 14, hRy: 14, hr: -2 },
  (S, t) => { S.lean += 1.5 * sn(t * .9); S.hr += 2 * sn(t * .7); S.x += 2 * sn(t * .9); });
add('tawa', 'Tertawa riang', 'Dasar', 'lucu, senang',
  { etype: 7, bLy: -4, bRy: -4, sm: 1, op: 1.1, mw: 1.15, blush: .6, hLy: 10, hRy: 10, hLx: -92, hRx: 92, hp: -6, fl: .15 },
  (S, t, lt, o) => { S.sq += .04 * sn(t * 16); S.hp += 5 * sn(t * 8); S.hLy += 6 * sn(t * 16); S.hRy += 6 * sn(t * 16); S.jh += 5 * ab(sn(t * 8)); if (!o.speak) S.op = .7 + .5 * ab(sn(t * 13)); });
add('kaget', 'Kaget / melotot', 'Dasar', 'terkejut ringan',
  { lidL: 1, lidR: 1, ps: .5, es: .05, bLy: -22, bRy: -22, bLa: -10, bRa: -10, sm: 0, op: .9, mw: .55, hLy: -150, hRy: -150, hLx: -46, hRx: 46, hLz: 135, hRz: 135, sq: .08, hp: -6, jh: 4 },
  (S, t) => { S.hLx += 1.5 * sn(t * 40); S.hRx += 1.5 * sn(t * 40 + 1); }, { nolook: 1 });
add('bicara', 'Bicara / menjelaskan', 'Dasar', 'narasi, penjelasan',
  { lidL: .6, lidR: .6, bLy: -4, bRy: -4, sm: .8, op: .2, hLx: -88, hRx: 88, hLy: 20, hRy: 20 },
  (S, t, lt, o) => { S.hLy += 26 * sn(t * 3); S.hRy += 26 * sn(t * 3 + 2.4); S.hLx += 8 * sn(t * 3); S.hRx -= 8 * sn(t * 3 + 2.4); S.hp += 3 * sn(t * 5); S.hr += 2 * sn(t * 1.7); if (!o.speak) S.op = ab(sn(t * 9)) * .5 * ab(sn(t * 2)); });
add('marah', 'Kesal / ngomel', 'Dasar', 'marah lucu, kesal (kaki menghentak)',
  { lidL: .6, lidR: .6, lt: .9, bLy: 6, bRy: 6, bLa: 22, bRa: 22, sm: -.9, mw: 1, my: 2, op: .15, blush: .5, lean: 4, hp: 8, hLy: 40, hRy: 40, hLx: -86, hRx: 86, sq: -.04 },
  (S, t) => { const k = ab(sn(t * 7)); S.jh += 6 * k; S.sq += .04 * (.5 - k); S.hLx += 3 * sn(t * 14); S.hRx += 3 * sn(t * 14 + 1); S.hr += 2 * sn(t * 12); S.hLy += 14 * sn(t * 7); S.hRy -= 14 * sn(t * 7); }, { nolook: 1 });
add('curiga', 'Melirik curiga', 'Dasar', 'curiga, waspada',
  { lidL: .34, lidR: .34, lt: .5, bLy: -8, bRy: 5, bLa: 4, bRa: 14, sm: -.2, sk: -.4, hr: -6, lean: -3, hLx: -92, hRx: 92 },
  (S, t) => { S.px = .9 * Math.sign(sn(t * 1.3)); S.py = .1; S.hy += 14 * sn(t * 1.3); }, { nolook: 1 });
add('ngantuk', 'Mengantuk (kucek mata)', 'Dasar', 'bosan, ngantuk',
  { lidL: .2, lidR: .2, lt: -.2, bLy: 4, bRy: 4, sm: -.1, op: .2, hp: 14, lean: 4, bend: 6, sq: -.05, hLx: -100, hLy: 30, hRx: 44, hRy: -178, hRz: 128, mark: 'zzz' },
  (S, t, lt, o) => { S.hp += 5 * sn(t * .7); S.hRx += 6 * sn(t * 4); S.hRy += 6 * cs(t * 4); if (sn(t * .8) > .9 && !o.speak) { S.op = 1.1; S.lidL = S.lidR = .06; } }, { nolook: 1 });
add('halo', 'Melambai halo', 'Dasar', 'sapaan, perpisahan',
  { lidL: .6, lidR: .6, lt: -.2, bLy: -7, bRy: -7, sm: 1, op: .45, mw: 1.1, hr: -7, hRy: -225, hRx: 118, hRz: 90, hLx: -104, blush: .3, fl: .1 },
  (S, t) => { S.hRx += 34 * sn(t * 12); S.hRy += 6 * sn(t * 12); S.jh += 3 * ab(sn(t * 3)); });
add('jail', 'Cekikikan jahil', 'Dasar', 'usil, rencana jahil',
  { etype: 7, bLy: -6, bRy: -6, sm: 1, sk: .6, op: .25, mw: .9, lean: -4, hr: 7, hLx: -26, hRx: 26, hLy: -142, hRy: -142, hLz: 140, hRz: 140, blush: .5 },
  (S, t) => { S.hLx += 3 * sn(t * 10); S.hRx -= 3 * sn(t * 10); S.lean += 2 * sn(t * 3); S.sq += .02 * sn(t * 12); }, { nolook: 1 });
add('pikir', 'Berpikir (hmm)', 'Dasar', 'berpikir, mengingat',
  { lidL: .5, lidR: .5, lt: -.2, bLy: -10, bRy: 3, bLa: -14, bRa: 12, sm: -.1, sk: -.5, mw: .8, hr: 9, hp: -4, px: .6, py: -.7, hRx: 24, hRy: -122, hRz: 130, hLx: -104 },
  (S, t) => { S.hr += 2 * sn(t * 1.5); S.py = -.7 + .1 * sn(t); }, { nolook: 1 });
add('sorak', 'Bersorak hore', 'Dasar', 'menang, berhasil',
  { etype: 7, bLy: -10, bRy: -10, sm: 1, op: 1.1, mw: 1.3, hLy: -250, hRy: -250, hLx: -160, hRx: 160, hp: -8, blush: .5, fl: .5 },
  (S, t) => { const j = ab(sn(t * 6)); S.jh += 48 * j; S.sq += .12 * (.5 - j); S.fl = .3 + .5 * j; S.hLy += 22 * sn(t * 14); S.hRy += 22 * sn(t * 14 + 2); }, { nolook: 1 });
add('pusing', 'Pusing', 'Dasar', 'bingung berat, pusing',
  { etype: 2, bLy: 2, bRy: 2, sm: -.3, sk: .5, op: .15, hLy: 30, hRy: 30 },
  (S, t) => { S.hr += 12 * sn(t * 5); S.hp += 9 * cs(t * 5); S.lean += 9 * sn(t * 3); S.bend += 12 * cs(t * 3); S.hy += 22 * sn(t * 3.3); S.hLy += 15 * sn(t * 3); S.hRy += 15 * cs(t * 3); }, { nolook: 1 });

/* ============================ KHAS ANAK CEWEK (13 baru) ============================ */
add('ngambek', 'Ngambek (tangan melipat)', 'Khas anak cewek', 'merajuk, ngambek, membuang muka',
  { lidL: .4, lidR: .4, lt: .5, bLy: 2, bRy: 2, bLa: 14, bRa: 14, sm: -1, mw: .55, my: 4, op: 0, blush: .6, hy: 38, hr: 4, hp: 6, hLx: 34, hRx: -34, hLy: -34, hRy: -34, hLz: 150, hRz: 150, lean: -3, px: -1 },
  (S, t) => { S.hy += 3 * sn(t * 1.1); S.sq += .008 * sn(t * 2); }, { nolook: 1 });
add('cemberut', 'Cemberut (tangan di belakang)', 'Khas anak cewek', 'kecewa lucu, minta sesuatu',
  { lidL: .45, lidR: .45, lt: -.5, bLy: -6, bRy: -6, bLa: -12, bRa: -12, sm: -.9, mw: .5, my: 3, blush: .4, hp: 9, hLx: -52, hRx: 52, hLy: 6, hRy: 6, hLz: 55, hRz: 55, lean: 2, hr: 5 },
  (S, t) => { S.x += 3 * sn(t * 1.4); S.hr += 2 * sn(t * 1.4); S.jh += 2 * mx(0, sn(t * 2.8)); }, { nolook: 1 });
add('berputar', 'Berputar (gaun mengembang)', 'Khas anak cewek', 'menari berputar, gembira (putaran penuh 3D)',
  { etype: 7, bLy: -8, bRy: -8, sm: 1, op: .9, mw: 1.2, blush: .5, hLx: -165, hRx: 165, hLy: -30, hRy: -30, fl: .95, hLz: 100, hRz: 100 },
  (S, t) => { const a = (t * 210) % 360; S.by = a; S.hy = a * .92 + 12 * sn(t * 3); S.jh += 10 + 8 * sn(t * 7); S.fl = .85 + .15 * sn(t * 6); S.hr += 4 * sn(t * 2); S.x = 0; }, { nolook: 1 });
add('loncat_riang', 'Loncat riang', 'Khas anak cewek', 'meloncat girang, tidak sabar',
  { etype: 7, bLy: -8, bRy: -8, sm: 1, op: 1.2, mw: 1.25, blush: .6, hLx: -150, hRx: 150, hLy: -120, hRy: -120, fl: .4, hp: -6 },
  (S, t) => { const j = ab(sn(t * 5)); S.jh += 60 * j; S.sq += .1 * (.5 - j); S.fl = .15 + .6 * j; S.hLy -= 70 * j; S.hRy -= 70 * j; S.hr += 5 * sn(t * 5); }, { nolook: 1 });
add('goyang_malu', 'Goyang malu-malu', 'Khas anak cewek', 'tersipu, berdiri sambil ayun badan',
  { lidL: .5, lidR: .5, px: -.4, py: .7, bLy: -3, bRy: -3, bLa: -8, bRa: -8, sm: .8, mw: .8, op: 0, blush: 1, hy: -16, hp: 10, hLx: -48, hRx: 48, hLy: 4, hRy: 4, hLz: 50, hRz: 50, fl: .1 },
  (S, t) => { const k = sn(t * 2.2); S.lean += 5 * k; S.x += 6 * k; S.hr += 5 * k; S.hy += 6 * sn(t * 1.1); S.fl = .1 + .12 * ab(k); }, { nolook: 1 });
add('ngikik', 'Ngikik (tutup mulut)', 'Khas anak cewek', 'cekikikan, geli, menahan tawa',
  { etype: 7, bLy: -5, bRy: -5, sm: 1, op: 0, blush: .8, hLx: -20, hRx: 20, hLy: -128, hRy: -128, hLz: 142, hRz: 142, hr: 6, hp: -3 },
  (S, t) => { const sh = sn(t * 22); S.sq += .03 * sh; S.hLy += 3 * sh; S.hRy += 3 * sh; S.hr += 2 * sn(t * 11); S.jh += 4 * ab(sn(t * 11)); }, { nolook: 1 });
add('peluk_diri', 'Memeluk diri sendiri', 'Khas anak cewek', 'hangat, senang, bahagia, kedinginan',
  { etype: 7, sm: 1, op: .1, blush: .8, hLx: 50, hRx: -50, hLy: -48, hRy: -48, hLz: 150, hRz: 150, hr: 7, hp: 4, sq: -.03 },
  (S, t) => { S.lean += 3 * sn(t * 1.6); S.hr += 2 * sn(t * 1.6); S.sq += .01 * sn(t * 3); }, { nolook: 1 });
add('minta_gendong', 'Minta digendong', 'Khas anak cewek', 'manja, merengek minta digendong/dipeluk',
  { etype: 4, lidL: .9, lidR: .9, bLy: -10, bRy: -10, bLa: -14, bRa: -14, sm: -.2, mw: .7, op: .25, blush: .5, hLx: -112, hRx: 112, hLy: -215, hRy: -215, hLz: 100, hRz: 100, hp: -7, lean: -2 },
  (S, t) => { S.hLy += 8 * sn(t * 3.5); S.hRy += 8 * sn(t * 3.5 + 1); S.jh += 5 * mx(0, sn(t * 3.5)); S.hr += 3 * sn(t * 1.7); }, { nolook: 1 });
add('kedip', 'Kedip genit', 'Khas anak cewek', 'menggoda, bercanda, "ssst"',
  { lidL: 0, lidR: .55, bLy: -6, bRy: -6, sm: 1, sk: .4, op: .3, mw: 1, blush: .5, hr: -8, hRx: 130, hRy: -60, hRz: 70, hLx: -92, hLy: 8, hLz: 55 },
  (S, t) => { S.hRy += 6 * sn(t * 3); S.jh += 4 * mx(0, sn(t * 3)); S.hr += 2 * sn(t * 1.3); }, { nolook: 1, blink: false });
add('cium', 'Kiss jauh', 'Khas anak cewek', 'kirim cium, sayang',
  { etype: 7, bLy: -6, bRy: -6, sm: 0, mw: .35, op: .25, my: 2, blush: .8, hRx: 70, hRy: -110, hRz: 135, hLx: -100, hr: -7, mark: 'hati', fl: .1 },
  (S, t) => { const k = ph(t * .5), kk = k < .35 ? sm(0, .35, k) : 1 - sm(.35, .6, k); S.hRx = 70 + 110 * kk; S.hRy = -110 - 20 * kk; S.op = .25 + .5 * ab(sn(k * PI)); S.mw = .35 + .15 * kk; S.jh += 6 * kk; }, { nolook: 1 });
add('julur_lidah', 'Julurkan lidah (bleh!)', 'Khas anak cewek', 'meledek, usil, "bleee"',
  { etype: 7, bLy: -5, bRy: -5, bLa: 4, bRa: 4, sm: .7, sk: .3, op: .5, mw: .95, my: 1, tongue: 1, blush: .4, hLx: -88, hRx: 88, hLy: -176, hRy: -176, hLz: 104, hRz: 104, hr: 8, fl: .1 },
  (S, t) => { S.hLx += 12 * sn(t * 9); S.hRx -= 12 * sn(t * 9); S.hr += 3 * sn(t * 4.5); S.jh += 4 * ab(sn(t * 4.5)); }, { nolook: 1 });
add('menari', 'Menari kecil', 'Khas anak cewek', 'berjoget riang, bersenandung',
  { etype: 7, bLy: -5, bRy: -5, sm: 1, op: .6, mw: 1.15, blush: .5, hLx: -130, hRx: 130, hLy: -60, hRy: -60, fl: .5 },
  (S, t) => { const w = t * 6; S.x += 14 * sn(w * .5); S.lean += 8 * sn(w * .5); S.hr += 8 * sn(w * .5); S.hLy = -90 + 70 * sn(w); S.hRy = -90 - 70 * sn(w); S.hLx = -140 + 20 * cs(w); S.hRx = 140 + 20 * cs(w); S.jh += 12 * ab(sn(w)); S.fl = .45 + .3 * sn(w); S.hy += 12 * sn(w * .5); }, { nolook: 1 });
add('girang_hadiah', 'Girang (dapat hadiah)', 'Khas anak cewek', 'senang sekali, terpesona hadiah/es krim',
  { etype: 4, lidL: .95, lidR: .95, bLy: -14, bRy: -14, sm: 1, op: .6, mw: 1.2, blush: .8, hLx: -24, hRx: 24, hLy: -104, hRy: -104, hLz: 142, hRz: 142, hp: -4, mark: 'bintang', fl: .2 },
  (S, t) => { const j = ab(sn(t * 7)); S.jh += 14 * j; S.sq += .04 * (.5 - j); S.hLx += 2 * sn(t * 14); S.hRx -= 2 * sn(t * 14); S.fl = .15 + .3 * j; }, { nolook: 1 });

/* ============================ HOROR & TAKUT (22) ============================ */
add('takut', 'Takut', 'Horor & takut', 'takut, cemas, mendengar suara aneh',
  { lidL: .95, lidR: .95, ps: .5, es: .06, bLy: -18, bRy: -18, bLa: -14, bRa: -14, lt: -.5, sm: -.55, op: .12, mw: .8, mz: 1, hLx: -58, hRx: 58, hLy: -60, hRy: -60, hLz: 118, hRz: 118, lean: -5, sq: -.03, hp: 4, sweat: .8, pale: .25 },
  (S, t) => { trem(S, t, 1.6, 38); S.px += .12 * sn(t * 9); S.py += .08 * sn(t * 7); }, { nolook: 1 });
add('gemetar', 'Gemetar (gigi bergemeletuk)', 'Horor & takut', 'ketakutan hebat, kedinginan',
  { lidL: .85, lidR: .85, ps: .55, lt: -.3, bLy: -12, bRy: -12, bLa: -10, bRa: -10, sm: -.2, op: .18, mw: 1, teeth: 1, hLx: -70, hRx: 70, hLy: -20, hRy: -20, hLz: 112, hRz: 112, sq: -.04, sweat: .5, pale: .35, mark: 'gloom' },
  (S, t) => { S.x += 3.2 * sn(t * 52); S.sq += .018 * sn(t * 47); S.hr += 2 * sn(t * 50); S.op = .26 + .2 * (.5 + .5 * sn(t * 46)); S.hLx += 2 * sn(t * 49); S.hRx += 2 * sn(t * 44); }, { nolook: 1 });
add('jerit', 'Menjerit', 'Horor & takut', 'melihat hantu / monster, kaget keras',
  { lidL: 1, lidR: 1, es: .14, ps: .4, vein: .6, bLy: -24, bRy: -24, bLa: -16, bRa: -16, lt: -.4, op: 1.9, mw: 1.75, my: -6, teeth: 1, tongue: 1, hp: -12, sq: .1, hLx: -108, hRx: 108, hLy: -178, hRy: -178, hLz: 125, hRz: 125, shock: .85, pale: .2, sweat: .8 },
  (S, t) => { S.x += 2.4 * sn(t * 44); S.op += .15 * sn(t * 30); S.hr += 1.5 * sn(t * 37); S.sq += .02 * sn(t * 50); }, { nolook: 1 });
add('jerit_lebay', 'Menjerit lebay', 'Horor & takut', 'jerit berlebihan (komedi horor)',
  { lidL: 1, lidR: 1, es: .22, ps: .3, vein: 1, bLy: -30, bRy: -30, bLa: -20, bRa: -20, lt: -.6, op: 2.5, mw: 2.2, my: -10, teeth: 1, tongue: 1, hp: -16, sq: .16, shock: 1, tear: 2, sweat: 2, pale: .3, hLx: -150, hRx: 150, hLy: -250, hRy: -250, hLz: 100, hRz: 100 },
  (S, t) => { const j = ab(sn(t * 9)); S.jh += 34 * j; S.sq += .1 * (.5 - j); S.hy += 7 * sn(t * 21); S.hLy += 70 * sn(t * 13); S.hRy += 70 * sn(t * 13 + 2); S.hLx += 25 * sn(t * 9); S.hRx -= 25 * sn(t * 9 + 1); S.op += .2 * sn(t * 26); S.x += 3 * sn(t * 40); S.hr += 3 * sn(t * 17); }, { nolook: 1 });
add('keringat_dingin', 'Keringat dingin', 'Horor & takut', 'gugup, tegang, ketahuan',
  { lidL: .8, lidR: .8, ps: .7, lt: -.4, px: .9, py: .1, bLy: -12, bRy: -6, bLa: -14, bRa: -8, sm: .3, mw: .9, mz: 1, hLx: -34, hRx: 34, hLy: -26, hRy: -26, hLz: 120, hRz: 120, hp: 6, lean: 3, sweat: 1, pale: .2, sq: -.02 },
  (S, t) => { S.x += .8 * sn(t * 28); S.px = sn(t * 1.1) > 0 ? .9 : -.8; S.hy += 9 * sn(t * 1.1); S.hLx += 1.5 * sn(t * 31); }, { nolook: 1 });
add('lari_takut', 'Lari ketakutan', 'Horor & takut', 'dikejar monster / hantu (menghadap kanan; dir:-1 = kiri)',
  { lidL: 1, lidR: 1, es: .1, ps: .45, vein: .4, bLy: -20, bRy: -20, bLa: -14, bRa: -14, lt: -.4, sm: -.3, op: 1.3, mw: 1.8, my: -2, teeth: 1, tongue: .4, hy: -26, hp: -4, lean: 22, x: -70, sq: .06, hLz: 100, hRz: 100, feet: 1, spd: 1, dust: 1, sweat: 2, tear: .6, pale: .2, px: -1 },
  (S, t) => { const w = t * 14; S.fp = w; S.jh += 16 * ab(cs(w)); S.hLy = -150 + 75 * sn(w); S.hRy = -150 - 75 * sn(w); S.hLx = -135 + 10 * sn(w); S.hRx = 135 - 10 * sn(w); S.lean += 2 * sn(w * 2); S.op += .15 * sn(t * 9); S.sq += .03 * cs(w * 2); }, { nolook: 1 });
add('kaget_loncat', 'Kaget loncat (jump scare)', 'Horor & takut', 'adegan jump scare: membeku, meloncat, menjerit, gemetar (sekali jalan, ~2.4 dtk)',
  { lidL: 1, lidR: 1, es: .08, ps: .3, bLy: -20, bRy: -20, bLa: -12, bRa: -12, sm: -.2, op: .3, mw: .7, hLx: -70, hRx: 70, hLy: -50, hRy: -50, hLz: 112, hRz: 112, sq: .03, pale: .2 },
  (S, t, lt, o) => { const sc = raw('jerit', t, lt, o), u = lt;
    if (u < .3) return;                                              // membeku sepersekian detik
    const w = u < .45 ? 0 : sm(.45, .6, u) * (1 - sm(1.55, 2.0, u));  // lalu jeritan penuh
    mixInto(S, sc, w);
    if (u >= .3 && u < .45) { S.sq = -.24 * sn((u - .3) / .15 * PI / 2); }                 // jongkok sebelum lompat
    else if (u >= .45 && u < 1.1) { const q = (u - .45) / .65, a = 4 * q * (1 - q); S.jh += 150 * a; S.sq = .22 * (1 - a * .5); }  // lompat tinggi
    else if (u >= 1.1 && u < 1.4) { const e = (u - 1.1) / .3; S.sq = -.2 * Math.exp(-4 * e) * cs(e * 6); }              // mendarat
    if (u >= 1.55) { S.sweat = 1.2; S.shock = 0; trem(S, t, 1.8, 40); }                    // lalu gemetar
  }, { nolook: 1, oneShot: 2.4 });
add('tutup_mata', 'Menutup mata (tak berani lihat)', 'Horor & takut', 'tidak berani melihat adegan seram',
  { lidL: .2, lidR: .2, bLy: -8, bRy: -8, bLa: -12, bRa: -12, lt: -.6, sm: -.7, op: .1, mz: 1, mw: .8, hLx: -50, hRx: 50, hLy: -226, hRy: -226, hLz: 140, hRz: 140, hp: 12, lean: -4, sq: -.04, pale: .2, sweat: .5 },
  (S, t) => trem(S, t, 1.4, 36), { nolook: 1 });
add('tutup_mulut', 'Menutup mulut (terkesiap)', 'Horor & takut', 'terkesiap melihat sesuatu mengerikan',
  { lidL: 1, lidR: 1, es: .08, ps: .55, bLy: -20, bRy: -20, bLa: -10, bRa: -10, hLx: -16, hRx: 16, hLy: -146, hRy: -146, hLz: 140, hRz: 140, hp: -3, lean: -4, sq: .04, pale: .15, mark: '!' },
  (S, t) => { S.x += .8 * sn(t * 30); S.px = .7 * sn(t * 2.2); S.py = .2 * sn(t * 1.7); }, { nolook: 1 });
add('membeku', 'Membeku ketakutan', 'Horor & takut', 'kaku karena ngeri, menatap sesuatu',
  { lidL: 1, lidR: 1, es: .1, ps: .3, vein: .3, bLy: -14, bRy: -14, bLa: -8, bRa: -8, op: .35, mw: .7, sq: .05, hLx: -92, hRx: 92, hLy: 20, hRy: 20, hLz: 60, hRz: 60, pale: .5, sweat: .6, mark: 'gloom' },
  (S, t) => { S.x += .5 * sn(t * 55); }, { nolook: 1, idle: false });
add('mundur_takut', 'Mundur ketakutan', 'Horor & takut', 'melangkah mundur menjauhi sesuatu',
  { lidL: 1, lidR: 1, es: .07, ps: .5, bLy: -18, bRy: -18, bLa: -14, bRa: -14, lt: -.4, sm: -.4, op: .6, mw: 1, mz: 1, hLx: -85, hRx: 85, hLy: -95, hRy: -95, hLz: 135, hRz: 135, lean: -14, hp: -4, sq: .02, feet: .6, sweat: 1, pale: .2 },
  (S, t) => { S.fp = -t * 6; S.jh += 5 * ab(sn(S.fp)); trem(S, t, 1.2, 33); }, { nolook: 1 });
add('menoleh_ngeri', 'Menoleh pelan dengan ngeri', 'Horor & takut', 'menoleh ke belakang / ke samping perlahan',
  { lidL: .95, lidR: .95, ps: .5, bLy: -14, bRy: -14, bLa: -12, bRa: -12, lt: -.3, sm: -.4, op: .15, mw: .85, hLx: -50, hRx: 50, hLy: -40, hRy: -40, hLz: 112, hRz: 112, lean: -2, sweat: 1, pale: .15, mark: 'gloom' },
  (S, t, lt) => { const c = lt % 5, k = c < 3 ? eased(c / 3) : c < 4 ? 1 : 1 - eased(c - 4); S.hy = 58 * k; S.by = 22 * k; S.px = k; S.px = cl(S.px, -1, 1); trem(S, t, .6, 30); }, { nolook: 1 });
add('menangis', 'Menangis', 'Horor & takut', 'sedih, menangis tersedu',
  { lidL: .42, lidR: .42, lt: -.9, bLy: -4, bRy: -4, bLa: -18, bRa: -18, sm: -1, op: .28, mw: .9, mz: 1, hp: 12, lean: 3, sq: -.04, tear: 1, hLx: -48, hLy: -210, hLz: 125, hRx: 100, hRy: 10, blush: .3 },
  (S, t) => { S.sq += .03 * sn(t * 8); S.hLx += 6 * sn(t * 10); S.hLy += 4 * sn(t * 10 + 1); S.op += .1 * sn(t * 8); }, { nolook: 1 });
add('menangis_keras', 'Menangis keras (meraung)', 'Horor & takut', 'menangis meraung, air mata menyembur',
  { etype: 5, lidL: .1, lidR: .1, lt: -1, bLy: -6, bRy: -6, bLa: -22, bRa: -22, sm: -.3, op: 1.45, mw: 1.4, my: -2, tongue: .6, hp: -6, sq: .04, tear: 2, hLx: -90, hRx: 90, hLy: -170, hRy: -170, hLz: 120, hRz: 120, blush: .5 },
  (S, t) => { S.sq += .05 * sn(t * 9); S.op += .2 * sn(t * 9); S.x += 1.5 * sn(t * 18); S.hr += 2 * sn(t * 9); }, { nolook: 1 });
add('pingsan', 'Pingsan', 'Horor & takut', 'jatuh pingsan (sekali jalan; badan rebah ke kanan)',
  { etype: 1, sm: -.2, op: .45, mw: .9, tongue: 1, pale: .3, hLx: -110, hRx: 110, hLy: 70, hRy: 70, hLz: 60, hRz: 60, bLy: -6, bRy: -6, mark: 'bintang' },
  (S, t, lt) => { const u = cl(lt / .7), e = 1 - Math.pow(1 - u, 3), bounce = u >= 1 ? 3 * Math.exp(-5 * (lt - .7)) * sn((lt - .7) * 22) : 0; S.rz = 84 * e + bounce; S.x = -190 * e; S.jh = 68 * sn(S.rz * PI / 180); if (lt < .7) { S.hLy = 70 - 150 * sn(u * PI); S.hRy = S.hLy; } }, { nolook: 1, idle: false, blink: false, oneShot: 1.4 });
add('lega', 'Lega / lemas', 'Horor & takut', 'selamat dari bahaya, menghela napas',
  { etype: 6, lidL: .35, lidR: .35, lt: -.3, bLy: -6, bRy: -6, bLa: -10, bRa: -10, sm: .2, op: .3, mw: 1.1, hp: 14, bend: 6, sq: -.08, hLx: -92, hRx: 92, hLy: 60, hRy: 60, hLz: 70, hRz: 70, sweat: 1, pale: .1 },
  (S, t) => { const b = sn(t * 1.4); S.sq += .04 * b; S.op = .25 + .2 * mx(0, sn(t * 1.4 - .5)); S.hp += 3 * b; }, { nolook: 1 });
add('merinding', 'Merinding', 'Horor & takut', 'bulu kuduk berdiri, geli, ngeri',
  { lidL: .6, lidR: .6, lt: -.4, px: .8, bLy: -8, bRy: -8, bLa: -14, bRa: -14, sm: -.3, mw: 1.1, mz: 1, hLx: -42, hRx: 42, hLy: -5, hRy: -5, hLz: 130, hRz: 130, sq: -.05, hp: 6, pale: .25, mark: 'gloom' },
  (S, t) => { S.x += 2 * sn(t * 40); S.sq += .012 * sn(t * 55); S.px = .8 * sn(t * 1.4); S.hr += 1.5 * sn(t * 34); }, { nolook: 1 });
add('ngumpet', 'Ngumpet (meringkuk, tangan di kepala)', 'Horor & takut', 'bersembunyi, melindungi kepala',
  { lidL: .3, lidR: .3, lt: -.7, bLy: -10, bRy: -10, bLa: -16, bRa: -16, sm: -.5, mz: 1, op: .1, hp: 20, sq: -.18, bend: 6, hLx: -62, hRx: 62, hLy: -330, hRy: -330, hLz: 100, hRz: 100, pale: .2, sweat: .5, mark: 'gloom' },
  (S, t) => trem(S, t, 1.5, 37), { nolook: 1 });
add('mengintip', 'Mengintip dari balik tangan', 'Horor & takut', 'mengintip dengan takut-takut',
  { lidL: 1, lidR: 1, es: .05, ps: .55, px: .6, py: -.2, bLy: -16, bRy: -16, bLa: -10, bRa: -10, sm: -.2, op: .05, hLx: -52, hRx: 52, hLy: -190, hRy: -190, hLz: 140, hRz: 140, hp: -4, lean: -3, pale: .15, sweat: .5 },
  (S, t) => { S.px = .8 * Math.sign(sn(t * 1.7)); S.hLy += 6 * sn(t * 2.2); S.hRy += 6 * sn(t * 2.2); S.x += .6 * sn(t * 30); }, { nolook: 1 });
add('seringai_seram', 'Seringai seram (jadi yang menakutkan)', 'Horor & takut', 'tokoh jahat, tatapan menyeramkan',
  { lidL: .9, lidR: .9, ps: .4, vein: .5, lt: .9, bLy: 2, bRy: 2, bLa: 22, bRa: 22, sm: 1, sk: .3, mw: 1.55, op: .55, my: 2, teeth: 1, hp: 8, hr: 6, lean: -2, hLx: -100, hRx: 100, hLy: -20, hRy: -20, hLz: 100, hRz: 100 },
  (S, t) => { S.hr += 3 * sn(t * .6); S.lean += 2 * sn(t * .5); S.px = .2 * sn(t * .9); }, { nolook: 1 });
add('menunjuk_ngeri', 'Menunjuk dengan ngeri', 'Horor & takut', '"Itu dia!" menunjuk sesuatu yang seram (tangan kanan layar)',
  { lidL: 1, lidR: 1, es: .06, ps: .5, px: 1, bLy: -18, bRy: -18, bLa: -12, bRa: -12, sm: -.3, op: .45, mw: .9, mz: 1, hy: 30, hRx: 200, hRy: -150, hRz: 100, hLx: -60, hLy: -40, hLz: 118, lean: -3, sweat: 1, pale: .2 },
  (S, t) => { S.hRx += 3 * sn(t * 30); S.hRy += 3 * sn(t * 33); S.x += .8 * sn(t * 29); }, { nolook: 1 });
add('jijik', 'Jijik / ngeri geli', 'Horor & takut', 'melihat yang menjijikkan, menolak',
  { lidL: .4, lidR: .4, lt: .9, bLy: -4, bRy: -4, bLa: 10, bRa: 10, sm: -1, sk: .5, mz: 1, op: .2, mw: 1, hp: -6, lean: -7, hLx: -95, hRx: 95, hLy: -60, hRy: -60, hLz: 135, hRz: 135, sq: -.04 },
  (S, t) => { S.hLx += 4 * sn(t * 12); S.hRx -= 4 * sn(t * 12); S.hr += 2 * sn(t * 6); }, { nolook: 1 });

/* ============================ EMOSI & AKSI (14) ============================ */
add('sedih', 'Sedih', 'Emosi & aksi', 'sedih, kecewa',
  { lidL: .38, lidR: .38, lt: -.9, bLy: -4, bRy: -4, bLa: -18, bRa: -18, sm: -.9, mw: .9, hp: 12, lean: 2, sq: -.05, hLx: -88, hRx: 88, hLy: 50, hRy: 50, hLz: 70, hRz: 70, tear: .5, mark: 'gloom' },
  (S, t) => { S.sq += .01 * sn(t * 1.5); }, { nolook: 1 });
add('malu', 'Malu-malu', 'Emosi & aksi', 'tersipu, canggung',
  { lidL: .55, lidR: .55, px: -.5, py: .6, bLy: -4, bRy: -4, bLa: -8, bRa: -8, sm: .55, mw: .8, hy: -18, hp: 8, hLx: -20, hRx: 20, hLy: 20, hRy: 20, hLz: 128, hRz: 128, blush: 1, sq: -.02 },
  (S, t) => { S.lean += 3 * sn(t * 1.6); S.hLx += 3 * sn(t * 3); S.hRx -= 3 * sn(t * 3); }, { nolook: 1 });
add('jatuh_cinta', 'Jatuh cinta (mata hati)', 'Emosi & aksi', 'terpesona, suka',
  { etype: 3, lidL: .9, lidR: .9, bLy: -10, bRy: -10, sm: 1, op: .25, mw: 1.1, blush: .8, mark: 'hati', hLx: -34, hRx: 34, hLy: -130, hRy: -130, hLz: 125, hRz: 125, hr: -6, hp: -2 },
  (S, t) => { S.jh += 8 * (.5 + .5 * sn(t * 3)); S.hr += 4 * sn(t * 1.8); }, { nolook: 1 });
add('bangga', 'Bangga (tangan di pinggang)', 'Emosi & aksi', 'bangga, percaya diri',
  { lidL: .5, lidR: .5, lt: .3, bLy: -6, bRy: -6, sm: .9, sk: .5, mw: 1.1, hp: -8, lean: -4, sq: .05, hLx: -118, hRx: 118, hLy: 30, hRy: 30, hLz: 40, hRz: 40 },
  (S, t) => { S.sq += .015 * sn(t * 1.8); }, { nolook: 1 });
add('bingung', 'Bingung (garuk kepala)', 'Emosi & aksi', 'tidak mengerti, bertanya-tanya',
  { lidL: .8, lidR: .8, bLy: -16, bRy: 2, bLa: -6, bRa: 12, sk: -.6, sm: -.2, mw: .9, hr: -8, hp: 2, hRx: 70, hRy: -345, hRz: 108, mark: '?' },
  (S, t) => { S.hRx += 8 * sn(t * 9); S.px = .8 * sn(t * 1.2); S.hr += 2 * sn(t * 1.1); }, { nolook: 1 });
add('ide', 'Dapat ide (lampu menyala)', 'Emosi & aksi', 'ide muncul, "aha!"',
  { lidL: .95, lidR: .95, bLy: -16, bRy: -16, sm: .8, op: .35, mw: 1.1, hRx: 64, hRy: -415, hRz: 100, hp: -6, mark: 'bulb', lean: -2 },
  (S, t) => { S.jh += 12 * mx(0, sn(t * 3.2)); }, { nolook: 1 });
add('capek', 'Kelelahan (terengah-engah)', 'Emosi & aksi', 'capek setelah lari / bekerja keras',
  { lidL: .3, lidR: .3, lt: -.3, bLy: 2, bRy: 2, sm: -.2, op: .6, mw: 1.2, tongue: .5, hp: 12, bend: 4, lean: 4, sq: -.07, hLx: -72, hRx: 72, hLy: 100, hRy: 100, hLz: 90, hRz: 90, sweat: 1 },
  (S, t) => { S.op = .45 + .3 * ab(sn(t * 3.2)); S.sq += .025 * sn(t * 6.4); S.bend += 1.5 * sn(t * 3.2); }, { nolook: 1 });
add('tidur', 'Tidur nyenyak', 'Emosi & aksi', 'tidur, mimpi',
  { etype: 6, lidL: 0, lidR: 0, sm: .3, mw: 1, hp: 20, bend: 10, sq: -.05, hLx: -90, hRx: 90, hLy: 50, hRy: 50, hLz: 70, hRz: 70, mark: 'zzz', blush: .2 },
  (S, t) => { const b = sn(t * 1.2); S.sq += .025 * b; S.op = .12 + .12 * mx(0, b); S.hp += 3 * b; }, { nolook: 1, blink: false });
add('tepuk_tangan', 'Bertepuk tangan', 'Emosi & aksi', 'memuji, apresiasi',
  { lidL: .7, lidR: .7, lt: -.3, bLy: -8, bRy: -8, sm: 1, op: .5, mw: 1.2, hLy: -20, hRy: -20, hLz: 132, hRz: 132 },
  (S, t) => { const k = .5 + .5 * sn(t * 14); S.hLx = -27 - 48 * k; S.hRx = 27 + 48 * k; S.sq += .03 * sn(t * 14); S.jh += 6 * ab(sn(t * 7)); }, { nolook: 1 });
add('angkat_tangan', 'Angkat tangan (menyerah)', 'Emosi & aksi', 'menyerah, "jangan sakiti aku"',
  { lidL: 1, lidR: 1, ps: .6, bLy: -14, bRy: -14, bLa: -8, bRa: -8, sm: -.3, op: .3, mw: .9, mz: 1, hLx: -100, hRx: 100, hLy: -215, hRy: -215, hLz: 90, hRz: 90, sweat: .5, lean: -2 },
  (S, t) => trem(S, t, 1, 30), { nolook: 1 });
add('angkat_bahu', 'Angkat bahu (entah)', 'Emosi & aksi', 'tidak tahu, pasrah',
  { lidL: .6, lidR: .6, bLy: -8, bRy: -8, bLa: 6, bRa: 6, sk: .6, sm: -.2, hr: -6, hLx: -150, hRx: 150, hLy: -5, hRy: -5, hLz: 80, hRz: 80 },
  (S, t) => { const k = Math.pow(mx(0, sn(t * 2.4)), .5); S.hLy -= 45 * k; S.hRy -= 45 * k; S.sq -= .04 * k; S.hp += 4 * k; }, { nolook: 1 });
add('terharu', 'Terharu (mata berbinar)', 'Emosi & aksi', 'terharu, kagum',
  { etype: 4, lidL: .85, lidR: .85, lt: -.5, bLy: -12, bRy: -12, bLa: -12, bRa: -12, sm: .7, mw: 1, tear: .6, blush: .4, hLx: -28, hRx: 28, hLy: -60, hRy: -60, hLz: 126, hRz: 126, hp: -2 },
  (S, t) => { S.sq += .012 * sn(t * 2); }, { nolook: 1 });
add('menunjuk', 'Menunjuk ke samping', 'Emosi & aksi', 'menunjuk ke objek (kanan layar; dir:-1 = kiri)',
  { lidL: .7, lidR: .7, bLy: -4, bRy: -4, sm: .3, op: .2, hy: 25, px: 1, hRx: 195, hRy: -60, hRz: 70 },
  (S, t) => { S.hRy += 4 * sn(t * 3); }, { nolook: 1 });
add('ngakak', 'Ngakak (tertawa terbahak)', 'Emosi & aksi', 'tertawa sampai berair mata',
  { etype: 5, lt: -.5, bLy: -10, bRy: -10, bLa: -8, bRa: -8, sm: 1, op: 1.2, mw: 1.7, my: -2, tongue: .4, teeth: 1, hp: -10, sq: .02, tear: .6, hLx: -60, hRx: 60, hLy: 10, hRy: 10, hLz: 125, hRz: 125 },
  (S, t) => { S.sq += .05 * sn(t * 16); S.jh += 10 * ab(sn(t * 8)); S.hp += 5 * sn(t * 8); S.hLy += 8 * sn(t * 16); S.hRy += 8 * sn(t * 16); S.op += .15 * sn(t * 13); }, { nolook: 1 });
add('kesakitan', 'Kesakitan (aduh!)', 'Emosi & aksi', 'terbentur, terjepit, "aduh!"',
  { etype: 5, bLy: -10, bRy: -10, bLa: -22, bRa: -22, lt: -.6, sm: -.5, op: .9, mw: 1.3, teeth: 1, hp: 6, sq: -.06, hLx: -70, hRx: 70, hLy: -330, hRy: -330, hLz: 100, hRz: 100, sweat: .5, mark: 'bintang' },
  (S, t) => { S.hr += 3 * sn(t * 14); S.x += 1.5 * sn(t * 24); }, { nolook: 1 });
add('datar', 'Datar / tanpa ekspresi', 'Emosi & aksi', 'deadpan, tidak peduli',
  { lidL: .35, lidR: .35, bLy: 3, bRy: 3, sm: 0, hLx: -85, hRx: 85 },
  null, { nolook: 1 });

/* ============================ EPISODE 01: SURGA & LUBANG HITAM (43) ============================ */
const EPG = 'Episode 01: Surga & Lubang Hitam';
// ---- Babak I: kecelakaan & permintaan ----
add('dorong', 'Refleks mendorong (menyelamatkan)', EPG, 'Babak I: mendorong gadis kecil dari truk (menghadap kanan)',
  { by: 55, hy: 55, lidL: 1, lidR: 1, es: .03, bLy: -6, bRy: -6, bLa: 10, bRa: 10, sm: -.3, op: .55, mw: .8, lean: 16, hLx: 6, hRx: 26, hLy: -70, hRy: -70, hLz: 210, hRz: 215, shock: .4, hp: 2 },
  (S, t, lt) => { const k = lt < .3 ? 0 : sm(.3, .5, lt); S.lean += 8 * k; S.hLz += 20 * k; S.x += 14 * k; S.hr += 2 * sn(t * 30) * (1 - k); }, { nolook: 1 });
add('hening', 'Hening gelap (setelah dorongan)', EPG, 'Babak I: sunyi, tanpa rasa sakit, melayang dalam gelap',
  { etype: 6, sm: .1, op: 0, pale: .35, hLx: -104, hRx: 104, hLy: 20, hRy: 20, hp: 6, sq: -.02, aura: .2 },
  (S, t) => { S.jh += 26 + 10 * sn(t * .8); S.lean += 2 * sn(t * .5); S.hr += 2 * sn(t * .6); }, { nolook: 1, blink: false });
add('takjub', 'Takjub membuka mata di Surga', EPG, 'Babak I: terbangun di tempat tanpa bayangan',
  { etype: 4, lidL: 1, lidR: 1, bLy: -12, bRy: -12, sm: 1, op: .5, mw: 1.05, blush: .3, hLx: -128, hRx: 128, hLy: -20, hRy: -20, hp: -8, mark: 'halo', aura: .5 },
  (S, t) => { S.hy += 26 * sn(t * .6); S.px = .8 * sn(t * .6); S.py = -.2; S.jh += 10 + 6 * sn(t * 1.1); S.aura = .45 + .1 * sn(t * 2); }, { nolook: 1 });
add('bosan_surga', 'Bosan di Surga', EPG, 'Babak I: damai tapi bosan setengah mati',
  { lidL: .25, lidR: .25, lt: -.1, sm: -.2, op: 0, hp: 12, lean: 3, hLx: -60, hRx: 60, hLy: 6, hRy: 6, hLz: 55, hRz: 55, mark: 'halo', aura: .3 },
  (S, t) => { S.x += 6 * sn(t * .9); S.lean += 3 * sn(t * .9); S.px = .9 * sn(t * .8); S.py = -.3 * ab(sn(t * .4)); if (sn(t * .55) > .93) { S.op = .8; S.hp -= 6; } S.hy += 8 * sn(t * .45); }, { nolook: 1 });
add('memohon', 'Membungkuk & memohon', EPG, 'Babak I: meminta "full power" pada Cahaya Suci',
  { etype: 4, lidL: .95, lidR: .95, bLy: -10, bRy: -10, bLa: -12, bRa: -12, sm: .3, op: .2, hp: 14, bend: 6, hLx: -22, hRx: 22, hLy: -92, hRy: -92, hLz: 140, hRz: 140, aura: .4, mark: 'halo' },
  (S, t) => { const b = sn(t * .9); S.hp += 8 * b; S.bend += 4 * b; S.hLy += 3 * sn(t * 2); S.hRy += 3 * sn(t * 2); S.py = -.6 * mx(0, -b); }, { nolook: 1 });
add('dipeluk_cahaya', 'Dipeluk kehangatan cahaya', EPG, 'Babak I: izin diberikan, senyum lembut dari Cahaya',
  { etype: 7, sm: 1, op: 0, blush: .8, hLx: 50, hRx: -50, hLy: -48, hRy: -48, hLz: 150, hRz: 150, hr: 6, hp: -4, aura: .75, mark: 'hati' },
  (S, t) => { S.aura = .7 + .15 * sn(t * 2); S.lean += 3 * sn(t * 1.2); S.jh += 8 + 4 * sn(t * 1.4); }, { nolook: 1 });
add('energi_penuh', 'Energi membanjir (full power!)', EPG, 'Babak I: jiwa dihantam masuk raga, energi seperti sejuta bintang',
  { lidL: 1, lidR: 1, es: .12, ps: .45, bLy: -16, bRy: -16, sm: 0, op: 1.4, mw: 1.3, teeth: 1, hp: -14, sq: .1, hLx: -150, hRx: 150, hLy: -120, hRy: -120, aura: 1.4, shock: .7 },
  (S, t) => { trem(S, t, 2, 41); S.jh += 24 + 10 * sn(t * 3); S.aura = 1.3 + .25 * sn(t * 17); S.op += .15 * sn(t * 25); S.sq += .02 * sn(t * 38); }, { nolook: 1 });
add('indra_tajam', 'Indra tajam (mendengar jauh)', EPG, 'Babak I: mendengar kepak burung 5 mil jauhnya',
  { lidL: 1, lidR: 1, es: .04, bLy: -10, bRy: -10, sm: 0, op: .15, hy: 25, hr: 6, hLx: -60, hRx: 100, hLy: -186, hRy: 12, hLz: 118, aura: .6 },
  (S, t) => { S.hy += 12 * sn(t * .9); S.px = sn(t * .9); S.hr += 3 * sn(t * 1.3); S.hLx += 3 * sn(t * 2); }, { nolook: 1 });

// ---- Babak II: dorongan & terbang ke Cygnus X-1 ----
add('nekat', 'Penasaran nekat', EPG, 'Babak II: "apa yang bisa melukaiku sekarang?"',
  { lidL: .45, lidR: .45, lt: .5, bLy: -6, bRy: -6, bLa: 10, bRa: 10, sm: 1, sk: .8, op: .3, hLx: -66, hRx: 66, hLy: -20, hRy: -20, hLz: 110, hRz: 110, hr: 6, lean: -3, aura: .6, blush: .3 },
  (S, t) => { S.hLx += 8 * sn(t * 10); S.hRx -= 8 * sn(t * 10); S.lean += 2 * sn(t * 3); S.jh += 4 * ab(sn(t * 5)); }, { nolook: 1 });
add('menatap_langit', 'Menatap langit malam', EPG, 'Babak II: menengadah sebelum lepas landas',
  { etype: 4, lidL: .9, lidR: .9, bLy: -8, bRy: -8, hp: -22, hy: 8, sm: .5, op: .3, hLx: -108, hRx: 108, lean: -4, aura: .5, py: -1 },
  (S, t) => { S.hp += 3 * sn(t * .6); S.hy += 6 * sn(t * .4); }, { nolook: 1 });
add('terbang', 'Terbang ke angkasa (menghadap kanan)', EPG, 'Babak II: melesat melewati Jupiter, sabuk asteroid (dir:-1 = kiri)',
  { lidL: .8, lidR: .8, lt: .3, bLa: 10, bRa: 10, sm: .8, sk: .3, op: .7, rz: 78, jh: 80, hLx: -30, hRx: 30, hLy: -250, hRy: -250, hLz: 100, hRz: 100, spd: 1, aura: 1, hp: -6 },
  (S, t) => { S.jh += 14 * sn(t * 2.2); S.rz += 3 * sn(t * 1.7); S.hLx += 3 * sn(t * 3); S.hRx -= 3 * sn(t * 3); S.aura = .95 + .12 * sn(t * 9); }, { nolook: 1 });
add('terpana_lubang', 'Terpana melihat lubang hitam', EPG, 'Babak II: pusaran gelap membengkokkan cahaya bintang',
  { lidL: 1, lidR: 1, es: .06, ps: .55, bLy: -16, bRy: -16, bLa: -8, bRa: -8, sm: -.2, op: .35, mw: .8, hLx: -90, hRx: 90, hLy: -40, hRy: -40, hLz: 118, hRz: 118, hp: -6, lean: -4, sweat: .4, pale: .15, aura: .3 },
  (S, t) => { S.px = .8 * cs(t * 1.2); S.py = .6 * sn(t * 1.2); S.hy += 6 * cs(t * 1.2); trem(S, t, .8, 29); }, { nolook: 1 });
add('tarik_napas', 'Tarik napas dalam (bisikan tekad)', EPG, 'Babak II: "Mari lihat apakah kuasa Surga mampu menembus fisika"',
  { etype: 6, sm: .1, op: .3, bLy: -4, bRy: -4, hLx: -118, hRx: 118, hLy: -40, hRy: -40, sq: .06, hp: -4, aura: .7 },
  (S, t) => { const b = sn(t * 1.4); S.sq += .06 * b; S.hLy -= 18 * b; S.hRy -= 18 * b; S.hp += 4 * b; S.op = b > .6 ? .55 : .15; S.aura = .65 + .15 * b; }, { nolook: 1 });

// ---- Babak III: horizon peristiwa & jebakan waktu ----
add('menyelam', 'Menyelam ke horizon peristiwa', EPG, 'Babak III: terjun kepala dulu ke lubang hitam (dir:-1 = kiri)',
  { lidL: .8, lidR: .8, lt: .8, bLa: 16, bRa: 16, sm: -.4, op: .4, teeth: 1, rz: 118, jh: 90, hLx: -20, hRx: 20, hLy: -250, hRy: -250, hLz: 100, hRz: 100, aura: 1.1, spd: .6 },
  (S, t) => { S.jh += 10 * sn(t * 2); S.rz += 3 * sn(t * 3); S.aura = 1.05 + .2 * sn(t * 12); }, { nolook: 1 });
add('tertekan', 'Tertekan gravitasi (menahan gunung)', EPG, 'Babak III: tekanan seperti gunung runtuh di bahu',
  { etype: 5, lt: .8, bLa: 22, bLy: 6, bRa: 22, bRy: 6, sm: -1, op: .6, teeth: 1, mw: 1.2, sq: -.22, bend: 10, hp: 14, hLx: -74, hRx: 74, hLy: -230, hRy: -230, hLz: 100, hRz: 100, aura: .9, auraD: .2, sweat: 1 },
  (S, t) => { trem(S, t, 1.6, 37); S.sq += .02 * sn(t * 23); S.aura = .8 + .25 * sn(t * 21); S.crack = .3 + .2 * sn(t * 3); }, { nolook: 1 });
add('aura_retak', 'Aura berkedip & retak', EPG, 'Babak III: perisai emas berkedip liar, "Flicker. Crack."',
  { lidL: .9, lidR: .9, es: .08, ps: .55, bLy: -14, bRy: -14, bLa: -10, bRa: -10, sm: -.3, op: .4, hLx: -60, hRx: 60, hLy: -60, hRy: -60, hLz: 120, hRz: 120, aura: 1, crack: .7, sweat: .8, pale: .2 },
  (S, t) => { S.aura = .45 + .7 * (sn(t * 31) > -.2 ? 1 : .15); S.crack = .5 + .35 * sn(t * 2); trem(S, t, 1.4, 40); }, { nolook: 1 });
add('tutup_telinga', 'Menutup telinga (jeritan ruang-waktu)', EPG, 'Babak III: suara ruang-waktu yang sobek',
  { etype: 5, bLy: -4, bLa: -16, bRy: -4, bRa: -16, sm: -.8, op: 1, mw: 1.3, teeth: 1, hLx: -86, hRx: 86, hLy: -190, hRy: -190, hLz: 100, hRz: 100, hp: 8, sq: -.06, aura: .6, shock: .5 },
  (S, t) => trem(S, t, 1.6, 39), { nolook: 1 });
add('meregang', 'Tubuh tertarik meregang', EPG, 'Babak III: gravitasi menarik tangan & kaki jadi benang cahaya',
  { etype: 5, sm: -.5, op: 1.2, mw: 1.2, sq: .3, lean: 12, hLx: -200, hRx: 200, hLy: -260, hRy: -260, aura: .8, auraD: .15, hp: -10 },
  (S, t) => { S.sq = .26 + .06 * sn(t * 9); S.lean += 5 * sn(t * 4); trem(S, t, 1.2, 33); }, { nolook: 1 });
add('bertahan', 'Bertahan: aura menyala terang', EPG, 'Babak III: mengertakkan gigi, memaksa aura emas flare',
  { lidL: .7, lidR: .7, lt: 1, bLa: 24, bLy: 8, bRa: 24, bRy: 8, sm: -.8, teeth: 1, op: .6, mw: 1.2, hLx: -86, hRx: 86, hLy: 20, hRy: 20, sq: -.06, hp: 8, lean: 3, aura: 1.5, shock: .6 },
  (S, t) => { trem(S, t, 1.2, 35); S.aura = 1.4 + .3 * sn(t * 15); S.hr += 1.5 * sn(t * 28); }, { nolook: 1 });
add('selamat_tawa', 'Tertawa lega: "Aku selamat!"', EPG, 'Babak III: tawa tersengal, masih berdiri di dalam lubang hitam',
  { etype: 7, sm: 1, op: 1.2, mw: 1.4, hLx: -130, hRx: 130, hLy: -150, hRy: -150, hp: -10, aura: 1.1, sq: .04, blush: .4, sweat: .5 },
  (S, t) => { const j = ab(sn(t * 7)); S.jh += 12 * j; S.sq += .04 * (.5 - j); S.op = .9 + .4 * ab(sn(t * 13)); S.hp += 4 * sn(t * 7); S.aura = 1 + .15 * sn(t * 6); }, { nolook: 1 });
add('menoleh_waktu', 'Menoleh: waktu melambat', EPG, 'Babak III: cahaya luar menyusut jadi cincin, galaksi berputar cepat',
  { lidL: 1, lidR: 1, es: .1, ps: .35, bLy: -14, bRy: -14, bLa: -8, bRa: -8, sm: -.2, op: .4, hLx: -50, hRx: 50, hLy: -40, hRy: -40, hLz: 112, hRz: 112, pale: .3, mark: 'jam', aura: .4, auraD: .3, sweat: .8 },
  (S, t, lt) => { const k = eased(lt / 1.2); S.hy = 68 * k; S.by = 28 * k; S.px = k; trem(S, t, .6, 30); }, { nolook: 1 });
add('panik_waktu', 'Panik: waktu berlari cepat', EPG, 'Babak III: "kalau 3 menit lagi, semua orang di Bumi sudah tiada"',
  { lidL: 1, lidR: 1, es: .15, ps: .35, bLy: -24, bRy: -24, bLa: -14, bRa: -14, sm: -.5, op: 1.6, mw: 1.5, teeth: 1, hLx: -66, hRx: 66, hLy: -300, hRy: -300, hLz: 120, hRz: 120, hp: -6, sq: .06, mark: 'jam', shock: 1, sweat: 2, pale: .3, tear: .6, aura: .5, auraD: .3 },
  (S, t) => { trem(S, t, 2.2, 43); S.jh += 10 * ab(sn(t * 9)); S.op += .2 * sn(t * 27); }, { nolook: 1 });
add('menyesal', 'Membayangkan gadis kecil menua', EPG, 'Babak III: si gadis akan wafat di panti jompo sebelum ia pulang',
  { lidL: .35, lidR: .35, lt: -.9, bLa: -18, bRa: -18, sm: -.9, mw: .9, op: .2, hp: 14, hLx: -90, hRx: 90, hLy: 50, hRy: 50, hLz: 80, hRz: 80, tear: 1, mark: 'gloom', sq: -.05, pale: .15, aura: .35, auraD: .4 },
  (S, t) => { S.sq += .015 * sn(t * 1.6); S.hp += 2 * sn(t * .8); }, { nolook: 1 });

// ---- Babak IV: inti singularitas & gema ilahi ----
add('jentik_jari', 'Jentik jari (teleport gagal)', EPG, 'Babak IV: menjentik jari, tidak terjadi apa-apa',
  { lidL: .45, lidR: .45, lt: .4, bLa: 10, bRa: 10, bLy: -2, bRy: -2, sm: 0, op: 0, mw: .7, hRx: 82, hRy: -140, hRz: 130, hLx: -100, hp: 4, aura: .8, sweat: .3 },
  (S, t) => { const c = t % 2.4; if (c < .25) { S.hRx += 14 * sn(c/.25*PI); S.hRy -= 10 * sn(c/.25*PI); } if (c > .35) { S.sweat = 1; S.mark = '?'; S.op = .25; S.sm = -.4; S.lidL = S.lidR = .6; S.hr += 4 * sn(c*2); } }, { nolook: 1 });
add('berpikir_keras', 'Berpikir keras: "Think, Rey, think!"', EPG, 'Babak IV: berteriak dalam kepala, otak buntu',
  { etype: 5, lt: .6, bLa: 14, bRa: 14, sm: -.7, op: .3, mw: .8, hLx: -64, hRx: 64, hLy: -190, hRy: -190, hLz: 120, hRz: 120, hp: 10, sq: -.04, aura: .6, auraD: .35, sweat: 1, mark: '?' },
  (S, t) => { trem(S, t, 1, 31); S.hr += 2 * sn(t * 6); }, { nolook: 1 });
add('sesak', 'Sesak: panas & tekanan di paru-paru', EPG, 'Babak IV: jutaan derajat, tak bisa menarik napas',
  { lidL: .35, lidR: .35, sm: -.3, op: .9, mw: 1, tongue: .3, hRx: 28, hRy: -50, hRz: 145, hLx: -70, hLy: 40, bend: 8, hp: 12, sq: -.08, pale: .3, sweat: 2, aura: .7, auraD: .55, crack: .6 },
  (S, t) => { S.op = .6 + .5 * ab(sn(t * 4.5)); S.sq += .03 * sn(t * 9); S.x += 1.2 * sn(t * 33); }, { nolook: 1 });
add('lumpuh', 'Lumpuh ketakutan', EPG, 'Babak IV: rasa takut sungguhan pertama kali',
  { lidL: 1, lidR: 1, es: .1, ps: .3, bLy: -14, bRy: -14, bLa: -8, bRa: -8, op: .35, mw: .7, sm: -.2, hLx: -92, hRx: 92, hLy: 20, hRy: 20, hLz: 60, hRz: 60, pale: .5, sweat: .6, tear: 1, mark: 'gloom', aura: .5, auraD: .6, crack: .8 },
  (S, t) => { S.x += .5 * sn(t * 55); }, { nolook: 1, idle: false });
add('pasrah', 'Memejamkan mata & berhenti memaksa', EPG, 'Babak IV: berhenti melawan, membiarkan diri',
  { etype: 6, sm: .3, op: 0, bLy: -4, bRy: -4, hLx: -128, hRx: 128, hLy: 30, hRy: 30, hp: 6, sq: -.02, aura: .5, auraD: .3, blush: .2 },
  (S, t, lt) => { const k = sm(0, 4, lt); S.aura = .5 + .5 * k; S.auraD = .3 * (1 - k); S.crack = .4 * (1 - k); S.sq += .015 * sn(t * 1.1); S.jh += 6 * k; }, { nolook: 1, blink: false });
add('mengenang', 'Mengenang (hujan & mata si gadis)', EPG, 'Babak IV: aroma hujan, mata si gadis kecil, alasan kembali',
  { etype: 6, sm: .5, op: 0, hLx: -104, hRx: 30, hRy: -48, hRz: 150, hp: 8, hr: 6, blush: .5, tear: .5, mark: 'hati', aura: .6 },
  (S, t) => { S.hr += 2 * sn(t * .9); S.sq += .01 * sn(t * 1.3); }, { nolook: 1, blink: false });
add('dengung', 'Mendengar dengung suci', EPG, 'Babak IV: dengung rendah, getaran Cahaya Suci',
  { lidL: .9, lidR: .9, es: .03, bLy: -10, bRy: -10, bLa: -6, bRa: -6, sm: .3, op: .25, hr: 9, hy: -10, hRx: 70, hRy: -170, hRz: 110, hLx: -100, aura: .7, mark: 'bintang' },
  (S, t, lt) => { const k = sm(0, 2, lt); S.lidL = S.lidR = .1 + .8 * k; S.hy += 8 * sn(t * .8); S.aura = .6 + .15 * sn(t * 3); }, { nolook: 1, blink: false });
add('tercerahkan', 'Tercerahkan (benang cahaya ilahi)', EPG, 'Babak IV: lubang hitam = mesin daur ulang semesta',
  { etype: 4, lidL: 1, lidR: 1, bLy: -12, bRy: -12, sm: 1, op: .5, mw: 1.1, hLx: -140, hRx: 140, hLy: -90, hRy: -90, hp: -8, aura: 1, blush: .4, mark: 'bintang' },
  (S, t) => { S.jh += 10 + 6 * sn(t * 1.6); S.aura = .95 + .15 * sn(t * 3); S.px = .6 * sn(t * .8); S.py = -.3; }, { nolook: 1 });
add('rendah_hati', 'Sadar & rendah hati', EPG, 'Babak IV: "Ia tersenyum karena tahu aku akan menguji batasku"',
  { lidL: .5, lidR: .5, lt: -.4, sm: .8, op: 0, tear: .6, blush: .5, hp: 12, hLx: -22, hRx: 22, hLy: -80, hRy: -80, hLz: 140, hRz: 140, hr: 4, aura: .7, mark: 'hati' },
  (S, t) => { S.sq += .01 * sn(t * 1.4); S.hp += 2 * sn(t * .7); }, { nolook: 1 });

// ---- Babak V: kabur & mendarat di Bumi ----
add('pusaran', 'Berputar mengikuti pusaran', EPG, 'Babak V: berhenti melawan gravitasi, menyerah pada putarannya',
  { etype: 6, sm: .5, bLy: -4, bRy: -4, hLx: -150, hRx: 150, hLy: -40, hRy: -40, aura: 1, fl: .6, jh: 40 },
  (S, t) => { const a = (t * 150) % 360; S.by = a; S.hy = a; S.jh += 10 * sn(t * 3); S.hr += 3 * sn(t * 2); S.fl = .6 + .2 * sn(t * 4); }, { nolook: 1, blink: false });
add('lompat_keluar', 'BOOM! Melesat keluar (sekali jalan)', EPG, 'Babak V: tendangan dari inti singularitas, ledakan cahaya emas (~2.2 dtk)',
  { lidL: .7, lidR: .7, lt: .8, bLa: 20, bRa: 20, sm: -.6, op: .5, teeth: 1, hLx: -74, hRx: 74, hLy: 40, hRy: 40, aura: 1.3 },
  (S, t, lt) => { if (lt < .45) { const k = sm(0, .45, lt); S.sq = -.3*k; S.hLy = 40 + 40*k; S.hRy = 40 + 40*k; S.aura = 1.3 + .3*k; trem(S, t, 1.6*k, 40); }
    else { const u = (lt - .45)/1.2, a = 4*cl(u)*(1 - cl(u)*.4); S.jh = 230*sm(.45, 1.1, lt)*(1 - sm(1.4, 2.2, lt)*.8); S.sq = .16; S.hLy = -250; S.hRy = -250; S.hLx = -120; S.hRx = 120; S.op = 1.9; S.mw = 1.6; S.es = .1; S.ps = .4; S.shock = 1 - sm(.8, 1.8, lt); S.aura = 2 - .8*sm(.6, 2.2, lt); S.spd = .8*(1 - sm(1.4, 2.2, lt)); } }, { nolook: 1, oneShot: 2.2 });
add('berguling', 'Berguling di ruang hampa', EPG, 'Babak V: terguling liar sebelum orbit stabil',
  { etype: 2, sm: -.2, op: .4, hLx: -150, hRx: 150, hLy: -60, hRy: -60, jh: 90, aura: .6, auraD: .5, pale: .15 },
  (S, t) => { S.rz = (t * 220) % 360; S.jh += 10 * sn(t * 2); S.hLy += 30 * sn(t * 5); S.hRy -= 30 * sn(t * 5); }, { nolook: 1, idle: false });
add('terengah', 'Terengah-engah (aura gosong)', EPG, 'Babak V: dada naik turun, aura emas jadi abu-abu gelap',
  { lidL: .25, lidR: .25, lt: -.3, sm: -.2, op: .9, tongue: .4, bend: 26, lean: 6, hp: 18, sq: -.1, hLx: -70, hRx: 70, hLy: 100, hRy: 100, hLz: 90, hRz: 90, sweat: 1.2, pale: .2, aura: .35, auraD: 1 },
  (S, t) => { S.op = .55 + .4 * ab(sn(t * 3.2)); S.sq += .03 * sn(t * 6.4); S.bend += 2 * sn(t * 3.2); S.ft = t; }, { nolook: 1 });
add('tangan_gemetar', 'Menatap tangan yang gemetar', EPG, 'Babak V: tangannya bergetar setelah lolos',
  { lidL: .8, lidR: .8, lt: -.4, bLa: -10, bRa: -10, bLy: -6, bRy: -6, sm: -.4, op: .1, hp: 24, hLx: -34, hRx: 34, hLy: -88, hRy: -88, hLz: 150, hRz: 150, sq: -.03, sweat: .4, aura: .25, auraD: .9 },
  (S, t) => { S.hLx += 2.4 * sn(t * 47); S.hRx += 2.4 * sn(t * 43 + 1); S.hLy += 2.4 * sn(t * 41 + 2); S.hRy += 2.4 * sn(t * 39 + 4); }, { nolook: 1 });
add('teleport', 'Teleport kilat ke Bumi (menghadap kanan)', EPG, 'Babak V: menembus atmosfer sebagai jalur cahaya biru (dir:-1 = kiri)',
  { lidL: .7, lidR: .7, lt: .3, bLa: 8, bRa: 8, sm: .1, op: .3, rz: 80, jh: 70, hLx: -30, hRx: 30, hLy: -250, hRy: -250, hLz: 100, hRz: 100, spd: 1, shock: .3, aura: 1.2, auraD: .4 },
  (S, t) => { S.jh += 8 * sn(t * 3); S.rz += 2 * sn(t * 2); trem(S, t, .8, 45); }, { nolook: 1 });
add('mendarat', 'Mendarat berat di gang (sekali jalan)', EPG, 'Babak V: jatuh menumbuk tanah gang yang basah (~1.8 dtk)',
  { lidL: .6, lidR: .6, lt: -.2, sm: -.3, op: .6, hLx: -90, hRx: 90, hLy: 60, hRy: 60, auraD: .8 },
  (S, t, lt) => { if (lt < .35) { const q = lt/.35; S.jh = 160*(1 - q*q); S.lean = 10; S.rz = 0; S.spd = .8*(1 - q); S.aura = .4; S.hLy = -150; S.hRy = -150; S.op = 1; S.es = .05; S.ps = .5; }
    else { const e = lt - .35; S.sq = -.3*Math.exp(-3*e)*cs(e*7) - .08*sm(.6, 1.4, e); S.dust = 1 - sm(.1, 1, e); S.hp = 14*sm(.5, 1.2, e); S.bend = 10*sm(.5, 1.2, e); S.sweat = .8*sm(.5, 1.2, e); S.aura = .3; } }, { nolook: 1, oneShot: 1.8 });
add('merosot', 'Bersandar & merosot ke tanah (sekali jalan)', EPG, 'Babak V: punggung ke dinding bata, meluncur turun (~2.5 dtk)',
  { lidL: .4, lidR: .4, lt: -.2, sm: -.2, op: .3, hLx: -90, hRx: 90, hLy: 30, hRy: 30, pale: .15, auraD: 1 },
  (S, t, lt) => { const k = sm(0, 2, lt); S.sq = -.34*k; S.bend = 20*k; S.lean = -8*k; S.hp = 18*k; S.hLy = 30 + 40*k; S.hRy = 30 + 40*k; S.lidL = S.lidR = .4 - .2*k; S.dust = .6*(1 - sm(1.5, 2.4, lt))*k; S.op = .3 + .2*ab(sn(t*3)); }, { nolook: 1, oneShot: 2.5, blink: false });
add('menengadah', 'Menengadah ke tetes hujan', EPG, 'Babak V: menatap hujan dari talang berkarat',
  { etype: 6, hp: -22, sm: .3, op: .3, hLx: -104, hRx: 104, sq: -.1, mark: 'hujan', bend: 6 },
  (S, t) => { S.op = .2 + .2 * mx(0, sn(t * 1.2)); S.sq += .015 * sn(t * 1.4); }, { nolook: 1, blink: false });
add('tawa_hujan', 'Tertawa gemetar & usap dahi', EPG, 'Babak V: tawa panjang yang bergetar, mengusap air hujan',
  { etype: 7, sm: 1, op: .9, mw: 1.1, hRx: 30, hRy: -170, hRz: 140, hLx: -100, hp: -6, sq: -.08, mark: 'hujan', tear: .3, blush: .2 },
  (S, t) => { S.hRx += 22 * sn(t * 5); S.sq += .03 * sn(t * 9); S.op = .6 + .35 * ab(sn(t * 7)); S.hp += 3 * sn(t * 4); }, { nolook: 1 });
add('tekad', 'Tekad baru: kerja nyata dimulai', EPG, 'Penutup: "waktuku bermain kosmik sudah habis"',
  { lidL: .6, lt: .2, lidR: .6, bLy: -6, bRy: -6, sm: .9, op: 0, hLx: -90, hRx: 28, hRy: -40, hRz: 150, hp: -4, lean: -3, hy: 12, aura: .35, sq: .02 },
  (S, t) => { S.aura = .3 + .08 * sn(t * 1.2); S.hy += 4 * sn(t * .5); S.sq += .01 * sn(t * 1.1); }, { nolook: 1 });

/* ============================ mesin state ============================ */
// tag SRT / alias
const ALIAS = {
  jerit: 'jerit', menjerit: 'jerit', teriak: 'jerit', histeris: 'jerit', 'jerit lebay': 'jerit_lebay', lebay: 'jerit_lebay', heboh: 'jerit_lebay',
  takut: 'takut', ngeri: 'takut', cemas: 'takut', gemetar: 'gemetar', menggigil: 'gemetar', keringat: 'keringat_dingin', gugup: 'keringat_dingin', tegang: 'keringat_dingin',
  lari: 'lari_takut', kabur: 'lari_takut', dikejar: 'lari_takut', loncat: 'kaget_loncat', jumpscare: 'kaget_loncat', 'jump-scare': 'kaget_loncat',
  tutupmata: 'tutup_mata', tutup_mata: 'tutup_mata', tutupmulut: 'tutup_mulut', terkesiap: 'tutup_mulut', beku: 'membeku', membeku: 'membeku', mundur: 'mundur_takut',
  menoleh: 'menoleh_ngeri', nangis: 'menangis', menangis: 'menangis', meraung: 'menangis_keras', pingsan: 'pingsan', semaput: 'pingsan', lega: 'lega', lemas: 'lega',
  merinding: 'merinding', ngumpet: 'ngumpet', sembunyi: 'ngumpet', intip: 'mengintip', mengintip: 'mengintip', seram: 'seringai_seram', serem: 'seringai_seram', jahat: 'seringai_seram',
  tunjuk: 'menunjuk', menunjuk: 'menunjuk', itu: 'menunjuk_ngeri', jijik: 'jijik', sedih: 'sedih', malu: 'malu', cinta: 'jatuh_cinta', suka: 'jatuh_cinta', bangga: 'bangga',
  ngambek: 'ngambek', merajuk: 'ngambek', cemberut: 'cemberut', muter: 'berputar', berputar: 'berputar', putar: 'berputar', loncat_senang: 'loncat_riang', hore: 'loncat_riang',
  goyang: 'goyang_malu', ngikik: 'ngikik', cekikikan: 'ngikik', peluk: 'peluk_diri', gendong: 'minta_gendong', manja: 'minta_gendong', kedip: 'kedip', wink: 'kedip', cium: 'cium', kiss: 'cium', bleh: 'julur_lidah', julur: 'julur_lidah', ledek: 'julur_lidah', menari: 'menari', joget: 'menari', dansa: 'menari', hadiah: 'girang_hadiah', yeay: 'girang_hadiah',
  mendorong: 'dorong', selamatkan: 'dorong', sunyi: 'hening', takjub: 'takjub', surga: 'takjub', bosan: 'bosan_surga', minta: 'memohon', memohon: 'memohon', hangat: 'dipeluk_cahaya', cahaya: 'dipeluk_cahaya', energi: 'energi_penuh', fullpower: 'energi_penuh', 'full power': 'energi_penuh', indra: 'indra_tajam', dengar: 'indra_tajam',
  nekat: 'nekat', langit: 'menatap_langit', terbang: 'terbang', melesat: 'terbang', terpana: 'terpana_lubang', lubanghitam: 'terpana_lubang', napas: 'tarik_napas', menyelam: 'menyelam', terjun: 'menyelam', tekanan: 'tertekan', tertekan: 'tertekan', retak: 'aura_retak', aura: 'aura_retak', telinga: 'tutup_telinga', meregang: 'meregang', spageti: 'meregang', bertahan: 'bertahan', selamat: 'selamat_tawa', waktu: 'menoleh_waktu', panik: 'panik_waktu', menyesal: 'menyesal', jentik: 'jentik_jari', teleport_gagal: 'jentik_jari', berpikir: 'berpikir_keras', sesak: 'sesak', lumpuh: 'lumpuh', pasrah: 'pasrah', mengenang: 'mengenang', kenangan: 'mengenang', dengung: 'dengung', tercerahkan: 'tercerahkan', rendah: 'rendah_hati', pusaran: 'pusaran', boom: 'lompat_keluar', keluar: 'lompat_keluar', berguling: 'berguling', terengah: 'terengah', gemetar_tangan: 'tangan_gemetar', teleport: 'teleport', mendarat: 'mendarat', merosot: 'merosot', hujan: 'menengadah', tawa_hujan: 'tawa_hujan', tekad: 'tekad',
  bingung: 'bingung', ide: 'ide', capek: 'capek', lelah: 'capek', tidur: 'tidur', tepuk: 'tepuk_tangan', menyerah: 'angkat_tangan', bahu: 'angkat_bahu', terharu: 'terharu', datar: 'datar',
};
const RULES = [ // kata kunci di teks -> pose (cek berurutan, yang pertama cocok dipakai)
  ['ngikik', /\b(hihihi|cekikikan|ngikik|hi hi hi)\b/i],
  ['julur_lidah', /\b(bleh+|bleee+|meledek|ledek)\b/i],
  ['ngambek', /\b(ngambek|merajuk|nggak mau|gak mau|tidak mau)\b/i],
  ['cemberut', /\b(cemberut|dimarahi|boleh ya|please)\b/i],
  ['minta_gendong', /\b(gendong|peluk aku|ayah|ibu|ayo dong)\b/i],
  ['girang_hadiah', /\b(hadiah|kado|es krim|permen|yeay|yey)\b/i],
  ['berputar', /\b(berputar|muter|menari berputar|balet)\b/i],
  ['menari', /\b(menari|joget|bernyanyi|lalala|dansa)\b/i],
  ['loncat_riang', /\b(hore+|asyik|yippie|yay)\b/i],
  ['cium', /\b(cium|mwah|dadah sayang)\b/i],
  ['kedip', /\b(ssst|rahasia|kedip)\b/i],
  ['peluk_diri', /\b(hangat|nyaman|dingin ya)\b/i],
  ['jerit_lebay', /\b(aaa+h*|aaaa|tolooo+ng|hiiii+|kyaa+|waaa+)\b/i],
  ['jerit', /\b(menjerit|teriak|jerit|hantu!|setan!|monster!|tolong!)/i],
  ['pingsan', /\b(pingsan|semaput|tak sadarkan|tidak sadarkan)\b/i],
  ['lari_takut', /\b(lari|kabur|dikejar|mengejar|cepat pergi)\b/i],
  ['kaget_loncat', /\b(tiba-tiba|mendadak|muncul|dor)\b/i],
  ['keringat_dingin', /\b(keringat dingin|gugup|tegang|deg-?degan|jantung(ku)? berdebar)\b/i],
  ['gemetar', /\b(gemetar|menggigil|bergetar|lutut(ku)? lemas)\b/i],
  ['merinding', /\b(merinding|bulu kuduk|dingin sekali)\b/i],
  ['tutup_mata', /\b(tutup mata|menutup mata|tak berani lihat|tidak berani lihat)\b/i],
  ['menunjuk_ngeri', /\b(itu dia|lihat itu|di sana ada|di belakang(mu| kamu)?)\b/i],
  ['membeku', /\b(diam|membeku|kaku|tidak bisa bergerak)\b/i],
  ['ngumpet', /\b(sembunyi|ngumpet|bersembunyi)\b/i],
  ['seringai_seram', /\b(mati kau|kena kau|hihihi|hehehe seram|gelap|kegelapan|bayangan)\b/i],
  ['takut', /\b(takut|ngeri|seram|serem|horor|hantu|setan|monster|darah|kuburan|gelap|mengerikan|suara aneh)\b/i],
  ['lega', /\b(huft|syukurlah|selamat|aman|lega)\b/i],
  ['menangis', /\b(menangis|nangis|air mata|huhuhu|hiks)\b/i],
  ['jijik', /\b(jijik|menjijikkan|bau|ewh)\b/i],
  ['jatuh_cinta', /\b(cinta|sayang|manis|terpesona)\b/i],
  ['ide', /\b(ide|aha|eureka|kepikiran|tahu!)\b/i],
  ['bingung', /\b(bingung|tidak mengerti|apa maksud)\b/i],
  ['malu', /\b(malu|tersipu|canggung)\b/i],
  ['capek', /\b(capek|lelah|ngos-?ngosan|terengah)\b/i],
  ['tidur', /\b(tidur|mimpi|ngorok|zzz)\b/i],
  ['sedih', /\b(sedih|kecewa|kasihan|menyesal)\b/i],
  ['bangga', /\b(bangga|hebat sekali|aku memang)\b/i],
  ['tepuk_tangan', /\b(bagus sekali|tepuk tangan|selamat ya)\b/i],
];
function detect(text) { for (const [id, re] of RULES) if (re.test(text)) return id; return null; }
function alias(tag) { tag = String(tag).toLowerCase().trim(); return CAT[tag] ? tag : (ALIAS[tag] || null); }

const D_ = () => P.defaults();
function raw(id, t, lt, o) {              // pose sebelum cermin/kedip (dipakai juga oleh pose gabungan)
  const c = CAT[id]; if (!c) throw new Error('pose tidak dikenal: ' + id);
  const S = Object.assign(D_(), { sm: 0 }, c.s); S.ft = lt;
  if (c.idle !== false) { S.sq += .012 * sn(t * 2.2); S.lean += 1.2 * sn(t * .8); S.hLy += 4 * sn(t * 1.7); S.hRy += 4 * sn(t * 1.7 + 1.2); S.hr += 1.5 * sn(t * .9); }
  if (c.dyn) c.dyn(S, t, lt, o);
  return S;
}
function mixInto(A, B, w) { if (w <= 0) return A; for (const k in B) { if (typeof B[k] === 'number' && typeof A[k] === 'number') A[k] += (B[k] - A[k]) * w; else if (w >= .5) A[k] = B[k]; } return A; }
function mix(A, B, w) { return mixInto(Object.assign({}, A), B, cl(w)); }
function blinkAmt(lt) { const per = 3.3, k = Math.floor((lt + .9) / per), h = ((Math.imul(k + 7, 2654435761) >>> 0) / 4294967296), s0 = k * per - .9 + h * 1.4, u = (lt - s0) / .18; return u >= 0 && u <= 1 ? sn(u * PI) : 0; }
function mirror(S) {
  const sw = (a, b) => { const t = S[a]; S[a] = S[b]; S[b] = t; };
  for (const k of ['lean', 'bend', 'hy', 'hr', 'by', 'x', 'px', 'cx', 'sk', 'rz', 'spd']) S[k] = -S[k];
  sw('lidL', 'lidR'); sw('bLy', 'bRy'); sw('hLy', 'hRy'); sw('hLz', 'hRz'); const a = S.hLx; S.hLx = -S.hRx; S.hRx = -a;
  const bl = S.bLa; S.bLa = -S.bRa; S.bRa = -bl; return S;
}
function state(id, t, opt) {
  const o = opt || {}, lt = o.lt == null ? t : o.lt, c = CAT[id], S = raw(id, t, lt, o);
  if (o.look && !c.nolook) { const dx = o.look[0], dy = o.look[1]; S.px = cl(dx / 200, -1, 1); S.py = cl(dy / 200, -1, 1); S.hy += cl(dx / 10, -35, 35); S.hp += cl(dy / 18, -14, 14); }
  if (o.speak) { S.op = mx(S.op, o.speak.op); S.mw *= o.speak.mw || 1; }
  if (o.blink !== false && c.blink !== false) { const bl = blinkAmt(lt); S.lidL *= 1 - bl; S.lidR *= 1 - bl; }
  if (o.dir === -1) mirror(S);
  return S;
}
const svg = (id, t, opt, sopt) => P.svg(state(id, t, opt), sopt);

const api = { list: ORDER.map(id => { const c = CAT[id]; return { id, label: c.label, group: c.group, use: c.use, oneShot: c.oneShot || 0 }; }), CAT, ids: ORDER.slice(), groups: ['Dasar', 'Khas anak cewek', 'Horor & takut', 'Emosi & aksi', 'Episode 01: Surga & Lubang Hitam'],
  state, mix, svg, detect, alias, ALIAS, mirror, version: 1 };
if (typeof module !== 'undefined') module.exports = api; else g.Poses = api;
})(this);
