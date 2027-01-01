// The land itself: ground, water, the cut through the rock, and everything that is hollow below.
import { THREE, V3, col } from '../engine/math.js';
import { U, surf, FOG, PARS } from '../engine/mats.js';
import { mesh } from '../engine/kit.js';

export const DISC = 612, FLOOR = -74; // the piece of sea the island stands in
export const MAPU = { tH: { value: null }, tNrm: { value: null }, tCol: { value: null }, tMsk: { value: null }, t3: { value: null }, uS: { value: 1360 }, uLo: { value: new V3() }, uSz: { value: new V3() }, uSea: { value: 0 }, uGhost: { value: 0 }, uMarsh: { value: new V3() }, uCutN: { value: new V3(0, 0, 1) }, uOpen: { value: 0 }, uTop: { value: 1e4 } };
const COMMON = `precision highp sampler3D; uniform sampler2D tH,tNrm,tCol,tMsk; uniform sampler3D t3; uniform float uS,uSea,uGhost,uOpen,uTop; uniform vec3 uLo,uSz,uMarsh,uCutN;
float land(vec2 p){ return texture2D(tH,(p/uS+.5)*(1024./1025.)+.5/1025.).r; }
float hollow(vec3 p){ vec3 q=(p-uLo)/uSz; if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.)))) return 12.; return (texture(t3,q).r*255.-128.)/127.*12.; }`;
export const plane = new THREE.Plane(new V3(0, 0, -1), 1e5); // what the cut takes away

export function ground(W) {
  const n = 640, g = new THREE.PlaneGeometry(W.S, W.S, n, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, W.at(p.getX(i), p.getZ(i))); const ix = g.index.array, L = []; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; if (Math.hypot(p.getX(a), p.getZ(a)) < DISC + 4) L.push(ix[i], ix[i + 1], ix[i + 2]); } g.setIndex(L); g.computeVertexNormals();
  const m = mesh(g, surf(`if(length(W.xz)>${DISC}.) discard; if(W.y>uTop) discard; vec2 uv2=W.xz/uS+.5; vec3 t1=texture2D(tNrm,uv2).rgb,mk=texture2D(tMsk,uv2).rgb; vec3 nn=vec3(t1.r*2.-1.,0.,t1.g*2.-1.); nn.y=sqrt(max(.02,1.-dot(nn.xz,nn.xz))); N=normalize(nn); N0=N;
    float hw=hollow(W-vec3(0.,1.2,0.)); if(hw<-1.5) discard;
    A=texture2D(tCol,uv2).rgb; A*=A; A*=1.22; { float rk=mk.b*(1.-mk.g); float l=dot(A,vec3(.3,.6,.1)); vec4 w1=tri(W*vec3(.030,.011,.030),N0); A=mix(A,mix(vec3(l),A,.62)*vec3(.94,.95,1.0)*(.42+.95*w1.r),rk*.9); A=mix(A,vec3(.07,.10,.03)*(.7+w1.g),rk*smoothstep(.46,.66,w1.r+.35*(nn.y-.4))*smoothstep(260.,170.,W.y)*.75); A=mix(A,A*vec3(.34,.30,.28),rk*smoothstep(.72,.95,tri(W*.02,N0).a)*.7); } vec4 d1=tri(W*.055,N0),d2=tri(W*.17,N0); A*=.72+.34*d1.r+.26*d2.g; A=mix(A,A*vec3(1.25,1.22,.75),mk.r*smoothstep(.45,.75,d2.r)*.5); A*=mix(1.,.55+.6*d2.b,(1.-mk.g)*.5); A*=mix(.45,1.,t1.b);
    A*=1.-.30*mk.g; R=mix(.93,.62,mk.g); E+=mk.g*A*vec3(.03,.06,.10); h2=.35+.5*mk.b; h3=.9; H=1.-.6*mk.g;
    float wt=smoothstep(2.4,.1,W.y+d1.r)*step(uSea-1.,0.); wt=max(wt,smoothstep(.8,-.2,W.y-uMarsh.y+d1.r*.8)*step(length(W.xz-uMarsh.xz),124.)); A*=1.-.45*wt; R=mix(R,.10,wt*.9);
    if(hw<3.5) A*=mix(.35,1.,smoothstep(-1.5,3.5,hw));
    if(uGhost>.001){ float ln=W.y/20.,fw=fwidth(ln)+1e-4,l1=smoothstep(1.3,.2,abs(fract(ln-.5)-.5)/fw); float dn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); float coast=smoothstep(1.6,.3,abs(W.y)/(fwidth(W.y)+1e-3)); float l5=smoothstep(1.5,.3,abs(fract(W.y/100.-.5)-.5)/(fwidth(W.y/100.)+1e-4)); l1=max(max(l1*.42,l5*.8),coast); if(l1<dn*uGhost) discard; A=mix(A,vec3(0.),uGhost); E=mix(E,vec3(.74,.66,.50)*(.30+.45*coast+.2*l5),uGhost); }`,
    { scale: .16, bump: .75, uniforms: MAPU, pars: COMMON }));
  m.material.clippingPlanes = [plane]; m.castShadow = true; return m;
}

// rock where the island is cut, seen from the side: layers, roots, and bits of the war
const ROCK = `float g0=land(W.xz),hw=hollow(W); if(length(W.xz)>${DISC}.5||W.y>g0||hw<0.||W.y<${FLOOR}.||W.y>uTop) discard; float dp=g0-W.y; vec4 d1=tri(W*.012,N0),d2=tri(W*.05,N0),d3=tri(W*.2,N0);
  float y=W.y+34.*(d1.r-.5)+W.x*.07-W.z*.05+6.*(d2.r-.5),b=fract(y*.043),c=fract(y*.17+.3*d2.r); A=mix(vec3(.13,.095,.075),vec3(.31,.225,.145),smoothstep(.0,.5,b)*smoothstep(1.,.55,b)); A=mix(A,vec3(.33,.15,.075),smoothstep(.55,.75,fract(y*.0115+.2))*smoothstep(.98,.8,fract(y*.0115+.2))*.6); A=mix(A,vec3(.10,.115,.125),smoothstep(.10,.2,fract(y*.0115+.2))*smoothstep(.40,.3,fract(y*.0115+.2))*.7); A=mix(A,vec3(.42,.35,.27),smoothstep(.86,.97,c)*.55); A=mix(A,vec3(.085,.075,.075),smoothstep(.62,.66,b)*smoothstep(.75,.70,b)*.8);
  A=mix(A,vec3(.26,.27,.29)*(.8+.4*d2.r),smoothstep(190.,330.,W.y)*.75); float vein=smoothstep(.93,.985,d2.a)*smoothstep(.5,.7,d1.r); A=mix(A,vec3(.55,.22,.08),vein*.7); M=.6*vein; float st=smoothstep(.20,.10,d3.b)*step(.5,d2.g); A=mix(A,A*1.9,st*.6); A*=.62+.55*d3.r+.2*d2.g;
  float soil=smoothstep(7.+5.*d2.r,1.5,dp)*step(-4.,g0); A=mix(A,vec3(.055,.036,.022)*(1.+.8*d3.g),soil); A=mix(A,vec3(.10,.15,.03),smoothstep(1.7,.7,dp)*step(6.,g0)*step(g0,215.)); A=mix(A,vec3(.75,.80,.85),smoothstep(3.,1.4,dp)*smoothstep(214.,236.,g0)*step(g0,430.));
  A*=mix(.25,1.,smoothstep(0.,7.,hw)); E+=vec3(1.,.62,.28)*.16*smoothstep(1.5,.2,hw)*uOpen; A*=smoothstep(${FLOOR}.,${FLOOR + 30}.,W.y)*.6+.4; R=.95; h2=1.; h3=.9;`;
export const sides = () => { const m = mesh(new THREE.CylinderGeometry(DISC - .4, DISC - .4, 640, 220, 1, true).translate(0, FLOOR + 320, 0), surf(ROCK, { scale: .12, bump: .4, see: false, uniforms: MAPU, pars: COMMON }), false); m.material.clippingPlanes = [plane]; return m; };
export const face = () => { const m = mesh(new THREE.PlaneGeometry(2600, 700), surf(ROCK + ' N=uCutN; N0=N;', { scale: .12, bump: .4, see: false, uniforms: MAPU, pars: COMMON, side: THREE.DoubleSide }), false); m.visible = false; m.frustumCulled = false; return m; };
export const bottom = () => { const m = mesh(new THREE.CircleGeometry(DISC - .4, 120).rotateX(Math.PI / 2).translate(0, FLOOR, 0), surf('plain', { color: '#1a1310', rough: .95 }), false); m.material.clippingPlanes = [plane]; return m; };

// all water is one shader: the sea, the river, the marsh and the pools underground. kind 0 sea, 1 river, 2 marsh, 3 below ground, 4 the water column where it is cut
export function water(kind, geo, free) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: kind < 3, side: kind > 2 ? THREE.DoubleSide : THREE.FrontSide, clipping: true, uniforms: { ...U, ...MAPU, kind: { value: kind } },
    vertexShader: `attribute vec4 flow; varying vec3 vFogW,vO,vWN; varying float vShade; varying vec4 vF;\n#include <clipping_planes_pars_vertex>\nvoid main(){ vec4 w=modelMatrix*vec4(position,1.); vFogW=w.xyz; vO=position; vWN=mat3(modelMatrix)*normal; vShade=1.; vF=flow; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}`,
    fragmentShader: `varying vec3 vFogW; varying vec4 vF; uniform float kind; uniform float uFogDen0;\n${FOG}\n${PARS}\n${COMMON}\n#include <clipping_planes_pars_fragment>
    void main(){
      #include <clipping_planes_fragment>
      vec3 W=vFogW,V=normalize(cameraPosition-W); float g=land(W.xz),dp=W.y-g,r0=length(W.xz); if(r0>${DISC}.) discard; float a=1.,T=uTime; vec2 q=W.xz*.022,f1=vec2(.016,.011),f2=vec2(-.013,.017); float foam=0.;
      if(kind<.5){ if(dp<0.&&uSea<20.) discard; if(dp<0.) discard; } else if(kind<1.5){ if(dp<-.6) discard; float e=abs(vF.y); if(e>1.) discard; float endk=smoothstep(.35,1.6,W.y); if(endk<.01) discard; q=vec2(vF.x*.02,vF.y*vF.z*.02); f1=vec2(-.10-.25*vF.w,.01); f2=vec2(-.16-.3*vF.w,-.01); dp=max(dp,1.2); { float s1=texture2D(tN,vec2(vF.x*.018-T*.10*(1.+2.*vF.w),vF.y*vF.z*.05)).g,s2=texture2D(tN,vec2(vF.x*.05-T*.21*(1.+2.*vF.w),vF.y*vF.z*.09)).r; foam=smoothstep(.60,.80,s1*.6+s2*.5+.10*smoothstep(.55,1.,e)+.45*vF.w)*(.30+.9*vF.w); foam*=endk; } }
      else if(kind<2.5){ if(dp<0.||length(W.xz-uMarsh.xz)>126.) discard; q*=1.6; f1*=.3; f2*=.3; } else if(kind<3.5){ float hw=hollow(W); if(hw>.4||W.y>g) discard; dp=6.; foam=smoothstep(-2.,.2,hw)*.6; } else { if(W.y<g||W.y>uSea||hollow(W)<-90.) discard; float e=smoothstep(3.,0.,uSea-W.y); gl_FragColor=vec4(mix(vec3(.01,.10,.11),vec3(.05,.34,.33),exp(-(uSea-W.y)*.03))+e*vec3(.10,.30,.28),.80); float rm4; vec4 mo=uWorld; gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.28,.45,.58)+e*.4,mo.y); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.02,.012,.04)+e*vec3(.4,.25,.06),mo.w); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.05,.01,.0)+e*vec3(.8,.2,.03),mo.x); return; }
      vec2 n=(texture2D(tG,q*1.7+T*f1).rg-.5)+(texture2D(tG,q*3.9+T*f2).rg-.5)*.7; float k=kind<.5?.9:kind<1.5?1.1:.35; vec3 N=normalize(vec3(n.x*k,1.,n.y*k)); float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);
      vec3 deep=vec3(.006,.070,.082),shal=vec3(.085,.36,.31); if(kind>1.5&&kind<2.5){ deep=vec3(.018,.028,.012); shal=vec3(.05,.055,.02); } if(kind>.5&&kind<1.5){ deep=vec3(.008,.060,.066); shal=vec3(.030,.135,.120); } if(kind>2.5){ deep=vec3(.01,.16,.17); shal=deep; }
      float ab=exp(-dp*.085); vec3 c=mix(deep,shal,ab); a=kind<.5?mix(.96,.28,exp(-dp*.22)):kind<1.5?.93*smoothstep(.35,1.6,W.y):kind<2.5?mix(.95,.5,exp(-dp*1.4)):.50;
      if(kind<.5&&uSea<20.){ float w=sin(dp*1.25-T*1.1+6.*texture2D(tN,W.xz*.006).r)*.5+.5; foam+=smoothstep(3.6,.0,dp)*smoothstep(.45,.8,w*.6+.55*texture2D(tN,W.xz*.05+T*.01).g+.15*(1.-dp/3.6)); foam+=smoothstep(.7,.05,dp)*.7; c+=shal*.25*smoothstep(.55,.85,texture2D(tN,W.xz*.03+n*.2).a)*ab; }
      vec3 Rf=reflect(-V,N); vec3 sk=mix(fogTint(Rf),vec3(.34,.47,.52),smoothstep(0.,.7,Rf.y)); float sun=pow(max(dot(Rf,uSunDir),0.),320.)*9.+pow(max(dot(Rf,uSunDir),0.),28.)*.35; c=c*(.55+.9*max(uSunDir.y,0.))*1.5; c=mix(c,sk*.8,fr)+uSunCol*sun*(kind>2.5?0.:1.); float fm=foam*(.55+.6*texture2D(tN,q*4.+T*f1*2.).g); c=mix(c,vec3(.86,.90,.86)*(kind>2.5?.25:.9),clamp(fm,0.,.95)); a=max(a,clamp(fm,0.,1.)); a=mix(a,1.,fr*.7);
      if(kind>2.5) c+=vec3(.02,.30,.30)*.6;
      // the four worlds
      vec4 mo=uWorld; vec2 rx=mat2(.8,-.6,.6,.8)*W.xz; vec4 cr=max(texture2D(tN,W.xz*.0071),texture2D(tN,rx*.0047+.3)*.97),c2=mix(texture2D(tN,rx*.023),texture2D(tN,W.xz*.0031),.55);
      if(mo.x>.003){ float v=smoothstep(.60,.92,cr.a+.12*c2.g),v2=smoothstep(.72,.95,c2.a); vec3 b=vec3(.020,.010,.008)*(.5+c2.r)+vec3(3.4,.72,.07)*(v*v+.35*v2*v2)*(.7+.3*sin(T*1.7+W.x*.05)); if(kind>.5&&kind<1.5) b=mix(vec3(.9,.16,.02),vec3(4.,1.5,.25),smoothstep(.4,.8,texture2D(tN,q*2.+T*f1*.5).r+.3*(1.-abs(vF.y)))); c=mix(c,b,mo.x); a=mix(a,1.,mo.x); }
      if(mo.y>.003){ float ck=smoothstep(.80,.97,cr.a),s2=smoothstep(.40,.62,c2.r); vec3 b=mix(vec3(.20,.42,.55),vec3(.80,.90,.97),s2*.42); b=mix(b,vec3(.88,.95,1.),ck*.9); b+=uSunCol*sun*.5; c=mix(c,mix(b,sk,fr*.4),mo.y); a=mix(a,.97,mo.y); }
      if(mo.z>.003){ float cw=min(texture2D(tN,q*.8+T*.012).a,texture2D(tN,q*.7-T*.010+.3).a); c=mix(c,vec3(.03,.30,.31)+vec3(.2,.9,.8)*smoothstep(.35,.8,cw)*.35+sk*fr*.6+uSunCol*sun,mo.z); a=mix(a,uSea>20.&&kind<.5?.34+.3*fr:.5,mo.z); }
      if(mo.w>.003){ float v=smoothstep(.74,.95,cr.a); c=mix(c,vec3(.016,.010,.034)+vec3(.16,.10,.26)*fr+vec3(1.9,1.,.2)*v*v*(.5+.5*sin(T*1.4-r0*.03)),mo.w); a=mix(a,.86,mo.w); }
      if(uGhost>.01&&kind<2.5){ a*=1.-uGhost*(kind<.5?.94:.55); }
      if(kind>.5&&kind<1.5) a*=smoothstep(.35,1.6,W.y); gl_FragColor=vec4(applyFog(c,W),a); }` });
  m.clippingPlanes = kind === 3 || free ? [] : [plane]; const x = new THREE.Mesh(geo, m); x.renderOrder = kind === 3 ? 1 : kind === 4 ? 2 : 3; x.frustumCulled = false; return x;
}
const noFlow = g => { g.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; };
export const seaGeo = () => noFlow(new THREE.CircleGeometry(DISC, 128).rotateX(-Math.PI / 2));
export const disc = (r, x, y, z, rz = r) => noFlow(new THREE.PlaneGeometry(r * 2, rz * 2).rotateX(-Math.PI / 2).translate(x, y, z));
export const wall = () => noFlow(new THREE.CylinderGeometry(DISC - .2, DISC - .2, 420, 200, 1, true).translate(0, 130, 0));
export const slab = () => noFlow(new THREE.PlaneGeometry(2600, 700));
export function ribbon(list, wide = 1, lift = 0) { // [x, y, z, half width, steepness]: water that runs along a line
  const P = [], F = [], I = [], n = list.length / 5, K = 6; let s = 0; for (let i = 0; i < n; i++) { const g = j => { const k = Math.min(n - 1, Math.max(0, j)) * 5; return [list[k], list[k + 1], list[k + 2], list[k + 3]]; }, a = g(i - 1), b = g(i + 1), c = g(i), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, fall = Math.min(1, Math.max(0, (a[1] - b[1]) / l - .16) * 1.5); if (i) s += Math.hypot(c[0] - a[0], c[2] - a[2]); for (let k = 0; k <= K; k++) { const u = (k / K * 2 - 1), w = c[3] * wide; P.push(c[0] - dz / l * u * w, c[1] + lift, c[2] + dx / l * u * w); F.push(s, u, w, fall); if (i && k) { const q = i * (K + 1) + k; I.push(q - K - 2, q - K - 1, q - 1, q - K - 1, q, q - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export function caves(W) { // the walls carry their own lamplight
  const m = new THREE.ShaderMaterial({ clipping: true, uniforms: { ...U, ...MAPU }, vertexShader: `attribute vec3 lit,color; varying vec3 vFogW,vO,vWN,vC,vL; varying float vShade;\n#include <clipping_planes_pars_vertex>\nvoid main(){ vec4 w=vec4(position,1.); vFogW=w.xyz; vO=position; vWN=normal; vC=color; vL=lit; vShade=1.; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}`,
    fragmentShader: `varying vec3 vFogW,vC,vL; \n${FOG}\n${PARS}\n${COMMON}\n#include <clipping_planes_pars_fragment>
    void main(){
      #include <clipping_planes_fragment>
      vec3 W=vFogW; if(W.y>land(W.xz)+.4) discard; vec3 N=normalize(vWN); vec4 a=tri(W*.05,N),b=tri(W*.19,N); vec3 g=slope(W*.05,N)*1.6+slope(W*.19,N)*1.2; g-=N*dot(g,N); vec3 n2=normalize(N-g*1.5); float k=clamp(1.+dot(n2-N,normalize(vec3(.3,1.,.2)))*1.4,.3,1.8);
      vec3 A=vC*(.6+.7*a.r)*(.7+.6*b.g); vec3 L=vL; vec4 mo=uWorld; A=mix(A,vec3(.55,.70,.82),mo.y*.7); A=mix(A,vec3(.05,.03,.025),mo.x*.7); vec3 c=A*L*k*2.3+A*vec3(.05,.055,.065); float cr=smoothstep(.72,.94,tri(W*.02,N).a); c+=mo.x*vec3(2.6,.5,.06)*cr*cr+mo.w*vec3(1.4,.8,.18)*cr*cr*(.4+.6*sin(uTime*1.5+W.y*.05+W.x*.02)); c=mix(c,c*vec3(.5,1.1,1.05)+vec3(0.,.03,.035),mo.z);
      float fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),3.); c+=L*fz*.12; gl_FragColor=vec4(c,1.); }` });
  const x = new THREE.Mesh(W.geo('caves'), m); x.frustumCulled = false; return x;
}
