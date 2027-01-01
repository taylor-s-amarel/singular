// The virus. During the war the AI wrote demons: small minds that get into a body the same way you do.
// Everybody here moves through other bodies, because nobody here is only one animal. A demon shuts the door behind it, keeps the body and uses it to hurt.
// Three ways to help: shine earth until the body is back before it happened (the demon jumps out and looks for the next one),
// burn it out with fire (that hurts the body), or slip in yourself, find the animal's own pulse and push it out for good.
import { V3, UP, clamp, damp } from '../engine/math.js';
import { halo, glow } from '../engine/mats.js';
import { Trail } from '../engine/fx.js';
import { EARTH, FIRE } from '../engine/moods.js';

export const RED = '#ff3b26';
const _a = new V3(), _b = new V3(), R = Math.random;

export class Virus {
  constructor(g) { this.g = g; this.most = 7; this.cured = 0; this.awake = false; this.pulse = null; this.red = glow(RED, 3); this.out_ = [0, 1, 2].map(() => { const h = halo(RED, 3, 1.3), t = new Trail(20, .24, RED, 2.6); h.visible = t.mesh.visible = false; g.scene.add(h, t.mesh); return { h, t, p: h.position, v: new V3(), on: 0 }; }); }
  get count() { let n = 0; for (const c of this.g.all) if (c.sick && !c.dead) n++; return n; }
  give(c, strong = false, now = false) { if (c.K.machine || c.dead || c.sick) return false; c.sick = strong || now ? 1 : .01; c.strong = strong; c.back = c.burn = c.rest = 0; this.paint(c); return true; }
  paint(c) { c.m.veins?.set(c.sick ? RED : c.tone ?? '#ffc45a', c.sick ? 1.3 : .5); } // the gold in its body goes red, wire by wire

  drive(c, h) { // what a demon wants is everybody. Until it finds somebody, it goes on with the job it had in the war
    const g = this.g, me = g.you.c, p = c.pos, sp = c.b.speed, st = c.b.st; st.bite = damp(st.bite ?? 0, 0, 5, h); c.rest = Math.max(0, (c.rest ?? 0) - h); c.want.set(0, 0, 0); if (c.sick < 1) { c.sick += h * .33; if (c.sick >= 1) { c.sick = 1; g.sound.demon(p); } c.want.set((R() - .5) * sp, 0, (R() - .5) * sp); return; }
    let q = null, best = c.strong ? 36 : 25; if (c.rest <= 0 && this.awake && (!c.zone || c.zone.i === 0 || g.won > 0)) for (const o of g.all) { if (o === c || o.dead || o.sick || o.K.machine || (o.b.fly && !c.b.fly) || (o === g.home && me !== o)) continue; const d = o.pos.distanceTo(p) * (o === me ? .75 : 1); if (d < best) { best = d; q = o; } }
    if (!q) { const a = Math.floor(c.sweep = (c.sweep ?? 0) + h * .35), s = a % 2 ? 1 : -1; c.toward(c.home.x + s * 11, c.home.z + ((a % 6) - 3) * 4, sp * (c.rest > 0 ? 1 : .6), c.b.fly ? 12 : undefined); return; }
    const d = c.toward(q.pos.x, q.pos.z, sp * (c.strong ? 1.75 : 1.2) * (d2(c, q) < 12 ? 1.15 : .8), q.pos.y + (c.b.fly ? 1 : 0)); st.bite = d < 7 ? 1 : .2; if (q === me) g.taught('sick', 'Something is wrong with that one. It moves as if somebody else were pulling its legs.', 7); if (!c.b.fly && !c.b.air && d < 10 && d > 4 && c.K.size < 2 && R() < h * 1.6) c.b.jump(10, _a.copy(c.want).multiplyScalar(.7));
    if (d < 1.1 + (q.b.size + c.b.size) * .72) { st.bite = 1; c.rest = c.strong ? 2.4 : 3.4; if (q === me) g.hurt(1, c, true); else if (this.count < this.most && this.give(q)) { g.fx.glow(q.mid(_a), 24, RED, 5); g.sound.demon(q.pos); } }
  }
  lit(c, dt, m) { // your light is on it
    if (m[EARTH] > .5) { c.back += dt; if (c.back > (c.strong ? 6 : 2.2)) this.heal(c, 'light'); } else c.back = Math.max(0, c.back - dt * .4);
    if (m[FIRE] > .5) { c.burn += dt; if (c.burn > 2.2) { c.burn = 0; c.hit(1, null, 'fire'); if (!c.dead && (!c.strong || c.hp <= 4)) this.heal(c, 'fire'); } } else c.burn = Math.max(0, c.burn - dt * .4);
  }
  heal(c, how) { // it is one of everybody again
    const g = this.g, p = c.mid(new V3()); c.sick = 0; c.strong = false; c.back = c.burn = c.rest = 0; c.goal = null; c.fear = 0; this.paint(c); this.cured++; g.fx.glow(p, 46, '#ffc45a', 2.6); g.fx.ring(c.pos, 9, '#ffc45a', .8, .3); g.fever(-.16); g.sound.chime(); let n = 0; for (const o of g.all) if (o !== c && !o.dead && !o.K.machine && !o.sick && n < 8 && o.pos.distanceTo(p) < 46) { n++; o.called = 2.5; g.fx.beam(p.clone(), o.mid(_b), '#ffc45a', .06, .9, 3.5, .02); }
    if (how === 'light') { this.loose(p, c); g.taught('demon', 'It jumped out. Hit it with your lasers before it finds somebody else.', 6); } else { g.fx.hot(p, 40, { color: RED, k: 5, size: .13, speed: 13, life: .6 }); g.sound.demon(p, 1.5); }
  }
  loose(p, from) { const q = this.out_.find(o => o.on <= 0); if (!q) return; q.on = 8; q.wait = 1.1; q.from = from; q.p.copy(p).addScaledVector(UP, 1.2); q.v.set((R() - .5) * 12, 15, (R() - .5) * 12); q.t.reset(q.p); q.h.visible = q.t.mesh.visible = true; this.g.sound.demon(q.p, 1.4); }
  shot(p, dir, range) { let best = range, k = null; for (const q of this.out_) if (q.on > 0) { _a.copy(q.p).sub(p); const t = _a.dot(dir); if (t > 0 && t < best && Math.sqrt(Math.max(0, _a.lengthSq() - t * t)) < 1.1 + t * .02) { best = t; k = q; } } if (k) { this.end(k); this.g.taught('gone', 'Gone for good.', 3); } return k ? best : -1; }
  end(q) { q.on = 0; q.h.visible = q.t.mesh.visible = false; this.g.fx.hot(q.p, 36, { color: RED, k: 6, size: .12, speed: 15, life: .5 }); this.g.fx.glow(q.p, 34, RED, 7); this.g.sound.demon(q.p, 1.3); }

  update(dt) { // demons without a body, looking for one
    const g = this.g, M = g.moods, me = g.you.c; for (const q of this.out_) if (q.on > 0) { const h = dt * Math.max(0, M.rate(q.p)); q.on -= h; q.wait -= h; let best = 52, t = null; for (const c of g.all) { if (c.dead || c.sick || c.K.machine || c === q.from || (c === g.home && me !== c)) continue; const d = c.pos.distanceTo(q.p) * (c === me ? .8 : 1); if (d < best) { best = d; t = c; } }
      if (q.wait < 0 && t) { t.mid(_b).sub(q.p).normalize().multiplyScalar(14); _b.x += Math.sin(g.time * 9) * 6; _b.y += Math.cos(g.time * 7) * 5; _b.z += Math.sin(g.time * 8 + 2) * 6; q.v.lerp(_b, 1 - Math.exp(-3.2 * h)); } else q.v.y -= 9 * h; q.p.addScaledVector(q.v, h); const d = g.world.at(q.p); if (d < .9) { g.world.normal(q.p, _a, .6); q.p.addScaledVector(_a, .9 - d); const s = q.v.dot(_a); if (s < 0) q.v.addScaledVector(_a, -1.6 * s); }
      q.t.push(q.p); q.h.scale.setScalar(2.4 + 1.5 * R()); if (t && q.wait < 0 && t.mid(_b).distanceTo(q.p) < t.b.size * .7 + .6) { q.on = 0; q.h.visible = q.t.mesh.visible = false; g.fx.glow(t.mid(_b), 30, RED, 5); if (t === me) { this.give(t, false, true); this.begin(t); g.say('It got into you. Find your own pulse.', 4); } else this.give(t); } else if (q.on <= 0) this.end(q); }
    const base = Math.min(1, this.count * .1); if (g.web.fever < base) g.web.fever = Math.min(base, g.web.fever + dt * .05);
  }

  // ---- you and a demon in the same body. Press slip whenever the ring closes
  begin(c) { c.sick = 1; this.paint(c); this.pulse = { c, t: 0, T: c.strong ? .92 : 1.08, need: c.strong ? 7 : 4, n: 0, bad: 0, b: 0, hit: true }; this.g.taught('pulse', `<b>There is somebody else in here.</b> Press ${this.g.ui.key('slip')} every time the ring closes.`, 7); }
  fight(dt, I) {
    const P = this.pulse, g = this.g; if (!P) return; if (g.you.c !== P.c || !P.c.sick) { this.pulse = null; g.ui.pulse(null); return; } P.t += dt; const x = P.t / P.T, near = Math.round(x), off = Math.abs(x - near) * P.T, b = Math.floor(x - .2);
    if (b > P.b) { if (!P.hit && b > 1) { P.bad += .5; } P.hit = false; P.b = b; } if (Math.floor(x) > (P.tick ?? 0)) { P.tick = Math.floor(x); g.sound.beat(P.n / P.need); g.fx.ring(P.c.pos, 3.4, '#ffc45a', .45, .6); }
    if (I.hit('slip') && near > 0) { if (off < .19 && !P.hit) { P.hit = true; P.n++; P.flash = 1; g.sound.beat(1, 1); g.fx.glow(P.c.mid(_a), 16, '#ffc45a', 9); } else if (off >= .19) { P.bad++; P.flash = -1; g.eye.shake = .5; g.v.p.ab = 2; g.sound.demon(P.c.pos); } }
    P.flash = damp(P.flash ?? 0, 0, 5, dt); if (P.n >= P.need) { this.pulse = null; g.ui.pulse(null); this.heal(P.c, 'inside'); g.healed(P.c); return; } if (P.bad >= 4) { this.pulse = null; g.ui.pulse(null); g.out('It threw you out.'); return; } g.ui.pulse(x - Math.floor(x), P);
  }
}
const d2 = (a, b) => a.pos.distanceTo(b.pos);
