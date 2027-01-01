// Puts the place together. Add a new landmark by adding a file here and one line in build().
import { THREE, V3, col, lerp, damp } from '../engine/math.js';
import { U } from '../engine/mats.js';
import { World } from '../engine/sdf.js';
import { seen } from '../engine/kit.js';
import { waterMat, motes, shaft } from '../engine/fx.js';
import { Ground, SPOT, RIM } from './ground.js';
import { City } from './city.js';
import { Green } from './green.js';
import { Wreck } from './wreck.js';
import { loadHead } from './truehead.js';
import { makeDome, makeCarrier } from './sky.js';
export { SPOT, RIM };

export async function build(view, tell = async () => {}) {
  const s = view.scene, P = { t: 0 }; view.sun.layers.enable(1); view.sky.layers.enable(1); view.environment({ top: '#7fa9b4', mid: '#cfc9a0', low: '#2b2416', sun: '#ffd89a' }); s.environmentIntensity = .62;
  P.dome = makeDome(); s.add(P.dome); await tell('Digging the soil', 12); P.ground = new Ground(); s.add(P.ground.mesh); P.world = new World(P.ground); await tell('Burying the giant', 24); await loadHead(); P.wreck = new Wreck(P.world, s); await tell('Dropping the rubbish', 48); P.city = new City(P.world, s, P.ground); await tell('Letting it grow', 62); P.green = new Green(P.world, s, P.ground, P.wreck.soft);
  const w = P.water = new THREE.Mesh(new THREE.PlaneGeometry(290, 290).rotateX(-Math.PI / 2), waterMat({ map: P.ground.map, rect: P.ground.rect, mirror: view.mirror.texture, matrix: view.mm })); w.renderOrder = 1; s.add(w); P.rip = 0; P.ripple = (x, z, k = 1) => { w.material.uniforms.rip.value[P.rip++ % 8].set(x, z, U.uTime.value, k); };
  P.carrier = makeCarrier(); P.carrier.position.set(-90, 560, -760); P.carrier.rotation.y = .5; s.add(P.carrier); s.add(motes(420, [70, 40, 70], { color: '#ffe6b0', size: .13, a: .85, k: 1.8, drift: [.5, .22, .3], wiggle: 1.4 }), motes(160, [120, 60, 120], { color: '#8ff5dc', size: .3, a: .6, k: 1.2, drift: [.2, .5, .1], wiggle: 3, seed: 8 }));
  P.shafts = [[-26, 34, 9, .3], [20, 62, 7, .24], [-58, -8, 11, .3], [50, 14, 8, .26], [8, 4, 10, .28]].map(([x, z, r, a]) => { const m = shaft(150, r, '#ffd994', a * .42); m.position.set(x, -4, z); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), U.uSunDir.value); s.add(m); return m; });
  P.dark = 0; P.update = (dt, at) => { P.t += dt; const t = P.t, k = P.dark; U.uPulse.value = Math.exp(-((t * .72) % 1) * 5) * .75 + Math.exp(-(((t * .72) - .22 + 1) % 1) * 6) * .4; U.uGlow.value = lerp(.75, 2.3, k); view.sun.intensity = lerp(4.6, .22, k); view.sky.intensity = lerp(.55, .3, k); s.environmentIntensity = lerp(.62, .2, k); U.uFogCol.value.copy(_a.set('#8fa596').lerp(_b.set('#14242c'), k)); U.uFogSun.value.copy(_a.set('#ffd48c').lerp(_b.set('#2b4a50'), k)); U.uSunCol.value.copy(_a.set('#ffd9a0').lerp(_b.set('#24404a'), k)); const D = P.dome.userData.u; D.top.value.copy(_a.set('#6f9aa3').lerp(_b.set('#0a1420'), k)); D.mid.value.copy(_a.set('#c9caa4').lerp(_b.set('#1c2f38'), k)); D.leaf.value.copy(_a.set('#26391f').lerp(_b.set('#060c0c'), k)); D.disc.value = 1 - k; view.p.rays = .85 * (1 - k); for (const m of P.shafts) m.material.uniforms.a.value = .11 * (1 - k); P.wreck.update(dt, t); P.city.update(dt, t); P.green.update(at); }; return P;
}
const _a = col('#fff'), _b = col('#fff');
