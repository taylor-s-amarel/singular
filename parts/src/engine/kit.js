// Small modelling kit: lofted bodies, soft blobs, fused parts, stepping legs.
import { THREE, V3, TAU, noise, col, clamp } from './math.js';

export const KIT = { detail: 1, cell: 1 }; // 1 for the game; the film export turns it up
// Building somebody twice is a waste of time. The first one of a kind writes down every shape it makes; everybody after that shares them, and only copies a shape when it wants to bend it.
let tape = null; const TAPES = new Map(), share = g => { if (!g?.isBufferGeometry) return g?.g ? { ...g, g: share(g.g) } : g; const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.applyMatrix4 = function (m) { delete this.applyMatrix4; for (const k in this.attributes) this.setAttribute(k, this.attributes[k].clone()); return this.applyMatrix4(m); }; return h; };
export const taped = f => (...a) => { if (!tape) return f(...a); if (tape.play) return share(tape.list[tape.i++]); tape.deep++; const g = f(...a); if (!--tape.deep) tape.list.push(g?.isBufferGeometry ? g.clone() : g?.g ? { ...g, g: g.g.clone() } : g); return g; };
export const tapedRay = f => (a, z, out, nor) => { if (!tape || tape.deep) return f(a, z, out, nor); if (tape.play) { const r = tape.list[tape.i++]; if (r) { out.copy(r[0]); nor?.copy(r[1]); } return !!r; } const ok = f(a, z, out, nor); tape.list.push(ok ? [out.clone(), nor?.clone()] : null); return ok; };
export function twin(key, make) { const was = tape, old = TAPES.get(key); tape = old ? { list: old, i: 0, play: true, deep: 0 } : { list: [], i: 0, play: false, deep: 0 }; try { const m = make(); if (!old) TAPES.set(key, tape.list); return m; } finally { tape = was; } } // key: everything that changes the shape
const finer = (R, k) => { const out = [], n = R.length, A = R.map(r => [r[0], r[1], r[2], r[3], r[4] ?? 0]); for (let i = 0; i < n - 1; i++) for (let s = 0; s < k; s++) { const t = s / k, a = A[Math.max(0, i - 1)], b = A[i], c = A[i + 1], d = A[Math.min(n - 1, i + 2)], q = b.map((_, j) => { const m1 = (c[j] - a[j]) * .5, m2 = (d[j] - b[j]) * .5, lo = Math.min(b[j], c[j]), hi = Math.max(b[j], c[j]), sp = (hi - lo) * .12, t2 = t * t, t3 = t2 * t, v = (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m2; return j === 0 ? b[0] + (c[0] - b[0]) * t : Math.min(hi + sp, Math.max(lo - (j === 2 || j === 3 ? 0 : sp), v)); }); q.t = (i + t) / (n - 1); out.push(q); } const e = A[n - 1]; e.t = 1; out.push(e); return out; };
const _c = new THREE.Color();
const put = (arr, c) => { _c.set(c); arr.push(_c.r, _c.g, _c.b); };

// Rings along +z. Each ring: [z, y, rx, ry, x]. paint(cos, sin, along) returns a colour.
export const loft = taped(function (rings, n = 8, o = {}) {
  if (KIT.detail > 1 && n > 4) { rings = finer(rings, KIT.detail); n *= Math.min(KIT.detail, n > 20 ? 3 : 4); }
  const P = [], C = [], I = [], e = 2 / (o.box ?? 2), tw = o.twist ?? 0, L = rings.length, back = rings[0][0] > rings[L - 1][0], tri = (a, b, c) => (back ? I.push(a, c, b) : I.push(a, b, c)); // rings may also run backwards: the outside stays outside
  const pw = v => Math.sign(v) * Math.abs(v) ** e;
  rings.forEach(([z, y, rx, ry, x = 0], i) => {
    for (let k = 0; k < n; k++) { const a = k / n * TAU + tw, ca = Math.cos(a), sa = Math.sin(a); P.push(x + pw(ca) * rx, y + pw(sa) * ry, z); put(C, o.paint ? o.paint(ca, sa, rings[i].t ?? i / (L - 1)) : o.color ?? '#ffffff'); }
  });
  for (let i = 0; i < L - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; tri(a, b, a + n); tri(b, b + n, a + n); }
  for (const [i, f] of [[0, 1], [L - 1, 0]]) {
    const [z, y, , , x = 0] = rings[i], m = P.length / 3; P.push(x, y, z); put(C, o.paint ? o.paint(0, 0, i / (L - 1)) : o.color ?? '#ffffff');
    for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; f ? tri(m, b, a) : tri(m, a, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
});
// the same, hanging down: z becomes distance below the joint
export const limb = (rings, n, o) => loft(rings, n, o).rotateX(Math.PI / 2);

// a tapered limb from one point to another
export const bone = taped(function (a, b, r1, r2, o = {}, n = 8) { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = loft([[-r1 * .5, 0, r1 * .72, r1 * .72], [0, 0, r1, r1], [l, 0, r2, r2], [l + r2 * .5, 0, r2 * .72, r2 * .72]], n, o); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), d.normalize())).translate(...a); });

export function tint(g, c) { const n = g.attributes.position.count, C = []; for (let i = 0; i < n; i++) put(C, typeof c === 'function' ? c(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i), i) : c); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
// parts: [geometry, [x,y,z], [rx,ry,rz], scale, colour]
export const fuse = taped(function (parts) {
  const P = [], N = [], C = [], I = [];
  for (const [g0, p = [0, 0, 0], r = [0, 0, 0], s = 1, c] of parts) {
    const g = g0.clone(); if (!g.attributes.normal) g.computeVertexNormals(); if (c || !g.attributes.color) tint(g, c ?? '#ffffff');
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)); g.applyMatrix4(_m);
    const b = P.length / 3; for (const [A, k] of [[P, 'position'], [N, 'normal'], [C, 'color']]) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) A.push(a[i]); }
    const flip = _m.determinant() < 0, n = g.attributes.position.count, ix = g.index ? g.index.array : null, cnt = ix ? ix.length : n;
    for (let i = 0; i < cnt; i += 3) { const a = ix ? ix[i] : i, d = ix ? ix[i + 1] : i + 1, e = ix ? ix[i + 2] : i + 2; flip ? I.push(b + a, b + e, b + d) : I.push(b + a, b + d, b + e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
});

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const hi = n => KIT.detail > 1 && n > 4 ? Math.max(n * 3, 28) : n;
export const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n === 6 || n === 4 ? n : hi(n));
export const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, hi(w), hi(h));
export const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);

// A lumpy ball. soft keeps round normals (leaves); otherwise it reads as rock.
export const blob = taped(function (seed = 1, amp = .25, detail = 1, sq = [1, 1, 1], soft = false) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new V3(), N = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + amp * (noise(v.x * 1.7 + seed * 7.3 + v.y, v.z * 1.7 - seed * 3.1 + v.y * .6) + .5 * noise(v.x * 4 + seed, v.z * 4 + v.y * 3)); N.push(v.x / sq[0], v.y / sq[1], v.z / sq[2]); p.setXYZ(i, v.x * k * sq[0], v.y * k * sq[1], v.z * k * sq[2]); }
  if (soft) { for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]); N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); } else g.computeVertexNormals();
  return g;
});
// push a surface around with noise, so stone doesn't look machined
export function rough(g, amp, f = 1, seed = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + amp * noise(y * f + seed, z * f + x * .3), y + amp * noise(x * f - seed, z * f + 5), z + amp * noise(x * f + 9, y * f + seed)); } g.computeVertexNormals(); return g; }

export function many(geo, material, list, shadow = true) { // list: [x,y,z, scale|[sx,sy,sz], rotY, colour, tiltX, tiltZ]
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  list.forEach(([x, y, z, s = 1, r = 0, c, tx = 0, tz = 0], i) => { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(tx, r, tz)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)); m.setMatrixAt(i, _m); if (c) m.setColorAt(i, _c.set(c)); });
  m.count = list.length; m.castShadow = m.receiveShadow = shadow; m.computeBoundingSphere(); return m;
}
export const mesh = (g, m, shadow = true) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = shadow; return x; };
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };

// a tube along points: [[x,y,z],...], thickness as a number or (0..1) => number
export const tube = taped(function (pts, r, seg = 24, n = 7, o = {}) { if (KIT.detail > 1) { seg *= KIT.detail; n *= 3; } const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'centripetal'), f = c.computeFrenetFrames(seg), P = [], C = [], I = [], N = []; for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPointAt(t), q = typeof r === 'function' ? r(t) : r; for (let k = 0; k < n; k++) { const a = k / n * TAU, x = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a)); N.push(x.x, x.y, x.z); P.push(p.x + x.x * q, p.y + x.y * q, p.z + x.z * q); put(C, o.paint ? o.paint(t, a) : o.color ?? '#ffffff'); if (i < seg) { const A = i * n + k, B = i * n + (k + 1) % n; I.push(A, B, A + n, B, B + n, A + n); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; });
// a bent strip, for grass, leaves and ribbon cable. w(t) half width, bend(t) => [forward, up]
export const strip = taped(function (len, w, bend, seg = 10, o = {}) { const P = [], C = [], I = [], cup = o.cup ?? 0; if (KIT.detail > 1) { seg *= KIT.detail; const K = 5, S = 2 * K + 1; for (let i = 0; i <= seg; i++) { const t = i / seg, [f, u] = bend(t), q = w(t); for (let k = -K; k <= K; k++) { const s = k / K; P.push(s * q, u - cup * q * (1 - s * s), f); put(C, o.paint ? o.paint(t, Math.abs(k) < 2 ? 0 : s) : o.color ?? '#ffffff'); if (i < seg && k < K) { const a = i * S + k + K; I.push(a, a + 1, a + S, a + 1, a + S + 1, a + S); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; } for (let i = 0; i <= seg; i++) { const t = i / seg, [f, u] = bend(t), q = w(t); for (const s of [-1, 0, 1]) { P.push(s * q, u - (s ? 0 : cup * q), f + (s ? 0 : 0)); put(C, o.paint ? o.paint(t, s) : o.color ?? '#ffffff'); } if (i < seg) for (const k of [0, 1]) { const a = i * 3 + k; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });
export const lathe = (pts, n = 18) => new THREE.LatheGeometry((KIT.detail > 1 ? new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(pts.length * 5) : pts.map(p => new THREE.Vector2(...p))).map(p => (p.x < 0 && (p.x = 0), p)), hi(n));
export const seen = o => { o.traverse?.(x => x.layers.enable(1)); o.layers.enable(1); return o; }; // also show up in the water
