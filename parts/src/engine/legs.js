// Legs that find their own footing on any surface, upside down included. Drawn by the shared Limbs pool.
import { V3, Quat, clamp, lerp } from './math.js';

const _a = new V3(), _b = new V3(), _n = new V3(), _h = new V3(), _k = new V3(), _u = new V3(), _m = new V3(), _q = new Quat();
export class Legs { // defs: { hip:[x,y,z], foot:[x,y,z], up: how high the knee rides, r: thickness, paw: how long the foot is, set: 0|1 which group steps together }
  constructor(defs, o = {}) { this.o = { stride: .9, lift: .35, time: .09, tip: .5, ...o }; this.L = defs.map(d => ({ ...d, hip: new V3(...d.hip), foot: new V3(...d.foot), p: new V3(), a: new V3(), b: new V3(), t: 1 })); this.ready = false; }
  goal(l, pos, q, up, world, vel, lead, out) { out.copy(l.foot).applyQuaternion(q).add(pos); if (vel) out.addScaledVector(vel, lead); if (world) { _a.copy(out).addScaledVector(up, .7 * this.o.reach || .7); world.snap(_a, 3); if (_a.distanceTo(out) < (this.o.reach || 1) * 1.6) out.copy(_a); } return out; }
  place(pos, q, up, world) { for (const l of this.L) { this.goal(l, pos, q, up, world, null, 0, l.p); l.t = 1; } this.ready = true; }
  update(dt, pos, q, up, world, vel, air) {
    if (!this.ready) this.place(pos, q, up, world); const o = this.o, sp = vel.length(), time = clamp(o.stride / Math.max(sp, .1) * .55, .045, o.time * 1.7);
    if (air) { for (const l of this.L) { _b.copy(l.foot).multiplyScalar(.86).applyQuaternion(q).add(pos).addScaledVector(up, -.12 * o.stride); l.p.lerp(_b, 1 - Math.exp(-16 * dt)); if (l.p.distanceTo(_b) > o.stride * 2) l.p.copy(_b); l.t = 1; } return; }
    const busy = [0, 0]; for (const l of this.L) if (l.t < 1) busy[l.set]++;
    for (const l of this.L) {
      if (l.t >= 1) { _b.copy(l.foot).applyQuaternion(q).add(pos); const far = l.p.distanceTo(_b), lim = sp > .4 ? o.stride * .62 : o.stride * .34; if (far > o.stride * 3.4) { this.goal(l, pos, q, up, world, null, 0, l.p); continue; } if (far > lim && !busy[1 - l.set]) { this.goal(l, pos, q, up, world, vel, time * 1.55, l.b); l.a.copy(l.p); l.t = 0; busy[l.set]++; } }
      if (l.t < 1) { l.t = Math.min(1, l.t + dt / time); const k = l.t * l.t * (3 - 2 * l.t); l.p.lerpVectors(l.a, l.b, k).addScaledVector(up, Math.sin(Math.PI * l.t) * o.lift); if (l.t >= 1) l.p.copy(l.b); }
    }
  }
  draw(limbs, pos, q, up, c1, c2, v) { // hip to knee to ankle to foot
    for (const l of this.L) { _h.copy(l.hip).applyQuaternion(q).add(pos); _m.addVectors(_h, l.p).multiplyScalar(.5); _k.subVectors(l.p, _h); const d = _k.length(), full = l.len ?? 2.1; _u.copy(up).multiplyScalar(Math.sqrt(Math.max(.02, (full * full - d * d) * .25)) * (l.up ?? .8) + .06); _k.copy(_h).lerp(l.p, .36).add(_u); _n.copy(_h).lerp(l.p, .82).addScaledVector(_u, .28); limbs.add(_h, _k, l.r, c1, v); limbs.add(_k, _n, l.r * .74, c2 ?? c1, v); limbs.add(_n, l.p, l.r * .42, c2 ?? c1, v); const w = l.paw ?? this.o.paw; if (w) { _h.set(0, 0, 1).applyQuaternion(q); _k.copy(l.p).addScaledVector(_h, -w * .22).addScaledVector(up, l.r * .22); _n.copy(l.p).addScaledVector(_h, w * .78).addScaledVector(up, l.r * .12); limbs.add(_k, _n, l.r * (l.pad ?? .62), this.o.pawC ?? c2 ?? c1, null); } } // a paw or a hoof, flat on the ground
  }
}
