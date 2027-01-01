// You are the thread. Whoever you touch is tied to you: some walk behind you, some stay where you put them and hold on.
// posts: the ones who hold, in order. tail: the ones who follow. Between two posts is a link; demons bite links, and plucking the thread shakes them off.
import { THREE, V3, clamp, lerp, damp } from '../engine/math.js';
import { surf } from '../engine/mats.js';

const _a = new V3(), _b = new V3(), _c = new V3(), _t = new V3(), _s = new V3(), _u = new V3(), UPV = new V3(0, 1, 0), R = Math.random, SIDES = 5;
export const FLOW = { gold: ['Gold', '#ffc45a', [1, .62, .16]], water: ['Water', '#3ff0d2', [.2, 1, .85]], warmth: ['Warmth', '#ff8a3c', [1, .42, .08]], light: ['Light', '#fff4c8', [1, .95, .7]], still: ['Stillness', '#9fdcff', [.5, .8, 1]] };

export class Rope { // many lines in one mesh, made new every frame
  constructor(max = 620) { const n = max * SIDES; this.max = max; this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); this.S = new Float32Array(n); this.R = new Float32Array(n); this.I = new Uint16Array(max * SIDES * 6); const g = this.g = new THREE.BufferGeometry(), at = (k, a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }; at('position', this.P, 3); at('normal', this.N, 3); at('rs', this.S, 1); at('rr', this.R, 1); g.setIndex(new THREE.BufferAttribute(this.I, 1)); this.un = { uW: { value: new Float32Array(6).fill(-999) }, uK: { value: Array.from({ length: 6 }, () => new V3()) }, uBr: { value: 1 } };
    this.m = new THREE.Mesh(g, surf('float ph=fract(vRs*.055-uTime*.55); vec3 c=mix(vec3(1.,.50,.09),vec3(1.,.045,.02),vRr),wv=vec3(0.); for(int i=0;i<6;i++) wv+=uK[i]*exp(-abs(vRs-uW[i])*.34); A=c*.35; M=.5; R=.32; E+=c*(.42+1.0*exp(-ph*7.)+vRr*(1.2+.9*sin(uTime*26.+vRs*2.)))*uBr+wv*5.;', { see: false, raw: true, tag: 'rope', uniforms: this.un, vpars: 'attribute float rs,rr; varying float vRs,vRr;', vert: 'vRs=rs; vRr=rr;', pars: 'varying float vRs,vRr; uniform float uW[6],uBr; uniform vec3 uK[6];' })); this.m.frustumCulled = false; this.m.castShadow = true; }
  begin() { this.n = 0; this.i = 0; }
  line(Q, r, red, s0, ds) { // Q: points, r: how thick, s: how far from you
    const n = Q.length; if (n < 2 || this.n + n > this.max) return; const { P, N, S, R: RR, I } = this; let s = s0; for (let k = 0; k < n; k++) { _t.subVectors(Q[Math.min(n - 1, k + 1)], Q[Math.max(0, k - 1)]).normalize(); _s.crossVectors(_t, UPV); if (_s.lengthSq() < 1e-4) _s.set(1, 0, 0); _s.normalize(); _u.crossVectors(_s, _t); if (k) s += Q[k].distanceTo(Q[k - 1]) * ds; for (let j = 0; j < SIDES; j++) { const a = j / SIDES * 6.2832, c = Math.cos(a), d = Math.sin(a), o = (this.n + k) * SIDES + j, x = _s.x * c + _u.x * d, y = _s.y * c + _u.y * d, z = _s.z * c + _u.z * d; P[o * 3] = Q[k].x + x * r; P[o * 3 + 1] = Q[k].y + y * r; P[o * 3 + 2] = Q[k].z + z * r; N[o * 3] = x; N[o * 3 + 1] = y; N[o * 3 + 2] = z; S[o] = s; RR[o] = typeof red === 'function' ? red(k / (n - 1)) : red; if (k < n - 1) { const A = (this.n + k) * SIDES + j, B = (this.n + k) * SIDES + (j + 1) % SIDES; I[this.i++] = A; I[this.i++] = A + SIDES; I[this.i++] = B; I[this.i++] = B; I[this.i++] = A + SIDES; I[this.i++] = B + SIDES; } } } this.n += n; }
  end() { const g = this.g; g.setDrawRange(0, this.i); for (const k of ['position', 'normal', 'rs', 'rr']) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * SIDES * a.itemSize); a.needsUpdate = true; } g.index.clearUpdateRanges(); g.index.addUpdateRange(0, this.i); g.index.needsUpdate = true; }
}

export class Thread {
  constructor(g) { this.g = g; this.posts = []; this.tail = []; this.waves = []; this.path = []; this.reach = 36; this.cap = 5; this.cool = 0; this.head = new V3(0, 0, -1); this.flow = 'gold'; this.have = ['gold']; this.rope = new Rope(); g.scene.add(this.rope.m); this.pts = Array.from({ length: 26 }, () => Array.from({ length: 13 }, () => new V3())); this.pull = 0; }
  get count() { return this.posts.length + this.tail.length; }
  clear() { for (const b of [...this.posts, ...this.tail]) { b.mode = 'free'; b.home.copy(b.pos); } this.posts = []; this.tail = []; }
  // ---- who is on it
  tie(b) { if (b.mode !== 'free' || b.sick) return false; if (this.count >= this.cap) { this.g.taught('full', 'Your thread can hold no more right now. Every heart you find makes it stronger.', 5); return false; } b.mode = 'follow'; this.tail.push(b); this.g.onTie(b); return true; }
  drop(b) { for (const L of [this.posts, this.tail]) { const i = L.indexOf(b); if (i >= 0) { L.splice(i, 1); if (L === this.posts && i > 0) this.posts[i - 1].cut = false; } } }
  trail(i, out = this.tq ??= new V3()) { // where number i walks: beside you, left and right in turns, so that you can see where you are going
    const y = this.g.you, f = this.head, n = Math.max(0, Math.round(i) - 1), s = n % 2 ? 1 : -1, k = n >> 1, side = s * (y.size + 4.2 + k * 4.6), back = 1.5 + k * 1.4 - (n % 2) * 1.6; out.set(y.pos.x - f.x * back - f.z * side, 0, y.pos.z - f.z * back + f.x * side); out.y = this.g.G.dry.top(out.x, out.z); return out; }
  reel(b) { const q = this.trail(b.place ?? 1).clone(); this.g.fx.beam(b.mid(_a).clone(), q.clone(), '#ffc45a', .1, .3, 4); b.b.place(_b.copy(q).setY(q.y + (b.b.fly ? 5 : .5)), _c.set(R() - .5, 0, R() - .5)); b.b.v.set(0, 0, 0); }
  long(a, b) { return this.reach * Math.max(a?.K.long ?? 1, b?.K.long ?? 1); }
  // the one next to you stays here and holds on
  put() {
    const g = this.g, y = g.you, L = this.posts.at(-1), at = y.pos.clone(); if (y.K.giant) { at.y = g.G.dry.top(at.x, at.z); if (this.tail[0] && !this.tail[0].on) { const q = this.tail[0]; q.on = true; q.b.place(_b.copy(at).setY(at.y + .6), _c.set(0, 0, 1)); } } const b = this.tail[0] ?? (g.canPut(at, L, y) ? null : g.copy()); if (!b) { g.say(this.posts.length ? 'Nobody is left to stay here. Touch somebody, or end where you began.' : 'Nobody is with you yet. Touch an animal, and it comes along.', 4); g.sound.beat?.(0, false); return false; }
    const w = g.canPut(at, L, b); if (w) { g.say(w, 3.5); g.sound.beat?.(0, false); return false; }
    this.tail.shift(); b.mode = 'post'; b.at = at; b.cut = false; b.bitten = 0; b.fill = 1; b.grip = 1; this.posts.push(b); g.sound.pluck(this.posts.length); g.fx.ring(at, 5, '#ffc45a', .7, .3); g.fx.glow(_a.copy(at).setY(at.y + 1), 22, '#ffc45a', 5); g.onPut(b); return true; }
  recall(quiet) { if (!this.posts.length) return; for (const b of this.posts) { b.mode = 'follow'; b.cut = false; b.bitten = 0; } this.tail = [...this.posts.reverse(), ...this.tail]; this.posts = []; if (!quiet) { this.g.sound.pluck(0); this.g.say('Everybody comes back to you.', 2.5); } }
  lose(b) { this.drop(b); b.mode = 'free'; b.home.copy(b.pos); } // it lets go, and is free again
  // ---- links: number i runs from posts[i] to posts[i + 1], the last one to you
  end(i) { return this.posts[i + 1] ?? this.g.you; }
  each(f) { for (let i = 0; i < this.posts.length; i++) f(this.posts[i], this.end(i), i); }
  point(i, t, out) { const P = this.pts[i], f = clamp(t) * 12, k = Math.min(11, Math.floor(f)); return out.lerpVectors(P[k], P[k + 1], f - k); }
  guarded(a, b) { return a.K.hold === 'guard' || b.K.hold === 'guard'; } hidden(a, b) { return a.K.hold === 'hide' || b.K.hold === 'hide'; }
  pluck(from, kind = this.flow) { if (!from && this.cool > 0) return; if (!from) { this.cool = .9; this.g.onPluck(kind); } const w = this.waves.length < 6 ? {} : this.waves.shift(); Object.assign(w, { s: from ? this.dist(from) : 0, d: 1, v: 95, kind, k: from ? .6 : 1, t: 0, from }); this.waves.push(w); if (from) this.waves.length < 6 && this.waves.push({ ...w, d: -1 }); this.g.sound.pluck(Math.max(1, this.posts.length), from ? .35 : 1, kind); }
  dist(b) { const i = this.posts.indexOf(b); return i < 0 ? 0 : this.node?.[i] ?? 0; } // how far along the thread somebody is
  update(dt) {
    const g = this.g, y = g.you, G = g.G.dry; this.cool = Math.max(0, this.cool - dt); _a.set(g.eye.dir.x, 0, g.eye.dir.z); if (_a.lengthSq() > .01) this.head.lerp(_a.normalize(), 1 - Math.exp(-2.2 * dt)).setY(0).normalize(); this.tail.forEach((b, i) => { b.place = i + 1; });
    // where every link hangs
    const n = this.posts.length, D = this.node = new Array(n + 1).fill(0); for (let i = n - 1; i >= 0; i--) { const a = this.posts[i], b = this.end(i), Q = this.pts[i], A = a.mid(_a), B = b.mid(_b), l = A.distanceTo(B); for (let k = 0; k <= 12; k++) { const t = k / 12, q = Q[k].lerpVectors(A, B, t); q.y -= Math.min(3.5, l * .06) * 4 * t * (1 - t); if (k && k < 12) { const h = G.top(q.x, q.z) + .35; if (q.y < h) q.y = h; if (a.shake > 0) q.y += Math.sin(g.time * 50 + k * 2) * a.shake * .5; } } a.len = l; a.shake = Math.max(0, (a.shake ?? 0) - dt * 2); D[i] = (i === n - 1 ? 0 : D[i + 1]) + l; }
    // waves run along it
    for (const w of this.waves) { const s0 = w.s; w.s += w.v * w.d * dt; w.t += dt; const lo = Math.min(s0, w.s), hi = Math.max(s0, w.s); for (let i = 0; i < n; i++) { if (D[i] > lo && D[i] <= hi) g.onWave(this.posts[i], w); const p = this.posts[i], from = i === n - 1 ? 0 : D[i + 1]; if (hi > from && lo < D[i]) { p.shake = .9; g.shakeOff(i, w, lo, hi, from, D[i]); if (!p.cut && p.bitten > 0) p.bitten = Math.max(0, p.bitten - .5); } } if (w.s > (D[0] ?? 0) + 12 || w.s < -12 || w.t > 4) w.dead = 1; } this.waves = this.waves.filter(w => !w.dead);
    const U = this.rope.un; for (let i = 0; i < 6; i++) { const w = this.waves[i]; U.uW.value[i] = w ? w.s : -999; const c = w ? FLOW[w.kind][2] : [0, 0, 0]; U.uK.value[i].set(...c).multiplyScalar(w ? w.k : 0); }
    // draw
    const rope = this.rope, far = g.cam.position.distanceTo(y.pos), th = .13 + far * .0022; rope.begin(); for (let i = 0; i < n; i++) { const a = this.posts[i], Q = this.pts[i], red = a.bitten, from = i === n - 1 ? 0 : D[i + 1]; if (a.cut) { const R0 = Q.slice(0, 5), R1 = Q.slice(8); rope.line(R0, th, 1, D[i], -1); rope.line(R1, th, 1, from + 9, -1); } else rope.line(Q, th * (1 + .5 * (a.tight ?? 0)), t => red * Math.exp(-Math.abs(t - (a.biteAt ?? .5)) * 5) + (a.tight > .97 ? .2 : 0), D[i], -1); }
    const me = y.mid(_c), T = this.line_ ??= Array.from({ length: 24 }, () => Array.from({ length: 7 }, () => new V3())), ends = this.ends ??= [new V3(), new V3()]; ends[0].copy(me); ends[1].copy(me); this.tail.forEach((b, i) => { if (i > 22 || !b.on) return; const Q = T[i], B = b.mid(_b), e = ends[i % 2]; for (let k = 0; k < 7; k++) { const t = k / 6, q = Q[k].lerpVectors(e, B, t); q.y -= .9 * 4 * t * (1 - t); if (k && k < 6) { const h = G.top(q.x, q.z) + .12; if (q.y < h) q.y = h; } } rope.line(Q, th * .3, 0, i * 3, 1); e.copy(B); }); rope.end();
  }
}
