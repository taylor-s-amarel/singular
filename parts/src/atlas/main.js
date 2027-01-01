// The atlas: one page to look everything up. This file holds the frame: sections, the clock, light for every world. The world itself is in worldview.js.
import { THREE, V3, col, clamp, damp } from '../engine/math.js';
import { View } from '../engine/view.js';
import { U } from '../engine/mats.js';
import { paintSky } from '../story/craft.js';
import { WORLDS } from '../map/data.js';
import { makeWorldView } from './worldview.js';
import { makeStudio } from './studio.js';

export const $ = (q, e = document) => e.querySelector(q), el = (t, o = {}, ...k) => { const x = document.createElement(t); for (const [a, v] of Object.entries(o)) a === 'html' ? (x.innerHTML = v) : a.startsWith('on') ? x.addEventListener(a.slice(2), v) : a === 'style' ? x.style.cssText = v : a.startsWith('aria-') ? x.setAttribute(a, String(v)) : v === true ? x.setAttribute(a, '') : v != null && v !== false && x.setAttribute(a, v); x.append(...k.flat().filter(q => q != null && q !== false)); return x; };
const small = innerWidth < 820, still = matchMedia('(prefers-reduced-motion: reduce)').matches, v = new View($('#view'), small ? 0 : 1), A = window.A = { v, small, still, world: 0, sec: null, secs: {}, q: new URLSearchParams(location.search) };
v.mirrorOn = false; v.p.fade = 0; v.p.blur = 0; v.p.grain = .018; v.p.vig = .26; v.r.localClippingEnabled = true; U.uSee.value = 0; U.uLp.value.w = 0; const tell = (t, k) => { $('#what').textContent = t; $('#bar').style.width = k + '%'; };
// ---- one light for every world
const DAY = ['#1f5788', '#7db2cc', '#dfe3d4', '#3a7280', '#fff6e6', '#8b9cab', '#ffe9bd', [.85, .54, .26, .8], [.75, .12, .7, 2.3]], MOOD = [
  { sky: DAY, sun: '#ffe9cb', k: 4.5, top: '#b4d2e4', low: '#5a4a34', amb: .95, fog: '#aac8d2', fs: '#ffeccb', env: .8 },
  { sky: 'fire', sun: '#ffa066', k: 3.0, top: '#7a4030', low: '#4a1c0c', amb: 1.15, fog: '#4a2218', fs: '#ff8a44', env: .6 },
  { sky: ['#8fb4cc', '#c8dbe6', '#eef4f6', '#a8c4d2', '#ffffff', '#a8bcc8', '#f4fbff', [.9, .46, .34, .7], [.5, .1, .9, 4.1]], sun: '#ffeedd', k: 3.1, top: '#9fc4e4', low: '#6d93b4', amb: .85, fog: '#a9c6da', fs: '#e6f2fa', env: .8 },
  { sky: ['#04303c', '#0a5a60', '#1c8a88', '#063038', '#5ad8cc', '#04262e', '#a8fff0', [.7, .44, .34, 1.1], [.5, .2, .9, 6.1]], sun: '#a8f4e6', k: 2.3, top: '#3aa8a4', low: '#0c3a40', amb: 1.05, fog: '#0f5058', fs: '#58d0c4', env: .7 },
  { sky: ['#2a6aa4', '#8fc0d8', '#ffe8bc', '#7a9a70', '#fffaf0', '#a8b4b8', '#ffe0a0', [.8, .58, .24, .7], [1, .1, .7, 1.2]], sun: '#ffdf9e', k: 5.0, top: '#c4dcea', low: '#6a6038', amb: 1.0, fog: '#d8dcc0', fs: '#fff0c0', env: .85 }];
const skies = {}, sun = new V3(-.52, .62, -.50).normalize(); U.uSunDir.value.copy(sun); A.sun = sun; A.scene = v.scene;
A.light = k => { const M = MOOD[k]; if (!skies[k]) skies[k] = paintSky(v, M.sky, sun, small ? 1024 : 2048); for (const s of Object.values(skies)) { if (!s.dome.parent) v.scene.add(s.dome); s.dome.visible = s === skies[k]; } v.scene.environment = skies[k].env; v.scene.environmentIntensity = M.env; A.to = { sun: col(M.sun), k: M.k, top: col(M.top), low: col(M.low), amb: M.amb, fog: col(M.fog), fs: col(M.fs) }; if (!A.now) A.now = { ...A.to, sun: A.to.sun.clone(), top: A.to.top.clone(), low: A.to.low.clone(), fog: A.to.fog.clone(), fs: A.to.fs.clone() }; };
A.setWorld = k => { A.world = k; A.light(k); document.documentElement.style.setProperty('--c', WORLDS[k].hex); for (const b of $('#worlds').children) b.setAttribute('aria-pressed', +b.dataset.k === k); A.secs.world?.setWorld(k); A.cur?.onWorld?.(k); const W = WORLDS[k]; $('#say').innerHTML = k ? `<b style="color:${W.hex}">${W.name}</b><span>${W.time}. ${W.does}</span>` : ''; };
WORLDS.forEach((w, k) => $('#worlds').append(el('button', { 'data-k': k, style: `--h:${w.hex}`, 'aria-pressed': k === 0, title: w.time, onclick: () => A.setWorld(k) }, el('i'), el('span', {}, w.name))));
A.panel = (...k) => { const p = $('#panel'); p.replaceChildren(...k.flat(3).filter(Boolean)); p.scrollTop = 0; p.classList.toggle('hid', !k.length); };
A.go = (sec, arg) => { const S = A.tabs.find(t => t[0] === sec); if (!S) return; A.sec = sec; for (const b of $('#nav').children) b.setAttribute('aria-current', b.dataset.s === sec); S[2](arg); };
// ---- start
try {
  const size = () => { v.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6)); }; addEventListener('resize', size); size();
  tell('Unfolding the map', 12); A.light(0); const W = A.secs.world = await makeWorldView(A, tell); const St = A.secs.studio = makeStudio(A); A.busy = on => $('#busy').classList.toggle('on', on); A.tabs = [...W.tabs.map(([a, b, f]) => [a, b, q => { if (A.cur === St) St.leave(); f(q); }]), ...St.tabs]; for (const [id, name] of A.tabs) $('#nav').append(el('button', { 'data-s': id, onclick: () => A.go(id) }, name)); A.cur = W; A.setWorld(0); A.go('world');
  let last = performance.now(), slow = 0, n = 0; const N = A.now;
  const step = A.step = dt => { U.uTime.value += A.world === 2 ? dt * .05 : A.world === 1 ? dt * 2 : dt; const e = 1 - Math.exp(-3 * dt), T = A.to; for (const c of ['sun', 'top', 'low', 'fog', 'fs']) N[c].lerp(T[c], e); N.k += (T.k - N.k) * e; N.amb += (T.amb - N.amb) * e; v.sun.color.copy(N.sun); v.sun.intensity = N.k; v.sky.color.copy(N.top); v.sky.groundColor.copy(N.low); v.sky.intensity = N.amb; U.uFogCol.value.copy(N.fog); U.uFogSun.value.copy(N.fs); U.uSunCol.value.copy(N.sun); A.cur.update(dt); v.update(dt); v.time += dt; v.render(); };
  const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); slow += now - last; last = now; if (++n === 50) { const ms = slow / 50; n = slow = 0; if (ms > 38 && v.scale > .55 && !document.hidden) { v.scale *= .82; size(); } else if (ms < 17.5 && v.scale < 1) { v.scale = Math.min(1, v.scale * 1.1); size(); } } step(dt); }; if (!A.q.has('test')) requestAnimationFrame(loop); tell('Here it is', 100); $('#load').classList.add('off'); window.ready = 1;
} catch (e) { console.error(e); $('#what').textContent = 'The map did not open: ' + e.message; }
