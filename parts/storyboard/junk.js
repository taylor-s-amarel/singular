// What a city throws away: tumbling rubbish, trash bags of it, and the sea of cloud it falls through.
import { THREE, V3, TAU, col, lerp, rand } from '../src/engine/math.js';
import { surf } from '../src/engine/mats.js';
import { fuse, box, cyl, ball, lathe, tube, blob, loft, mesh, seen, many } from '../src/engine/kit.js';

let K; export function junk() { // about 4 units each, one material
  if (K) return K; const m = surf('ceramic', { vc: true, see: false, scale: .7, own: 1 }), ring = (n, R, r) => new THREE.TorusGeometry(R, r, 6, n), L = {
    chair: fuse([[box(3.2, .4, 3), , , , '#c8452b'], [box(3.2, 3.6, .4), [0, 2, -1.5], [-.15, 0, 0], , '#c8452b'], ...[-1, 1].flatMap(a => [-1, 1].map(b => [cyl(.14, .14, 2.8, 6), [a * 1.3, -1.5, b * 1.2], , , '#8a9096']))]),
    fridge: fuse([[box(3, 6, 2.8), , , , '#dcd8cc'], [box(3.02, .12, 2.9), [0, 1.2, 0], , , '#4a4e52'], [box(.2, 1.6, .3), [1.1, 2, 1.5], , , '#8a9096'], [box(.2, 2.2, .3), [1.1, -.4, 1.5], , , '#8a9096']]),
    drum: fuse([[cyl(1.8, 1.8, 5, 18), , , , '#2f6a78'], ...[-1.5, 0, 1.5].map(y => [ring(20, 1.82, .13).rotateX(Math.PI / 2), [0, y, 0], , , '#24505c']), [cyl(1.6, 1.6, .1, 18), [0, 2.5, 0], , , '#8a9096']]),
    crate: fuse([[box(4, 3, 3), , , , '#c9a35c'], ...[-1, 0, 1].map(x => [box(.4, 3.1, 3.1), [x * 1.7, 0, 0], , , '#8a6a3c'])]),
    bag: fuse([[blob(4, .34, 2, [1.9, 2.1, 1.8], true), , , , '#2c3236'], [cyl(.2, .5, 1.1, 7), [0, 2.4, 0], [.2, 0, .2], , '#20262a']]),
    tyre: fuse([[ring(18, 2, .8), , , , '#1f2224'], [cyl(1.3, 1.3, .5, 14).rotateX(Math.PI / 2), , , , '#8a9096']]),
    screen: fuse([[box(5, 3.2, .3), , , , '#23272b'], [box(4.6, 2.8, .1), [0, 0, .16], , , '#0c1c22'], [box(1, 1.6, .3), [0, -2.2, -.1], , , '#8a9096']]),
    arm: fuse([[cyl(.8, .6, 4.4, 12), , , , '#ece6da'], [ball(.9, 12, 9), [0, 2.5, 0], , , '#2c3034'], [cyl(.6, .45, 3.6, 12), [1.2, 4, 0], [0, 0, -.7], , '#ece6da'], [box(1, 1.1, .5), [2.7, 5.6, 0], [0, 0, -.7], , '#ece6da']]),
    pipe: fuse([[tube([[-3, 0, 0], [0, 0, 0], [1, .4, 0], [1.4, 2, 0], [1.4, 4, 0]], .5, 20, 9), , , , '#b98a4e'], [ring(14, .6, .2).rotateY(Math.PI / 2), [-3, 0, 0], , , '#8a9096']]),
    board: fuse([[box(5, .2, 4), , , , '#1d4a34'], [box(1.6, .5, 1.6), [.4, .3, 0], , , '#1c1d20'], [cyl(.4, .4, 1.1, 10), [-1.6, .6, 1], , , '#20304e'], [cyl(.4, .4, 1.1, 10), [-1.6, .6, -.4], , , '#20304e'], [box(3.6, .06, .2), [0, .13, 1.6], , , '#c07f3e']]),
    can: fuse([[cyl(1, 1, 2.6, 16), , , , '#ff4b2b'], [cyl(1.01, 1.01, .7, 16), , , , '#ece6da'], [cyl(.9, .9, .1, 16), [0, 1.32, 0], , , '#b9bdc0']]),
  }; return K = { m, L, names: Object.keys(L) };
}
export function rubbish(S, list, k = 1) { const { m, L } = junk(), by = {}; for (const [n, p, r, s, c] of list) (by[n] ??= []).push([p, r, s ?? 1]); for (const n in by) { const g = new THREE.InstancedMesh(L[n], m, by[n].length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new V3(); by[n].forEach(([p, r, s], i) => g.setMatrixAt(i, M.compose(p, q.setFromEuler(e.set(...r)), v.setScalar(s * k)))); g.castShadow = g.receiveShadow = true; g.frustumCulled = false; S.add(seen(g)); } }
export function fall(S, n, from, to, spread, size = 1, seed = 5, skip) { const r = rand(seed), { names } = junk(), L = []; for (let i = 0; i < n; i++) { const t = r() ** .8, p = from.clone().lerp(to, t), w = spread * (.25 + t); p.x += (r() - .5) * w; p.y += (r() - .5) * w; p.z += (r() - .5) * w; if (skip?.(p)) continue; L.push([r.pick(names), p, [r() * TAU, r() * TAU, r() * TAU], size * (.6 + r() * .9)]); } rubbish(S, L); }
export function cloudSea(S, { y = -120, n = 70, R = 900, near = 160, s = 220, hex = ['#fff6e6', '#ffe8c8', '#e8eef0'], a = .9, seed = 3, face = Math.PI, arc = 1.5 } = {}) { const r = rand(seed), L = []; for (let i = 0; i < n; i++) { const q = near + Math.sqrt(r()) * R, an = face + (r() - .5) * 2 * arc; L.push([Math.sin(an) * q, y + (r() - .5) * 40 - q * .02, Math.cos(an) * q, s * (.6 + r() * .9) * (.5 + q / R), r.pick(hex), a * (.6 + .4 * r()), q]); } L.sort((a, b) => b[6] - a[6]); for (const [x, Y, z, k, h, o] of L) S.cloud(x, Y, z, k, h, o); }
