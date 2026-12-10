// Post-processing: EffectComposer = ScenePass(depth) -> SSAO -> BokehPass(DoF) -> UnrealBloomPass -> Output.
// Depth dibaca dari depth-texture render utama (billboard ber-alphaTest ikut benar). BokehShader & UnrealBloomPass asli three.js dipakai.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';

class ScenePass extends Pass {
  constructor(app) { super(); this.app = app; this.needsSwap = true; this.copy = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, opacity: { value: 1 } }, vertexShader: CopyShader.vertexShader, fragmentShader: CopyShader.fragmentShader, depthTest: false, depthWrite: false })); }
  render(renderer, writeBuffer) {
    const a = this.app; renderer.setRenderTarget(a.sceneRT); renderer.clear(); renderer.render(a.scene, a.camera);
    this.copy.material.uniforms.tDiffuse.value = a.sceneRT.texture; renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.copy.render(renderer);
  }
}
const SSAO = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uNear: { value: .1 }, uFar: { value: 1000 }, uRes: { value: new THREE.Vector2(1, 1) }, uRad: { value: .55 }, uInt: { value: .8 }, uProj: { value: 1.2 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse,tDepth; uniform float uNear,uFar,uRad,uInt,uProj; uniform vec2 uRes;
  float lin(float d){ float z=d*2.-1.; return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec4 c=texture2D(tDiffuse,vUv); float d0=texture2D(tDepth,vUv).x; if(d0>=.99999){ gl_FragColor=c; return; }
    float z0=lin(d0); float occ=0.; float ang=hash(gl_FragCoord.xy)*6.2831;
    for(int i=0;i<12;i++){ float f=float(i)/12.; ang+=2.399; float r=(f*.9+.1); vec2 o=vec2(cos(ang),sin(ang))*r*uRad/ (z0*uProj) * vec2(1.,uRes.x/uRes.y);
      float z1=lin(texture2D(tDepth,vUv+o).x); float dz=z0-z1; occ+=smoothstep(.02,.15,dz)*(1.-smoothstep(.15,uRad*2.,dz)); }
    occ=occ/12.; gl_FragColor=vec4(c.rgb*(1.-occ*uInt),c.a); }`
};
const SAN = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec2 vUv; uniform sampler2D tDiffuse; void main(){ vec4 c=texture2D(tDiffuse,vUv); if(!(c.r==c.r)||!(c.g==c.g)||!(c.b==c.b)||!(c.a==c.a)) c=vec4(0.); c.rgb=clamp(c.rgb,vec3(0.),vec3(24.)); c.a=1.; gl_FragColor=c; }' };
const VIG = { uniforms: { tDiffuse: { value: null }, uVig: { value: .25 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uFade: { value: 0 }, uFadeCol: { value: new THREE.Vector3(0, 0, 0) }, uTime: { value: 0 }, uGrain: { value: .03 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uVig,uFade,uTime,uGrain; uniform vec3 uTint,uFadeCol;
  void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 q=vUv-.5; float v=1.-uVig*dot(q,q)*3.2; c.rgb*=uTint*v; c.rgb+= (fract(sin(dot(vUv*vec2(1731.,911.)+uTime,vec2(12.9898,78.233)))*43758.5453)-.5)*uGrain;
    c.rgb=mix(c.rgb,uFadeCol,uFade); gl_FragColor=c; }` };

export function makePost(app, w, h, q) {
  const r = app.renderer; const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q.msaa });
  const sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q.msaa }); sceneRT.depthTexture = new THREE.DepthTexture(w, h); sceneRT.depthTexture.type = THREE.UnsignedIntType; app.sceneRT = sceneRT;
  const comp = new EffectComposer(r, rt); comp.setPixelRatio(1); comp.setSize(w, h);
  const P = {}; comp.addPass(new ScenePass(app)); comp.addPass(new ShaderPass(SAN));
  P.ssao = new ShaderPass(SSAO); P.ssao.uniforms.tDepth.value = sceneRT.depthTexture; P.ssao.uniforms.uRes.value.set(w, h); comp.addPass(P.ssao);
  P.bokeh = new BokehPass(app.scene, app.camera, { focus: 6, aperture: .00012, maxblur: .008 });
  P.bokeh.materialBokeh.defines.DEPTH_PACKING = 0; P.bokeh.materialBokeh.needsUpdate = true; P.bokeh.uniforms.tDepth.value = sceneRT.depthTexture;
  P.bokeh.render = function (renderer, writeBuffer, readBuffer) {   // pakai depth-texture bersama (tanpa render depth ulang)
    this.uniforms.tColor.value = readBuffer.texture; this.uniforms.nearClip.value = app.camera.near; this.uniforms.farClip.value = app.camera.far; this.uniforms.aspect.value = app.camera.aspect;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsQuad.render(renderer); };
  comp.addPass(P.bokeh);
  comp.addPass(new ShaderPass(SAN)); P.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .55, .6, .86); comp.addPass(P.bloom); comp.addPass(new ShaderPass(SAN));
  P.vig = new ShaderPass(VIG); comp.addPass(P.vig); comp.addPass(new OutputPass()); P.fxaa = new ShaderPass(FXAAShader); P.fxaa.uniforms.resolution.value.set(1 / w, 1 / h); P.fxaa.enabled = !!q.fxaa; comp.addPass(P.fxaa);
  P.ssao.enabled = q.ssao; P.bokeh.enabled = q.dof; P.bloom.enabled = q.bloom; P.comp = comp;
  P.setSize = (W, H) => { comp.setSize(W, H); sceneRT.setSize(W, H); P.ssao.uniforms.uRes.value.set(W, H); };
  return P;
}
