// Start-up, the loop, chapters, saving, pause and the end screen.
import { THREE, V3, U, Post, Rig, clamp, damp, lerp, col, useLight, aimSun } from './core.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { Sound } from './sound.js';
import { Canyon } from './canyon.js';
import { Flight } from './flight.js';
import { Drift } from './drift.js';
import { Valley } from './valley.js';
import { Mountain } from './mountain.js';

const $ = id => document.getElementById(id), view = $('view'), KEY = 'chipped.v1', calmPref = matchMedia('(prefers-reduced-motion:reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
const FRESH = () => ({ part: 'flight', bond: {}, took: 0, asked: 0, cores: [0, 0, 0], rec: null, ends: {} });

const r = new THREE.WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(1); r.info.autoReset = false;
const cam = new THREE.PerspectiveCamera(58, 1.6, .12, 4200), post = new Post(r), rig = new Rig(cam), ui = new UI(), sound = new Sound(), input = new Input(view, { act: $('bA'), send: $('bE'), stick: $('stick') });
const G = window.chipped = { THREE, U, r, cam, post, rig, ui, sound, input, slow: 1, time: 0, save: FRESH(), opts: { ease: false, sens: 1, calm: calmPref }, paused: false, playing: false, scale: 1, tier: coarse ? 1 : 2, shadow: coarse ? 1024 : 2048, parts: {}, worlds: {} };
rig.calm = G.opts.calm; ui.mode = input.mode;

G.canyon = () => G.worlds.canyon ??= new Canyon();
G.keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ save: G.save, opts: G.opts, snd: sound.on })); } catch { /* playing without a save is fine */ } };
G.show = s => { G.scene = s; useLight(s); const L = s.userData.L.sun.shadow; if (L.mapSize.x !== G.shadow) { L.mapSize.set(G.shadow, G.shadow); L.map?.dispose(); L.map = null; } };
G.aim = p => aimSun(G.scene, p);
let fade = null; G.fade = (a, b, t, c) => { if (c) post.p.fadeCol.set(c); post.p.fade = a; fade = { a, b, t, k: 0 }; };
G.go = (name, data) => { G.cur?.exit?.(); ui.marks.length = 0; ui.ring = ui.will = null; ui.scope = 0; ui.hush(); G.slow = 1; post.p.wash = 0; rig.roll = 0; if (name !== 'titan') G.save.part = name; else G.save.part = 'titan'; G.name = name; const p = G.parts[name === 'titan' ? 'valley' : name]; G.cur = p; p.enter({ ...data, titan: name === 'titan' }); G.keep(); };

function size() {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), d = Math.min(devicePixelRatio || 1, G.tier > 1 ? 1.75 : 1.4) * G.scale, W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d));
  r.setSize(W, H, false); post.size(W, H, G.tier > 1 && G.scale > .7 ? 4 : G.tier ? 2 : 0); U.uRes.value = H / 2; cam.aspect = w / h; G.wide = w / h; G.broad = clamp((w / h - .55) / .95); cam.updateProjectionMatrix(); ui.size(w, h, Math.min(devicePixelRatio || 1, 2));
}
addEventListener('resize', size); size();

G.update = dt => {
  input.poll(); const s = dt * G.slow; G.time += dt; U.uTime.value += s; if (G.playing || G.cur?.title) G.cur?.update(s, dt);
  if (fade) { fade.k = Math.min(1, fade.k + dt / fade.t); post.p.fade = lerp(fade.a, fade.b, fade.k * fade.k * (3 - 2 * fade.k)); if (fade.k >= 1) fade = null; }
  post.p.flash = G.opts.calm ? 0 : damp(post.p.flash, 0, 5, dt); post.p.ab = damp(post.p.ab, 0, 3.5, dt); ui.update(dt); sound.tick(); input.end();
};
G.draw = () => { if (!G.scene) return; r.info.reset(); post.render(G.scene, cam, G.time); ui.draw(cam, G.time); };

// keep it smooth: drop resolution before anything else
let ms = 16, wait = 90; const pace = dt => { ms = lerp(ms, dt * 1000, .05); if (--wait > 0) return; if (ms > 23 && G.scale > .5) { G.scale = Math.max(.5, G.scale * .84); if (G.scale < .75) G.parts.valley?.thin?.(); wait = 100; size(); } else if (ms < 12.5 && G.scale < 1) { G.scale = Math.min(1, G.scale * 1.1); wait = 260; size(); } };
let last = 0; const frame = now => { requestAnimationFrame(frame); if (G.manual) return; const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now; if (document.hidden) return; if (!G.paused) { pace(dt); G.update(dt); } G.draw(); };

// ---------------------------------------------------------------- menus
const snd = on => { sound.mute(on); for (const b of [$('mute'), $('mute2')]) { b.textContent = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', String(!on)); } };
for (const b of [$('mute'), $('mute2')]) b.onclick = () => { sound.start(); snd(!sound.on); G.keep(); };
const setOpt = () => { $('ease').setAttribute('aria-pressed', String(G.opts.ease)); $('calm').setAttribute('aria-pressed', String(G.opts.calm)); $('sens').value = G.opts.sens; rig.calm = G.opts.calm; };
$('ease').onclick = () => { G.opts.ease = !G.opts.ease; setOpt(); G.keep(); }; $('calm').onclick = () => { G.opts.calm = !G.opts.calm; setOpt(); G.keep(); }; $('sens').oninput = e => { G.opts.sens = +e.target.value; G.keep(); };
const begin = (part, fresh) => { sound.start(); sound.fx('click'); if (fresh) { const ends = G.save.ends; G.save = { ...FRESH(), ends }; } G.playing = true; ui.play = true; input.enabled = true; $('menu').classList.add('off'); setTimeout(() => { $('menu').hidden = true; }, 700); $('end').classList.add('off'); $('end').hidden = true; if (G.cur?.title) { G.cur.title = false; } if (G.paused) pause(false); ui.how(); view.focus(); window.focus(); G.go(part); };
$('play').onclick = () => begin('flight', true); $('resume').onclick = () => begin(G.save.part);
function pause(on) { if (!G.playing || on === G.paused || !$('end').hidden) return; G.paused = on; $('pause').hidden = !on; input.enabled = !on; input.clear(); sound.hold(on); if (on) { input.unlock(); $('back').focus(); } else { last = performance.now(); window.focus(); view.focus(); } }
input.onPause = () => pause(!G.paused); input.onLost = () => pause(true); $('mpause').onclick = () => pause(true); $('back').onclick = () => pause(false); input.onMode = m => { ui.mode = m; ui.how(); }; input.onDrag = () => ui.dragLook();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
const PARTS = [['flight', 'The flight'], ['drift', 'The water'], ['valley', 'The valley'], ['titan', 'The colossus'], ['mountain', 'The mountain']];
$('parts').append(...PARTS.map(([k, t]) => { const b = document.createElement('button'); b.className = 'alt'; b.type = 'button'; b.textContent = t; b.onclick = () => { if (k === 'valley') { G.save.cores = [0, 0, 0]; G.save.bond = {}; } if (k === 'titan') G.save.cores = [2, 2, 2]; begin(k); }; return b; }));

G.finish = o => { G.playing = false; ui.play = false; input.enabled = false; input.unlock(); G.save.ends[o.kind] = 1; G.save.part = 'mountain'; G.keep(); ui.hush(); ui.goal(''); ui.how(); $('endT').textContent = o.title; $('endP').textContent = o.text; $('tally').replaceChildren(...o.tally.map(([n, t]) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = n; d.append(b, t); return d; })); $('again').textContent = o.again; $('end').hidden = false; G.playing = true; requestAnimationFrame(() => $('end').classList.remove('off')); };
$('again').onclick = () => begin('mountain'); $('fresh').onclick = () => begin('flight', true);

// ---------------------------------------------------------------- loading
const tell = t => { $('play').textContent = t; return new Promise(f => setTimeout(f, 30)); };
async function load(hot) {
  const old = hot?.chipped ?? read(); if (old?.save) { G.save = { ...FRESH(), ...old.save }; Object.assign(G.opts, old.opts); if (old.snd === false) sound.on = false; } setOpt(); snd(sound.on); ui.how();
  await tell('Loading 10%'); G.parts.valley = new Valley(G); if (G.tier < 2) G.parts.valley.thin(); await tell('Loading 45%'); G.parts.valley.enter({ title: true }); G.cur = G.parts.valley; G.cur.title = true; G.update(.016); G.draw(); G.fade(1, 0, 1.6, '#8f6f66'); requestAnimationFrame(t => { last = t; frame(t); });
  await tell('Loading 60%'); G.parts.flight = new Flight(G); await tell('Loading 80%'); G.parts.drift = new Drift(G); await tell('Loading 95%'); G.parts.mountain = new Mountain(G);
  for (const k of ['flight', 'mountain']) { G.parts[k].build(); G.parts[k].g.visible = false; } // get the other places' shaders ready now, so nothing stutters at a cut
  for (const s of [G.parts.flight.scene, G.parts.drift.scene]) { let ready = null; try { useLight(s); r.setRenderTarget(post.main); ready = r.compileAsync?.(s, cam); } catch { /* compiled on first sight instead */ } r.setRenderTarget(null); useLight(G.scene); try { await ready; } catch { /* the same */ } }
  $('play').disabled = false; $('play').textContent = 'Play'; if (old?.save && (old.save.part !== 'flight')) $('resume').hidden = false; G.ready = true; wait = 90; ms = 16;
}
window.claude?.hot?.snapshot?.(() => ({ chipped: { save: G.save, opts: G.opts, snd: sound.on } }));
if (window.claude?.hot?.ready) window.claude.hot.ready(d => load(d)); else await load(window.claude?.hot?.data);
