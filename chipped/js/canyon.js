// The old world: the carrier, the canyon, the ledge. Used for your first flight and, much later, for the last day.
import { THREE, V3, TAU, clamp, lerp, damp, smooth, rand, noise, fbm, col, mat, glow, halo, makeSky, setLight, U } from './core.js';
import { loft, limb, fuse, box, cyl, ball, cone, blob, rough, mesh, group, tint, many } from './shape.js';
import { clouds, waterMat, motes, Sparks } from './fx.js';
import { skin, facet } from './bodies.js';

const PTS = [[0, 166, 96], [0, 167, 20], [0, 158, -120], [-26, 132, -300], [-6, 98, -480], [58, 70, -660], [48, 58, -850], [-44, 58, -1030], [-86, 62, -1220], [-20, 60, -1410], [70, 56, -1590], [96, 60, -1780], [40, 64, -1960], [-10, 62, -2130], [16, 56, -2300], [40, 48, -2460], [20, 44, -2640], [0, 60, -2860]];
export const SHOT_Z = -2190, LEDGE_Z = -2240;

export class Canyon {
  constructor() {
    const s = this.scene = new THREE.Scene(), curve = new THREE.CatmullRomCurve3(PTS.map(p => new V3(...p)), false, 'centripetal'); this.L = curve.getLength(); const N = this.N = 900; curve.arcLengthDivisions = 1800; this.P = curve.getSpacedPoints(N); this.sky = makeSky({ zen: '#1f62b0', mid: '#7db4da', hor: '#e9e6da', cloud: '#ffffff', cover: .5 }); s.add(this.sky);
    setLight(s, { sun: '#fff0d2', power: 4.6, skyLight: '#9fc4ea', bounce: '#c08a62', ambient: 1.9, dir: [.46, .74, -.34], fog: '#c6d6e2', fogSun: '#ffeecb', den: .0006, base: 0, fall: .004, rim: '#cfe4ff', span: 60 });
    this.zs = this.P.map(p => p.z); this.shotS = this.sAtZ(SHOT_Z); const c = this.at(this.sAtZ(LEDGE_Z)); this.ledge = new V3(c.x - 56, 80, LEDGE_Z);
    this.ground(); this.people(); this.carrier(); this.air();
  }
  at(s, out = new V3()) { const k = clamp(s / this.L) * this.N, i = Math.min(this.N - 1, Math.floor(k)); return out.lerpVectors(this.P[i], this.P[i + 1], k - i); }
  dir(s, out = new V3()) { const a = this.at(s - 7), b = this.at(s + 7); return out.subVectors(b, a).normalize(); }
  sAtZ(z) { let lo = 0, hi = this.N; while (hi - lo > 1) { const m = (lo + hi) >> 1; this.P[m].z > z ? lo = m : hi = m; } return lerp(lo, hi, clamp((this.P[lo].z - z) / (this.P[lo].z - this.P[hi].z))) / this.N * this.L; }
  cx(z) { const s = this.sAtZ(clamp(z, this.P[this.N].z + .1, this.P[0].z - .1)); return this.at(s).x; }
  h(x, z, c = this.cx(z)) {
    const d = Math.abs(x - c), on = smooth(-330, -620, z), off = smooth(-2470, -2700, z), k0 = on * (1 - off), w0 = lerp(120, 36, smooth(-420, -760, z)) + 9 * noise(z * .011, 4) + off * 90, n = fbm(x * .021, z * .021) * 26;
    const k = smooth(w0, w0 + 40, d + n), top = 92 + 86 * fbm(x * .0052 + 3, z * .0052, 3) + 26 * noise(x * .016, z * .016) + d * .16, floor = 1.6 + smooth(12, 30, d) * 5 + 2.6 * noise(x * .06, z * .06) * smooth(10, 24, d) - smooth(15, 7, d) * 6; let h = lerp(floor, top, k);
    const st = 19, q = h / st, f = q - Math.floor(q); h = lerp(h, (Math.floor(q) + smooth(.3, .82, f)) * st, .74 * k); h = lerp(-16, h, k0);
    if (this.ledge) { const dx = x - this.ledge.x, r = Math.hypot(dx * (dx > 0 ? 1.9 : .8), z - this.ledge.z); if (r < 17) h = lerp(this.ledge.y, dx > 0 ? h : Math.max(h, this.ledge.y * .8), smooth(8.5, 17, r)); } return h;
  }
  ground() {
    const W = 148, Z0 = 60, Z1 = -2960, R = 430, P = [], I = []; for (let j = 0; j <= R; j++) { const z = lerp(Z0, Z1, j / R), c = this.cx(z); for (let i = 0; i <= W; i++) { const u = i / W * 2 - 1, x = c + Math.sign(u) * Math.abs(u) ** 1.55 * 560; P.push(x, this.h(x, z, c), z); } }
    for (let j = 0; j < R; j++) for (let i = 0; i < W; i++) { const a = j * (W + 1) + i, b = a + 1, d = a + W + 1, e = d + 1; I.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = mat({ soft: .42, rim: 0, grain: `{ vec3 gn=normalize(cross(dFdx(vFogW),dFdy(vFogW))),sn=inverseTransformDirection(normalize(vNormal),viewMatrix); float up=mix(abs(gn.y),max(sn.y,0.),.8); float y=vFogW.y+fb(vFogW.xz*.018)*13.; float b=y*.092,i=floor(b),f=fract(b);
      vec3 A=mix(vec3(.74,.50,.30),vec3(.46,.17,.09),h21(vec2(i,3.7))), B=mix(vec3(.74,.50,.30),vec3(.46,.17,.09),h21(vec2(i+1.,3.7))); vec3 r=mix(A,B,smoothstep(.72,1.,f)); r=mix(r,vec3(.84,.70,.50),step(.8,h21(vec2(i,9.1)))*.7); r*=.72+.56*fb(vec2(vFogW.x*.09+vFogW.z*.09,vFogW.y*.5));
      vec3 t=mix(vec3(.55,.43,.22),vec3(.30,.33,.13),smoothstep(.35,.65,fb(vFogW.xz*.03))); t=mix(vec3(.70,.55,.34),t,smoothstep(2.,9.,vFogW.y)); diffuseColor.rgb=mix(r,t,smoothstep(.62,.86,up)); }` });
    const x = mesh(g, m); this.scene.add(x); this.land = x;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(6400, 6400).rotateX(-Math.PI / 2), waterMat({ deep: '#0d5f74', shallow: '#3fa7a0', top: '#4a8fd0', low: '#cfe0e6', chop: 1.3, scale: .2, flow: [.25, .16] })); w.position.set(0, -.6, -1300); w.renderOrder = 1; this.scene.add(w);
    const r = rand(4), rocks = [], spires = []; this.spires = [];
    for (let i = 0; i < 260; i++) { const z = -520 - r() * 1950, c = this.cx(z), q = r() < .5 ? -1 : 1, d = 15 + r() * 26, X = c + q * d, s = 1 + r() ** 3 * 6; rocks.push([X, this.h(X, z, c) + s * .2, z, [s, s * (.6 + r() * .6), s], r() * TAU, r.pick(['#b27a52', '#9a5a3c', '#cba377'])]); }
    this.scene.add(many(blob(2, .35, 1), mat({ rim: .05 }), rocks));
    const sp = rough(new THREE.CylinderGeometry(.55, 1, 1, 9, 9).translate(0, .5, 0), .11, 5, 3), sc = [[-880, -17, 7, 66], [-1120, 20, 8, 72], [-1330, -22, 7, 78], [-1500, 14, 6, 62], [-1690, -19, 8, 74], [-1870, 21, 7, 70], [-2020, -16, 6, 66]];
    for (const [z, dx, rad, ht] of sc) { const X = this.cx(z) + dx; spires.push([X, -4, z, [rad, ht, rad], z, '#b9764c']); this.spires.push({ x: X, z, r: rad * .84, top: ht - 4 }); }
    this.scene.add(many(sp, mat({ rim: .04, grain: 'diffuseColor.rgb*=.7+.6*fb(vec2(vFogW.x+vFogW.z,vFogW.y*2.6)*.16);' }), spires));
    for (const z of [-1230, -1960]) { const c = this.cx(z), y = this.at(this.sAtZ(z), new V3()).y, a = mesh(rough(new THREE.TorusGeometry(47, 9, 9, 26, Math.PI), 3, .09, z), mat({ rim: .04, color: 0xb87650, grain: 'diffuseColor.rgb*=.7+.6*fb(vec2(vFogW.x+vFogW.z,vFogW.y*2.6)*.16);' })); if (z === -1960) this.archK = (y + 27) / 38; a.scale.set(1.04, (y + 27) / 38, 1.4); a.position.set(c, 10, z); this.scene.add(a); }
    // scrub on the shelves
    const T = []; for (let i = 0; i < 620; i++) { const z = -430 - r() * 2160, c = this.cx(z), X = c + (r() < .5 ? -1 : 1) * (24 + r() ** 1.4 * 190), h = this.h(X, z, c), h2 = this.h(X + 3, z, c); if (h > 3 && Math.abs(h2 - h) < 1.7) T.push([X, h + .6, z, .9 + r() * 2, r() * TAU, r.pick(['#7f8a3f', '#99904a', '#6c7a3c', '#b09a55'])]); } this.scene.add(many(blob(6, .3, 1, [1, .8, 1], true), mat({ flat: false, leaf: .3 }), T));
  }
  people() { // the ones who built it all
    const r = rand(9), H = [], F = [], W = [], S = []; for (let i = 0; i < 190; i++) { const z = -1420 - r() * 1010, c = this.cx(z), q = r() < .5 ? -1 : 1, x = c + q * (17 + r() * 15), y = this.h(x, z, c), w = 3 + r() * 3, h = 2.4 + r() * 2.8, d = 3 + r() * 3, a = (r() - .5) * .5; H.push([x, y + h / 2 - .3, z, [w, h, d], a, r.pick(['#e8d5b7', '#d9b48c', '#c98f66', '#efe4d0', '#a9b7b2'])]); F.push([x, y + h - .2, z, [w * 1.14, .28, d * 1.14], a, r.pick(['#9c5636', '#7c4a3a', '#5f7480'])]); if (r() < .6) W.push([x - q * (w / 2 + .02), y + h * .5, z + (r() - .5) * d * .5, [.08, .7, .6], a]); if (r() < .12) S.push([x, y + h + 1, z]); }
    this.scene.add(many(box(1, 1, 1), mat({ rim: .2 }), H), many(box(1, 1, 1), mat({ rim: .2 }), F), many(box(1, 1, 1), glow('#ffc36e', 2.4), W, false)); this.smoke = S;
    const flags = [], line = []; for (const z of [-1520, -1640, -1810, -1930, -2080, -2170, -2300]) { const c = this.cx(z), y0 = 30 + r() * 14, X0 = c - 40, X1 = c + 40; let prev = null; for (let i = 0; i <= 26; i++) { const t = i / 26, x = lerp(X0, X1, t), y = y0 - Math.sin(t * Math.PI) * 9; if (prev) line.push(prev[0], prev[1], z, x, y, z); prev = [x, y]; if (i % 2) flags.push([x, y - .8, z, 1, r() * .4, r.pick(['#d9a441', '#4e6f8c', '#ece0c8', '#8a5a3c'])]); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); this.scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x4a3a34 }))); const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-.6, .8, 0, .6, .8, 0, 0, -.9, 0], 3)); tri.computeVertexNormals(); this.scene.add(many(tri, mat({ side: THREE.DoubleSide }), flags, false));
    // the camp on the ledge
    const L = this.ledge, k = group(this.scene, L.x, L.y, L.z); k.scale.x = -1; const slab = mesh(rough(new THREE.CylinderGeometry(9.6, 10.4, 1.2, 22, 1), .5, .4, 3), mat({ color: 0xc89a6a, rim: 0, grain: 'diffuseColor.rgb*=.76+.46*fb(vFogW.xz*.9);' })); slab.position.set(1.2, -.5, 0); slab.scale.set(.86, 1, 1.05); k.add(slab, mesh(fuse([[box(1.5, .8, 1), [3.2, .4, -2.4], [0, .4, 0], , '#7d5638'], [box(1, .6, .8), [3, 1.1, -2.5], [0, .1, 0], , '#8f6844'], [cyl(.35, .35, 1, 9), [4.6, .5, -1], , , '#4e6f8c'], [cyl(.06, .06, 3, 5), [5.4, 1.5, 2.8], , , '#5a4334'], [cyl(.06, .06, 2.2, 5), [2.2, 1.1, 4.2], , , '#5a4334'], ...[[-2.3, 3.1, .9], [-2.6, -.9, .8], [-2.4, 1.2, .55], [-2.2, -3, 1]].map(([x, z, s], i) => [blob(i + 20, .3, 1), [x, s * .35, z], [0, i, 0], s, '#a9714a'])]), facet));
    const tarp = mesh(new THREE.PlaneGeometry(5, 4, 5, 4).rotateX(-Math.PI / 2), mat({ color: 0xb98a4e, side: THREE.DoubleSide, flat: true })), p = tarp.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 2.4 + p.getX(i) * .16 - Math.abs(Math.sin(p.getZ(i) * 1.1)) * .3); tarp.geometry.computeVertexNormals(); tarp.position.set(4.2, 0, 2.4); k.add(tarp); this.camp = k;
  }
  carrier() {
    const C = this.ship = group(this.scene), wh = '#f7f2ea', cr = '#e2dbcf', gr = '#b7bcc6', red = '#ff4b2b', dk = '#4a4c58';
    C.add(mesh(fuse([
      [loft([[-8, 150, 3, 4], [8, 148, 15, 9], [44, 143, 27, 16], [120, 139, 33, 20], [250, 139, 33, 20], [330, 143, 26, 15], [352, 146, 14, 8]], 18, { box: 2.9, paint: (c, s, t) => (s < -.35 ? gr : wh) })],
      [box(56, 2, 316), [0, 160, 178], , , cr], [box(60, 1.2, 250), [0, 158.4, 190], , , '#c9402a'], [loft([[-3, 159, 9, .9], [40, 159.8, 26, 1.1]], 8, { box: 6, color: cr })],
      ...[[23, 6.5, 172, 292, 161, wh], [19, 6.5, 188, 284, 174, cr], [14, 7, 204, 274, 187, wh], [9, 7, 222, 268, 201, cr]].map(([w, h, z0, z1, y, c], i) => [loft([[z0 - 9, y + 1, w * .8, 1], [z0, y + h, w, h], [z1, y + h, w, h], [z1 + 7, y + 2, w * .85, 2]], 12, { box: 7, color: c })]),
      // the bridge: one long blade, off centre, with two smaller ones behind it
      ...[[7, 208, 236, 92, 1.25], [-11, 176, 262, 58, .8], [13, 172, 284, 44, .62]].flatMap(([x, y, z, h, k]) => [[limb([[-h, -7 * k, .5 * k, 4 * k], [-h * .72, -3.4 * k, 1.5 * k, 8 * k], [-h * .3, 0, 2.7 * k, 12.5 * k], [0, 0, 3.4 * k, 15 * k]], 10, { box: 2.6, paint: (c, q, t) => (q > .8 ? '#e5432a' : wh) }), [x, y, z]], [cyl(.5 * k, .8 * k, 20 * k, 6), [x, y + h + 7 * k, z - 7 * k], , , gr]]),
      [loft([[205, 242, 3, 1.6], [214, 242, 13, 3.4], [240, 242, 15, 3.8], [256, 242, 6, 2]], 14, { box: 3, color: cr }), [7, 0, 0]], [loft([[207, 252, 2, 1], [216, 252, 9, 2], [238, 252, 10, 2.2], [250, 252, 4, 1]], 14, { box: 3, color: wh }), [7, 0, 0]], ...[-1, 1].flatMap(q => [[loft([[60, 146, 6, 5], [90, 146, 11, 8], [250, 146, 11, 8], [290, 148, 6, 5]], 10, { box: 3, color: cr }), [q * 33, 0, 0]], [box(3, 24, 70), [q * 14, 116, 250], [0, 0, q * .3], , gr], [loft([[178, 168, .8, .8], [196, 170, 1.4, 6], [280, 170, 1.4, 6], [296, 168, .8, .8]], 8, { box: 4, color: '#e5432a' }), [q * 25.5, 0, 0]]]),
      [loft([[96, 122, 3, 5], [130, 116, 8, 10], [240, 116, 8, 10], [290, 124, 3, 5]], 9, { box: 2.6, color: dk })],
    ]), mat({ vc: true, rim: .3 })));
    const win = [], r = rand(2), tr = []; for (const [w, h, z0, z1, y] of [[23, 13, 172, 292, 161], [19, 13, 188, 284, 174], [14, 14, 204, 274, 187], [9, 14, 222, 268, 201]]) {
      for (let k = 0; k < 3; k++) { const f = .3 + k * .22; for (let z = z0 + 3; z < z1 - 2; z += 2.7) for (const q of [-1, 1]) if (r() < .74) win.push([q * (w + .04), y + h * f, z, [.14, 1.5, 1.6]]); win.push([0, y + h * f, z0 - 9 + 9 * (h * f - 2) / (h - 2) - .2, [w * 1.56, .8, .5]]); } }
    for (const [x, y, z, w, d] of [[7, 242.4, 208.6, 15, 5], [7, 252.2, 211, 10, 3]]) win.push([x, y, z, [w, 1, d]]);
    for (let z = 70; z < 300; z += 5) for (const q of [-1, 1]) win.push([q * 44.2, 147, z, [.1, .8, 2.4]]);
    C.add(many(box(1, 1, 1), glow('#ffd79a', 2), win, false)); for (let i = 0; i < 130; i++) { const lv = r.pick([[23, 174, 180, 290], [19, 187, 196, 282], [14, 201, 210, 272]]), q = r() < .5 ? -1 : 1; tr.push([q * (lv[0] - r() * 3.4), lv[1] + .8, lerp(lv[2], lv[3], r()), 1 + r() * 1.5, r() * TAU, r.pick(['#7fa35a', '#93b266', '#5f8a55', '#e7a08a'])]); } C.add(many(blob(8, .25, 1, [1, .9, 1], true), mat({ flat: false, leaf: .3 }), tr));
    const run = []; for (let z = 6; z < 168; z += 9) { run.push([0, 161.1, z, [.7, .12, 4.6]]); for (const q of [-1, 1]) run.push([q * 11, 161.1, z, [.3, .12, .9]]); } C.add(many(box(1, 1, 1), glow(red, 2.6), run, false));
    const ban = mat({ color: 0xe5432a, side: THREE.DoubleSide, flat: false, sway: 0 }); for (const q of [-1, 1]) for (const z of [84, 126, 168, 210]) { const g = new THREE.PlaneGeometry(9, 46, 2, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getY(i) * .16 + z) * 1.1); g.computeVertexNormals(); const b = mesh(g, ban, false); b.rotation.y = q * Math.PI / 2; b.position.set(q * 45.5, 121, z); C.add(b); }
    for (const [x, z, s] of [[-17, 110, 26], [17, 110, 26], [-17, 200, 30], [17, 200, 30], [-15, 300, 24], [15, 300, 24]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(s * .27, 20).rotateX(Math.PI / 2), glow(red, 3)); d.position.set(x, 117.6, z); const h = halo(red, s * 1.5, .5); h.position.set(x, 113, z); C.add(d, h); }
  }
  air() { const r = rand(31), L = []; for (let i = 0; i < 34; i++) { const a = r() * TAU, d = 420 + r() * 900; L.push([Math.cos(a) * d, 60 + r() * 190, -300 + Math.sin(a) * d * 1.4, 220 + r() * 330]); } for (let i = 0; i < 14; i++) L.push([(r() - .5) * 700, 20 + r() * 70, 150 - r() * 420, 140 + r() * 180]); this.scene.add(clouds(L, '#ffffff', .8)); this.motes = motes(260, [70, 44, 70], { color: '#fff4dc', size: .07, a: .5 }); this.scene.add(this.motes); this.sparks = new Sparks(520); this.scene.add(this.sparks.mesh); this.st = 0; }
  update(dt, near) { this.st -= dt; if (this.st < 0) { this.st = .25; for (const [x, y, z] of this.smoke) if (Math.abs(z - near.z) < 260) this.sparks.emit(_p.set(x, y, z), 1, { speed: .4, vy: 2.6, color: '#d9cfc2', a: .3, size: 2.4, life: 3.6, g: -.5, drag: .3 }); } this.sparks.update(dt); }
}
const _p = new V3();
export { damp };
