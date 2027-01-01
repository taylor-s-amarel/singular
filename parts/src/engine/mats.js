// Surfaces. Every solid thing is drawn by surf(); a kind is a few lines that set colour, roughness, metal, bumps and glow.
import { THREE, V3, col, clamp, lerp } from './math.js';
import { MU, MOODFN, ERA, SURFACE, DEADLOOK, oldLook } from './moods.js';

export const U = { // shared by every surface
  uTime: { value: 0 }, uSunDir: { value: new V3(-.7, .55, -.45).normalize() }, uSunCol: { value: col('#ffd9a0') }, uFogCol: { value: col('#8fa3a0') }, uFogSun: { value: col('#ffd79c') }, uFogDen: { value: .0034 }, uFogFall: { value: .012 },
  uWind: { value: 1 }, uRes: { value: 360 }, uFocus: { value: new V3() }, uSee: { value: 1 }, uGlow: { value: 1 }, uPulse: { value: 0 }, tN: { value: null }, tG: { value: null }, uYou: { value: col('#ff4b2b') }, ...MU,
};

// ---- one small tiling texture carries all the grain: r soft clouds, g fine grain, b pebbles, a cracks
const S = 256; export function grain() {
  if (U.tN.value) return U.tN.value; const d = new Uint8Array(S * S * 4), h = (x, y, s) => { let q = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 951274213) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, n, s) => { const X = x * n / S, Y = y * n / S, i = X | 0, j = Y | 0, a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), i1 = (i + 1) % n, j1 = (j + 1) % n; return lerp(lerp(h(i, j, s), h(i1, j, s), u), lerp(h(i, j1, s), h(i1, j1, s), u), v); };
  const W = 14, pt = Array.from({ length: W * W }, (_, i) => [h(i, 1, 7), h(i, 2, 7), h(i, 3, 7)]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let a = 0, b = 0, c = 0, w = .5; for (let o = 0, n = 4; o < 5; o++, n *= 2, w *= .5) { a += w * vn(x, y, n, o); c += w * (1 - Math.abs(vn(x, y, n + 1 + (n & 0), o + 20) * 2 - 1)); } w = .5; for (let o = 0, n = 32; o < 3; o++, n *= 2, w *= .5) b += w * vn(x, y, n, o + 40);
    const X = x * W / S, Y = y * W / S, i = X | 0, j = Y | 0; let m = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const k = pt[((j + q + W) % W) * W + (i + p + W) % W], e = Math.hypot(i + p + k[0] - X, j + q + k[1] - Y) / (.55 + .45 * k[2]); if (e < m) m = e; }
    const o = (y * S + x) * 4; d[o] = clamp(a) * 255; d[o + 1] = clamp(b * 1.14) * 255; d[o + 2] = clamp(m) * 255; d[o + 3] = clamp((c - .5) * 2) * 255;
  }
  const e = new Uint8Array(S * S * 4), H = (x, y) => { const o = (((y + S) % S) * S + (x + S) % S) * 4; return d[o] * .42 + d[o + 1] * .3 + Math.min(150, 255 - d[o + 2]) * .5; }; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; e[o] = clamp(128 + (H(x + 1, y) - H(x - 1, y)) * 2.1, 0, 255); e[o + 1] = clamp(128 + (H(x, y + 1) - H(x, y - 1)) * 2.1, 0, 255); e[o + 3] = 255; }
  const mk = d => { const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }; U.tG.value = mk(e); return U.tN.value = mk(d);
}

export const FOG = `
uniform vec3 uFogCol,uFogSun,uSunDir; uniform float uFogDen,uFogFall;
vec3 fogTint(vec3 d){ float s=max(dot(d,uSunDir),0.); return mix(uFogCol*(.72+.5*clamp(d.y+.25,0.,1.)),uFogSun,clamp(pow(s,2.5)*.62+pow(s,16.)*.5,0.,1.)); }
vec3 applyFog(vec3 c,vec3 w){ vec3 d=w-cameraPosition; float l=length(d); float a=1.-exp(-pow(l*uFogDen,1.35)*exp(-max(w.y,0.)*uFogFall)); return mix(c,fogTint(d/max(l,.001)),clamp(a,0.,1.)); }`;
const SC = THREE.ShaderChunk; SC.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif'; SC.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vFogW);\n#endif'; SC.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vFogW;\n${FOG}\n#endif`;
SC.fog_vertex = '#ifdef USE_FOG\n vec4 fw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n fw=instanceMatrix*fw;\n#endif\n vFogW=(modelMatrix*fw).xyz;\n#endif';

export const PARS = `uniform sampler2D tN,tG; uniform float uTime,uGlow,uPulse,uSee; uniform vec3 uFocus,uYou,uSunCol; varying vec3 vO,vWN; varying float vShade;
vec4 tri(vec3 p,vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(tN,p.zy)*w.x+texture2D(tN,p.xz)*w.y+texture2D(tN,p.xy)*w.z; }
float h11(float p){ return fract(sin(p*127.1)*43758.5453); } float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 slope(vec3 p,vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; vec2 a=texture2D(tG,p.zy).rg-.5,b=texture2D(tG,p.xz).rg-.5,c=texture2D(tG,p.xy).rg-.5; return vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z; }${MOODFN}`;

// moss gathers where rain sits and the shape is sheltered
const MOSS = 'float up=smoothstep(.15,.75,N.y+(g2.r-.5)*1.1); float ms=up*smoothstep(.42,.58,g1.r*.7+g2.g*.35+MOSSY); A=mix(A,mix(vec3(.05,.09,.012),vec3(.20,.27,.03),g3.g)*(.6+.8*g2.b),ms); R=mix(R,1.,ms); M*=1.-ms; h3=mix(h3,1.7,ms); h2=mix(h2,1.4,ms);';
const WET = 'float wt=smoothstep(1.5,.05,vFogW.y+(g1.r-.5)*1.6)*WETTY; A*=1.-.52*wt; R=mix(R,.07,wt*.92); H*=1.-.8*wt;';

export const KINDS = { // A colour, R roughness, M metal, E glow, H height for bumps, N world normal, W world position, O own position, S shade
  soil: 'A*=.55+.75*g1.r+.35*(g3.g-.5); float pb=smoothstep(.42,.18,g2.b); A=mix(A,A*1.5+vec3(.05,.035,.02),pb*.5); R=.96-.12*pb; h2=1.5; h3=.9;' + MOSS.replace('MOSSY', '(-.02)').replaceAll('ms=up*', 'ms=vShade*up*') + WET.replace('WETTY', '1.'),
  shell: 'float ao=S; float gr=smoothstep(.95,.25,ao+(g1.r-.5)*.5); float ck=smoothstep(.93,.99,g1.a); A=mix(A,A*vec3(.42,.33,.24),gr*.85); A*=.86+.22*g2.r; A=mix(A,A*.25,ck*.75); float st=smoothstep(.55,.9,tri(vec3(O.x*.08,O.y*.012,O.z*.08),N0).r+.12); A=mix(A,A*vec3(.62,.55,.45),st*.5); R=.3+.42*gr+.14*g3.g; h2=.24+.5*gr; h3=.1+.4*gr; A*=mix(.35,1.,ao);' + MOSS.replace('MOSSY', '.02+.3*(1.-ao)') + WET.replace('WETTY', '.8'),
  hair: 'float sb=S; A*=.75+.5*g2.r; R=.24+.16*g3.g; h2=.22; h3=.12; float fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),3.5); E+=vec3(.05,.07,.10)*fz*.6;',
  strand: 'float s1=h11(floor(S*26.)),s2=h11(floor(S*61.)+7.),f1=fract(S*26.)-.5; float fd=clamp(1.-fwidth(S*26.)*.7,0.,1.); A*=mix(1.,(.35+.9*s1)*(.6+.6*s2)*(1.-.9*f1*f1*2.),fd); N=normalize(N+normalize(cross(dFdx(W),dFdy(W)))*0.); R=.40+.22*s2; h2=.05; h3=.03; vec3 Vh=normalize(cameraPosition-W),Hh=normalize(Vh+uSunDir),Th=normalize(vTan); float th=dot(Th,Hh),sn=sqrt(max(0.,1.-th*th)),th2=dot(Th,normalize(Hh+Th*.18)),sn2=sqrt(max(0.,1.-th2*th2)); float lit=smoothstep(-.3,.6,dot(N,uSunDir)); E+=uSunCol*lit*(vec3(.16,.155,.17)*pow(sn,140.)+(A*2.2+vec3(.02))*pow(sn2,34.)*(.5+.8*s1))*.55;',
  ceramic: 'float gr=smoothstep(.62,.36,g2.r); A=mix(A,A*vec3(.6,.52,.44),gr*.35); A*=.92+.16*g1.r; R=.24+.2*gr+.1*g3.g; h2=.1; h3=.06;',
  metal: 'A*=.72+.5*g1.r; float rs=smoothstep(.52,.7,g2.r+.25*(g1.r-.5)); A=mix(A,vec3(.22,.085,.03)*(.6+g3.g),rs*RUST); R=mix(.26+.2*g3.g,.9,rs*RUST); M=mix(1.,.15,rs*RUST); h2=.2+rs*RUST; h3=.12+.8*rs*RUST;' + MOSS.replace('MOSSY', '-.06') + WET.replace('WETTY', '.6'),
  plastic: 'A*=.8+.35*g1.r; R=.38+.35*g2.r; h2=.12; h3=.22; A=mix(A,A*1.4+vec3(.06,.05,.035),smoothstep(.2,.9,N.y)*g1.r*.5);' + MOSS.replace('MOSSY', '-.08') + WET.replace('WETTY', '.8'),
  chitin: 'A*=.72+.5*g2.r; R=.2+.22*g3.g; h2=.3; h3=.2; float fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),3.); A=mix(A,A*vec3(1.25,.95,1.5)+vec3(.02,.03,.08),fz*IRID); E+=A*fz*.35;',
  leaf: 'A*=.7+.6*g2.r; R=.62; h2=.3; h3=.2; float bl=max(dot(normalize(W-cameraPosition),uSunDir),0.); E+=A*uSunCol*(.12+.95*pow(bl,3.))*LEAFY;',
  wood: 'float gn=texture2D(tN,vec2(O.y*.05,atan(O.z,O.x)*.6)).r; A*=.5+.9*gn; R=.92; h2=1.8; h3=1.;' + MOSS.replace('MOSSY', '.05'),
  cap: 'float br=.6+.4*sin(uTime*.7+W.x*.13+W.z*.1); float gl=smoothstep(.16,-.02,O.y)*step(length(O.xz),1.3); float dt=smoothstep(.32,.18,g3.b)*step(.12,O.y); vec3 K=A; A=mix(A*vec3(.35,.3,.42)*(.5+.8*g2.r),A*.8,gl); A=mix(A,K*1.3,dt*.7); R=.34; h2=.3; h3=.25; float bl=max(dot(normalize(W-cameraPosition),uSunDir),0.); E+=K*GLOWY*uGlow*br*(gl*1.5+dt*.9+.05)+K*uSunCol*.22*pow(bl,2.)*GLOWY;',
  // ---- what people are made of and what they wear. ON: which way the cloth itself faces
  skin: 'float po=smoothstep(.5,.15,g3.b); A*=.92+.16*g2.r; A=mix(A,A*vec3(1.08,.88,.84),smoothstep(.45,.72,g1.r)*.35); R=.44+.14*g2.g+.05*po; h2=.03; h3=.07; vec3 Vw=normalize(cameraPosition-W); float nl=dot(N,uSunDir); E+=A*uSunCol*vec3(.17,.035,.018)*smoothstep(-.45,.05,nl)*smoothstep(.55,.0,nl); E+=A*vec3(.10,.07,.06)*pow(1.-max(dot(N,Vw),0.),4.);',
  synth: 'A*=.95+.10*g2.r; A=mix(A,A*vec3(1.05,.93,.90),smoothstep(.5,.75,g1.r)*.3); R=.30+.08*g2.g; h2=.02; h3=.03; vec3 Vw=normalize(cameraPosition-W); float nl=dot(N,uSunDir); E+=A*uSunCol*vec3(.12,.05,.035)*smoothstep(-.45,.05,nl)*smoothstep(.55,.0,nl); E+=A*vec3(.13,.12,.12)*pow(1.-max(dot(N,Vw),0.),3.5);',
  latex: 'A*=.9+.2*g1.r; R=.11+.06*g2.r; h2=.07; h3=.015; float fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),2.6); E+=(A*.6+vec3(.02,.022,.026))*fz*.55;',
  weave: 'vec3 ON=abs(normalize(cross(dFdx(O),dFdy(O)))); vec2 hp=(ON.y>.8?O.xz:ON.x>ON.z?O.zy:O.xy)*9.; float fw=length(fwidth(hp)); hp.x+=.5*mod(floor(hp.y),2.); vec2 hf=abs(fract(hp)-.5); float hx=smoothstep(.34,.46,max(hf.x,hf.y))*clamp(1.3-fw*1.4,0.,1.); A*=.85+.3*g2.r; A*=1.-.5*hx; R=.42+.25*hx; M=.25; h2=.06; h3=.05;',
  cloth: 'vec3 ON=abs(normalize(cross(dFdx(O),dFdy(O)))); vec2 hp=(ON.x>ON.z?O.zy:O.xy)*16.; float fw=length(fwidth(hp)),wv=sin(hp.x*6.283)*sin(hp.y*6.283)*clamp(1.2-fw*2.,0.,1.); A*=.82+.28*g1.r+.12*wv; A=mix(A,A*vec3(.55,.48,.40),smoothstep(.50,.72,g2.r+.2*(g1.r-.5))*DIRT); R=.88; h2=.25; h3=.3; E+=A*pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),3.)*.12;',
  silk: 'A*=.92+.12*g1.r; R=.46+.08*g2.r; h2=.03; h3=.02; float fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),1.7); E+=A*uSunCol*fz*.13; float bl=max(dot(normalize(W-cameraPosition),uSunDir),0.); E+=A*uSunCol*.25*pow(bl,3.);',
  lace: 'vec3 ON=abs(normalize(cross(dFdx(O),dFdy(O)))); vec2 lp=(ON.x>ON.z?O.zy:O.xy)*2.6; vec2 lc=lp-floor(lp)-.5; float la=atan(lc.y,lc.x),lr=length(lc),fl=abs(lr-.27-.10*cos(la*5.)),nt=min(abs(fract((lp.x+lp.y)*3.)-.5),abs(fract((lp.x-lp.y)*3.)-.5)); if(min(fl*2.,nt)>.13&&lr>.09) discard; A*=.9+.2*g2.r; R=.7; h2=.1; h3=.1;',
  dirt: 'A*=.55+.65*g1.r+.3*(g3.g-.5); float pb=smoothstep(.42,.18,g2.b); A=mix(A,A*1.5+vec3(.04,.03,.02),pb*.5); R=.96-.1*pb; h2=1.5; h3=.9; float pw=smoothstep(.60,.70,g1.g*.5+g1.r*.5+(.5-N.y)*.0)*WETK; A*=1.-.55*pw; R=mix(R,.06,pw); H*=1.-.85*pw;',
  stone: 'A*=.86+.22*g1.r+.06*g2.r; float vn=smoothstep(.78,.98,g1.a)*.5+smoothstep(.85,1.,g2.a)*.35; A=mix(A,A*vec3(.62,.58,.55),vn*.5); R=.22+.14*g2.g+.2*vn; h2=.05; h3=.04;',
  hide: 'float wr=smoothstep(.35,.95,g2.a),wq=smoothstep(.5,1.,g3.a); A*=.62+.55*g1.r+.25*g2.r; A=mix(A,A*vec3(.45,.40,.36),wr*.7+wq*.25); A=mix(A,vec3(.34,.25,.16)*(.7+.5*g3.g),smoothstep(.45,.75,g1.r+.25*N.y)*DIRT); R=.84+.12*g2.g; h2=1.5; h3=1.2; E+=A*pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),3.)*.10;',
  feather: 'float bb=sin(O.y*19.-abs(O.x)*30.); float fw=fwidth(O.y*19.); A*=.97+.05*bb*clamp(1.-fw*.35,0.,1.); R=.60; h2=.03; h3=.05; float bl=max(dot(normalize(W-cameraPosition),uSunDir),0.); E+=A*uSunCol*(.03+.42*pow(bl,2.2));',
  // ---- living chips: gold that grew along the body, and the amber over the old chip. vcol = its colour, vk = how awake it is, grow = how far it has come
  vein: 'if(S>grow) discard; A*=.75+.5*g2.r; R=.32+.12*g3.g; M=.72; float pl=fract(S*.34-uTime*.62); float bt=exp(-pl*8.)+.35*exp(-abs(pl-.42)*18.); float tp=smoothstep(grow-.5,grow,S)*step(grow,90.); E+=vcol*vk*(.13+1.55*bt+3.*tp); float sk=smoothstep(.20,.07,vcol.g/max(vcol.r,.01))*step(.3,vcol.r); A=mix(A,vec3(.22,.010,.008),sk); E+=sk*vec3(1.5,.035,.02)*(.35+.9*step(.45,fract(S*1.7-uTime*2.3)))*min(1.,vk); h2=.04; h3=.04;',
  amber: 'A*=.85+.3*g1.r; R=.05; float fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),2.); E+=vcol*vk*(.16+.45*fz)+A*uSunCol*.10; h2=.02; h3=.02;',
  // ---- a coat of fur, combed from nose to tail, lit at the edge. And the skin of something that lives half in the water
  fur: 'float f1=tri(vec3(O.x*.55,O.y*.55,O.z*.10)*FURK,N0).g,f2=tri(vec3(O.x*1.3,O.y*1.3,O.z*.22)*FURK,N0).r; A*=.50+.62*f1+.45*f2; R=.95; h2=.9; h3=1.1; float fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),2.2); E+=A*(.10+.16*f1)*fz+A*uSunCol*.05*fz;',
  wet: 'float bp=smoothstep(.55,.25,g3.b); A*=.80+.35*g2.r; A=mix(A,A*1.35+vec3(.01,.02,.0),bp*.35); R=.13+.14*g2.g; h2=.35; h3=.55; float fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),3.); E+=A*fz*.30+A*uSunCol*.04;',
  plain: 'R=ROUGH; M=METAL;',
};

export function surf(kind, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, vertexColors: !!o.vc, side: o.side ?? THREE.FrontSide, roughness: 1, metalness: 0, transparent: !!o.transparent, opacity: o.opacity ?? 1, flatShading: !!o.flat, envMapIntensity: o.env ?? 1 });
  const D = { RUST: o.rust ?? .5, IRID: o.irid ?? .6, LEAFY: o.leaf ?? 1, GLOWY: o.glow ?? 1, ROUGH: o.rough ?? .6, METAL: o.metal ?? 0, DIRT: o.dirt ?? 0, WETK: o.wetk ?? 0, FURK: o.furk ?? 1 }; let body = KINDS[kind] ?? kind; for (const k in D) body = body.replaceAll(k, D[k].toFixed(3));
  const sc = (o.scale ?? 1), shade = o.shade ? 1 : 0, sway = o.disp ? o.disp : o.sway ? `{ vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
       q=instanceMatrix*q;
      #endif
      q=modelMatrix*q; float k=${o.sway.toFixed(4)}*uWind*pow(max(q.y,0.),1.5); vec2 g=vec2(sin(uTime*.9+q.x*.05+q.z*.04)+.5*sin(uTime*2.1+q.x*.13),cos(uTime*.7+q.z*.05))*k; transformed.x+=g.x; transformed.z+=g.y; }` : '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms); if (o.disp) { s.uniforms.uL = m.userData.uL; s.uniforms.uIn = m.userData.uIn; } if (o.shd) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=SHD;'));
    s.vertexShader = `varying vec3 vO,vWN; varying float vShade; uniform float uTime,uWind; ${shade ? 'attribute float shade;' : ''} ${kind === 'strand' ? 'attribute vec3 along; varying vec3 vTan;' : ''} ${o.vpars ?? ''}\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + sway).replace('#include <fog_vertex>', `#include <fog_vertex>
      vO=${o.disp ? 'transformed' : 'position'}; vShade=${shade ? 'shade' : '1.'}; { vec3 n=objectNormal;
      #ifdef USE_INSTANCING
       { mat3 im=mat3(instanceMatrix); n=im*(n/max(vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])),vec3(1e-9))); } // squeezed shapes stay round
      #endif
      vWN=mat3(modelMatrix)*n; } ${kind === 'strand' ? 'vTan=mat3(modelMatrix)*along;' : ''} ${o.vert ?? ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (kind === 'strand' ? 'varying vec3 vTan;\n' : '') + (o.pars ?? '')).replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + PARS)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${o.see === false ? '' : `{ vec3 ca=uFocus-cameraPosition,cw=vFogW-cameraPosition; float cl=max(dot(ca,ca),.01),ct=dot(cw,ca)/cl,cd=length(cw-ca*ct); float op=max((1.-smoothstep(.5,1.9,cd))*step(0.,ct)*step(ct,.82),1.-smoothstep(.5,1.7,length(cw)))*uSee; if(op>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*.98+.02) discard; }`}
        vec3 N0=normalize(vWN),N=gl_FrontFacing?N0:-N0,W=vFogW,O=vO; float S=vShade; vec3 Q=${o.own ? 'O' : 'W'}*${sc.toFixed(3)},A=diffuseColor.rgb,E=vec3(0.); float R=.8,M=0.,H=1.,h2=1.,h3=1.;
        vec4 g1=tri(Q*.021,N0),g2=tri(Q*.093,N0),g3=tri(Q*.41,N0); float rim; vec4 mo=moods(W,g2.r-.5,rim); ${ERA[o.era] ?? ''}
        ${body}\n ${o.after ?? ''}\n ${o.see === false && kind !== 'soil' ? '' : DEADLOOK}\n ${o.raw ? '' : SURFACE.replace('OLDK', oldLook(o.era === 'then' || o.old)[0]).replace('OLDE', oldLook(o.era === 'then' || o.old)[1])}\n diffuseColor.rgb=A;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(R,.045,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=M;')
      .replace('#include <normal_fragment_maps>', `{ vec3 gs=(slope(Q*.093,N0)*h2*1.5+slope(Q*.41,N0)*h3)*H*${((o.bump ?? .5) * 2.6).toFixed(3)}*${o.own ? 'BM' : '1.'}; gs-=N*dot(gs,N); normal=normalize((viewMatrix*vec4(normalize(N-gs),0.)).xyz); }`.replace('BM', '1.')).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=E;');
  };
  m.userData.kind = kind; m.userData.u = o.uniforms; m.userData.o = { ...o, uniforms: undefined, after: undefined, pars: undefined, vpars: undefined, vert: undefined, tag: o.tag }; m.customProgramCacheKey = () => [kind, body, o.shd, o.raw, o.after, o.pars, o.see, o.own, sc, shade, sway, o.bump, o.era, o.old].join('|'); return m;
}

export const glow = (hex, k = 3, fog = false) => new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(k), fog });
let dot; export function softDot() { if (dot) return dot; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.16, 'rgba(255,255,255,.5)'); r.addColorStop(.42, 'rgba(255,255,255,.13)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return dot = new THREE.CanvasTexture(c); }
export function halo(hex, size = 1, k = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: col(hex).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); return s; }
