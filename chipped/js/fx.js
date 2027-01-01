// Moving air, water, grass and sparks.
import { THREE, V3, U, NOISE, FOG, TAU, col, rand, clamp, softDot } from './core.js';

// Specks that fill the space around the viewer and never run out.
export function motes(n, box, o = {}) {
  const P = [], R = [], r = rand(o.seed ?? 3); for (let i = 0; i < n; i++) { P.push(r(), r(), r()); R.push(r()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('r', new THREE.Float32BufferAttribute(R, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.add === false ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { uTime: U.uTime, box: { value: new V3(...box) }, drift: { value: new V3(...(o.drift ?? [0, 0, 0])) }, c: { value: col(o.color ?? '#ffffff').multiplyScalar(o.k ?? 1) }, size: { value: o.size ?? .06 }, a: { value: o.a ?? .8 }, lo: { value: o.lo ?? -1e4 }, hi: { value: o.hi ?? 1e4 }, wig: { value: o.wiggle ?? .4 }, res: U.uRes },
    vertexShader: `attribute float r; uniform float uTime,size,lo,hi,wig,res; uniform vec3 box,drift; varying float vA;
      void main(){ vec3 b=position*box+drift*uTime*(.6+.8*r)+wig*vec3(sin(uTime*.7+r*40.),sin(uTime*.9+r*70.),cos(uTime*.6+r*50.)); vec3 p=mod(b-cameraPosition,box)-box*.5; vec3 w=p+cameraPosition; float e=max(abs(p.x)/box.x,max(abs(p.y)/box.y,abs(p.z)/box.z))*2.;
        vA=(1.-smoothstep(.7,1.,e))*smoothstep(lo,lo+2.,w.y)*(1.-smoothstep(hi-2.,hi,w.y))*(.55+.45*sin(uTime*(1.+r*2.)+r*90.)); vec4 v=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*v; float s=size*(.5+r)*res*projectionMatrix[1][1]/max(.1,-v.z); vA*=min(1.,s); gl_PointSize=clamp(s,1.,60.); }`,
    fragmentShader: `uniform vec3 c; uniform float a; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c,smoothstep(.5,.0,d)*vA*a); }` });
  const x = new THREE.Points(g, m); x.frustumCulled = false; x.renderOrder = 5; return x;
}

export class Trail {
  constructor(n = 40, w = .2, hex = '#ff4b2b', k = 2) {
    this.n = n; this.p = Array.from({ length: n }, () => new V3()); const g = this.g = new THREE.BufferGeometry(); this.A = new Float32Array(n * 6); this.B = new Float32Array(n * 6); const S = new Float32Array(n * 2), K = new Float32Array(n * 2), I = [];
    for (let i = 0; i < n; i++) { S[i * 2] = -1; S[i * 2 + 1] = 1; K[i * 2] = K[i * 2 + 1] = 1 - i / (n - 1); if (i < n - 1) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.A, 3)); g.setAttribute('nxt', new THREE.BufferAttribute(this.B, 3)); g.setAttribute('side', new THREE.BufferAttribute(S, 1)); g.setAttribute('k', new THREE.BufferAttribute(K, 1)); g.setIndex(I);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { w: { value: w }, c: { value: col(hex).multiplyScalar(k) }, a: { value: 1 } },
      vertexShader: `attribute vec3 nxt; attribute float side,k; uniform float w; varying float vK; void main(){ vK=k; vec4 a=viewMatrix*vec4(position,1.),b=viewMatrix*vec4(nxt,1.); vec3 d=b.xyz-a.xyz; vec3 s=normalize(cross(d+vec3(1e-5),a.xyz)+vec3(0.,1e-6,0.)); a.xyz+=s*side*w*(.25+.75*k); gl_Position=projectionMatrix*a; }`,
      fragmentShader: 'uniform vec3 c; uniform float a; varying float vK; void main(){ gl_FragColor=vec4(c,vK*vK*a); }' });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  reset(p) { this.p.forEach(q => q.copy(p)); this.sync(); }
  push(p) { const q = this.p.pop(); q.copy(p); this.p.unshift(q); this.sync(); }
  sync() { const { A, B, p, n } = this; for (let i = 0; i < n; i++) { const a = p[i], b = p[Math.min(n - 1, i + 1)]; for (const o of [0, 3]) { A[i * 6 + o] = a.x; A[i * 6 + o + 1] = a.y; A[i * 6 + o + 2] = a.z; B[i * 6 + o] = b.x + (i === n - 1 ? .001 : 0); B[i * 6 + o + 1] = b.y; B[i * 6 + o + 2] = b.z; } } this.g.attributes.position.needsUpdate = this.g.attributes.nxt.needsUpdate = true; }
}

export class Sparks {
  constructor(n = 420) {
    this.n = n; this.i = 0; this.P = new Float32Array(n * 3).fill(-9999); this.C = new Float32Array(n * 4); this.S = new Float32Array(n); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.m0 = new Float32Array(n); this.gr = new Float32Array(n); this.dr = new Float32Array(n);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.C, 4)); g.setAttribute('s', new THREE.BufferAttribute(this.S, 1));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { res: U.uRes }, vertexShader: 'attribute vec4 c; attribute float s; uniform float res; varying vec4 vC; void main(){ vC=c; vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(s*res*projectionMatrix[1][1]/max(.1,-v.z),0.,220.); }', fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=1.-smoothstep(.35,1.,d); gl_FragColor=vec4(vC.rgb,vC.a*a); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.r = Math.random; this.c = new THREE.Color();
  }
  emit(p, n, o = {}) { const sp = o.speed ?? 4, c = this.c.set(o.color ?? '#ffffff').multiplyScalar(o.k ?? 1); for (let j = 0; j < n; j++) { const i = this.i = (this.i + 1) % this.n, a = Math.random() * TAU, u = (Math.random() * 2 - 1) * (o.flat ? .25 : 1), q = Math.sqrt(1 - u * u), s = sp * (.4 + Math.random() * .8), R = o.from ?? 0; this.v[i * 3] = Math.cos(a) * q * s + (o.vx ?? 0); this.v[i * 3 + 1] = (o.up ? Math.abs(u) : u) * s + (o.vy ?? 0); this.v[i * 3 + 2] = Math.sin(a) * q * s + (o.vz ?? 0); this.P[i * 3] = p.x + Math.cos(a) * q * R; this.P[i * 3 + 1] = p.y + u * R * (o.flat ? .1 : 1); this.P[i * 3 + 2] = p.z + Math.sin(a) * q * R; this.C[i * 4] = c.r; this.C[i * 4 + 1] = c.g; this.C[i * 4 + 2] = c.b; this.C[i * 4 + 3] = o.a ?? 1; this.S[i] = (o.size ?? .1) * (.6 + Math.random() * .8); this.l[i] = this.m0[i] = (o.life ?? .8) * (.6 + Math.random() * .7); this.gr[i] = o.g ?? 6; this.dr[i] = o.drag ?? 1; } }
  update(dt) { for (let i = 0; i < this.n; i++) if (this.l[i] > 0) { this.l[i] -= dt; const k = Math.max(0, this.l[i] / this.m0[i]), d = Math.exp(-this.dr[i] * dt); this.v[i * 3] *= d; this.v[i * 3 + 1] = this.v[i * 3 + 1] * d - this.gr[i] * dt; this.v[i * 3 + 2] *= d; for (let j = 0; j < 3; j++) this.P[i * 3 + j] += this.v[i * 3 + j] * dt; this.C[i * 4 + 3] = Math.min(this.C[i * 4 + 3], k * 1.4); if (this.l[i] <= 0) this.P[i * 3 + 1] = -9999; } for (const k of ['position', 'c', 's']) this.g.attributes[k].needsUpdate = true; }
}

// many soft lights in one draw
export class Glows {
  constructor(n, hex, size, k = .5) { this.P = new Float32Array(n * 3).fill(-9999); const S = new Float32Array(n).fill(size), g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 1)); this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { res: U.uRes, c: { value: col(hex).multiplyScalar(k) } }, vertexShader: 'attribute float s; uniform float res; void main(){ vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(s*res*projectionMatrix[1][1]/max(.1,-v.z),0.,400.); }', fragmentShader: 'uniform vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.2)+.6*smoothstep(.34,.0,d); gl_FragColor=vec4(c*a,1.); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; }
  set(i, x, y, z) { this.P[i * 3] = x; this.P[i * 3 + 1] = y; this.P[i * 3 + 2] = z; }
  flush() { this.g.attributes.position.needsUpdate = true; }
}

// an expanding ring on the ground, for footfalls and blows
export class Rings {
  constructor(n = 5) { this.a = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.visible = false; m.renderOrder = 6; return m; }); this.i = 0; }
  add(scene) { scene.add(...this.a); return this; }
  fire(p, r, hex, life = .7, k = 1) { const m = this.a[this.i++ % this.a.length]; m.position.copy(p); m.position.y += .25; m.material.color.set(hex).multiplyScalar(k); m.userData = { r, t: 0, life }; m.visible = true; }
  update(dt) { for (const m of this.a) if (m.visible) { const u = m.userData; u.t += dt / u.life; if (u.t >= 1) { m.visible = false; continue; } m.scale.setScalar(.2 + u.r * (1 - (1 - u.t) ** 3)); m.material.opacity = (1 - u.t) ** 1.5; } }
}

let puffTex;
function puff() { if (puffTex) return puffTex; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), r = rand(12); for (let i = 0; i < 46; i++) { const x = 128 + (r() - .5) * 170 * (1 - i / 90), y = 78 - r() * 38 * (1 - Math.abs(x - 128) / 130), s = 14 + r() * 28, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 128); } puffTex = new THREE.CanvasTexture(c); return puffTex; }
export function clouds(list, hex = '#ffffff', a = .8) { const g = new THREE.Group(); for (const [x, y, z, s] of list) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: col(hex), transparent: true, opacity: a, depthWrite: false, fog: false })); m.position.set(x, y, z); m.scale.set(s, s * .5, 1); g.add(m); } return g; }

export function waterMat(o) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, tH: { value: o.map ?? null }, uMap: { value: new THREE.Vector4(...(o.rect ?? [0, 0, 1, 1])) }, uShore: { value: o.map ? 1 : 0 }, uDeep: { value: col(o.deep) }, uShal: { value: col(o.shallow) }, uTop: { value: col(o.top) }, uLow: { value: col(o.low) }, uFlow: { value: new THREE.Vector2(...(o.flow ?? [.4, .3])) }, uChop: { value: o.chop ?? 1 }, uSc: { value: o.scale ?? 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; uniform sampler2D tH; uniform vec4 uMap; uniform float uTime,uShore,uChop,uSc; uniform vec3 uDeep,uShal,uTop,uLow,uSunCol; uniform vec2 uFlow; ${NOISE} ${FOG}
      float wv(vec2 p){ return vn(p*.55*uSc+uFlow*uTime)+.6*vn(p*1.25*uSc-uFlow.yx*uTime*1.3)+.3*vn(p*2.9*uSc+uFlow*uTime*2.1); }
      void main(){ vec2 p=vW.xz; float e=.22/uSc; float l=length(cameraPosition-vW); float a=wv(p),b=wv(p+vec2(e,0.)),c=wv(p+vec2(0.,e)); float ch=uChop*.5/(1.+l*.012*uSc); vec3 n=normalize(vec3((a-b)*ch/e*.5,1.,(a-c)*ch/e*.5));
        vec3 v=normalize(cameraPosition-vW); float fr=.04+.96*pow(1.-max(dot(n,v),0.),4.); vec3 r=reflect(-v,n); r.y=abs(r.y)+.02; r=normalize(r); vec3 sky=mix(mix(fogTint(r),uLow,.35),uTop,smoothstep(.05,.75,r.y));
        float d=6.; if(uShore>.5){ vec2 uv=(p-uMap.xy)/uMap.zw; d=vW.y-texture2D(tH,uv).r; } vec3 body=mix(uShal,uDeep,1.-exp(-max(d,0.)*.75)); vec3 k=mix(body,sky,clamp(fr,0.,1.));
        float s=max(dot(r,uSunDir),0.); k+=uSunCol*(pow(s,260.)*7.+pow(s,24.)*.22); float al=1.;
        if(uShore>.5){ float f=smoothstep(.42,.0,d+(fb(p*1.1+uFlow*uTime*1.4)-.5)*.6)*smoothstep(-.1,.02,d); k=mix(k,vec3(.95,.93,.88)*(.6+uSunCol*.4),f*.75); al=clamp(.35+(1.-exp(-d*1.7))+fr*.5+f*.4,0.,1.); }
        gl_FragColor=vec4(applyFog(k,vW),al); }` });
}

// Grass that follows the viewer. Height, cover and colour come from the ground's own maps.
export function grass(n, size, o) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = [], SEG = 3; for (let i = 0; i <= SEG; i++) { const t = i / SEG; if (i === SEG) P.push(0, 1, 0); else P.push(-1, t, 0, 1, t, 0); }
  for (let i = 0; i < SEG - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } I.push(SEG * 2 - 2, SEG * 2 - 1, SEG * 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const r = rand(o.seed ?? 21), O = new Float32Array(n * 4); for (let i = 0; i < n; i++) { O[i * 4] = r(); O[i * 4 + 1] = r(); O[i * 4 + 2] = r(); O[i * 4 + 3] = r(); } g.setAttribute('o', new THREE.InstancedBufferAttribute(O, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: { HOLE: (o.hole ?? -1).toFixed(3), TALL: (o.tall ?? 1).toFixed(3), THIN: (o.thin ?? 1).toFixed(3) }, uniforms: { ...U, tH: { value: o.map }, tC: { value: o.tint }, uMap: { value: new THREE.Vector4(...o.rect) }, uSize: { value: size }, uAt: { value: new V3() }, uPush: { value: new THREE.Vector4(0, 0, 0, 1) }, uTip: { value: col(o.tip) }, uBloom: { value: col(o.bloom) }, uAmb: { value: col(o.amb) } },
    vertexShader: `attribute vec4 o; uniform sampler2D tH,tC; uniform vec4 uMap,uPush; uniform float uSize,uTime,uWind; uniform vec3 uAt; varying vec3 vW,vC; varying float vT,vR; ${NOISE}
      void main(){ vec2 q=(fract(o.xy-uAt.xz/uSize)-.5)*uSize; vec2 w=q+uAt.xz; vec2 uv=(w-uMap.xy)/uMap.zw; vec4 h=texture2D(tH,uv); vec4 c=texture2D(tC,uv); float ql=length(q)/uSize; float fade=(1.-smoothstep(.34,.5,ql))*step(HOLE+o.w*.05,ql); float clump=vn(w*.14+7.); float cov=step(o.z*.92,h.g*smoothstep(.12,.55,clump+h.g*.35))*step(.35,h.r)*fade;
        float a=o.w*6.283; float hgt=(.34+.5*o.z+.42*clump)*cov*TALL; hgt*=mix(.14,1.,smoothstep(.9,5.2,distance(vec3(w.x,h.r+.3,w.y),cameraPosition))); float wd=.032*THIN*(.7+.6*o.w)*(1.+length(q)*.03); vec3 p=vec3(cos(a),0.,sin(a))*position.x*wd*(1.-position.y*.55); float gust=sin(uTime*1.7+w.x*.21+w.y*.13)+.6*sin(uTime*3.1+w.x*.5-w.y*.3); vec2 lean=vec2(.55,.3)*(.18+.13*gust)*uWind+vec2(cos(a*3.),sin(a*3.))*.16;
        vec2 dv=w-uPush.xy; float dl=length(dv); lean+=dv/max(dl,.05)*smoothstep(uPush.w,0.,dl)*.9*uPush.z; float t=position.y; p.xz+=lean*t*t*hgt*1.5; p.y=t*hgt*(1.-.25*dot(lean,lean)*t); vec3 W=vec3(w.x,h.r-.03,w.y)+p; vW=W; vT=t; vR=o.z; vC=c.rgb; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); if(cov<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec3 vW,vC; varying float vT,vR; uniform vec3 uTip,uBloom,uAmb,uSunCol; ${NOISE} ${FOG} void main(){ vec3 b=vC*vC; vec3 c=mix(b*.62,mix(b*1.25,uTip,.42),vT*vT); if(vR>.955&&vT>.62) c=uBloom*1.15; vec3 v=normalize(vW-cameraPosition); float back=pow(max(dot(v,uSunDir),0.),4.); c=c*(uAmb+uSunCol*(.85+.35*vT))+c*uSunCol*back*1.4*vT; gl_FragColor=vec4(applyFog(c,vW),1.); }` });
  const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.userData.m = m; return x;
}

export function shaft(h, r, hex, a = .5) { // a standing column of light
  const g = new THREE.CylinderGeometry(r * .7, r, h, 20, 1, true).translate(0, h / 2, 0);
  return Object.assign(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: col(hex) }, a: { value: a }, uTime: U.uTime, h: { value: h } }, vertexShader: 'varying vec3 vN,vV; varying float vY; uniform float h; void main(){ vY=position.y/h; vec4 v=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=v.xyz; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec3 vN,vV; varying float vY; uniform vec3 c; uniform float a,uTime; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(c*1.6,a*pow(f,2.4)*(1.-vY)*(1.-vY)*(.85+.15*sin(uTime*2.+vY*9.))); }' })), { renderOrder: 4 });
}
export { clamp };
