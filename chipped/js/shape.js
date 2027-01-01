// Small modelling kit: lofted bodies, soft blobs, fused parts, stepping legs.
import { THREE, V3, TAU, fbm, noise, rand, col, clamp } from './core.js';

const _c = new THREE.Color();
const put = (arr, c) => { _c.set(c); arr.push(_c.r, _c.g, _c.b); };

// Rings along +z. Each ring: [z, y, rx, ry, x]. paint(cos, sin, along) returns a colour.
export function loft(rings, n = 8, o = {}) {
  const P = [], C = [], I = [], e = 2 / (o.box ?? 2), tw = o.twist ?? 0, L = rings.length;
  const pw = v => Math.sign(v) * Math.abs(v) ** e;
  rings.forEach(([z, y, rx, ry, x = 0], i) => {
    for (let k = 0; k < n; k++) { const a = k / n * TAU + tw, ca = Math.cos(a), sa = Math.sin(a); P.push(x + pw(ca) * rx, y + pw(sa) * ry, z); put(C, o.paint ? o.paint(ca, sa, i / (L - 1)) : o.color ?? '#ffffff'); }
  });
  for (let i = 0; i < L - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
  for (const [i, f] of [[0, 1], [L - 1, 0]]) {
    const [z, y, , , x = 0] = rings[i], m = P.length / 3; P.push(x, y, z); put(C, o.paint ? o.paint(0, 0, i / (L - 1)) : o.color ?? '#ffffff');
    for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; f ? I.push(m, b, a) : I.push(m, a, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// the same, hanging down: z becomes distance below the joint
export const limb = (rings, n, o) => loft(rings, n, o).rotateX(Math.PI / 2);

// a tapered limb from one point to another
export function bone(a, b, r1, r2, o = {}, n = 8) { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = loft([[-r1 * .5, 0, r1 * .72, r1 * .72], [0, 0, r1, r1], [l, 0, r2, r2], [l + r2 * .5, 0, r2 * .72, r2 * .72]], n, o); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), d.normalize())).translate(...a); }

export function tint(g, c) { const n = g.attributes.position.count, C = []; for (let i = 0; i < n; i++) put(C, typeof c === 'function' ? c(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i), i) : c); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
// parts: [geometry, [x,y,z], [rx,ry,rz], scale, colour]
export function fuse(parts) {
  const P = [], N = [], C = [], I = [];
  for (const [g0, p = [0, 0, 0], r = [0, 0, 0], s = 1, c] of parts) {
    const g = g0.clone(); if (!g.attributes.normal) g.computeVertexNormals(); if (c || !g.attributes.color) tint(g, c ?? '#ffffff');
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)); g.applyMatrix4(_m);
    const b = P.length / 3; for (const [A, k] of [[P, 'position'], [N, 'normal'], [C, 'color']]) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) A.push(a[i]); }
    const flip = _m.determinant() < 0, n = g.attributes.position.count, ix = g.index ? g.index.array : null, cnt = ix ? ix.length : n;
    for (let i = 0; i < cnt; i += 3) { const a = ix ? ix[i] : i, d = ix ? ix[i + 1] : i + 1, e = ix ? ix[i + 2] : i + 2; flip ? I.push(b + a, b + e, b + d) : I.push(b + a, b + d, b + e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
export const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
export const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);

// A lumpy ball. soft keeps round normals (leaves); otherwise it reads as rock.
export function blob(seed = 1, amp = .25, detail = 1, sq = [1, 1, 1], soft = false) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new V3(), N = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + amp * (noise(v.x * 1.7 + seed * 7.3 + v.y, v.z * 1.7 - seed * 3.1 + v.y * .6) + .5 * noise(v.x * 4 + seed, v.z * 4 + v.y * 3)); N.push(v.x / sq[0], v.y / sq[1], v.z / sq[2]); p.setXYZ(i, v.x * k * sq[0], v.y * k * sq[1], v.z * k * sq[2]); }
  if (soft) { for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]); N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); } else g.computeVertexNormals();
  return g;
}
// push a surface around with noise, so stone doesn't look machined
export function rough(g, amp, f = 1, seed = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + amp * noise(y * f + seed, z * f + x * .3), y + amp * noise(x * f - seed, z * f + 5), z + amp * noise(x * f + 9, y * f + seed)); } g.computeVertexNormals(); return g; }

export function many(geo, material, list, shadow = true) { // list: [x,y,z, scale|[sx,sy,sz], rotY, colour, tiltX, tiltZ]
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  list.forEach(([x, y, z, s = 1, r = 0, c, tx = 0, tz = 0], i) => { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(tx, r, tz)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)); m.setMatrixAt(i, _m); if (c) m.setColorAt(i, _c.set(c)); });
  m.count = list.length; m.castShadow = m.receiveShadow = shadow; m.computeBoundingSphere(); return m;
}
export const mesh = (g, m, shadow = true) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = shadow; return x; };
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };

// ---------------------------------------------------------------- legs that plant and step
const _t = new V3(), _h = new V3(), _dn = new V3(0, -1, 0), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _x = new V3(1, 0, 0);
export function bend(pelvis, thigh, shin, foot, target, L1, L2, rootQ, knee = 1) {
  _t.copy(target); pelvis.worldToLocal(_t).sub(thigh.position); const d = clamp(_t.length(), .05, L1 + L2 - .001); _t.normalize();
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), b = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  thigh.quaternion.setFromUnitVectors(_dn, _t).multiply(_qa.setFromAxisAngle(_x, -a * knee)); shin.rotation.x = (Math.PI - b) * knee;
  if (foot) { shin.getWorldQuaternion(_qb); foot.quaternion.copy(_qb.invert()).multiply(rootQ); }
}
export class Steps {
  constructor(o) { this.o = o; this.f = [-1, 1].map(s => ({ s, p: new V3(), a: new V3(), b: new V3(), t: 1 })); this.ready = false; }
  home(f, pos, yaw, vel, floor, lead) { const { side } = this.o, c = Math.cos(yaw), s = Math.sin(yaw); _h.set(pos.x + c * side * f.s + vel.x * lead, 0, pos.z - s * side * f.s + vel.z * lead); _h.y = floor(_h.x, _h.z, pos.y); return _h; }
  place(pos, yaw, floor) { for (const f of this.f) { f.p.copy(this.home(f, pos, yaw, { x: 0, z: 0 }, floor, 0)); f.t = 1; } this.ready = true; }
  update(dt, pos, yaw, vel, floor, land) {
    if (!this.ready) this.place(pos, yaw, floor); const { stride, time, lift } = this.o, sp = Math.hypot(vel.x, vel.z);
    if (this.f.some(f => f.p.distanceTo(pos) > stride * 4 + this.o.side * 3)) this.place(pos, yaw, floor);
    this.f.forEach((f, i) => {
      const other = this.f[1 - i], h = this.home(f, pos, yaw, vel, floor, sp > .1 ? time * .62 : 0);
      if (f.t >= 1) { const far = Math.hypot(f.p.x - h.x, f.p.z - h.z); if (other.t >= 1 && far > (sp > .3 ? stride : stride * .22)) { const g = Math.hypot(other.p.x - h.x, other.p.z - h.z); if (sp < .3 || far >= Math.hypot(other.p.x - pos.x, other.p.z - pos.z) * .4 || g > stride) { f.t = 0; f.a.copy(f.p); } } }
      if (f.t < 1) { f.b.copy(h); f.t = Math.min(1, f.t + dt / time); const k = f.t * f.t * (3 - 2 * f.t); f.p.lerpVectors(f.a, f.b, k); f.p.y += Math.sin(Math.PI * f.t) * lift; if (f.t >= 1) { f.p.copy(f.b); land?.(f.p, i); } }
    });
    return Math.min(this.f[0].p.y, this.f[1].p.y);
  }
}
