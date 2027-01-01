// The beginning, as a film that runs inside the game. Same engine, same bodies, same light. Each shot builds its own little world and says where the camera is.
import { THREE, V3, col, clamp, lerp, smooth } from '../engine/math.js';
import { U } from '../engine/mats.js';
import { people } from './human.js';
import { forget } from './folk.js';
import { sendHome } from './terrace.js';
import { paintSky } from './craft.js';
import { hall } from './hall.js';
import { works } from './works.js';
import { terrace } from './terrace.js';
import { flight } from './flight.js';
import { firstshot } from './firstshot.js';
import { laststand } from './laststand.js';
import { sea } from './sea.js';
export const SHOTS = { hall, works, terrace, flight, firstshot, laststand, sea };
const _a = new V3();
export class Story {
  constructor(view, o = {}) { this.v = view; this.o = o; this.ready = {}; }
  async load(ids = Object.keys(SHOTS), step) { await people(this.o.people); let n = 0; for (const id of ids) { if (!this.ready[id]) this.build(id); step?.(++n / ids.length, id); await new Promise(r => setTimeout(r)); } }
  build(id) { // one shot: a scene, a sky, a sun, and what moves
    const s = SHOTS[id](this.o), S = this.ready[id] = { id, ...s, scene: new THREE.Scene() }; S.scene.fog = new THREE.FogExp2(0xffffff, .001); S.scene.add(s.group); S.sun = new V3(...s.sun).normalize(); S.paint = paintSky(this.v, s.sky, S.sun, this.o.skySize ?? 2048, s.skyO); S.scene.add(S.paint.dome); S.scene.environment = S.paint.env; S.t = 0; return S; }
  enter(S) { const v = this.v; if (!this.kept) this.kept = { scene: v.scene, p: { ...v.p }, dof: v.dof.clone(), mirror: v.mirrorOn, sun: v.sun.intensity, sunCol: v.sun.color.clone(), sky: v.sky.intensity, skyC: v.sky.color.clone(), skyG: v.sky.groundColor.clone(), dir: U.uSunDir.value.clone(), sc: U.uSunCol.value.clone(), fc: U.uFogCol.value.clone(), fs: U.uFogSun.value.clone(), fd: U.uFogDen.value, ff: U.uFogFall.value, see: U.uSee.value, vsee: v.see, span: v.span, near: v.cam.near, far: v.cam.far, fov: v.cam.fov };
    v.scene = S.scene; S.scene.add(v.sun, v.sun.target, v.sky); U.uSunDir.value.copy(S.sun); const k = S.light; v.sun.intensity = k.sun; v.sun.color.set(k.sunCol); U.uSunCol.value.set(k.sunCol); v.sky.intensity = k.amb; v.sky.color.set(k.ambTop); v.sky.groundColor.set(k.ambLow); U.uFogCol.value.set(k.fog); U.uFogSun.value.set(k.fogSun ?? k.fog); U.uFogDen.value = k.den; U.uFogFall.value = k.fall ?? 0; U.uSee.value = 0; v.see = 0; v.mirrorOn = false; Object.assign(v.p, { exposure: 1.06, bloom: .7, vig: .4, sat: 1.05, con: 1.1, grain: .03, ab: 0, fade: 0, flash: 0, wash: 0, rays: .7, blur: 1, ...(S.look ?? {}) }); v.cam.near = S.near ?? .2; v.cam.far = S.far ?? 2600; this.span(S.span ?? 60); S.start?.(v); this.S = S; }
  span(n) { const v = this.v, c = v.sun.shadow.camera; v.span = n; c.left = c.bottom = -n; c.right = c.top = n; c.far = 420; c.updateProjectionMatrix(); }
  frame(t, dt) { // everything at this moment of the shot
    const S = this.S, v = this.v; S.t = t; U.uTime.value += dt; v.time += dt; S.update(t, dt, v); const [p, l, fov = 40, roll = 0, focus, soft = 1] = S.cam(t), c = v.cam; c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(l); if (roll) c.rotateZ(roll); c.fov = fov * (v.cam.aspect < 1.2 ? lerp(1.7, 1, clamp((v.cam.aspect - .5) / .7)) : 1); c.updateProjectionMatrix(); c.updateMatrixWorld(true); const f = focus ?? p.distanceTo(l); v.dof.set(f * .35 / soft, f * .75, f * 1.35, f * 1.35 + f * 6 * soft); v.light(S.lightAt?.(t) ?? l); }
  async play(id, ui) { // runs one shot. ui: { say(text), skipped(), fade }
    const S = this.ready[id], v = this.v; if (!S) return; this.enter(S); v.p.fade = 1; v.fade(1, 0, .7); let t = 0, last = performance.now(), said = -1; this.frame(0, 1 / 60); await new Promise(done => { const tick = now => { if (ui.skipped()) return done(); const dt = ui.step ?? Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now; t += dt; const n = S.caps.findIndex(c => t >= c[0] && t < c[1]); if (n !== said) { said = n; ui.say(n < 0 ? '' : S.caps[n][2]); } if (t >= S.len) return done(); if (t > S.len - .6 && !S.out) { S.out = true; v.fade(0, 1, .55); } this.frame(t, dt); v.update(dt); v.render(); ui.tick?.(t, dt, id); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }); ui.say(''); this.drop(id); }
  leave() { const k = this.kept, v = this.v; if (!k) return; k.scene.add(v.sun, v.sun.target, v.sky); v.scene = k.scene; Object.assign(v.p, k.p); v.dof.copy(k.dof); v.mirrorOn = k.mirror; v.sun.intensity = k.sun; v.sun.color.copy(k.sunCol); v.sky.intensity = k.sky; v.sky.color.copy(k.skyC); v.sky.groundColor.copy(k.skyG); U.uSunDir.value.copy(k.dir); U.uSunCol.value.copy(k.sc); U.uFogCol.value.copy(k.fc); U.uFogSun.value.copy(k.fs); U.uFogDen.value = k.fd; U.uFogFall.value = k.ff; U.uSee.value = k.see; v.see = k.vsee; this.span(k.span); v.cam.near = k.near; v.cam.far = k.far; v.cam.fov = k.fov; v.cam.updateProjectionMatrix(); this.kept = null; for (const id in this.ready) this.drop(id); forget(); sendHome(); }
  drop(id) { const S = this.ready[id]; if (!S) return; delete this.ready[id]; { S.paint.rt.dispose(); S.paint.env.dispose?.(); S.scene.traverse(o => { o.geometry?.dispose?.(); }); } }
}
