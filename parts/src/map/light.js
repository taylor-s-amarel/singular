// The light over the big land: one mood for each of the five versions, and the air of every country. The atlas and the game share it.
import { col, clamp } from '../engine/math.js';
import { U } from '../engine/mats.js';
import { paintSky } from '../story/craft.js';

export const DAY = ['#1f5788', '#7db2cc', '#dfe3d4', '#3a7280', '#fff6e6', '#8b9cab', '#ffe9bd', [.85, .54, .26, .8], [.75, .12, .7, 2.3]];
export const MOOD = [
  { sky: DAY, sun: '#ffe9cb', k: 4.5, top: '#b4d2e4', low: '#5a4a34', amb: .95, fog: '#aac8d2', fs: '#ffeccb', env: .8 },
  { sky: 'fire', sun: '#ffa066', k: 3.0, top: '#7a4030', low: '#4a1c0c', amb: 1.15, fog: '#4a2218', fs: '#ff8a44', env: .6 },
  { sky: ['#8fb4cc', '#c8dbe6', '#eef4f6', '#a8c4d2', '#ffffff', '#a8bcc8', '#f4fbff', [.9, .46, .34, .7], [.5, .1, .9, 4.1]], sun: '#ffeedd', k: 3.1, top: '#9fc4e4', low: '#6d93b4', amb: .85, fog: '#a9c6da', fs: '#e6f2fa', env: .8 },
  { sky: ['#04303c', '#0a5a60', '#1c8a88', '#063038', '#5ad8cc', '#04262e', '#a8fff0', [.7, .44, .34, 1.1], [.5, .2, .9, 6.1]], sun: '#a8f4e6', k: 2.3, top: '#3aa8a4', low: '#0c3a40', amb: 1.05, fog: '#0f5058', fs: '#58d0c4', env: .7 },
  { sky: ['#2a6aa4', '#8fc0d8', '#ffe8bc', '#7a9a70', '#fffaf0', '#a8b4b8', '#ffe0a0', [.8, .58, .24, .7], [1, .1, .7, 1.2]], sun: '#ffdf9e', k: 5.0, top: '#c4dcea', low: '#6a6038', amb: 1.0, fog: '#d8dcc0', fs: '#fff0c0', env: .85 }];
// what hangs in the air where: colour, how thick, how warm the sun is, and how much of it gets through
export const AIR = { coast: ['#b8d4da', .000726, '#ffeccf', 1], marsh: ['#9dbf9a', .001716, '#fff0c4', .92], forest: ['#b4bd84', .001980, '#ffe2a4', .88], fungus: ['#9a86c8', .002772, '#e6d2ff', .74], canyon: ['#d6a888', .001188, '#ffdcb4', 1.05], rust: ['#b0805a', .002640, '#ffcf98', .86], ember: ['#6a4038', .003036, '#ffb07c', .66], glass: ['#efe2c4', .001056, '#fff6e2', 1.2], salt: ['#dfeaf0', .000990, '#ffffff', 1.12], jungle: ['#8fc0a4', .002376, '#f4ffd4', .80], heath: ['#b7b996', .000924, '#ffeac0', 1], snow: ['#c6d8ea', .001584, '#eef4ff', .95], black: ['#54323a', .002904, '#ff9c84', .50], lagoon: ['#a4dcdc', .000990, '#fff4dc', 1.08] };
export function makeLight(v, sun, res = 2048) {
  const skies = {}, now = {}, to = {}, A = { world: 0, skies, now, air: null, k: 1 }, C = ['sun', 'top', 'low', 'fog', 'fs']; let env = null;
  A.set = w => { A.world = w; const M = MOOD[w]; skies[w] ??= paintSky(v, M.sky, sun, res); for (const s of Object.values(skies)) { if (!s.dome.parent) v.scene.add(s.dome); s.dome.visible = s === skies[w]; } env = skies[w].env; v.scene.environment = env; Object.assign(to, { sun: col(M.sun), k: M.k, top: col(M.top), low: col(M.low), amb: M.amb, fog: col(M.fog), fs: col(M.fs), den: .0014, env: M.env }); if (now.k === undefined) for (const q in to) now[q] = to[q].isColor ? to[q].clone() : to[q]; };
  A.step = (dt, country) => { const e = 1 - Math.exp(-2.2 * dt), q = AIR[country], M = to, t = A.t ??= col('#fff'), T = A.T ??= {}; for (const c of C) { t.copy(M[c]); if (q && A.world === 0) { if (c === 'fog') t.lerp(T[q[0]] ??= col(q[0]), .85); if (c === 'sun') t.lerp(T[q[2]] ??= col(q[2]), .7); if (c === 'fs') t.lerp(T[q[0]], .5).lerp(T[q[2]] ??= col(q[2]), .3); } now[c].lerp(t, e); } const dim = q ? (A.world === 0 ? q[3] : 1) : 1, den = A.world === 0 ? q?.[1] ?? .0009 : [0, .0028, .0014, .0034, .0010][A.world]; now.k += (M.k * dim * A.k - now.k) * e; now.amb += (M.amb * (.45 + .55 * Math.min(1, dim)) - now.amb) * e; now.den += (den - now.den) * e; now.env += (M.env * (.4 + .6 * Math.min(1, dim)) - now.env) * e;
    v.sun.color.copy(now.sun); v.sun.intensity = now.k; v.sky.color.copy(now.top); v.sky.groundColor.copy(now.low); v.sky.intensity = now.amb; v.scene.environmentIntensity = now.env; U.uFogCol.value.copy(now.fog); U.uFogSun.value.copy(now.fs); U.uSunCol.value.copy(now.sun); U.uFogDen.value = now.den; const D = skies[A.world].dome.material.uniforms.veil.value, veil = clamp((now.den - .0009) * 260, 0, .82) * (A.world === 0 ? 1 : .25); D.set(now.fog.r, now.fog.g, now.fog.b, veil); };
  return A;
}
