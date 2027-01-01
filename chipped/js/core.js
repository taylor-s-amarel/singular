// Shared ground for every chapter: maths, noise, the look (fog, rim light, sky),
// the picture pipeline (glow, grading, fades) and the follow camera.
import * as THREE from '../lib/three.min.js';
export { THREE };

export const V3 = THREE.Vector3;
export const TAU = Math.PI * 2;
export const UP = new V3(0, 1, 0);
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const dampAng = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
export const col = h => new THREE.Color(h);

export function rand(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}

const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v) * 2 - 1;
}
export function fbm(x, y, o = 4) { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.4; a *= .5; } return s; }

// ---------------------------------------------------------------- the look
export const U = {
  uTime: { value: 0 }, uSunDir: { value: new V3(.4, .5, .3).normalize() }, uSunCol: { value: col('#ffd9a0') },
  uFogCol: { value: col('#cfc0b0') }, uFogSun: { value: col('#ffcf9a') }, uFogDen: { value: .004 },
  uFogBase: { value: 0 }, uFogFall: { value: .02 }, uRimCol: { value: col('#ffffff') }, uWind: { value: 1 }, uRes: { value: 360 }, uFocus: { value: new V3() }, uSee: { value: 0 },
};

export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.4); a*=.5; } return s; }`;

export const FOG = `
uniform vec3 uFogCol,uFogSun,uSunDir; uniform float uFogDen,uFogBase,uFogFall;
vec3 fogTint(vec3 dir){ float s=max(dot(dir,uSunDir),0.); return mix(uFogCol,uFogSun,clamp(pow(s,3.)*.75+pow(s,18.)*.4,0.,1.)); }
vec3 applyFog(vec3 c,vec3 w){ vec3 d=w-cameraPosition; float l=length(d); float h=exp(-max(w.y-uFogBase,0.)*uFogFall);
  float a=1.-exp(-pow(l*uFogDen,1.4)*mix(.35,1.,h)); return mix(c,fogTint(d/max(l,.001)),clamp(a,0.,1.)); }`;

const SC = THREE.ShaderChunk;
SC.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
SC.fog_vertex = `#ifdef USE_FOG
  vec4 fw=vec4(transformed,1.0);
  #ifdef USE_INSTANCING
    fw=instanceMatrix*fw;
  #endif
  vFogW=(modelMatrix*fw).xyz;
#endif`;
SC.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vFogW;\n${FOG}\n#endif`;
SC.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vFogW);\n#endif';

// One material for nearly everything: soft daylight, a rim from the sky, wind if asked.
export function mat(o = {}) {
  const m = new THREE.MeshLambertMaterial({
    color: o.color ?? 0xffffff, vertexColors: o.vc ?? false, flatShading: o.soft ? false : o.flat ?? true, side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent, opacity: o.opacity ?? 1, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1,
  });
  const rim = (o.rim ?? .5).toFixed(3), sway = (o.sway ?? 0).toFixed(3), leaf = (o.leaf ?? 0).toFixed(3), grain = o.grain ?? '';
  // anything leafy between you and the camera thins out so you can see yourself
  const see = o.see ? `{ vec3 ca=uFocus-cameraPosition,cw=vFogW-cameraPosition; float cl=max(dot(ca,ca),.01),ct=dot(cw,ca)/cl,cd=length(cw-ca*ct),nr=length(cw);
      float open_=max((1.-smoothstep(1.1,3.2,cd))*step(0.,ct)*step(ct,.9),1.-smoothstep(1.2,4.5,nr))*uSee; float dz=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(open_>dz*.98+.02) discard; }` : '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms);
    if (o.sway) s.vertexShader = 'uniform float uTime,uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        wp=modelMatrix*wp; float sw=${sway}*uWind*max(position.y,0.);
        transformed.x+=sin(uTime*1.3+wp.x*.17+wp.z*.11)*sw; transformed.z+=cos(uTime*1.1+wp.z*.19)*sw*.7; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uRimCol,uSunCol,uFocus; uniform float uSee;\n${NOISE}\n${o.pars ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${see}\n${grain}`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n${o.soft ? `normal=normalize(mix(normal,normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),${o.soft.toFixed(2)}));` : ''}`)
      .replace('#include <opaque_fragment>', `
        { vec3 vd=normalize(vViewPosition); float rm=pow(1.-clamp(dot(vd,normal),0.,1.),3.);
          vec3 nw=inverseTransformDirection(normal,viewMatrix);
          outgoingLight+=uRimCol*rm*${rim}*(.35+.65*clamp(nw.y*.5+.5,0.,1.));
          #ifdef USE_FOG
            vec3 ld=normalize(vFogW-cameraPosition); outgoingLight+=diffuseColor.rgb*uSunCol*pow(max(dot(ld,uSunDir),0.),4.)*${leaf};
          #endif
        }
        ${o.light ?? ''}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => [rim, sway, leaf, grain, o.light, o.pars, see && 1, o.soft].join('|');
  return m;
}
export const glow = (hex, k = 3) => { const m = new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(k), fog: false }); m.userData.hex = hex; return m; };

// Soft round light, always facing the viewer. Used for lamps, eyes and the chip.
let dotTex;
export function softDot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.55)'); r.addColorStop(.45, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); dotTex = new THREE.CanvasTexture(c); return dotTex;
}
export function halo(hex, size = 1, k = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: col(hex).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(size); return s;
}

export function makeSky(o) {
  const u = { uZen: { value: col(o.zen) }, uMid: { value: col(o.mid) }, uHor: { value: col(o.hor) }, uCloud: { value: col(o.cloud ?? '#ffffff') }, uCover: { value: o.cover ?? .5 }, uStars: { value: o.stars ?? 0 }, uDisc: { value: o.disc ?? 1 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { ...U, ...u },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*900.,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uZen,uMid,uHor,uSunCol,uCloud; uniform float uTime,uCover,uStars,uDisc; ${NOISE} ${FOG}
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 hz=mix(uHor,fogTint(d),.85);
        vec3 c=mix(hz,uMid,smoothstep(0.,.3,y)); c=mix(c,uZen,smoothstep(.18,.9,y));
        float s=max(dot(d,uSunDir),0.); c+=uSunCol*(pow(s,8.)*.16+pow(s,70.)*.3)*uDisc;
        if(uStars>0.&&d.y>0.){ vec2 q=d.xz/(d.y+.4)*70.; vec2 i=floor(q); float r=h21(i); vec2 f=fract(q)-.5; c+=uStars*step(.985,r)*smoothstep(.12,.0,length(f))*(.6+.4*sin(uTime*2.+r*90.)); }
        if(d.y>.015){ vec2 p=d.xz/(d.y+.16)*1.15+uTime*vec2(.006,.002); float n=fb(p+fb(p*1.7)*.35); float m=smoothstep(uCover,uCover+.34,n)*smoothstep(.015,.2,d.y);
          float lit=fb(p+uSunDir.xz*.16)-n; vec3 cc=mix(uCloud,uMid*.82+uSunCol*.05,clamp(.38+lit*2.6,0.,1.)); cc+=uSunCol*pow(s,5.)*.35; c=mix(c,cc,m*.86); }
        c+=uSunCol*smoothstep(.99965,.99985,s)*9.*uDisc; gl_FragColor=vec4(c,1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10; m.userData.u = u; return m;
}

// Each place sets its own light in one call.
export function setLight(scene, o) {
  const L = scene.userData.L ??= (() => {
    const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.4);
    sun.castShadow = true; const c = sun.shadow.camera; c.near = 1; c.far = 420; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
    scene.add(sun, sun.target, hemi); return { sun, hemi };
  })();
  L.o = o; L.sun.color.set(o.sun); L.sun.intensity = o.power ?? 3.4; L.hemi.color.set(o.skyLight); L.hemi.groundColor.set(o.bounce); L.hemi.intensity = o.ambient ?? 1.7;
  L.span = o.span ?? 46; const c = L.sun.shadow.camera; c.left = c.bottom = -L.span; c.right = c.top = L.span; c.updateProjectionMatrix();
  return L;
}
export function useLight(scene) {
  const { o } = scene.userData.L;
  U.uSunDir.value.set(...o.dir).normalize(); U.uSunCol.value.set(o.sun); U.uFogCol.value.set(o.fog); U.uFogSun.value.set(o.fogSun); U.uFogDen.value = o.den; U.uFogBase.value = o.base ?? 0; U.uFogFall.value = o.fall ?? .02; U.uRimCol.value.set(o.rim ?? o.skyLight);
  scene.fog ??= new THREE.FogExp2(0xffffff, .001);
}
const snap = new V3();
export function aimSun(scene, at) { // the shadow follows the player, snapped so it doesn't shimmer
  const { sun, span } = scene.userData.L; const t = span * 2 / (sun.shadow.mapSize.x || 1024) * 4;
  snap.set(Math.round(at.x / t) * t, Math.round(at.y / t) * t, Math.round(at.z / t) * t);
  sun.target.position.copy(snap); sun.position.copy(snap).addScaledVector(U.uSunDir.value, 200); sun.target.updateMatrixWorld();
}

// ---------------------------------------------------------------- picture pipeline
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const passCam = new THREE.Camera(), passScene = new THREE.Scene(), passMesh = new THREE.Mesh(tri); passMesh.frustumCulled = false; passScene.add(passMesh);
const pass = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });

export class Post {
  constructor(r) {
    this.r = r; this.levels = 5; this.p = { exposure: 1.04, bloom: .5, vig: .2, sat: 1.14, grain: .028, ab: 0, fade: 1, fadeCol: col('#000000'), flash: 0, flashCol: col('#ffffff'), wash: 0, washCol: col('#ff4b2b'), con: 1.12 };
    this.down = pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first;
      void main(){ vec3 a=texture2D(t,vUv+px*vec2(-1,-1)).rgb,b=texture2D(t,vUv+px*vec2(1,-1)).rgb,c=texture2D(t,vUv+px*vec2(-1,1)).rgb,d=texture2D(t,vUv+px).rgb;
        if(first>.5){ a=min(a,vec3(14.));b=min(b,vec3(14.));c=min(c,vec3(14.));d=min(d,vec3(14.)); float wa=1./(1.+max(a.r,max(a.g,a.b))),wb=1./(1.+max(b.r,max(b.g,b.b))),wc=1./(1.+max(c.r,max(c.g,c.b))),wd=1./(1.+max(d.r,max(d.g,d.b)));
          vec3 k=(a*wa+b*wb+c*wc+d*wd)/(wa+wb+wc+wd); float m=max(k.r,max(k.g,k.b)); gl_FragColor=vec4(k*smoothstep(.8,2.2,m),1.); }
        else gl_FragColor=vec4((a+b+c+d)*.25,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = pass(`varying vec2 vUv; uniform sampler2D t,base; uniform vec2 px;
      void main(){ vec3 s=texture2D(t,vUv).rgb*4.; s+=(texture2D(t,vUv+px*vec2(1,0)).rgb+texture2D(t,vUv-px*vec2(1,0)).rgb+texture2D(t,vUv+px*vec2(0,1)).rgb+texture2D(t,vUv-px*vec2(0,1)).rgb)*2.;
        s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb; gl_FragColor=vec4(texture2D(base,vUv).rgb+s/16.*.92,1.); }`, { t: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() } });
    this.out = pass(`varying vec2 vUv; uniform sampler2D t,b; uniform float exposure,bloom,vig,sat,grain,ab,fade,flash,wash,con,time,asp; uniform vec3 fadeCol,flashCol,washCol; ${NOISE}
      vec3 tone(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 q=vUv-.5; vec3 c; if(ab>.001){ vec2 o=q*ab*.011; c=vec3(texture2D(t,vUv+o).r,texture2D(t,vUv).g,texture2D(t,vUv-o).b); } else c=texture2D(t,vUv).rgb;
        c+=texture2D(b,vUv).rgb*bloom*.2; c=mix(c,washCol*(dot(c,vec3(.33))+.05)*1.6,wash); c=tone(c*exposure*.82);
        c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,sat); c=(c-.5)*con+.5;
        c*=1.-vig*smoothstep(.25,.95,length(q*vec2(mix(1.,asp,.35),1.))*1.25); c+=(fract(sin(dot(floor(gl_FragCoord.xy)+fract(time*7.)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*grain;
        c=mix(c,flashCol,clamp(flash,0.,1.)); c=mix(c,fadeCol,clamp(fade,0.,1.)); gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, b: { value: null }, time: { value: 0 }, asp: { value: 1.6 }, ...Object.fromEntries(Object.entries(this.p).map(([k, v]) => [k, { value: v?.isColor ? v.clone() : v }])) });
  }
  size(w, h, samples) {
    this.main?.dispose(); this.d?.forEach(x => x.dispose()); this.u?.forEach(x => x.dispose());
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); this.d = []; this.u = []; this.w = w; this.h = h;
    for (let i = 0; i < this.levels; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.d.push(new THREE.WebGLRenderTarget(w, h, o)); if (i < this.levels - 1) this.u.push(new THREE.WebGLRenderTarget(w, h, o)); }
  }
  blit(m, to) { passMesh.material = m; this.r.setRenderTarget(to); this.r.render(passScene, passCam); }
  render(scene, camera, time) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, camera);
    const D = this.down.uniforms, Q = this.up.uniforms; let src = this.main;
    this.d.forEach((t, i) => { D.t.value = src.texture; D.px.value.set(.5 / src.width, .5 / src.height); if (i) D.px.value.multiplyScalar(2); D.first.value = i ? 0 : 1; this.blit(this.down, t); src = t; });
    for (let i = this.levels - 2; i >= 0; i--) { Q.t.value = src.texture; Q.base.value = this.d[i].texture; Q.px.value.set(1 / src.width, 1 / src.height); this.blit(this.up, this.u[i]); src = this.u[i]; }
    const O = this.out.uniforms; for (const k in this.p) { const v = this.p[k]; if (v?.isColor) O[k].value.copy(v).convertLinearToSRGB(); else O[k].value = v; }
    O.washCol.value.copy(this.p.washCol); O.t.value = this.main.texture; O.b.value = src.texture; O.time.value = time % 60; O.asp.value = this.w / this.h; this.blit(this.out, null);
  }
}

// ---------------------------------------------------------------- follow camera
const _a = new V3(), _b = new V3();
export class Rig {
  constructor(cam) { this.cam = cam; this.yaw = 0; this.pitch = .22; this.dist = 8; this.lift = 1.2; this.at = new V3(); this.fov = 58; this.shake = 0; this.idle = 9; this.calm = false; this.roll = 0; this.t = 0; this.near = 1; }
  look(inp, dt, sens = 1) {
    if (Math.abs(inp.lx) + Math.abs(inp.ly) > .01) { this.idle = 0; this.yaw -= inp.lx * .0032 * sens; this.pitch = clamp(this.pitch + inp.ly * .0026 * sens, -.5, 1.25); } else this.idle += dt;
  }
  // stay behind a mover when the player isn't steering the view
  trail(yaw, speed, dt, rest = .24) { if (this.idle > 1.1 && speed > .5) { this.yaw = dampAng(this.yaw, yaw + Math.PI, 1.5 * clamp(speed / 8), dt); this.pitch = damp(this.pitch, rest, .8, dt); } }
  follow(target, o, dt, floor) {
    this.dist = damp(this.dist, o.dist, 3, dt); this.lift = damp(this.lift, o.lift, 3, dt); this.fov = damp(this.fov, o.fov ?? 58, 4, dt);
    const k = o.k ?? 12; this.at.x = damp(this.at.x, target.x, k, dt); this.at.z = damp(this.at.z, target.z, k, dt); this.at.y = damp(this.at.y, target.y + this.lift, k * .7, dt);
    const cp = Math.cos(this.pitch), p = _a.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp).multiplyScalar(this.dist).add(this.at);
    if (o.block) { let k = 1; for (let i = 2; i <= 12; i++) { const t = i / 12; _b.lerpVectors(this.at, p, t); if (o.block(_b)) { k = Math.max(.2, t - .1); break; } } this.near = damp(this.near, k, k < this.near ? 16 : 2.4, dt); p.lerpVectors(this.at, p, this.near); }
    if (floor) { let up = 0; for (let i = 1; i <= 6; i++) { const t = i / 6; _b.lerpVectors(this.at, p, t); up = Math.max(up, (floor(_b.x, _b.z) + (o.clear ?? .7) - _b.y) / t); } p.y += Math.max(0, up); }
    this.cam.position.copy(p); this.cam.lookAt(this.at); this.finish(dt);
  }
  finish(dt) {
    this.t += dt; this.cam.rotateZ(this.roll);
    if (this.shake > .001) { const s = this.calm ? this.shake * .15 : this.shake, t = this.t * 31; this.cam.position.x += noise(t, 1) * s; this.cam.position.y += noise(t, 9) * s; this.cam.position.z += noise(t, 17) * s; this.cam.rotateZ(noise(t, 5) * s * .02); this.shake = damp(this.shake, 0, 4.5, dt); }
    if (Math.abs(this.cam.fov - this.fov) > .01) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); }
  }
  snap(target, o) { this.near = 1; this.dist = o.dist; this.lift = o.lift; this.at.copy(target); this.at.y += o.lift; }
}
