// Taken from the playable and changed for the map: 17 dead zones instead of 4, and every pattern drawn at island size.
// One light, four worlds. Every surface runs the small block of shader below, and everything that moves asks at(p) and rate(p):
// which mood of the island is this spot in, and how fast is time here?
import { THREE, V3, clamp, lerp, smooth, damp } from './math.js';

export const FIRE = 0, ICE = 1, WATER = 2, EARTH = 3, N = 4; // N = how many spots can linger at once
export const ND = 17; export const TINT = ['#ff8a3c', '#9fdcff', '#3ff0d2', '#ffc45a'], NAME = ['Fire', 'Ice', 'Water', 'Earth'];
const V4 = THREE.Vector4, V2 = THREE.Vector2, many = f => Array.from({ length: N }, f);
export const MU = { uLp: { value: new V4() }, uLd: { value: new V4(0, 0, 1, .95) }, uLk: { value: new V4(0, 40, 0, 0) }, uPat: { value: many(() => new V4()) }, uPk: { value: many(() => new V2()) }, uWorld: { value: new V4(0, 0, 0, 0) }, uDead: { value: Array.from({ length: ND }, () => new V4()) }, tL: { value: null } }; // uDead: dead zones, as x, z, how far it reaches, and how far the life has come back

export const MOODFN = `
uniform vec4 uLp,uLd,uLk,uPat[${N}],uWorld,uDead[${ND}]; uniform vec2 uPk[${N}];
vec3 dead(vec3 w,float n){ vec3 o=vec3(0.); for(int i=0;i<${ND};i++){ vec4 q=uDead[i]; if(q.z>.5){ float d=distance(w.xz,q.xy)+n*13.; o.x=max(o.x,smoothstep(q.z*1.12,q.z*.86,d)*(q.w>.01?smoothstep(q.w-1.5,q.w+1.5,d):1.)); o.y=max(o.y,q.w>.01?exp(-abs(d-q.w)*.8)*smoothstep(q.z+6.,q.z-2.,d):0.); o.z=max(o.z,1.-d/q.z); } } return o; }
vec4 pickM(float k,float s){ return s*vec4(step(k,.5),step(.5,k)*step(k,1.5),step(1.5,k)*step(k,2.5),step(2.5,k)); }
vec4 moods(vec3 w,float n,out float rim){ vec4 m=uWorld; rim=0.; // fire, ice, water, earth. n makes the edge ragged
  for(int i=0;i<${N};i++){ float s=uPk[i].y; if(s>.001){ float a=s*smoothstep(0.,.14*uPat[i].w+20.,uPat[i].w-distance(w,uPat[i].xyz)+n*40.); rim=max(rim,4.*a*(1.-a)); m=m*(1.-a)+pickM(uPk[i].x,a); } }
  if(uLp.w>.001){ vec3 d=w-uLp.xyz; float l=length(d),e=(dot(d/max(l,.01),uLd.xyz)-uLd.w)/(1.-uLd.w)+n*.22,a=uLp.w*smoothstep(0.,.13,e)*smoothstep(uLk.y+5.,uLk.y,l); rim=max(rim,4.*a*(1.-a)); m=m*(1.-a)+pickM(uLk.x,a); }
  return m; }`;

export const ERA = { now: 'if(mo.w>.5) discard;', then: 'if(mo.w<=.5) discard;' }; // things that are only here now, and things that were only here once
export const DEADLOOK = `{ vec3 dz=dead(W,g2.r-.5); float f=dz.x*(1.-mo.w); if(f>.003){ float l=dot(A,vec3(.3,.55,.15)); vec3 ash=vec3(.115,.112,.115)*(.45+1.1*g1.r)+l*vec3(.46,.45,.44); A=mix(A,ash,f*.94); R=mix(R,.95,f); M*=1.-f*.5; E*=1.-f*.7; float v=smoothstep(.80,.96,tri(W*.0085,N0).a+.08*g3.g)*max(dz.z,0.); E+=f*vec3(3.6,.20,.09)*v*v*(.55+.45*sin(uTime*1.57+W.x*.3+W.z*.2)); } E+=dz.y*vec3(.55,1.1,.25)*.75*(.4+g3.g); }`; // gray, dry, and red where the poison runs
export const SURFACE = `{ float fs=dot(mo,vec4(1.)); if(fs>.004){ vec3 A0=A,ld=uLp.xyz-W; float lit=uLp.w*(.25+.75*max(dot(N,normalize(ld+vec3(0.,.01,0.))),0.))/(1.+dot(ld,ld)*.0011); vec4 cr=tri(W*.0085,N0);
  if(mo.x>.004){ float f=mo.x,c3=tri(W*.031,N0).a,v=max(smoothstep(.66,.92,cr.a+.1*g3.g),.55*smoothstep(.74,.97,c3+.06*g3.g)),fl=.7+.3*sin(uTime*2.+W.x*.05+W.z*.06); A=mix(A,vec3(dot(A,vec3(.4)))*vec3(.42,.30,.26)+vec3(.010,.005,.003),f*.86); R=mix(R,.95,f*.7); M*=1.-f*.6; E+=f*(vec3(3.2,.74,.08)*v*v*fl+vec3(.085,.014,.002)*(.15+.85*g1.r)*fl+A0*vec3(1.5,.5,.14)*lit*1.3); H=mix(H,1.5,f); }
  if(mo.y>.004){ float f=mo.y,sn=smoothstep(.42,.98,N.y+(g2.r-.5)*.8),fr=smoothstep(.72,.90,cr.a),fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),3.); A=mix(A,mix(A*.55+vec3(.035,.10,.17),vec3(.66,.77,.88),max(sn,fr*.5)),f*.94); R=mix(R,mix(.10,.55,sn),f); M*=1.-f; E+=f*(vec3(.05,.13,.22)*(.25+fz*1.2)+vec3(.9,1.1,1.3)*smoothstep(.80,.86,g3.g)*.35+A*vec3(.6,.9,1.25)*lit*.8); H=mix(H,.55,f); }
  if(mo.z>.004){ float f=mo.z; vec2 q=W.xz+W.y*vec2(.4,-.3); float ca=min(texture2D(tN,q*.0105+uTime*vec2(.010,.007)).a,texture2D(tN,q*.0093-uTime*vec2(.008,.011)+.37).a); ca=smoothstep(.34,.86,ca); A=mix(A,A*vec3(.30,.86,.90)+vec3(0.,.012,.014),f*.9); R=mix(R,.16,f*.7); E+=f*(vec3(.14,1.05,.92)*ca*(.35+.65*max(N.y,0.))*.75+vec3(.0,.05,.06)+A0*vec3(.25,1.1,1.)*lit); }
  if(mo.w>.004){ float f=mo.w,v=max(smoothstep(.70,.93,cr.a),.5*smoothstep(.76,.97,tri(W*.031,N0).a)),pu=.45+.55*sin(uTime*2.4-length(ld)*.55),fz=pow(1.-max(dot(N,normalize(cameraPosition-W)),0.),2.4); A=mix(A,OLDK,f*.9); R=mix(R,.6,f*.5); E+=f*(OLDE); }
  } E+=rim*(pickM(uLk.x,1.).x*vec3(2.2,.7,.15)+mo.x*vec3(1.2,.4,.1)+mo.y*vec3(.5,.9,1.3)+mo.z*vec3(.2,1.1,1.)+mo.w*vec3(1.5,1.,.35))*.42; }`;
export const oldLook = clean => (clean ? ['A*vec3(1.05,1.03,1.)', 'A0*vec3(1.2,.95,.6)*lit*.6+vec3(.20,.14,.06)*fz'] : ['A*.30+vec3(.040,.026,.075)', 'vec3(2.3,1.20,.26)*v*v*(.35+.65*pu)+vec3(.16,.09,.24)*fz+A0*vec3(.9,.6,.3)*lit*.5']);

// ---- the same thing for everybody who isn't a pixel
const _d = new V3();
export class Moods {
  constructor() { this.p = new V3(); this.d = new V3(0, 0, 1); this.kind = ICE; this.on = false; this.k = 0; this.len = 40; this.cos = Math.cos(.30); this.spots = many(() => ({ p: new V3(), r: 0, kind: 0, k: 0, life: 0, max: 1 })); this.i = 0; this.world = { kind: -1, k: 0, r: 0, p: new V3(), to: -1 }; this.out = [0, 0, 0, 0]; this.wave = null; }
  spot(p, r, kind, life = 5) { let s = this.spots.find(q => q.life > 0 && q.kind === kind && q.p.distanceTo(p) < r * .8 && !q.wave); s ??= this.spots.filter(q => !q.wave).reduce((a, b) => (a.life < b.life ? a : b)); if (s.life <= 0 || s.kind !== kind) { s.k = 0; s.p.copy(p); } s.p.lerp(p, .35); s.r = r; s.kind = kind; s.life = s.max = life; return s; }
  enter(kind, p) { const s = this.spots[0]; if (this.wave) return; this.wave = s; Object.assign(s, { kind: kind < 0 ? this.world.kind : kind, k: 1, life: 99, max: 99, wave: kind < 0 ? -1 : 1 }); s.p.copy(p); s.r = kind < 0 ? 420 : 1; if (kind < 0) this.setWorld(-1); } // step through a rift: the other world rolls out from your feet, or rolls back
  setWorld(k) { const w = MU.uWorld.value; w.set(0, 0, 0, 0); if (k >= 0) w.setComponent(k, 1); this.world.kind = k; }
  update(dt) {
    this.k = damp(this.k, this.on ? 1 : 0, this.on ? 14 : 9, dt); if (this.k < .004) this.k = 0; MU.uLp.value.set(this.p.x, this.p.y, this.p.z, this.k); MU.uLd.value.set(this.d.x, this.d.y, this.d.z, this.cos); MU.uLk.value.set(this.kind, this.len, 0, 0);
    this.spots.forEach((s, i) => { if (s.wave) { s.r += s.wave * dt * (26 + s.r * .9); if (s.wave > 0 && s.r > 420) { this.setWorld(s.kind); s.life = s.k = 0; s.wave = 0; this.wave = null; } else if (s.wave < 0 && s.r < .5) { s.life = s.k = 0; s.wave = 0; this.wave = null; } } else if (s.life > 0) { s.life -= dt; s.k = damp(s.k, s.life > 0 ? 1 : 0, 9, dt) * clamp(s.life / Math.min(1.2, s.max * .4)) ** .35; if (s.life <= 0) s.k = 0; } MU.uPat.value[i].set(s.p.x, s.p.y, s.p.z, s.r); MU.uPk.value[i].set(s.kind, s.life > 0 ? s.k : 0); });
  }
  at(p) { // how much of fire, ice, water and earth is here
    const o = this.out, w = this.world.kind; o[0] = o[1] = o[2] = o[3] = 0; if (w >= 0) o[w] = 1; const put = (k, a) => { for (let i = 0; i < 4; i++) o[i] *= 1 - a; o[k] += a; };
    for (const s of this.spots) if (s.life > 0) { const a = s.k * smooth(0, .14 * s.r + .7, s.r - s.p.distanceTo(p)); if (a > 0) put(s.kind, a); }
    if (this.k > 0) { _d.subVectors(p, this.p); const l = _d.length(), e = (_d.dot(this.d) / Math.max(l, .01) - this.cos) / (1 - this.cos), a = this.k * smooth(0, .13, e) * (1 - smooth(this.len, this.len + 5, l)); if (a > 0) put(this.kind, a); } return o;
  }
  rate(p) { const [f, i, w, e] = this.at(p); return 1 + 4 * f - i - .85 * w - 2.1 * e; } // 5 in fire, 0 in ice, .15 in water, -1.1 in earth
}
