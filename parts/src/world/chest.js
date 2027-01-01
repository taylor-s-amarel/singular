// Your chest, on its back, broken open. Local space: +y up and out of the breastbone, -z towards the neck.
import { noise3 } from '../engine/math.js';
import { Field, smin, smax, egg, rod, slab, ball, drum } from '../engine/sdf.js';

export const HEART = [0, 1.5, 2];
export const makeChest = (cell = .9) => new Field((x, y, z) => {
  const a = Math.abs(x); let o = egg(x, y, z, 0, 0, 0, 25, 14.5, 32); o = smin(o, egg(a, y, z, 21, -1, -19, 9.5, 9, 10), 7); o = smax(o, z - 25, 4); // ribcage and shoulders
  const i = Math.min(egg(x, y, z, 0, .5, 0, 21.5, 12, 29), 99); let d = smax(o, -i, 1); const n = noise3(x * .22, y * .22, z * .22) * 3.4 + noise3(x * .6, y * .6, z * .6) * 1.1;
  d = Math.max(d, -(egg(x, y, z, -1, 14, 3, 15.5, 11, 19) + n)); d = Math.max(d, -(ball(x, y, z, 18, 4, 17, 7) + n * .7)); d = Math.max(d, -drum(x, z + 28, y - 1, 6.5, 9));                      // torn open; and the neck
  for (let k = 0; k < 5; k++) { const z0 = -11 + k * 7, q = Math.hypot(x / 1.62, (y + .5)) - 13.6 + k * .25, r = Math.hypot(q, z - z0 - noise3(x * .1, k, 0) * 1.2) - 1.25; if (y > 1 && !(k === 2 && x > 3 && x < 13) && !(k === 3 && x < -4 && x > -16)) d = smin(d, r, .8); } // ribs across the gap, two snapped
  d = Math.min(d, Math.max(Math.hypot(x, y + 9.5) - 3 - Math.max(0, .7 - Math.abs(((z + 200) % 4.6) - 2.3)) * 1.2, Math.abs(z) - 27));                                       // spine
  d = Math.min(d, ball(x, y, z, ...HEART, 4.4)); for (const [p, q] of [[-13, 9], [12, 12], [9, -14], [-10, -13]]) d = smin(d, rod(x, y, z, ...HEART, p, -7, q, 1, .8), 1.2); // the heart, still wired in
  return Math.max(d, -Math.max(Math.abs(z - 19) - .45, 1.1 - (12.6 - Math.hypot(x / 1.7, y))));
}, [-32, -17, -35], [32, 17, 30], cell);
