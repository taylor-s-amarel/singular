// Distance fields. One description of a shape gives its picture, where feet land, and what a laser hits.
import { THREE, V3, M4, clamp } from './math.js';
import { KIT } from './kit.js';

// ---- shapes: each answers "how far is this point from my surface?" (negative inside)
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }; // melt two shapes together
export const smax = (a, b, k) => -smin(-a, -b, k); // carve with a soft edge: smax(shape, -hole, k)
export const ball = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => { x -= cx; y -= cy; z -= cz; const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return b < 1e-9 ? -Math.min(rx, ry, rz) : a * (a - 1) / b; };
export const rod = (x, y, z, ax, ay, az, bx, by, bz, r1, r2 = r1) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r1 + (r2 - r1) * t); };
export const slab = (x, y, z, hx, hy, hz, r = 0) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
export const drum = (x, y, z, r, h, e = 0) => { const a = Math.hypot(x, z) - r + e, b = Math.abs(y) - h + e; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e; };
export const hoop = (x, y, z, R, r) => Math.hypot(Math.hypot(x, y) - R, z) - r;

// ---- a shape sampled onto a grid, so complicated ones are cheap to ask and can be drawn
export class Field {
  constructor(fn, min, max, cell) {
    cell *= KIT.cell;
    this.fn = fn; this.min = min; this.c = cell; this.n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / cell) + 1); const [nx, ny, nz] = this.n, v = this.v = new Float32Array(nx * ny * nz); const B = 6, hd = B * cell * .87;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // whole blocks far from the surface get one safe value
      const q = fn(min[0] + (i + B / 2) * cell, min[1] + (j + B / 2) * cell, min[2] + (k + B / 2) * cell), far = Math.abs(q) > hd * 1.35 ? Math.sign(q) * (Math.abs(q) - hd) : null, k1 = Math.min(nz, k + B), j1 = Math.min(ny, j + B), i1 = Math.min(nx, i + B);
      for (let c = k; c < k1; c++) for (let b = j; b < j1; b++) { let o = (c * ny + b) * nx + i; for (let a = i; a < i1; a++) v[o++] = far ?? fn(min[0] + a * cell, min[1] + b * cell, min[2] + c * cell); }
    }
    this.mid = [0, 1, 2].map(i => min[i] + (this.n[i] - 1) * cell / 2); this.r = Math.hypot(...this.n.map(n => (n - 1) * cell / 2)); this.f = this.f.bind(this);
  }
  f(x, y, z) {
    const { v, c, min } = this, [nx, ny, nz] = this.n, fx = (x - min[0]) / c, fy = (y - min[1]) / c, fz = (z - min[2]) / c, a = clamp(fx, 0, nx - 1.001), b = clamp(fy, 0, ny - 1.001), d = clamp(fz, 0, nz - 1.001), i = a | 0, j = b | 0, k = d | 0, u = a - i, w = b - j, t = d - k, o = (k * ny + j) * nx + i, sy = nx, sz = nx * ny, g = (p, q, s) => p + (q - p) * s;
    const q = g(g(g(v[o], v[o + 1], u), g(v[o + sy], v[o + sy + 1], u), w), g(g(v[o + sz], v[o + sz + 1], u), g(v[o + sz + sy], v[o + sz + sy + 1], u), w), t), out = Math.hypot(fx - a, fy - b, fz - d); return out > .01 ? Math.max(q, 0) * .5 + out * c : q;
  }
  geometry() { // surface nets: one point per crossed cell, joined into quads. Vertex colour red is baked shade
    const { v, c, min, fn } = this, [nx, ny, nz] = this.n, at = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], sy = nx, sz = nx * ny, E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], O = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], X = [0, 1, 0, 1, 0, 1, 0, 1], Y = [0, 0, 1, 1, 0, 0, 1, 1], Z = [0, 0, 0, 0, 1, 1, 1, 1];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const o = k * sz + j * sy + i; let m = 0; for (let q = 0; q < 8; q++) if (v[o + O[q]] < 0) m |= 1 << q; if (!m || m === 255) continue; let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const p = v[o + O[a]], t = p / (p - v[o + O[b]]); x += X[a] + (X[b] - X[a]) * t; y += Y[a] + (Y[b] - Y[a]) * t; z += Z[a] + (Z[b] - Z[a]) * t; n++; } at[o] = P.length / 3; P.push(min[0] + (i + x / n) * c, min[1] + (j + y / n) * c, min[2] + (k + z / n) * c); }
    const quad = (a, b, d, e, s) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; s ? I.push(a, b, d, a, d, e) : I.push(a, d, b, a, e, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = k * sz + j * sy + i, s = v[o] < 0; if (s !== v[o + 1] < 0) quad(at[o - sy - sz], at[o - sz], at[o], at[o - sy], s); if (s !== v[o + sy] < 0) quad(at[o - 1 - sz], at[o - 1], at[o], at[o - sz], s); if (s !== v[o + sz] < 0) quad(at[o - 1 - sy], at[o - sy], at[o], at[o - 1], s); }
    const n = P.length / 3, N = new Float32Array(n * 3), C = new Float32Array(n), e = c * .8; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let gx = this.f(x + e, y, z) - this.f(x - e, y, z), gy = this.f(x, y + e, z) - this.f(x, y - e, z), gz = this.f(x, y, z + e) - this.f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; N.set([gx, gy, gz], i * 3); let a = 1; for (const [s, w] of [[c * 2, .34], [c * 5, .3], [c * 11, .26]]) a -= w * clamp(1 - fn(x + gx * s, y + gy * s, z + gz * s) / s); C[i] = a; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('shade', new THREE.BufferAttribute(C, 1)); G.setIndex(I); return G;
  }
}

// ---- one solid thing placed in the world
export class Solid {
  constructor(f, r, matrix, o = {}) { this.f = f; this.r0 = r; this.mid = new V3(...(o.mid ?? [0, 0, 0])); this.tag = o.tag; this.off = false; this.m = new M4(); this.inv = new M4(); this.was = new M4(); this.moved = new M4(); this.c = new V3(); this.set(matrix ?? this.m); this.was.copy(this.m); }
  set(m) { this.was.copy(this.m); this.m.copy(m); this.inv.copy(m).invert(); this.k = Math.cbrt(Math.abs(m.determinant())); this.r = this.r0 * this.k; this.c.copy(this.mid).applyMatrix4(m); return this; }
  step() { return this.moved.copy(this.was).invert().premultiply(this.m); } // how it moved since last time
}

const CELL = 12, _n = new V3(), _p = new V3();
export class World {
  constructor(ground) { this.ground = ground; this.cells = new Map(); this.fixed = []; this.moving = []; this.hit = null; this.none = []; }
  add(s, moving) { if (moving) { this.moving.push(s); return s; } this.fixed.push(s); const r = s.r + 3; for (let i = Math.floor((s.c.x - r) / CELL); i <= Math.floor((s.c.x + r) / CELL); i++) for (let k = Math.floor((s.c.z - r) / CELL); k <= Math.floor((s.c.z + r) / CELL); k++) { const q = i * 4096 + k; if (!this.cells.has(q)) this.cells.set(q, []); this.cells.get(q).push(s); } return s; }
  drop(s) { for (const L of [this.fixed, this.moving, ...this.cells.values()]) { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); } }
  d(x, y, z) { // distance to the nearest surface; this.hit is what it belongs to (null = ground)
    let best = this.ground.d(x, y, z), hit = null; const near = this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? this.none;
    for (let q = 0; q < 2; q++) { const L = q ? this.moving : near; for (let i = 0; i < L.length; i++) { const s = L[i]; if (s.off) continue; const dx = x - s.c.x, dy = y - s.c.y, dz = z - s.c.z, lb = Math.sqrt(dx * dx + dy * dy + dz * dz) - s.r; if (lb >= best) continue; const e = s.inv.elements, v = s.f(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]) * s.k; if (v < best) { best = v; hit = s; } } }
    this.hit = hit; return best;
  }
  at(p) { return this.d(p.x, p.y, p.z); }
  normal(p, out, e = .5) { const { x, y, z } = p, a = this.d(x + e, y - e, z - e), b = this.d(x - e, y - e, z + e), c = this.d(x - e, y + e, z - e), d = this.d(x + e, y + e, z + e); out.set(a - b - c + d, -a - b + c + d, -a + b - c + d); return out.lengthSq() < 1e-12 ? out.set(0, 1, 0) : out.normalize(); }
  ray(o, dir, max, r = 0) { let t = 0; for (let i = 0; i < 90 && t < max; i++) { const d = this.d(o.x + dir.x * t, o.y + dir.y * t, o.z + dir.z * t) - r; if (d < .06) return t; t += Math.max(d * .92, .08); } return max; } // how far until something solid
  snap(p, tries = 4) { for (let i = 0; i < tries; i++) { const d = this.at(p); if (Math.abs(d) < .01) break; this.normal(p, _n, .3); p.addScaledVector(_n, -d); } return p; } // pull a point onto the nearest surface
  drop_(x, z, y = 90) { _p.set(x, y, z); const t = this.ray(_p, _dn, y + 20); return y - t; } // height of whatever is under the sky here
}
const _dn = new V3(0, -1, 0);
