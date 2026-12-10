// Efek bersama: hujan (stateless, deterministik), partikel debu/serbuk, berkas cahaya (volumetrik palsu), langit gradasi.
import * as THREE from 'three';
import { rng } from './util.js';
export function rain(n = 5000, size = [34, 22, 34], speed = 16, len = .55, col = 0xbfd0e6, op = .32) {
  const g = new THREE.BufferGeometry(), r = rng(77), p = new Float32Array(n * 6), a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = (r() - .5) * size[0], y = r() * size[1], z = (r() - .5) * size[2]; p.set([x, y, z, x, y, z], i * 6); a[i * 2] = 0; a[i * 2 + 1] = 1; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(a, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector3(...size) }, uSp: { value: speed }, uLen: { value: len }, uCol: { value: new THREE.Color(col) }, uOp: { value: op } },
    vertexShader: `attribute float aEnd; uniform float uT,uSp,uLen; uniform vec3 uCam,uSize; varying float vA;
    void main(){ vec3 p=position; p.y-=uT*uSp*(.8+fract(p.x*7.3)*.5); p.x+=uT*.6; vec3 c=uCam; vec3 q=p-c; q=mod(q+uSize*.5,uSize)-uSize*.5; vec3 w=c+q; w.y=c.y+q.y;
      w.y+=aEnd*uLen; w.x-=aEnd*uLen*.06; vA=1.-aEnd*.6; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: 'uniform vec3 uCol; uniform float uOp; varying float vA; void main(){ gl_FragColor=vec4(uCol,uOp*vA); }' });
  const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 5; l.userData.rain = true; return l;
}
export function motes(n = 400, size = [30, 12, 30], col = 0xfff2c8, s = .06, op = .5, seed = 5) {
  const g = new THREE.BufferGeometry(), r = rng(seed), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([(r() - .5) * size[0], r() * size[1], (r() - .5) * size[2]], i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector3(...size) }, uCol: { value: new THREE.Color(col) }, uS: { value: s }, uOp: { value: op }, uPx: { value: 600 }, uDrift: { value: new THREE.Vector3(.05, .08, .03) } },
    vertexShader: `uniform float uT,uS,uPx; uniform vec3 uCam,uSize,uDrift; varying float vA; void main(){ vec3 p=position+uDrift*uT+vec3(sin(uT*.6+position.x),cos(uT*.5+position.z),sin(uT*.4+position.y))*.25; vec3 q=mod(p-uCam+uSize*.5,uSize)-uSize*.5; vec3 w=uCam+q;
      vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; gl_PointSize=uS*uPx/max(.3,-mv.z); vA=smoothstep(uSize.x*.5,uSize.x*.3,length(q.xz)); }`,
    fragmentShader: 'uniform vec3 uCol; uniform float uOp; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d); gl_FragColor=vec4(uCol,a*uOp*vA); }' });
  const pt = new THREE.Points(g, m); pt.frustumCulled = false; pt.renderOrder = 6; pt.userData.motes = true; return pt;
}
// kerucut cahaya (berkas) aditif
export function shaft(h, r0, r1, col, op = .35) {
  const g = new THREE.CylinderGeometry(r0, r1, h, 32, 1, true); g.translate(0, -h / 2, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uCol: { value: new THREE.Color(col) }, uOp: { value: op }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vN=normalMatrix*normal; vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uOp,uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); float k=pow(f,1.6)*pow(vUv.y,1.3)*(.85+.15*sin(uT*1.5+vUv.x*20.)); gl_FragColor=vec4(uCol*k,k*uOp); }' });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 4; mesh.frustumCulled = false; return mesh;
}
export function skyDome(top, mid, bot, radius = 900) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: new THREE.Color(top) }, m: { value: new THREE.Color(mid) }, b: { value: new THREE.Color(bot) } },
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 t,m,b; varying vec3 vP; void main(){ float h=vP.y; vec3 c=h>0.?mix(m,t,pow(h,.7)):mix(m,b,pow(-h,.5)); gl_FragColor=vec4(c,1.); }' });
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), m); s.renderOrder = -10; s.frustumCulled = false; return s;
}
export function stars(n = 2500, R = 700, seed = 3, size = 1.6) {
  const r = rng(seed), p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - u * u); p.set([q * Math.cos(a) * R, u * R, q * Math.sin(a) * R], i * 3); const k = .5 + r() * .5, w = r(); c.set([k * (w < .2 ? 1 : .85), k * .9, k * (w > .7 ? 1 : .8)], i * 3); s[i] = size * (.4 + r() * r() * 1.8); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('sz', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, fog: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } },
    vertexShader: 'attribute float sz; varying vec3 vC; uniform float uPx; void main(){ vC=color; gl_PointSize=sz*uPx; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC,smoothstep(1.,.1,d)); }' });
  const pt = new THREE.Points(g, m); pt.frustumCulled = false; pt.renderOrder = -9; pt.userData.stars = true; return pt;
}
