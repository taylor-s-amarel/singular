// Everything above: haze, out-of-focus leaves, the sun, and the city that throws its rubbish down here.
import { THREE, V3, TAU, col, rand, lerp } from '../engine/math.js';
import { U, FOG, glow, halo, surf } from '../engine/mats.js';
import { loft, limb, fuse, box, cyl, mesh, group, seen, many } from '../engine/kit.js';

export function makeDome() {
  const u = { top: { value: col('#6f9aa3') }, mid: { value: col('#c3c7a8') }, leaf: { value: col('#24371f') }, disc: { value: 1 }, lv: { value: 1 } }, m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, ...u },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*900.,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 top,mid,leaf,uSunCol; uniform float uTime,disc,lv; uniform sampler2D tN; ${FOG} float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(fogTint(d),mix(mid,top,smoothstep(.15,.85,y)),smoothstep(.02,.42,y)); float s=max(dot(d,uSunDir),0.); vec2 q=d.xz/(d.y+.55); float n=texture2D(tN,q*.42+uTime*.0006).r*.62+texture2D(tN,q*1.25-uTime*.001).r*.38; float lf=smoothstep(.47,.6,n+.1*(1.-y))*smoothstep(.0,.16,d.y)*lv; c=mix(c,leaf*(.7+1.2*s)+uSunCol*pow(s,4.)*.12,lf*.72*(1.-.55*pow(s,8.)));
        for(float i=0.;i<2.;i++){ vec2 g=q*(9.+i*7.)+i*3.7; vec2 k=floor(g); float r=h2(k); vec2 f=fract(g)-.5-(vec2(h2(k+3.),h2(k+7.))-.5)*.5; float o=step(.8,r)*smoothstep(.26,.21,length(f))*(.6+.4*sin(uTime*(.4+r)+r*50.)); c+=mix(vec3(.5,.6,.35),uSunCol*1.3,s)*o*lf*(.28+1.1*pow(s,2.)); }
        c+=uSunCol*(pow(s,7.)*.34+pow(s,48.)*.9+smoothstep(.9975,.9992,s)*16.*disc); gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; m.userData.u = u; return seen(m);
}

export function makeCarrier() { // the city: terraces on top, chutes underneath. Length runs along z
  const g = group(null), wh = '#cfd2cc', dk = '#5a6068', L = [[loft([[-120, 26, 8, 6], [-96, 16, 38, 20], [-30, 8, 58, 30], [70, 8, 62, 32], [128, 14, 44, 24], [146, 20, 20, 12]], 18, { box: 3, paint: (c, s) => (s < -.2 ? dk : wh) })], ...[[46, 12, -70, 96, 36, wh], [36, 13, -46, 84, 48, '#e4e2d8'], [25, 14, -20, 72, 61, wh], [15, 15, 6, 60, 75, '#e4e2d8']].map(([w, h, a, b, y, c]) => [loft([[a - 10, y + 1, w * .8, 1], [a, y + h / 2, w, h / 2], [b, y + h / 2, w, h / 2], [b + 9, y + 2, w * .8, 2]], 12, { box: 6, color: c })]), ...[[4, 88, 30, 78, 1], [-15, 74, 52, 48, .7], [17, 74, 12, 36, .55]].map(([x, y, z, h, k]) => [limb([[-h, -6 * k, .5, 4 * k], [-h * .6, -3 * k, 2 * k, 8 * k], [0, 0, 3.4 * k, 13 * k]], 9, { box: 2.6, color: wh }), [x, y, z]])]; for (let i = 0; i < 9; i++) L.push([cyl(5 - i % 3, 7, 34 + i % 4 * 9, 10), [(i % 3 - 1) * 26, -28 - i % 4 * 4, -70 + i * 22], , , i % 2 ? '#6b5a4a' : dk]); g.add(mesh(fuse(L), surf('ceramic', { vc: true, see: false, own: 1, scale: .12, after: 'vec2 pq=vec2(O.z*.12,O.y*.2+O.x*.12); vec2 pf=abs(fract(pq)-.5); float pl=smoothstep(.47,.5,max(pf.x,pf.y)); A*=1.-.35*pl; A*=.82+.3*h21(floor(pq)); R=.5;' }), false));
  const w = [], r = rand(4); for (let i = 0; i < 420; i++) { const t = r() * 4 | 0, [W, h, a, b, y] = [[46, 12, -70, 96, 36], [36, 13, -46, 84, 48], [25, 14, -20, 72, 61], [15, 15, 6, 60, 75]][t], s = r() < .5 ? -1 : 1; w.push([s * (W + .4), y + 3 + r() * (h - 5), lerp(a, b, r()), [.5, 1.5, 2.6]]); } g.add(many(box(1, 1, 1), glow('#ffcf8a', 1.8, true), w, false)); for (let i = 0; i < 9; i++) { const h = halo('#ff7a4a', 46, .5); h.position.set((i % 3 - 1) * 26, -48 - i % 4 * 9, -70 + i * 22); g.add(h); } return seen(g);
}
