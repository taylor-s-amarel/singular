// One connected island. Every patch of ground carries a few numbers; everything alive reads them and changes them.
// life: how green it is. wet. heat. food: what has died here. calm: how safe it feels. The grass draws straight from this map.
import { THREE, V3, clamp, lerp, rand, noise } from '../engine/math.js';
import { MU } from '../engine/moods.js';

const N = 64;
export class Web {
  constructor(ground, seed = 7) {
    this.g = ground; this.x0 = ground.rect[0]; this.s = ground.rect[2] / N; const n = N * N; this.life = new Float32Array(n); this.wet = new Float32Array(n); this.heat = new Float32Array(n); this.food = new Float32Array(n); this.base = new Float32Array(n); this.y = new Float32Array(n); this.t = 0; this.fever = 0; this.springs = []; // places that give water: { p, r, k() }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = this.x0 + (i + .5) * this.s, z = this.x0 + (j + .5) * this.s, y = ground.at(x, z); this.y[k] = y; this.base[k] = clamp(.62 - Math.max(y, 0) * .018 + .25 * noise(x * .03 + seed, z * .03)); this.wet[k] = this.base[k]; this.life[k] = clamp(this.base[k] + .12); }
    this.d = new Uint8Array(n * 4).fill(255); this.tex = new THREE.DataTexture(this.d, N, N, THREE.RGBAFormat); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; MU.tL.value = this.tex; this.paint();
  }
  cell(p) { const i = clamp((p.x - this.x0) / this.s, 0, N - 1) | 0, j = clamp((p.z - this.x0) / this.s, 0, N - 1) | 0; return j * N + i; }
  at(k, p) { return this[k][this.cell(p)]; }
  add(k, p, v, r = 3) { const f = this[k], R = Math.ceil(r / this.s), ci = Math.floor((p.x - this.x0) / this.s), cj = Math.floor((p.z - this.x0) / this.s); for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const w = 1 - Math.hypot(i - ci, j - cj) * this.s / (r + this.s); if (w > 0) f[j * N + i] = clamp(f[j * N + i] + v * w, 0, 1.4); } }
  poison(p, r, h) { const R = Math.ceil(r / this.s), ci = Math.floor((p.x - this.x0) / this.s), cj = Math.floor((p.z - this.x0) / this.s), { life, food } = this; for (let j = Math.max(0, cj - R); j <= Math.min(N - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(N - 1, ci + R); i++) if (Math.hypot(i - ci, j - cj) * this.s < r - 1) { const k = j * N + i; life[k] = lerp(life[k], .05, clamp(h * 1.5)); food[k] = 0; } } // nothing grows here as long as the tower sends
  seek(p, r, score, tries = 10) { let best = -1e9, out = null; for (let i = 0; i < tries; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r, x = p.x + Math.cos(a) * q, z = p.z + Math.sin(a) * q; if (Math.hypot(x, z) > 104) continue; _p.set(x, 0, z); const s = score(this.cell(_p), _p) - q * .006; if (s > best) { best = s; out = [x, z]; } } return out; }
  update(dt, moods) { // five times a second
    this.t += dt; if (this.t < .2) return; const h = this.t; this.t = 0; const { life, wet, heat, food, base, y } = this, t = this.tick = (this.tick ?? 0) + 1;
    for (const s of this.springs) this.add('wet', s.p, s.k() * h * .5, s.r);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = this.x0 + (i + .5) * this.s, z = this.x0 + (j + .5) * this.s; _p.set(x, Math.max(y[k], 0) + .6, z); const [f, c, w, e] = moods.at(_p), rate = 1 + 9 * f - c - .8 * w;
      const nb = (A, d) => (A[k] * 4 + A[i ? k - 1 : k] + A[i < N - 1 ? k + 1 : k] + A[j ? k - N : k] + A[j < N - 1 ? k + N : k]) / 8 * d + A[k] * (1 - d);
      heat[k] = clamp(lerp(nb(heat, .25), 0, .10 * h * (1 + 3 * c + 2 * w)) + f * .55 * h, 0, 1.2); wet[k] = clamp(lerp(nb(wet, .04), base[k] * (this.rain ? 1.3 : .82), .035 * h * (1 - c)) + w * .7 * h - f * .22 * h); const good = clamp(wet[k] * 1.7 - .22) + food[k] * .5;
      life[k] = clamp(life[k] + h * rate * ((good - life[k]) * .05 + .03 * life[k] * (1 - life[k])) - h * clamp(heat[k] - .72) * 1.1, .02, 1.25); if (e > .05) { life[k] = lerp(life[k], base[k] + .12, e * h * .8); heat[k] *= 1 - e * h; } food[k] = Math.max(0, food[k] - h * .012 * rate); }
    this.fever = clamp(this.fever - h * .006); this.paint();
  }
  paint() { const { d, life, wet, heat } = this; for (let k = 0; k < N * N; k++) { d[k * 4] = clamp(life[k] * .85) * 255; d[k * 4 + 1] = clamp(wet[k] * 1.15 - .1) * 255; d[k * 4 + 2] = clamp(heat[k]) * 255; } this.tex.needsUpdate = true; }
}
const _p = new V3();
