// Part one. Your first flight in the new body. Everything you do here is recorded; you'll see it again.
import { THREE, V3, TAU, clamp, lerp, damp, dampAng, smooth, rand, glow, halo, U, UP } from './core.js';
import { mesh, group, fuse, box, ball } from './shape.js';
import { makeFlyer, facet } from './bodies.js';
import { Trail } from './fx.js';

const v = new V3(), d = new V3(), r = new V3(), w = new V3(), e = new THREE.Euler(0, 0, 0, 'YXZ');

export class Flight {
  constructor(G) { this.G = G; this.world = G.canyon(); this.scene = this.world.scene; }
  build() {
    const g = this.g = group(this.scene), R = rand(14); this.me = makeFlyer(); g.add(this.me.root); this.tr = [0, 1].map(() => { const t = new Trail(13, .06, '#ff6a48', 2.2); g.add(t.mesh); return t; });
    this.wing = [makeFlyer(), makeFlyer()]; this.wing.forEach(m => g.add(m.root));
    this.hoops = []; const W = this.world; for (let s = 330, i = 0; s < W.shotS - 190; s += 118, i++) { const p = W.at(s), t = W.dir(s), ox = Math.sin(i * 1.9) * 13, oy = Math.cos(i * 1.3) * 7 + 1; r.crossVectors(t, UP).normalize(); const h = group(g); h.position.copy(p).addScaledVector(r, ox); h.position.y += oy; h.lookAt(v.copy(h.position).add(t)); const m = glow('#ff5a38', 3), hoop = mesh(new THREE.TorusGeometry(7.6, .13, 6, 44), m, false); h.add(hoop, mesh(fuse([-1, 1].map(q => [ball(.62, 8, 6), [q * 7.9, 0, 0], , [1.4, .8, 1], '#f6f1ea'])), facet)); this.hoops.push({ s, ox, oy, h, m, hoop, t: 0 }); }
    const G0 = new THREE.BufferGeometry(); G0.setAttribute('position', new THREE.Float32BufferAttribute(6, 3)); this.tracer = new THREE.Line(G0, new THREE.LineBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(4), transparent: true })); this.tracer.frustumCulled = false; this.tracer.visible = false; g.add(this.tracer); this.gun = halo('#ffd9a0', 9, 3); this.gun.position.copy(W.ledge).add(w.set(4.6, 1.1, 0)); this.gun.visible = false; g.add(this.gun);
  }
  enter() {
    const { G } = this; if (!this.g) this.build(); G.show(this.scene); G.sound.scene('flight', { court: .85, low: .5 }, 108, 'court'); G.sound.water(0); this.g.visible = true; this.world.motes.visible = true;
    Object.assign(this, { t: 0, s: 66, ox: 0, oy: .4, vx: 0, vy: 0, v: 0, boost: 0, fuel: 1, sx: 0, sy: 0, phase: 'fly', roll: 0, spin: 0, ht: 0, said: 0, rec: [], rt: 0, bump: 0, rings: 0, fast: 0 }); this.me.broken = 0; this.hoops.forEach(h => { h.t = 0; h.hoop.visible = true; h.m.color.set('#ff5a38').multiplyScalar(3); h.hoop.scale.setScalar(1); });
    this.place(.016); this.tr.forEach((t, i) => t.reset(this.me.wings[i].tip.getWorldPosition(v))); G.slow = 1; G.fade(1, 0, 1.4, '#ffffff'); G.ui.goal(''); G.rig.shake = 0;
    this.lines = [[2.2, 'This body is four hours old. It\'s the best one yet.'], [7.5, '{move} steers. Hold {act} to burn.']]; this.miles = [[430, 'The court is watching. Give them something to watch.'], [1000, "It doesn't get tired. Whoever you were before used to get tired."], [1560, 'There are people down there. They built the carrier, and your wings.'], [1960, "You've never flown this low."]];
  }
  exit() { this.g.visible = false; this.G.rig.roll = 0; this.G.ui.uncard(); }
  place(dt) {
    const W = this.world; W.at(this.s, v); W.dir(this.s, d); r.crossVectors(d, UP).normalize(); this.p = (this.p ?? new V3()).copy(v).addScaledVector(r, this.ox); this.p.y += this.oy;
    if (this.phase === 'fly') { const f = W.h(this.p.x, this.p.z) + 3.4; if (this.p.y < f && this.s > 300) { this.oy += f - this.p.y; this.p.y = f; this.vy = Math.max(this.vy, 4); } }
    w.copy(d).multiplyScalar(Math.max(this.v, 24)).addScaledVector(r, this.vx); w.y += this.vy; const l = w.length(); this.yaw = Math.atan2(w.x, w.z); this.pitch = -Math.asin(clamp(w.y / l, -1, 1)); this.bank = damp(this.bank ?? 0, this.vx / 34 + (this.sx || 0) * .3, 6, dt);
    e.set(this.pitch, this.yaw, this.bank * 1.05 + this.spin); this.me.root.rotation.copy(e); this.me.root.position.copy(this.p); this.me.pose(dt, { boost: this.fast, vy: this.vy, bank: this.bank }); this.me.root.updateMatrixWorld(true);
  }
  update(dt, real) {
    const { G, world: W } = this, I = G.input; this.t += dt; while (this.lines[0] && this.t > this.lines[0][0]) G.ui.say(this.lines.shift()[1]); while (this.miles[0] && this.s > this.miles[0][0]) G.ui.say(this.miles.shift()[1]);
    if (this.phase === 'fly') {
      const go = this.t > 2.4; this.sx = clamp(this.sx + I.lx * .0042, -1, 1); this.sy = clamp(this.sy - I.ly * .0042, -1, 1); this.sx = damp(this.sx, 0, 1.6, dt); this.sy = damp(this.sy, 0, 1.6, dt); const ix = go ? clamp(I.x + this.sx * 1.2, -1, 1) : 0, iy = go ? clamp(I.y + this.sy * 1.2, -1, 1) : 0;
      const burn = go && (I.held('act') || I.held('fast')) && this.fuel > 0; this.fast = damp(this.fast, burn ? 1 : 0, 4, dt); this.fuel = clamp(this.fuel + dt * (burn ? -.2 : .16)); this.v = damp(this.v, go ? lerp(39, 63, this.fast) * (this.bump > 0 ? .55 : 1) : 0, go ? 1.5 : 9, dt); this.bump -= dt;
      this.vx = damp(this.vx, ix * 34, 4.2, dt); this.vy = damp(this.vy, iy * 24, 4.2, dt); this.ox += this.vx * dt; this.oy += this.vy * dt; const lx = 25; if (Math.abs(this.ox) > lx) { this.ox = damp(this.ox, Math.sign(this.ox) * lx, 5, dt); this.vx *= .9; } this.oy = clamp(this.oy, this.s < 260 ? lerp(-1, -20, smooth(130, 260, this.s)) : -34, 26); this.s += this.v * dt;
      this.place(dt); for (const o of W.spires) { const dx = this.p.x - o.x, dz = this.p.z - o.z, l = Math.hypot(dx, dz); if (l < o.r + 2 && this.p.y < o.top && this.bump <= 0) { this.bump = .7; const k = Math.sign(dx * r.x + dz * r.z) || 1; this.vx = k * 38; G.sound.fx('bump'); G.rig.shake = 1.4; G.post.p.ab = 1.6; W.sparks.emit(this.p, 24, { color: '#d9a070', size: .4, speed: 14, g: 9 }); } }
      for (const h of this.hoops) { if (!h.t && this.s > h.s) { const hit = Math.hypot(this.ox - h.ox, this.oy - h.oy) < 8.6; h.t = hit ? 1 : -1; if (hit) { this.rings++; this.fuel = Math.min(1, this.fuel + .4); this.v += 9; G.sound.fx('ring', .8 + this.rings * .04); if (this.rings === 5) G.ui.say('They adore you.'); } } if (h.t > 0) { h.t += dt * 3; h.hoop.scale.setScalar(1 + (h.t - 1) * .5); h.m.color.set('#ffd9a0').multiplyScalar(Math.max(0, 5 - h.t * 1.5)); if (h.t > 4) h.hoop.visible = false; } }
      this.rt += dt; if (this.rt >= .05 && go) { this.rt -= .05; const q = this.me.root.quaternion, p = this.p; this.rec.push([p.x, p.y, p.z, q.x, q.y, q.z, q.w, this.fast].map(n => Math.round(n * 1000) / 1000)); if (this.rec.length > 640) this.rec.shift(); }
      if (this.s >= W.shotS) this.shot();
    } else if (this.phase === 'hit') { this.ht += real; G.slow = lerp(.1, .34, smooth(.3, 1.5, this.ht)); this.s += this.v * dt; this.spin += dt * 1.6; this.place(dt); if (this.ht > 1.75) { this.phase = 'fall'; this.vy = 3; G.slow = 1; } } else if (this.phase === 'fall') {
      this.ht += dt; this.v = damp(this.v, 27, .8, dt); this.vy -= 13 * dt; this.vx = damp(this.vx, I.x * 7, 2, dt); this.ox = damp(this.ox + this.vx * dt, 0, .8, dt); this.oy += this.vy * dt; this.spin += dt * lerp(2, 6.4, smooth(1.7, 4, this.ht)); this.s += this.v * dt; this.place(dt); G.rig.shake = Math.max(G.rig.shake, .35); G.post.p.ab = .8;
      if (Math.random() < dt * 40) W.sparks.emit(this.me.wings[0].a.getWorldPosition(v), 2, { color: '#6a5a58', a: .6, size: 1.5, speed: 1.5, life: 1.5, g: -1 }); if (Math.random() < dt * 30) W.sparks.emit(v, 2, { color: '#ff7a3c', k: 3, size: .2, speed: 6, life: .5 });
      if (this.p.y < 1) this.splash();
    } else if (this.phase === 'wet') { this.ht += dt; if (this.ht > 1.7) { G.go('drift'); return; } }
    if (this.gun.visible) { this.gun.material.opacity -= real * 2.2; this.tracer.material.opacity -= real * 1.6; if (this.gun.material.opacity <= 0) this.gun.visible = this.tracer.visible = false; }
    this.tr.forEach((t, i) => { t.mesh.visible = !(this.me.broken && i === 0) && this.phase !== 'wet'; t.push(this.me.wings[i].tip.getWorldPosition(v)); t.m.uniforms.a.value = .35 + this.fast * .65; });
    this.wing.forEach((m, i) => { const q = i ? 1 : -1, off = smooth(520, 860, this.s), s = this.s - 15 - i * 9 + off * 30; W.at(s, v); W.dir(s, d); r.crossVectors(d, UP).normalize(); m.root.visible = off < .995 && this.t > .2; m.root.position.copy(v).addScaledVector(r, q * (17 + off * 150)); m.root.position.y += 2.5 + Math.sin(this.t * 1.3 + i * 2) * 1.2 + off * off * 190; m.root.rotation.set(-off * .7, Math.atan2(d.x, d.z) - q * off * .6, q * off * .9 + Math.sin(this.t + i) * .1, 'YXZ'); m.pose(dt, { boost: off, vy: 0, bank: 0 }); });
    G.sound.wind(this.phase === 'wet' ? 0 : lerp(.05, .28, clamp(this.v / 64)), lerp(300, 900, clamp(this.v / 64))); W.update(dt, this.p); this.camera(dt, real);
  }
  shot() {
    const { G, world: W } = this; this.phase = 'hit'; this.ht = 0; this.me.broken = 1; G.save.rec = this.rec; G.keep(); G.ui.hush(); G.ui.say('Oh.'); G.sound.fx('shot'); G.sound.fx('hit'); G.sound.scene('none', {}, 60); this.gun.visible = this.tracer.visible = true; this.gun.material.opacity = this.tracer.material.opacity = 1; const a = this.tracer.geometry.attributes.position; a.setXYZ(0, this.gun.position.x, this.gun.position.y, this.gun.position.z); a.setXYZ(1, this.p.x, this.p.y, this.p.z); a.needsUpdate = true; G.rig.shake = 1.8; G.post.p.flash = .55; G.post.p.ab = 3; W.sparks.emit(this.p, 60, { color: '#fff1e0', size: .28, speed: 22, life: 1.2, g: 5 }); W.sparks.emit(this.p, 50, { color: '#ff6a3c', k: 4, size: .2, speed: 17, life: .9, g: 6 });
  }
  splash() { const { G } = this; this.phase = 'wet'; this.ht = 0; this.me.root.visible = false; G.sound.fx('splash'); G.sound.wind(0); this.world.sparks.emit(this.p, 120, { color: '#eaf6f4', size: .7, speed: 17, up: 1, life: 1.3, g: 14 }); G.rig.shake = 2; G.fade(0, 1, 1.1, '#0b3a40'); }
  camera(dt, real) {
    const { G, world: W } = this, c = G.cam, P = this.p; const back = 11.5 + this.fast * 2.2; W.at(this.s - back, v); W.dir(this.s, d); r.crossVectors(d, UP).normalize(); v.addScaledVector(r, this.ox * .82); v.y += this.oy * .84 + 3.5; w.copy(P).addScaledVector(d, 17); w.y += .8; let fov = lerp(56, 74, this.fast), roll = -this.bank * .13;
    if (this.t < 5 && this.phase === 'fly') { const k = smooth(1.5, 4.4, this.t); _c.set(P.x - 9 + this.t * 1.1, P.y + .2 + this.t * .7, P.z - 12.5 - this.t * 1.1); _l.copy(P).add(_u.set(1.6, 2.6, 4)); v.lerpVectors(_c, v, k); w.lerpVectors(_l, w, k); fov = lerp(48, fov, k); }
    if (this.phase === 'hit' || this.phase === 'fall') { const k = this.phase === 'hit' ? smooth(0, .22, this.ht) : 1 - smooth(1.8, 2.8, this.ht); _c.copy(P).addScaledVector(r, 9).addScaledVector(d, 7.5); _c.y -= 2.4; _l.copy(P).addScaledVector(r, -3).addScaledVector(d, 1); _l.y += 2; v.lerpVectors(v, _c, k); w.lerpVectors(w, _l, k); fov = lerp(fov, 62, k); if (this.phase === 'fall') { v.y = Math.max(v.y, 2.4); roll += Math.sin(this.ht * 3) * .1 * (1 - k); w.lerp(P, 1 - k); } }
    if (this.phase === 'wet') { G.rig.finish(real); return; }
    v.y = Math.max(v.y, W.h(v.x, v.z) + 1.6); c.position.copy(v); c.lookAt(w); G.rig.fov = damp(G.rig.fov, fov, 5, real); G.rig.roll = damp(G.rig.roll, roll, 5, real); G.rig.finish(real); G.aim(P);
  }
}
const _c = new V3(), _l = new V3(), _u = new V3();
