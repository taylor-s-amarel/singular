// near.mjs ids: how close is the camera to the set, and what blocks the view close up
import { open } from './lib.mjs'; const [, , ids] = process.argv; const { b, p, errs } = await open('/parts/storyboard/index.html', { w: 320, h: 180 });
await p.waitForFunction('window.ready', null, { timeout: 240000 });
const all = await p.evaluate('FRAMES.map(f=>f.id)');
for (const id of ids === 'all' ? all : ids.split(',')) {
  const r = await p.evaluate(async i => { await take(i); const S = window.stage ?? window.S, c = S.v.cam, w = S.P.world, n = new c.position.constructor(), P = c.position.clone(), out = [], d0 = w.at(P); const dirs = []; for (let y = -1; y <= 1; y += .5) for (let x = -1; x <= 1; x += .4) dirs.push([x * .95, y * .95]);
    let close = []; for (const [x, y] of dirs) { n.set(x, y, .5).unproject(c).sub(P).normalize(); let t = .05, h = null; for (let k = 0; k < 60 && t < 9; k++) { const d = w.at(P.clone().addScaledVector(n, t)); if (d < .04) { h = t; break; } t += Math.max(d * .9, .03); } if (h != null) close.push([+x.toFixed(1), +y.toFixed(1), +h.toFixed(1)]); }
    return { at: P.toArray().map(v => +v.toFixed(1)), d: +d0.toFixed(2), close: close.filter(q => q[2] < 5).length + '/' + dirs.length, first: close.sort((a, b) => a[2] - b[2]).slice(0, 4) }; }, id).catch(e => String(e).slice(0, 200));
  console.log(id, JSON.stringify(r)); }
await b.close();
