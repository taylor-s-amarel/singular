// The soil everything lies in: a height map, so asking "where is the floor?" is almost free.
import { THREE, V3, clamp, lerp, smooth, noise, fbm, col } from '../engine/math.js';
import { surf } from '../engine/mats.js';
import { mesh, seen } from '../engine/kit.js';

export const RIM = 118; // you can't walk further than this from the middle
export const SPOT = { start: new V3(-3, 0, 58), head: new V3(12, 11.5, -8), hand: new V3(-54, 3.4, 8), chest: new V3(68, 4, -44), nest: new V3(-44, 0, 62), grove: new V3(-74, 0, -34), lake: new V3(-8, 0, 20), roost: new V3(38, 0, 6) };
const N = 250, CELL = 1.16, X0 = -N * CELL / 2, W = N + 1;

function shape(x, z) {
  const r = Math.hypot(x, z); let h = 1.7 + 3.1 * fbm(x * .024 + 4, z * .024, 4) + .5 * noise(x * .13, z * .13); const wob = noise(x * .06, z * .06) * .16 + noise(x * .17, z * .17) * .05;
  h += smooth(-20, -84, z + noise(x * .03, 3) * 14) * 16 + smooth(88, 134, r + noise(x * .04, z * .04) * 12) * 30;                       // the bank it slid down, and the edges
  const pool = (cx, cz, a, b, d) => { const q = Math.hypot((x - cx) / a, (z - cz) / b) + wob; if (q < 1.12) h = lerp(-d, Math.max(h, .5), smooth(.62, 1.12, q)); };
  h = lerp(1.35, h, smooth(10, 26, Math.hypot(x - SPOT.start.x, (z - SPOT.start.z) * 1.2))); h = lerp(1.2, h, smooth(20, 38, Math.hypot(x - SPOT.hand.x, z - SPOT.hand.z))); h = lerp(.8, h, smooth(26, 44, Math.hypot(x - SPOT.chest.x, z - SPOT.chest.z)));
  pool(-8, 21, 36, 21, 3.2); pool(43, 50, 15, 11, 2.2); pool(-86, 34, 13, 17, 2.4); pool(34, -4, 12, 9, 1.8); pool(-24, 74, 9, 7, 1.4); pool(16, 88, 10, 8, 1.6);
  const n = Math.hypot(x - SPOT.nest.x, z - SPOT.nest.z); h = Math.max(h, 9.5 - n * .62 + noise(x * .3, z * .3) * .7) - 5 * smooth(3.4, 1, n);  // the ant hill
  return h;
}

export class Ground {
  constructor() {
    this.h = new Float32Array(W * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) this.h[j * W + i] = shape(X0 + i * CELL, X0 + j * CELL);
    const h = this.h, P = [], C = [], I = [], hf = THREE.DataUtils.toHalfFloat, hm = new Uint16Array(W * W * 4), tc = new Uint8Array(W * W * 4), c = col('#fff'), K = { soil: col('#6b4a2c'), dark: col('#33231a'), moss: col('#4d6a24'), gold: col('#7d7a34'), sand: col('#8d7350') }; this.ny = new Float32Array(W * W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, x = X0 + i * CELL, z = X0 + j * CELL, y = h[k], gx = (h[Math.min(N, i + 1) + j * W] - h[Math.max(0, i - 1) + j * W]) / (2 * CELL), gz = (h[i + Math.min(N, j + 1) * W] - h[i + Math.max(0, j - 1) * W]) / (2 * CELL), s = Math.hypot(gx, gz); this.ny[k] = 1 / Math.hypot(1, s);
      const n = fbm(x * .05, z * .05, 3); c.copy(K.soil).lerp(K.dark, clamp(.45 - n * 1.3)).lerp(K.sand, smooth(1.4, .2, y) * .5); P.push(x, y, z); C.push(c.r, c.g, c.b); c.copy(K.moss).lerp(K.gold, clamp(.3 + n)); const cov = smooth(.5, 1.5, y) * smooth(1.25, .6, s) * smooth(-.35, .05, n + .12);
      hm[k * 4] = hf(y); hm[k * 4 + 1] = hf(cov); hm[k * 4 + 3] = hf(1); tc.set([Math.sqrt(c.r) * 255, Math.sqrt(c.g) * 255, Math.sqrt(c.b) * 255, 255], k * 4); if (i < N && j < N) I.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); this.mesh = seen(mesh(g, surf('soil', { vc: true, bump: .5, scale: 1.25, see: false }))); this.mesh.castShadow = false;
    const T = (d, t) => { const x = new THREE.DataTexture(d, W, W, THREE.RGBAFormat, t); x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; return x; }; this.map = T(hm, THREE.HalfFloatType); this.tint = T(tc, THREE.UnsignedByteType); this.rect = [X0 - CELL / 2, X0 - CELL / 2, CELL * W, CELL * W];
  }
  at(x, z) { const u = clamp((x - X0) / CELL, 0, N - .001), v = clamp((z - X0) / CELL, 0, N - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i, h = this.h; return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + W] - h[k]) * b : h[k + W + 1] + (h[k + W] - h[k + W + 1]) * (1 - a) + (h[k + 1] - h[k + W + 1]) * (1 - b); }
  d(x, y, z) { const h = this.at(x, z); if (h < 0) return Math.min(y, (y - h) * 2); const i = clamp((x - X0) / CELL + .5, 0, N) | 0, j = clamp((z - X0) / CELL + .5, 0, N) | 0; return (y - h) * this.ny[j * W + i]; } // small things stand on water, so its skin counts as floor
  wet(x, z) { return this.at(x, z) < -.12; }
}
