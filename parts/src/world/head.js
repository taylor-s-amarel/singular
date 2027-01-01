// Your old head. Local space: +y crown, -y chin, +z the way it looks. Two units are about a centimetre.
import { V3, noise3, clamp, smooth } from '../engine/math.js';
import { Field, smin, smax, ball, egg, rod, slab } from '../engine/sdf.js';
import { skin } from './truehead.js';
export { skin };

export const EYES = [[-6.3, 2.6, 12.4], [6.3, 2.6, 12.4]], HOLE = new V3(-9.5, 15.5, -1), CORE = new V3(0, 3, -4), EAR = new V3(-16.4, .5, -3);
const abs = Math.abs;

// the outside of her face, before anything broke it: the same head as the woman on the tower
const seams = (x, y, z) => { // joins between the plates: only where the hair and the jaw hide them
  const a = abs(x); return Math.min(z < -2 ? a : 9, z < 8 ? abs(z + 3 + .32 * y) + (y < -1 ? 0 : 9) : 9, abs(Math.hypot(a - 12.5, y + 7, z + .5) - 5.6) + (y < -3 && z < 6 ? 0 : 9));
};

export function headShape(x, y, z, whole) {
  let d = skin(x, y, z); const a = abs(x);
  d = smax(d, -(seams(x, y, z) - .32), .35) > d ? Math.max(d, Math.min(.42 + d, -(seams(x, y, z) - .3))) : d;   // shallow grooves
  d = Math.max(d, -27 - y);                                                                                         // the neck ends here
  d = Math.max(d, -Math.max(Math.hypot(x, z + 10) - 6.2, abs(y + 18) - 14));
  const inside = Math.min(egg(x, y, z, 0, 6.2, -4, 12.6, 14.2, 15.6), egg(x, y, z, 0, -4, 0, 7.6, 9, 9));            // it's hollow
  d = smax(d, -inside, .7);
  if (whole) return d; // the day it landed
  return Math.max(d, -gone(x, y, z));
}
export function gone(x, y, z) { // where it broke open: below zero, the skin is missing
  const n = noise3(x * .42, y * .42, z * .42) * 2.1 + noise3(x * 1.1, y * 1.1, z * 1.1) * .7; return Math.min(egg(x, y, z, HOLE.x, HOLE.y, HOLE.z, 6.4, 6.6, 7.4) + n, ball(x, y, z, 14.5, -9.5, 3.5, 3.4) + n * .7);
}
export const makeHead = (cell = .5) => new Field(headShape, [-21.5, -28.5, -25], [21.5, 29, 24], cell);
export const makeWhole = (cell = .5) => new Field((x, y, z) => headShape(x, y, z, true), [-21.5, -28.5, -25], [21.5, 29, 24], cell);
