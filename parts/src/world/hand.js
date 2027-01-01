// Your old left hand, palm up. Local space: +y out of the palm, +z towards the fingertips, +x the thumb side.
import { V3, M4, noise3 } from '../engine/math.js';
import { Field, smin, smax, rod, slab, ball, egg } from '../engine/sdf.js';

export const FINGERS = [ // where each one joins the palm, how long, how far it splays, resting curl of its three joints
  { at: [-6.4, .6, 9.2], len: .84, splay: -.2, rest: [.62, .92, .62] }, { at: [-2.2, .9, 10.6], len: 1, splay: -.06, rest: [.5, .8, .55] },
  { at: [2.2, .9, 10.4], len: 1.05, splay: .05, rest: [.36, .7, .5] }, { at: [6.4, .5, 8.8], len: .96, splay: .2, rest: [.26, .5, .4] },
  { at: [8.4, 0, -3.2], len: .92, splay: 1.02, rest: [.5, .5, .35] },
];
export const BONES = [[8, 1.95, 1.75], [5.4, 1.72, 1.55], [4.2, 1.55, 1.2]]; // length, thickness at each end

export const makePalm = (cell = .5) => new Field((x, y, z) => {
  let d = slab(x, y, z - .5, 8.6, 2.1, 10, 2); d = smin(d, egg(x, y, z, 5.8, .8, -3.4, 4, 2.9, 6), 2.4); d = smin(d, egg(x, y, z, -6.2, .6, -3, 2.9, 2.6, 7), 2.4); // heel and thumb pads
  for (const f of FINGERS) d = smin(d, ball(x, y, z, f.at[0], f.at[1], f.at[2], 2.05), 1.6);
  d = smax(d, -egg(x, y, z, .6, 3.6, 1.6, 5.2, 2.6, 6.4), 1.6);                                                                                // the hollow of it
  d = smin(d, rod(x, y, z, 0, -.3, -9, 0, -1.2, -17, 4.3, 3.9), 2.2);
  d = Math.max(d, -Math.max(Math.abs(y - .15) - .22, 7.4 - Math.hypot(x, z * .8))); d = Math.max(d, -Math.max(Math.abs(z + 11.6) - .3, 3.7 - Math.hypot(x, y + .6)));      // plate seams
  return Math.max(d, -(ball(x, y, z, -8.6, .4, -9.5, 2.6) + noise3(x * .8, y * .8, z * .8) * 1.4));
}, [-13, -7, -21], [15, 6, 15], cell);

export const makeBone = (i, cell = .3) => { const [L, a, b] = BONES[i]; return new Field((x, y, z) => { // along +z from its joint
  let d = rod(x, y, z, 0, 0, 1.3, 0, 0, L - (i === 2 ? .4 : 1), a, b); d = smax(d, -(slab(x, y - a, z - L * .5, a * .8, .5, L * .3, .3)), .5); if (i === 2) d = smin(d, egg(x, y, z, 0, -.25, L - .8, 1.2, 1.15, 1.5), .8);
  const k = Math.max(Math.hypot(y, z) - a * .84, Math.abs(x) - a * .96); return Math.min(Math.max(d, -(Math.hypot(y, z) - a * 1.04)), Math.max(k, -Math.max(Math.hypot(y, z) - a * .42, a * .7 - Math.abs(x)))); // a drum for the hinge
}, [-2.6, -2.7, -2.6], [2.6, 2.7, L + 1.6], cell); };

export const makeForearm = (cell = .7) => new Field((x, y, z) => { // from the wrist (z 0) back to the elbow (z -46)
  let d = rod(x, y, z, 0, 0, -2, 0, .6, -40, 4.6, 7.4); d = smax(d, -slab(x + 1, y - 7, z + 21, 3, 3.4, 13, .8), .6); d = Math.max(d, -Math.max(Math.abs(z + 6) - .4, 4.1 - Math.hypot(x, y))); d = Math.max(d, -Math.max(Math.abs(z + 35) - .45, 6.2 - Math.hypot(x, y)));
  d = Math.max(d, -(rod(x, y, z, 0, 0, 6, 0, 0, -50, 2.6, 5)));
  for (const [q, r] of [[-1.6, .9], [.6, 1.1], [2, .7]]) d = Math.min(d, rod(x, y, z, q - 1, 1.6, 2, q * 1.3, 2.6, -44, r));
  return Math.max(d, -(egg(x, y, z, 5, 5, -27, 5, 5, 7) + noise3(x * .5, y * .5, z * .5) * 2.2));
}, [-10, -10, -50], [10, 11, 4], cell);
