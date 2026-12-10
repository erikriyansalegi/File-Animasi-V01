// Luar angkasa: Bumi, planet "neon", sabuk asteroid, dan lubang hitam Cygnus X-1 gaya Gargantua (Interstellar) lewat ray-marching geodesik Schwarzschild.
// Plus interior lubang hitam (kompresi cahaya alam semesta menjadi cincin, benang cahaya ilahi) dan aura emas.
import * as THREE from 'three';
import * as TX from './tex.js';
import { rng, noise2 } from './util.js';
const glowTex = TX.glowTex;
import { stars } from './fx.js';

const GLSL_COMMON = `
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float hash2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y); }
vec3 starfield(vec3 d){ vec3 col=vec3(0.);
  for(int k=0;k<3;k++){ float sc=(k==0)?70.:(k==1?160.:340.); vec3 p=d*sc; vec3 id=floor(p), f=fract(p)-.5; float h=hash(id+float(k)*17.31);
    if(h>.945){ float b=(h-.945)/.055; vec3 o=(vec3(hash(id+1.7),hash(id+2.9),hash(id+3.3))-.5)*.55; float rr=length(f-o); vec3 tint=mix(vec3(1.,.82,.66),vec3(.72,.82,1.),hash(id+9.1)); col+=tint*smoothstep(.2,.0,rr)*(.25+b*b*2.6); } }
  float band=exp(-pow(d.y*2.6+.35*sin(d.x*2.4+1.),2.)); col+=vec3(.55,.6,.85)*.07*band*(.4+.9*vn(d.xz*9.+d.y*7.)); return col; }`;

export function buildSpace(app) {
  const scene = new THREE.Scene(), W = { scene, tint: new THREE.Color(0xdde6ff), anim: [], space: true }, r = rng(5);
  scene.background = new THREE.Color(0x000004);
  const st = stars(4000, 18000, 4, 2.4); scene.add(st); W.stars = st;
  const sun = new THREE.DirectionalLight(0xfff3e0, 3.0); sun.position.set(-1, .45, .7); scene.add(sun); scene.add(new THREE.AmbientLight(0x20263c, 1.2));
  const atmo = (R, col, k = 1.18, pw = 3) => new THREE.Mesh(new THREE.SphereGeometry(R * k, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, uniforms: { uC: { value: new THREE.Color(col) }, uP: { value: pw } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uC; uniform float uP; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(max(0.,1.-abs(dot(vN,vV))),uP); gl_FragColor=vec4(uC*f*1.6,f); }' }));
  const planet = (kind, R, pos, seed, glow, emis = .12, tilt = 0) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(R, 160, 120), new THREE.MeshStandardMaterial({ map: TX.planet(kind, seed), roughness: .85, emissive: new THREE.Color(glow), emissiveIntensity: emis, emissiveMap: null })); g.add(m); g.add(atmo(R, glow)); g.position.set(...pos); g.rotation.z = tilt; scene.add(g); W.anim.push(t => { m.rotation.y = t * .02; }); return g; };
  W.earth = planet('earth', 300, [0, 0, 0], 3, 0x5aa8ff, .02);
  planet('venus', 55, [700, 90, -150], 1, 0xffc65a, .35); planet('mars', 40, [1100, -70, 130], 2, 0xff6a3a, .3); planet('teal', 70, [1650, 120, 110], 7, 0x2bffe0, .6);
  const sat = planet('saturn', 95, [2150, -60, -200], 4, 0xffe6a0, .3, .35); { const rg = new THREE.Mesh(new THREE.RingGeometry(130, 230, 128), new THREE.MeshBasicMaterial({ color: 0xe8d6a8, side: THREE.DoubleSide, transparent: true, opacity: .65, map: (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 4; const g = c.getContext('2d'); for (let x = 0; x < 512; x++) { g.fillStyle = `rgba(255,240,210,${.25 + .7 * Math.abs(Math.sin(x * .09) * Math.cos(x * .031))})`; g.fillRect(x, 0, 1, 4); } const t = new THREE.CanvasTexture(c); return t; })() })); const uv = rg.geometry.attributes.uv, pp = rg.geometry.attributes.position; for (let i = 0; i < uv.count; i++) { const rr = Math.hypot(pp.getX(i), pp.getY(i)); uv.setXY(i, (rr - 130) / 100, .5); } rg.rotation.x = -Math.PI / 2; sat.add(rg); }
  const jup = planet('jupiter', 260, [3050, 40, -430], 6, 0xffb070, .12);
  for (const [dx, dy, dz, rr] of [[330, 90, 60, 16], [-380, -40, 120, 12], [120, 280, -90, 20]]) { const mn = new THREE.Mesh(new THREE.SphereGeometry(rr, 24, 16), new THREE.MeshStandardMaterial({ color: 0xcfc8bd, roughness: .95 })); mn.position.set(3050 + dx, 40 + dy, -430 + dz); scene.add(mn); }
  planet('neptune', 120, [5500, -100, 280], 9, 0x4f7aff, .45);
  // sabuk asteroid (instancing)
  const rg = new THREE.IcosahedronGeometry(1, 2), pa = rg.attributes.position; for (let i = 0; i < pa.count; i++) { const k = 1 + noise2(pa.getX(i) * 2.1, pa.getY(i) * 2.3 + pa.getZ(i)) * .28; pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k, pa.getZ(i) * k); } rg.computeVertexNormals();
  const N = 1500, belt = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x8a7f74, roughness: 1, metalness: .05 }), N), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < N; i++) { p.set(3750 + r() * 950, (r() - .5) * 150, (r() - .5) * 360); if (Math.abs(p.y) < 10 && Math.abs(p.z) < 10) p.z += 26; e.set(r() * 6, r() * 6, r() * 6); q.setFromEuler(e); s.setScalar(1.5 + Math.pow(r(), 3) * 26); mm.compose(p, q, s); belt.setMatrixAt(i, mm); } scene.add(belt);
  // lubang hitam Cygnus X-1 (Gargantua)
  W.bhC = new THREE.Vector3(12000, 0, 0); W.rs = 300;
  const uni = { uC: { value: W.bhC }, uRs: { value: W.rs }, uT: { value: 0 }, uSteps: { value: 110 }, uBright: { value: .75 }, uN: { value: new THREE.Vector3(-.2, .98, 0).normalize() }, uSpin: { value: .55 }, uIn: { value: 2.3 }, uOut: { value: 6.0 }, uGold: { value: 0 }, uDark: { value: 0 } };
  const bhM = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; uniform vec3 uC,uN; uniform float uRs,uT,uSteps,uBright,uSpin,uIn,uOut,uGold,uDark; varying vec3 vW;${GLSL_COMMON}
    void main(){ vec3 ro=(cameraPosition-uC)/uRs; vec3 rd=normalize(vW-cameraPosition);
      vec3 up=normalize(uN); vec3 ex=normalize(cross(abs(up.x)<.9?vec3(1,0,0):vec3(0,0,1),up)); vec3 ez=cross(up,ex);
      vec3 p=vec3(dot(ro,ex),dot(ro,up),dot(ro,ez)); vec3 v=vec3(dot(rd,ex),dot(rd,up),dot(rd,ez));
      vec3 col=vec3(0.); float tr=1.; float h2=dot(cross(p,v),cross(p,v)); bool hit=false; float glow=0.; float far=max(26.,length(p)*1.5);
      for(int i=0;i<150;i++){ if(float(i)>=uSteps) break; float r=length(p); if(r<1.0){ hit=true; break; }
        float dt=.045*(r*.75+.35); vec3 acc=-1.5*h2*p/(r*r*r*r*r); vec3 np=p+v*dt; vec3 nv=normalize(v+acc*dt);
        glow+=exp(-pow((r-1.5)*5.,2.))*dt*.9;
        if(p.y*np.y<0.){ float f=p.y/(p.y-np.y); vec3 hp=mix(p,np,f); float rr=length(hp.xz);
          if(rr>uIn && rr<uOut){ float ang=atan(hp.z,hp.x); float tc=pow(uIn/rr,1.35); vec3 tang=normalize(vec3(-hp.z,0.,hp.x)); float vo=clamp(.62/sqrt(max(rr-.5,.35)),0.,.8); float dop=1.+1.15*vo*dot(tang,-nv); float beam=pow(clamp(dop,.25,1.8),2.6);
            float a2=ang-uT*uSpin/pow(rr,1.5); float s=(.5+.5*vn(vec2(a2*5.,rr*14.)))*(.6+.4*vn(vec2(a2*21.,rr*46.)))*(.75+.25*vn(vec2(a2*60.,rr*120.)));
            float edge=smoothstep(uIn,uIn+.18,rr)*smoothstep(uOut,uOut-2.4,rr);
            vec3 cc=mix(vec3(1.,.34,.07),vec3(1.,.93,.78),smoothstep(.05,.95,tc)); cc=mix(cc,vec3(1.,.8,.25),uGold); cc*=(1.-uDark*.8);
            col+=tr*cc*uBright*edge*s*(tc*1.5+.08)*beam; tr*=(1.-.62*edge); } }
        p=np; v=nv; if(length(p)>far && dot(p,v)>0.) break; }
      if(!hit){ vec3 dw=ex*v.x+up*v.y+ez*v.z; col+=tr*starfield(normalize(dw))*1.15; }
      col+=vec3(1.,.72,.4)*glow*.035*uBright*(1.-uDark); gl_FragColor=vec4(col,1.); }` });
  const bh = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 24), bhM); bh.frustumCulled = false; bh.renderOrder = -8; scene.add(bh); W.bh = bh; W.bhU = uni;
  // kilatan emas keluar (tahap lompat_keluar): kerucut & halo di pusat BH
  const flash = new THREE.Group(); flash.position.copy(W.bhC); const fh = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,226,140,1)', 'rgba(255,170,40,0)', 256), color: 0xffd36a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); fh.scale.setScalar(2200); flash.add(fh);
  const jetM = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); const jets = []; for (const sgn of [1, -1]) { const j = new THREE.Mesh(new THREE.CylinderGeometry(10, 60, 5200, 20, 1, true), jetM); j.position.set(0, sgn * 2600, 0); flash.add(j); jets.push(j); } scene.add(flash); W.flash = { g: flash, h: fh, m: jetM };
  // jejak biru teleport
  const tr = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x7ec8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: glowTex('rgba(200,240,255,1)', 'rgba(60,140,255,0)', 128) })); scene.add(tr); W.trail = tr;
  W.update = (t, wt, cam, k = {}) => { st.position.copy(cam.position); bh.position.copy(cam.position); uni.uT.value = t; uni.uSteps.value = app.q.bhSteps; for (const a of W.anim) a(t); st.material.uniforms.uPx.value = app.H / 1080; };
  return W;
}

export function buildCore(app) {
  const scene = new THREE.Scene(), W = { scene, tint: new THREE.Color(0xffe9c8), anim: [], core: true }; scene.background = new THREE.Color(0x020103);
  const uni = { uT: { value: 0 }, uA: { value: new THREE.Vector3(0, .12, -1).normalize() }, uRing: { value: 1.1 }, uSpin: { value: .4 }, uHeat: { value: 0 }, uHum: { value: 0 }, uWarp: { value: 1 }, uFlick: { value: 0 }, uGold: { value: 0 }, uTT: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; uniform float uT,uRing,uSpin,uHeat,uHum,uWarp,uFlick,uGold,uTT; uniform vec3 uA; varying vec3 vP;${GLSL_COMMON}
    vec3 rotAx(vec3 v, vec3 a, float ang){ return v*cos(ang)+cross(a,v)*sin(ang)+a*dot(a,v)*(1.-cos(ang)); }
    void main(){ vec3 d=normalize(vP); float c=clamp(dot(d,uA),-1.,1.); float th=acos(c); vec3 col=vec3(0.);
      vec3 t1=normalize(cross(uA,abs(uA.y)<.9?vec3(0,1,0):vec3(1,0,0))); vec3 t2=cross(uA,t1); float phi=atan(dot(d,t2),dot(d,t1));
      float cap=1.-smoothstep(uRing*.92,uRing,th);
      if(cap>0.){ float beta=th/uRing*3.14159; float ph2=phi+uTT*uSpin; vec3 od=vec3(sin(beta)*cos(ph2),cos(beta),sin(beta)*sin(ph2));
        vec3 s=starfield(od)*(.9+uFlick*.7); // galaksi berkedip cepat (waktu luar berlari)
        float g=exp(-pow(beta-1.6,2.)*2.)*(.5+.5*vn(vec2(ph2*3.,beta*6.+uTT*2.))); vec3 gal=vec3(.55,.7,1.)*g*.35*(.5+.5*sin(uTT*7.+beta*9.))*uFlick; col+=(s+gal)*cap*vec3(.7,.85,1.3); }
      float ring=exp(-pow((th-uRing)/(.012+uRing*.03),2.)); col+=vec3(.85,.93,1.)*ring*(1.5+uFlick*.8); col+=vec3(.5,.7,1.)*exp(-pow((th-uRing*1.03)/(.1+uRing*.18),2.))*.35;
      float sw=vn(vec2(phi*3.+uT*.2,th*5.-uT*.3*uWarp)); float away=smoothstep(uRing,uRing+.9,th);
      col+=mix(vec3(.04,.01,.012),vec3(.7,.14,.03),uHeat)*away*(.25+.9*sw*sw)*(.35+.65*uHeat); col+=vec3(.9,.55,.15)*uGold*away*.18*(.4+vn(vec2(phi*5.,th*9.+uT)));
      col+=vec3(1.,.8,.4)*uHum*exp(-pow(fract(th*5.-uT*.7)-.5,2.)*40.)*.18*away; gl_FragColor=vec4(col,1.); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), m); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome); W.u = uni; W.dome = dome;
  // benang cahaya ilahi (emas): garis lengkung dengan denyut berjalan
  const thr = new THREE.Group(), r = rng(12); const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uAmt: { value: 0 }, uCol: { value: new THREE.Color(1, .78, .3) } },
    vertexShader: 'attribute float aU; attribute float aSeed; varying float vU; varying float vS; void main(){ vU=aU; vS=aSeed; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uT,uAmt; uniform vec3 uCol; varying float vU; varying float vS; void main(){ float p=fract(vU*1.5-uT*.25*(.6+vS)+vS); float a=(.18+.82*smoothstep(.0,.35,p)*(1.-smoothstep(.6,1.,p)))*uAmt*sin(vU*3.14159); gl_FragColor=vec4(uCol*a*1.7,a); }' });
  for (let i = 0; i < 70; i++) { const pts = [], sd = r(); const cx = (r() - .5) * 30, cy = (r() - .5) * 18, cz = (r() - .5) * 30; const rad = 3 + r() * 9, a0 = r() * 6.28, tilt = (r() - .5) * 2; for (let k = 0; k <= 48; k++) { const u = k / 48, a = a0 + u * (2.2 + r() * .01 + sd * 2.5); pts.push(new THREE.Vector3(cx + Math.cos(a) * rad, cy + Math.sin(a * .7 + tilt) * rad * .5 + u * 6 * (sd - .5), cz + Math.sin(a) * rad)); }
    const g = new THREE.BufferGeometry().setFromPoints(pts); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(pts.map((_, k) => k / 48)), 1)); g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(pts.map(() => sd)), 1)); const l = new THREE.Line(g, mat); thr.add(l); }
  scene.add(thr); W.threads = mat; W.thr = thr;
  const dust = new THREE.Points((() => { const g = new THREE.BufferGeometry(), p = new Float32Array(600 * 3); for (let i = 0; i < 600; i++) p.set([(r() - .5) * 60, (r() - .5) * 40, (r() - .5) * 60], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g; })(), new THREE.PointsMaterial({ color: 0xffc070, size: .12, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(dust); W.dust = dust;
  const hl = new THREE.PointLight(0xffb060, 20, 40, 1.5); hl.position.set(0, 1.4, 1); scene.add(hl); W.light = hl; scene.add(new THREE.AmbientLight(0x331a10, 1.0));
  W.update = (t, wt, cam, k = {}) => { uni.uT.value = t; mat.uniforms.uT.value = t; dust.position.copy(cam.position); dust.rotation.y = t * .1; };
  return W;
}

// aura emas (perisai energi) berkedip & retak, selalu menghadap kamera; dipakai di dalam lubang hitam
export function makeAura(app) {
  const u = { uT: { value: 0 }, uCol: { value: new THREE.Color(1, .8, .25) }, uInt: { value: 1 }, uFlick: { value: 0 }, uCrack: { value: 0 }, uAlpha: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uT,uInt,uFlick,uCrack,uAlpha; uniform vec3 uCol;${GLSL_COMMON}
    void main(){ vec2 q=(vUv-.5)*2.*1.6; q.y*=.62; float r=length(q); float ang=atan(q.y,q.x);
      float fl=1.-uFlick*step(.55,hash2(vec2(floor(uT*18.),1.7))); float flame=vn(vec2(ang*3.+uT*2.,r*5.-uT*3.))*.5+vn(vec2(ang*7.-uT*3.,r*9.-uT*5.))*.5;
      float shell=smoothstep(.98,.62,r+flame*.18)*smoothstep(.12,.55,r); float rim=exp(-pow((r-.78+flame*.1)*7.,2.)); float core=smoothstep(.9,.0,r)*.18;
      float cr=0.; for(int i=0;i<7;i++){ float fi=float(i); float a=fi*.9+hash2(vec2(fi,3.1))*6.; vec2 dir=vec2(cos(a),sin(a)); float d=abs(dot(q,vec2(-dir.y,dir.x))+ (vn(vec2(dot(q,dir)*7.,fi))-.5)*.08); float along=dot(q,dir); cr+=smoothstep(.012,.0,d)*step(.0,along)*step(along,.4+uCrack*.55)*step(fi/7.,uCrack); }
      vec3 c=uCol*(shell*.55+rim*1.5+core)*uInt*fl; c*=.55; c+=vec3(1.,.95,.8)*cr*2.*uCrack; gl_FragColor=vec4(c,(shell+rim+core+cr)*uAlpha); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.renderOrder = 4; mesh.frustumCulled = false; mesh.visible = false; return { mesh, u };
}
