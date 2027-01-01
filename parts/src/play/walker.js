// Bodies that move. A body never knows who is driving it: you, its own brain or a test all call step(dt, want).
// want is a world-space velocity. Walkers stick to any surface, upside down included. Flyers don't.
import { THREE, V3, M4, Quat, UP, clamp, lerp, damp, flat } from '../engine/math.js';
import { Legs } from '../engine/legs.js';

const _a = new V3(), _n = new V3(), _q = new V3(), _r = new V3(), _m = new M4(), G = new V3(0, -30, 0);
const face = (q, f, up) => { _r.crossVectors(up, f).normalize(); _a.crossVectors(f, _r); q.setFromRotationMatrix(_m.makeBasis(_r, _a, f)); };
const PAST = 90; // how many steps back anyone can be rewound, a tenth of a second each

class Body {
  constructor(m, world, o = {}) { this.m = m; this.who = m.who; this.w = world; this.k = o.k ?? 1; this.speed = o.speed ?? 12; this.size = o.size ?? 1.6 * this.k; this.pos = m.root.position; this.q = m.root.quaternion; this.up = new V3(0, 1, 0); this.fwd = new V3(0, 0, 1); this.v = new V3(); this.st = { speed: 0, turn: 0 }; this.air = false; this.past = []; this.pt = 0; this.clock = 1; m.root.scale.setScalar(this.k); m.root.userData.who = m.who; this.o = o; }
  remember(dt) { this.pt += dt; if (this.pt > .1) { this.pt = 0; this.past.push([this.pos.clone(), this.up.clone(), this.fwd.clone()]); if (this.past.length > PAST) this.past.shift(); } }
  rewind(dt) { const P = this.past; if (!P.length) return false; this.pt -= dt; while (this.pt < -.1 && P.length > 1) { this.pt += .1; P.pop(); } const [p, u, f] = P.at(-1), k = clamp(-dt * -12); _a.copy(this.pos); this.pos.lerp(p, k); this.up.lerp(u, k).normalize(); this.fwd.lerp(f, k); flat(this.fwd, this.up).normalize(); this.v.copy(this.pos).sub(_a).divideScalar(Math.max(Math.abs(dt), .001)); return true; } // the last few seconds, backwards
}

export class Walker extends Body {
  constructor(m, world, o = {}) { super(m, world, o); const k = this.k; this.h = (o.h ?? .62) * k; this.e = (o.e ?? .75) * k; if (m.legs) this.legs = new Legs(m.legs.map(l => ({ ...l, hip: l.hip.map(a => a * k), foot: l.foot.map(a => a * k), r: l.r * k, len: (l.len ?? 2.1) * k })), { ...m.legO, stride: (m.legO?.stride ?? 1) * k, reach: (m.legO?.reach ?? 1) * k, lift: (m.legO?.lift ?? .35) * k }); }
  place(p, dir) { this.pos.copy(p); this.w.snap(this.pos, 8); this.w.normal(this.pos, this.up, this.e); this.fwd.copy(dir ?? _a.set(0, 0, 1)); flat(this.fwd, this.up); if (this.fwd.lengthSq() < .01) this.fwd.set(1, 0, 0); this.fwd.normalize(); this.air = false; this.v.set(0, 0, 0); this.past.length = 0; face(this.q, this.fwd, this.up); this.legs?.place(this.pos, this.q, this.up, this.w); return this; }
  step(dt, want, grip = 11) {
    if (dt <= 0) return; const { pos, up, v, w } = this, l = want.length();
    if (!this.air) {
      _a.copy(want); flat(_a, up); if (l > .01 && _a.lengthSq() > 1e-5) _a.setLength(l); v.lerp(_a, 1 - Math.exp(-grip * dt)); flat(v, up); const n = Math.max(1, Math.ceil(v.length() * dt / (.4 * this.k))), h = dt / n;
      for (let i = 0; i < n; i++) { pos.addScaledVector(v, h); _q.copy(pos).addScaledVector(up, this.h); const d = w.at(_q); w.normal(_q, _n, this.e); if (d > this.h * 3) { this.air = true; break; } pos.addScaledVector(_n, clamp(this.h - d, -.5 * this.k, .5 * this.k)); if (this.o.upright) _n.lerp(UP, this.o.upright).normalize(); up.lerp(_n, 1 - Math.exp(-(this.o.upright ? 4 : 13) * h)).normalize(); } // something very tall stays upright, whatever is under its feet
    } else {
      v.addScaledVector(G, dt); if (l > .01) { v.x = damp(v.x, want.x, 1.6, dt); v.z = damp(v.z, want.z, 1.6, dt); } const n = Math.max(1, Math.ceil(v.length() * dt / (.6 * this.k))), h = dt / n; for (let i = 0; i < n && this.air; i++) { pos.addScaledVector(v, h); _q.copy(pos).addScaledVector(up, this.h * .5); const d = w.at(_q); if (d < this.h * .62) { w.normal(_q, _n, this.e); if (v.dot(_n) < .5) { this.land = -v.dot(_n); this.air = false; up.copy(_n); pos.addScaledVector(_n, this.h - d - this.h * .5); flat(v, _n).multiplyScalar(.5); } } } if (this.air) { up.lerp(UP, 1 - Math.exp(-2.5 * dt)).normalize(); if (pos.y < (w.bottom ?? -30)) { pos.y = w.bottom === undefined ? 40 : w.top(pos.x, pos.z) + 4; v.set(0, 0, 0); } }
    }
    const s = v.length(); _a.copy(v); flat(_a, up); if (_a.lengthSq() > .3 && !(this.strafe && !this.air)) { _a.normalize(); this.aimAt(_a, dt, 9); } else if (this.strafe) this.aimAt(this.strafe, dt, 12); else { flat(this.fwd, up).normalize(); this.st.turn = damp(this.st.turn, 0, 8, dt); } this.st.speed = damp(this.st.speed, s / this.k, 12, dt);
  }
  aimAt(d, dt, k = 9) { _a.copy(d); flat(_a, this.up); if (_a.lengthSq() < 1e-4) return; _a.normalize(); _r.crossVectors(this.fwd, _a); const s = _r.dot(this.up); if (this.fwd.dot(_a) < -.95) this.fwd.addScaledVector(_r.crossVectors(this.up, this.fwd), .3); this.fwd.lerp(_a, 1 - Math.exp(-k * dt)); flat(this.fwd, this.up); if (this.fwd.lengthSq() < 1e-5) this.fwd.copy(_a); this.fwd.normalize(); this.st.turn = damp(this.st.turn, clamp(s, -1, 1), 8, dt); }
  jump(power, dir) { if (this.air) return false; this.air = true; this.v.addScaledVector(this.up, power); if (dir) this.v.add(dir); this.pos.addScaledVector(this.up, .3 * this.k); return true; }
  knock(v) { this.air = true; this.v.copy(v); this.pos.addScaledVector(this.up, .5 * this.k); }
  draw(dt, limbs) { const m = this.m; if (!m.root.visible) return; face(this.q, this.fwd, this.up); m.pose(dt, this.st); for (const p of m.worn ?? []) p.pose(dt, this.st); if (this.legs) { this.legs.update(Math.abs(dt), this.pos, this.q, this.up, this.w, this.v, this.air); if (!m.tuck) this.legs.draw(limbs, this.pos, this.q, this.up, m.c1, m.c2, m.veins?.leg); } }
}

export class Flyer extends Body {
  constructor(m, world, o = {}) { super(m, world, { speed: 20, ...o }); this.fly = true; this.bank = 0; this.pitch = 0; }
  place(p, dir) { this.pos.copy(p); if (dir) this.fwd.copy(dir).normalize(); this.v.set(0, 0, 0); this.past.length = 0; return this; }
  step(dt, want, grip = 2.6) {
    if (dt <= 0) return; const { pos, v, w } = this; v.lerp(want, 1 - Math.exp(-grip * dt)); const n = Math.max(1, Math.ceil(v.length() * dt / this.k)), h = dt / n; for (let i = 0; i < n; i++) { pos.addScaledVector(v, h); const d = w.at(pos) - this.size; if (d < 0) { w.normal(pos, _n, 1); pos.addScaledVector(_n, -d); const s = v.dot(_n); if (s < 0) v.addScaledVector(_n, -s * 1.3); } }
    pos.y = Math.min(pos.y, (w.ceiling?.(pos) ?? 92) + (this.o.over ?? 0)); _a.copy(this.strafe ?? v); _a.y *= this.strafe ? 1 : .5; if (_a.lengthSq() > .5) { _a.normalize(); _r.crossVectors(this.fwd, _a); this.bank = damp(this.bank, clamp(-_r.y * 2.2, -.9, .9), 5, dt); this.fwd.lerp(_a, 1 - Math.exp(-5 * dt)).normalize(); } else this.bank = damp(this.bank, 0, 4, dt); this.st.bank = this.bank; this.st.turn = -this.bank; this.st.pitch = damp(this.st.pitch ?? 0, clamp(v.dot(this.fwd) * .012, -.3, .4), 4, dt); this.st.speed = v.length();
  }
  aimAt() {} jump() { return false; } knock(v) { this.v.copy(v); }
  draw(dt) { if (!this.m.root.visible) return; _n.copy(this.fwd); _n.y *= .6; _n.normalize(); this.up.set(0, 1, 0); face(this.q, _n, this.up); this.m.pose(dt, this.st); for (const p of this.m.worn ?? []) p.pose(dt, this.st); }
}
