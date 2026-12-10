// Tekstur prosedural (canvas) untuk PBR: warna, roughness, bump. Deterministik (seed).
import * as THREE from 'three';
import { rng } from './util.js';
export const Q = { F: 1, aniso: 8 };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w * Q.F; c.height = h * Q.F; const g = c.getContext('2d'); g.scale(Q.F, Q.F); return [c, g]; };
const T = (c, rep = [1, 1], srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = Q.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
function speckle(g, w, h, n, r, cols, szMax = 2.2) { n = Math.round(n * Q.F * Q.F); for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const s = .4 + r() * szMax; g.fillRect(r() * w, r() * h, s, s); } }
export function asphalt(rep, seed = 1) {
  const r = rng(seed), [c, g] = mk(512, 512); g.fillStyle = '#34363a'; g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, 9000, r, ['#4a4c52', '#26272a', '#5b5d62', '#1c1d20', '#43454a'], 2.6);
  g.strokeStyle = 'rgba(15,15,17,.55)'; for (let i = 0; i < 14; i++) { g.lineWidth = .6 + r() * 1.2; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 70; y += (r() - .5) * 70; g.lineTo(x, y); } g.stroke(); }
  const [b, gb] = mk(256, 256); gb.fillStyle = '#808080'; gb.fillRect(0, 0, 256, 256); speckle(gb, 256, 256, 5000, r, ['#fff', '#000', '#bbb', '#444'], 2);
  // roughness: bagian basah (gelap = licin) berbintik
  const [ro, gr] = mk(256, 256); gr.fillStyle = '#8a8a8a'; gr.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 256, rad = 14 + r() * 50, gg = gr.createRadialGradient(x, y, 2, x, y, rad); gg.addColorStop(0, 'rgba(25,25,25,.85)'); gg.addColorStop(1, 'rgba(25,25,25,0)'); gr.fillStyle = gg; gr.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  return { map: T(c, rep), bump: T(b, rep, false), rough: T(ro, rep, false), normal: normalFrom(b, 3, rep) };
}
export function brick(rep, seed = 2, tone = '#7a3f2e') {
  const r = rng(seed), [c, g] = mk(512, 512); g.fillStyle = '#2b2522'; g.fillRect(0, 0, 512, 512); const bw = 64, bh = 28;
  for (let y = 0; y < 512 / bh + 1; y++) for (let x = -1; x < 512 / bw + 1; x++) { const ox = (y % 2) * bw / 2, v = 0.75 + r() * .5; const col = new THREE.Color(tone).multiplyScalar(v); g.fillStyle = '#' + col.getHexString(); g.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4); }
  speckle(g, 512, 512, 4000, r, ['rgba(0,0,0,.25)', 'rgba(255,255,255,.08)'], 3);
  const [b, gb] = mk(512, 512); gb.fillStyle = '#222'; gb.fillRect(0, 0, 512, 512); for (let y = 0; y < 512 / bh + 1; y++) for (let x = -1; x < 512 / bw + 1; x++) { const ox = (y % 2) * bw / 2; gb.fillStyle = '#eee'; gb.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4); }
  return { map: T(c, rep), bump: T(b, rep, false), normal: normalFrom(b, 4, rep) };
}
export function facade(night, seed = 3, tone = '#8a8f98', cols = 6, rows = 10) {
  const r = rng(seed), W = 512, H = 1024, [c, g] = mk(W, H), [e, ge] = mk(W, H); g.fillStyle = tone; g.fillRect(0, 0, W, H); ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  speckle(g, W, H, 6000, r, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.07)'], 3);
  const cw = W / cols, rh = H / rows; for (let j = 1; j < rows; j++) for (let i = 0; i < cols; i++) { const x = i * cw + cw * .18, y = j * rh + rh * .16, w = cw * .64, h = rh * .62, lit = r() < (night ? .42 : .1);
    g.fillStyle = lit ? '#ffe2a0' : (night ? '#10141c' : '#566474'); g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y + h / 2 - 1, w, 2); g.fillRect(x + w / 2 - 1, y, 2, h);
    if (lit) { const col = r() < .3 ? '#8fd0ff' : r() < .5 ? '#ffc177' : '#ffe9b0'; ge.fillStyle = col; ge.fillRect(x, y, w, h); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 2, y + h, w + 4, 3); }
  return { map: T(c), emi: T(e) };
}
export function concrete(rep, seed = 4, base = '#8d8f91') {
  const r = rng(seed), [c, g] = mk(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); speckle(g, 512, 512, 12000, r, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.12)', 'rgba(60,60,50,.1)'], 2.4);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  const [b, gb] = mk(256, 256); gb.fillStyle = '#888'; gb.fillRect(0, 0, 256, 256); speckle(gb, 256, 256, 7000, r, ['#fff', '#000', '#aaa'], 2);
  return { map: T(c, rep), bump: T(b, rep, false), normal: normalFrom(b, 2.5, rep) };
}
export function noiseMap(seed = 9, rep = [1, 1], tone = ['#fff', '#000', '#999']) { const r = rng(seed), [c, g] = mk(256, 256); g.fillStyle = '#777'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 9000, r, tone, 3); return T(c, rep, false); }
export function marble(seed = 5) { const r = rng(seed), [c, g] = mk(512, 512); g.fillStyle = '#f4efe6'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(190,180,160,${.1 + r() * .22})`; g.lineWidth = .6 + r() * 2; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - .5) * 120; y += (r() - .3) * 120; g.quadraticCurveTo(x + (r() - .5) * 60, y + (r() - .5) * 60, x, y); } g.stroke(); }
  const [b, gb] = mk(256, 256); gb.fillStyle = '#999'; gb.fillRect(0, 0, 256, 256); speckle(gb, 256, 256, 4000, r, ['#bbb', '#777'], 2);
  g.strokeStyle = 'rgba(160,150,130,.4)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  return { map: T(c, [8, 8]), bump: T(b, [8, 8], false), normal: normalFrom(b, 2, [8, 8]) }; }
export function planet(kind, seed = 1, w = 512, h = 256) {
  const r = rng(seed), [c, g] = mk(w, h);
  if (kind === 'earth') { g.fillStyle = '#0b3d86'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (.15 + r() * .7), rad = 14 + r() * 50; g.fillStyle = r() < .6 ? '#3f7d3a' : '#8a7a4a'; g.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, rr = rad * (.55 + r() * .6); g.lineTo(x + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr); } g.fill(); }
    g.fillStyle = '#eef3f7'; g.fillRect(0, 0, w, h * .07); g.fillRect(0, h * .93, w, h * .07); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${.25 + r() * .4})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 50, 4 + r() * 9, 0, 0, 7); g.fill(); } }
  else { const pal = { jupiter: ['#d9b48a', '#a8774f', '#e7d3b3', '#8a5a3c', '#f0e2c8'], mars: ['#b4573a', '#8f3f28', '#c9784f'], saturn: ['#e6cf94', '#c2a566', '#f3e3b5'], neptune: ['#2f58d6', '#3d6cf0', '#244bb8'], venus: ['#e8c36a', '#f3d58a', '#caa24a'], teal: ['#2bd9c4', '#17a08f', '#7af0e0'] }[kind] || ['#999', '#666'];
    let y = 0; while (y < h) { const bh = 6 + r() * 26; g.fillStyle = pal[Math.floor(r() * pal.length)]; g.fillRect(0, y, w, bh); y += bh; } for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${.04 + r() * .08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 2 + r() * 6, 0, 0, 7); g.fill(); } if (kind === 'jupiter') { g.fillStyle = '#b9432b'; g.beginPath(); g.ellipse(w * .62, h * .62, 34, 18, 0, 0, 7); g.fill(); g.strokeStyle = '#e8a27a'; g.lineWidth = 3; g.stroke(); } }
  const t = T(c); t.wrapS = THREE.RepeatWrapping; return t;
}
export function glowTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', s = 128) { const [c, g] = mk(s, s), gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, inner); gr.addColorStop(.35, inner.replace(/[\d.]+\)$/, '.35)')); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, s, s); return T(c); }

export function normalFrom(srcCanvas, strength = 2.5, rep = [1, 1]) {
  const w = srcCanvas.width, h = srcCanvas.height, g = srcCanvas.getContext('2d'), d = g.getImageData(0, 0, w, h).data, o = document.createElement('canvas'); o.width = w; o.height = h; const og = o.getContext('2d'), out = og.createImageData(w, h);
  const H = (x, y) => d[((y + h) % h * w + (x + w) % w) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; out.data[i] = (-dx / l * .5 + .5) * 255; out.data[i + 1] = (dy / l * .5 + .5) * 255; out.data[i + 2] = (1 / l * .5 + .5) * 255; out.data[i + 3] = 255; }
  og.putImageData(out, 0, 0); const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = Q.aniso; return t;
}
