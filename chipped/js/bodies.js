// Every body in the game, built from code: fox, sweeper, heron, colossus, flyer, rebel, keepers, the chip.
import { THREE, V3, TAU, clamp, lerp, damp, smooth, rand, noise, col, mat, glow, halo, U } from './core.js';
import { loft, limb, bone, fuse, box, cyl, ball, cone, blob, rough, mesh, group, tint, many, bend, Steps } from './shape.js';

export const MIND = { own: '#a9f5d8', forced: '#ff4b2b', shared: '#ffd98a', off: '#39424a' };
export const skin = mat({ vc: true, flat: false, rim: .55 });
export const facet = mat({ vc: true, flat: true, rim: .5 });
export const stone = mat({ vc: true, flat: true, rim: .4, grain: '{ float g=fb(vFogW.xz*.32+vFogW.y*.21); diffuseColor.rgb*=.78+.44*g; }' });

// A body's eyes and collar light show who is in charge of it.
function wire(m, eyes, slot, size = 1) {
  m.eyeMat = glow(MIND.own, 1.5); eyes.forEach(e => { e.material = m.eyeMat; e.castShadow = false; });
  m.slot = slot; m.eyes = eyes; m.lamp = halo(MIND.own, .9 * size, .5); slot.add(m.lamp); m.mind = 'own'; m.k = 2.6;
  m.setMind = (k, bright = 1) => { m.mind = k; m.eyeMat.color.set(MIND[k]).multiplyScalar(k === 'off' ? .4 : (k === 'own' ? 1.5 : 2.4) * bright); m.lamp.material.color.set(MIND[k]).multiplyScalar(k === 'off' ? 0 : k === 'own' ? .22 : k === 'shared' ? .34 * bright : .8 * bright); };
  m.setMind('own'); return m;
}

// ---------------------------------------------------------------- the chip: you
export function makeChip() {
  const root = group(), s = new THREE.Shape(); s.moveTo(-.5, -.5); s.lineTo(.5, -.5); s.lineTo(.5, .18); s.lineTo(.18, .5); s.lineTo(-.5, .5); s.closePath();
  const plate = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .05, bevelThickness: .04, bevelSegments: 1 }).translate(0, 0, -.06).scale(.26, .26, .26);
  const body = mesh(tint(plate, '#2a2326'), facet), core = mesh(new THREE.BoxGeometry(.11, .11, .062), glow('#ff4b2b', 5), false), legs = [];
  for (let i = -2; i <= 2; i++) for (const q of [-1, 1]) { legs.push([box(.022, .04, .02), [i * .046, q * .155, 0]]); if (q < 0) legs.push([box(.04, .022, .02), [-.155, i * .046, 0]]); }
  const spin = group(root); spin.add(body, core, mesh(fuse(legs.map(l => [...l, , , '#e8c98a'])), facet));
  const lamp = halo('#ff4b2b', 1.5, .8); root.add(lamp); return { root, spin, core, lamp };
}

// ---------------------------------------------------------------- fox
export function makeFox() {
  const rus = '#d9612a', deep = '#a53f1c', cream = '#f8e8d0', sock = '#38211f';
  const coat = (c, s) => (s < -.5 ? cream : s > .8 ? deep : rus), R = group(), B = group(R, 0, .62, 0);
  B.add(mesh(loft([[-.5, .05, .02, .02], [-.46, .04, .11, .12], [-.32, .02, .165, .185], [-.08, -.005, .15, .17], [.14, 0, .175, .205], [.34, .04, .165, .205], [.47, .1, .09, .12]], 12, { paint: coat }), skin));
  const N = group(B, 0, .1, .36), H = group(N, 0, .2, .2);
  N.add(mesh(loft([[-.1, -.04, .13, .16], [.06, .03, .125, .14], [.2, .13, .1, .11]], 10, { paint: (c, s) => (s < -.1 ? cream : rus) }), skin));
  H.add(mesh(fuse([
    [loft([[-.13, .0, .06, .06], [-.08, .01, .125, .115], [.02, .015, .15, .13], [.11, -.005, .105, .09], [.2, -.03, .055, .05], [.3, -.04, .032, .03], [.325, -.04, .012, .012]], 12, { paint: (c, s, t) => (s < -.15 || (Math.abs(c) > .75 && t > .25 && t < .62) ? cream : rus) })],
    [ball(.03, 8, 6), [0, -.028, .325], , , '#1d1414'],
    ...[-1, 1].flatMap(q => [[cone(.075, .2, 4), [q * .092, .185, -.035], [-.12, .5 * q, -.2 * q], [1, 1, .5], rus], [cone(.05, .14, 4), [q * .093, .175, -.012], [-.12, .5 * q, -.2 * q], [1, 1, .4], '#4a2620'], [cone(.026, .068, 4), [q * .1115, .2535, -.0432], [-.12, .5 * q, -.2 * q], [1, 1, .56], sock], [ball(.03, 9, 7), [q * .092, .045, .108], , [.7, 1.1, 1.15], '#241614']]),
  ]), skin));
  const eyes = [-1, 1].map(q => { const e = mesh(ball(.0165, 8, 6)); e.position.set(q * .1015, .048, .121); e.scale.set(.75, 1.1, 1); H.add(e); return e; });
  const legs = [[-.1, .33, 0], [.1, .33, 0], [-.095, -.33, 1], [.095, -.33, 1]].map(([x, z, hind]) => {
    const u = group(B, x, hind ? -.02 : -.05, z), l = group(u, 0, -.27, 0);
    u.add(mesh(limb(hind ? [[-.07, 0, .06, .09], [.04, 0, .075, .11], [.16, 0, .045, .06], [.29, 0, .03, .035]] : [[-.05, 0, .055, .07], [.08, 0, .055, .065], [.2, 0, .036, .04], [.29, 0, .03, .034]], 8, { paint: (c, s, t) => (t > .8 ? sock : rus) }), skin));
    l.add(mesh(fuse([[limb([[-.02, 0, .03, .034], [.14, 0, .025, .027], [.27, 0, .027, .03]], 7, { color: sock })], [ball(.045, 7, 5), [0, -.282, .022], , [.85, .62, 1.3], sock]]), skin)); return { u, l, hind };
  });
  const tail = []; let at = group(B, 0, .07, -.46); at.rotation.x = .35; const T = [[.03, .055, .085], [.085, .115, .12], [.12, .125, .105], [.105, .06, .012]];
  T.forEach(([a, b, c], i) => { const g = i ? group(at, 0, 0, -.2) : at; g.add(mesh(loft([[-.23, 0, c, c * .95], [-.12, 0, b, b * .95], [0, 0, a, a * .95]], 9, { color: i === 3 ? cream : i === 2 ? '#e07a3e' : rus }), skin)); tail.push(g); at = g; });
  const slot = group(B, 0, .26, .3), m = wire({ root: R, kind: 'fox', body: B, neck: N, head: H, legs, tail }, eyes, slot, 1);
  R.scale.setScalar(1.42); let ear = 0, sitK = 0;
  m.pose = (dt, s) => { // s: speed, phase, air, vy, turn, sit, nod
    const t = U.uTime.value, g = clamp((s.speed - 6) / 5), w = clamp(s.speed / 1.5), ph = s.phase * TAU; sitK = damp(sitK, s.sit && s.speed < .4 && !s.air ? 1 : 0, 5, dt);
    const off = [0, lerp(.5, .1, g), lerp(.5, .52, g), lerp(0, .62, g)];
    legs.forEach((L, i) => { const p = ph + off[i] * TAU, A = lerp(.5, .95, g) * w, h = L.hind; let a = -Math.sin(p) * A + (h ? -.18 : .02), k = Math.max(0, Math.cos(p)) * lerp(.7, 1.25, g) * w + (h ? .34 : .02);
      if (s.air) { const r = clamp(s.vy / 10, -1, 1); a = h ? lerp(-.5, .95, r * .5 + .5) : lerp(-.35, -1.15, r * .5 + .5); k = h ? .55 : lerp(.15, 1.1, r * .5 + .5); }
      if (sitK > .01) { a = lerp(a, h ? -1.05 : .52, sitK); k = lerp(k, h ? 1.75 : 0, sitK); } L.u.rotation.x = damp(L.u.rotation.x, a, 26, dt); L.l.rotation.x = damp(L.l.rotation.x, k, 26, dt); });
    B.position.y = .62 + Math.abs(Math.sin(ph)) * .05 * w - .06 * g - sitK * .17 + Math.sin(t * 2.1) * .006; B.rotation.x = (s.air ? clamp(-s.vy * .045, -.5, .5) : Math.sin(ph + .6) * .1 * g) - sitK * .52; B.rotation.z = damp(B.rotation.z, -(s.turn || 0) * .16 * w, 8, dt);
    N.rotation.x = -.05 + g * .25 + sitK * .1 + (s.nod || 0); H.rotation.x = -N.rotation.x * .8 + sitK * .42 + Math.sin(t * .7) * .05; H.rotation.y = damp(H.rotation.y, (s.lookAt ?? Math.sin(t * .43) * .35 * (1 - w)) + (s.turn || 0) * .25, 5, dt);
    tail.forEach((q, i) => { q.rotation.y = Math.sin(t * lerp(1.6, 7, g) - i * .8) * lerp(.16, .1, g) - (s.turn || 0) * .16; q.rotation.x = (i ? 0 : .35) + (s.air ? .12 : g * -.12) + Math.sin(ph - i * .7) * .07 * w + sitK * (i ? .12 : .5); });
  };
  return m;
}

// ---------------------------------------------------------------- the sweeper: an old road machine
export function makeMech() {
  const R = group(), P = group(R, 0, 2.05, 0), chalk = '#ddd4c0', ochre = '#d08f36', dark = '#3b3a42', moss = '#7f9448';
  const body = group(P, 0, .2, 0);
  body.add(mesh(fuse([
    [loft([[-.85, .75, .5, .55], [-.75, .75, .86, .85], [.1, .72, 1.02, .95], [.72, .7, .9, .85], [.86, .68, .6, .55]], 14, { box: 4, paint: (c, s, t) => (s < -.35 ? dark : chalk) })],
    [box(2.12, .3, 1.3), [0, .62, -.05], , , ochre], [box(1.2, .5, .1), [0, .3, .88], , , dark], ...[-.36, -.12, .12, .36].map(x => [box(.1, .4, .06), [x, .3, .95], , , '#6b6a70']),
    [loft([[-.3, 0, .55, .3], [.25, 0, .5, .28]], 10, { box: 5, color: dark }), [0, -.12, 0]],
    [cyl(.13, .16, .6, 8), [-.62, 1.75, -.5], [0, 0, .1], , dark], [cyl(.18, .15, .16, 8), [-.65, 2.08, -.5], [0, 0, .1], , ochre],
    ...[[.5, 1.62, -.3, .42], [.05, 1.68, -.5, .5], [-.35, 1.6, .15, .3], [.85, 1.45, -.1, .26]].map(([x, y, z, r], i) => [blob(i + 3, .3, 1, [1, .42, 1], true), [x, y, z], , r, i % 2 ? moss : '#93a352']),
  ]), skin));
  const sap = group(body, .38, 1.7, -.42); sap.add(mesh(fuse([[cyl(.025, .05, .9, 5), [0, .45, 0], [0, 0, -.1], , '#6d5347'], ...[[.1, .95, 0, .3], [-.12, .8, .1, .22], [.22, .72, -.1, .2]].map(([x, y, z, r], i) => [blob(i + 11, .22, 1, [1, .8, 1], true), [x, y, z], , r, i ? '#e79d80' : '#f0b796'])]), skin));
  const H = group(body, 0, 1.55, .35);
  H.add(mesh(fuse([[loft([[-.42, .16, .3, .22], [-.3, .2, .5, .34], [.25, .18, .5, .32], [.42, .14, .38, .24]], 12, { box: 3.4, paint: (c, s) => (s > .2 ? chalk : '#c9bfa9') })], [box(.74, .17, .1), [0, .17, .42], , , '#1f1d22']]), skin));
  const eye = mesh(box(.2, .1, .06)); eye.position.set(0, .17, .47); H.add(eye);
  const arms = [-1, 1].map(q => { const u = group(body, q * 1.12, .95, .05), f = group(u, q * .12, -1.0, 0);
    u.add(mesh(fuse([[ball(.36, 10, 8), , , , ochre], [limb([[0, 0, .2, .2], [.95, 0, .17, .17]], 8, { color: dark }), [q * .1, 0, 0]]]), skin));
    f.add(mesh(fuse([[ball(.24, 8, 6), , , , dark], [limb([[.05, 0, .26, .3], [.25, 0, .38, .42], [1.0, 0, .46, .5], [1.12, 0, .34, .38]], 10, { box: 4, paint: (c, s, t) => (t > .3 ? chalk : ochre) })], [box(.8, .42, .9), [0, -1.32, .04], , , dark], [box(.84, .12, .94), [0, -1.18, .04], , , ochre], [blob(9, .3, 1, [1, .3, 1], true), [q * .2, -.35, -.25], , .24, moss]]), skin)); return { u, f, q }; });
  const legs = [-1, 1].map(q => { const u = group(P, q * .52, .05, 0), l = group(u, 0, -1.0, 0), f = group(l, 0, -1.02, 0);
    u.add(mesh(fuse([[ball(.27, 8, 6), , , , ochre], [limb([[0, 0, .2, .22], [.95, 0, .19, .2]], 8, { box: 3.5, color: chalk })]]), skin)); l.add(mesh(fuse([[ball(.23, 8, 6), , , , dark], [limb([[.05, 0, .21, .24], [.6, 0, .27, .3], [1, 0, .2, .2]], 8, { box: 3.5, color: chalk })]]), skin));
    f.add(mesh(fuse([[loft([[-.42, 0, .28, .13], [.4, -.02, .34, .1], [.52, -.05, .26, .05]], 8, { box: 5, color: dark }), [0, .02, .06]]]), skin)); return { u, l, f }; });
  const slot = group(body, 0, 1.52, -.2), m = wire({ root: R, kind: 'mech', head: H, sap }, [eye], slot, 1.7), st = new Steps({ side: .55, stride: 1.05, time: .36, lift: .42 }), q = new THREE.Quaternion(), v = new V3(); let hit = 9, wind = 0;
  m.strike = () => { hit = 0; }; m.steps = st;
  m.pose = (dt, s) => {
    const t = U.uTime.value; hit += dt; wind = damp(wind, s.charge || 0, 10, dt); const sp = clamp(s.speed / 5);
    R.updateMatrixWorld(true); R.getWorldQuaternion(q); const low = st.update(s.air ? 0 : dt, s.pos, s.yaw, s.vel, s.floor, s.onStep);
    const sw = (st.f[1].t < 1 ? 1 - Math.abs(st.f[1].t - .5) * 2 : 0) - (st.f[0].t < 1 ? 1 - Math.abs(st.f[0].t - .5) * 2 : 0), dn = hit < .5 ? Math.sin(clamp(hit / .5) * Math.PI) : 0;
    P.position.y = damp(P.position.y, 1.92 + Math.abs(sw) * .08 - dn * .55 + wind * .1 + Math.sin(t * 1.4) * .02, 14, dt); P.position.x = damp(P.position.x, -sw * .12, 8, dt); body.rotation.z = damp(body.rotation.z, sw * .06 - (s.turn || 0) * .05, 8, dt); body.rotation.x = damp(body.rotation.x, sp * .1 + dn * .62 - wind * .22, 16, dt); body.rotation.y = damp(body.rotation.y, sw * .1, 6, dt);
    H.rotation.y = damp(H.rotation.y, s.lookAt ?? Math.sin(t * .37) * .5 * (1 - sp), 3, dt); H.rotation.x = Math.sin(t * .6) * .04 - body.rotation.x * .6;
    arms.forEach((A, i) => { const sg = i ? 1 : -1; let a = .12 + sg * sw * .42, e = -.35; const up = hit < .12 ? hit / .12 : hit < .24 ? 1 - (hit - .12) / .12 * 1.6 : hit < .8 ? -.6 * (1 - (hit - .24) / .56) : 0; if (hit < .8) { a = lerp(a, -2.6 * Math.max(up, 0) - 1.15 * Math.max(-up, 0) - .4, clamp(1.4 - hit)); e = -.25; } a = lerp(a, -2.7, wind); if (s.air) { a = -.3; e = -.7; }
      A.u.rotation.x = damp(A.u.rotation.x, a, hit < .8 ? 34 : 9, dt); A.f.rotation.x = damp(A.f.rotation.x, e, 12, dt); A.u.rotation.z = damp(A.u.rotation.z, A.q * (.1 + (s.air ? .5 : 0)), 6, dt); });
    sap.rotation.z = Math.sin(t * 1.7) * .05 + body.rotation.z; R.updateMatrixWorld(true);
    legs.forEach((L, i) => { if (s.air) { v.set((i ? 1 : -1) * .55, .55, .15).applyMatrix4(R.matrixWorld); bend(P, L.u, L.l, L.f, v, 1, 1.02, q); } else { v.copy(st.f[i].p); v.y += .12; bend(P, L.u, L.l, L.f, v, 1, 1.02, q); } });
  };
  return m;
}

// ---------------------------------------------------------------- heron
export function makeHeron() {
  const R = group(), B = group(R, 0, 1.5, 0), white = '#f7eee6', slate = '#647a93', ink = '#2b3345', beak = '#e98553';
  B.add(mesh(loft([[-.95, .06, .02, .015], [-.8, .05, .13, .05], [-.45, .03, .2, .17], [-.05, 0, .27, .27], [.35, .02, .23, .25], [.58, .08, .11, .14]], 12, { paint: (c, s, t) => (t < .3 ? slate : s > .55 ? '#8496aa' : white) }), skin));
  const neck = []; let at = group(B, 0, .1, .5); const NL = [.36, .36, .36, .3];
  NL.forEach((l, i) => { const g = i ? group(at, 0, 0, NL[i - 1]) : at, r = [.1, .074, .06, .054, .05]; g.add(mesh(loft([[-.02, 0, r[i], r[i]], [l + .02, 0, r[i + 1], r[i + 1]]], 9, { paint: (c, s) => (s < -.6 ? '#c9cdd6' : white) }), skin)); neck.push(g); at = g; });
  const H = group(at, 0, 0, .3);
  H.add(mesh(fuse([[loft([[-.1, .0, .04, .04], [-.02, .015, .078, .078], [.1, .005, .058, .055], [.17, 0, .034, .03], [.72, -.03, .006, .006]], 9, { paint: (c, s, t) => (t > .6 ? beak : s > .35 ? ink : white) })], [loft([[-.52, .03, .004, .004], [-.2, .045, .016, .012], [0, .03, .03, .02]], 5, { color: ink }), [0, .03, -.03], [.18, 0, 0]]]), skin));
  const eyes = [-1, 1].map(q => { const e = mesh(ball(.02, 7, 5)); e.position.set(q * .062, .028, .07); H.add(e); return e; });
  const plane = (a, b, l, sweep, cIn, cOut, feathers) => { // a wing panel reaching along +x, with a notched trailing edge
    const P = [], C = [], I = [], n = feathers, c0 = new THREE.Color(cIn), c1 = new THREE.Color(cOut), c = new THREE.Color(); const push = (x, y, z, k) => { P.push(x, y, z); c.lerpColors(c0, c1, clamp(k)); C.push(c.r, c.g, c.b); };
    for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, x0 = u * l, x1 = v * l, f0 = sweep * u * u, f1 = sweep * v * v, ch = lerp(a, b, (u + v) / 2), k = P.length / 3; push(x0, .025, .14 - f0, 0); push(x1, .025, .14 - f1, 0); push(x0, 0, -.12 - f0, .35); push(x1, 0, -.12 - f1, .35); push(x0 + (x1 - x0) * .05, -.02, -ch * .93 - f0, .95); push(x0 + (x1 - x0) * .55, -.02, -ch * 1.04 - (f0 + f1) / 2, 1.1); push(x0 + (x1 - x0) * .97, -.02, -ch * .95 - f1, .95); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 5, k + 4, k + 2, k + 3, k + 5, k + 3, k + 6, k + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const wingMat = mat({ vc: true, flat: false, side: THREE.DoubleSide, rim: .4, leaf: .5 });
  const wings = [1, -1].map(q => { const s = group(B, q * .16, .17, .16); s.scale.x = q; const a = group(s), b = group(a, 1.25, 0, 0), c = group(b, 1.25, 0, 0), am = mesh(plane(.78, .86, 1.27, -.1, white, slate, 5), wingMat), bm = mesh(plane(.86, .8, 1.27, .12, white, '#4d5f7a', 5), wingMat), cm = mesh(plane(.8, .3, 1.25, .5, '#a9b6c4', ink, 5), wingMat); a.add(am); b.add(bm); c.add(cm); return { a, b, c, am, bm, cm }; });
  const foldQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(-.1, -.14, -1).normalize(), new V3(.86, .5, -.16).normalize(), new V3(-.1, -.14, -1).normalize().cross(new V3(.86, .5, -.16).normalize()))), flyQ = new THREE.Quaternion(), eul = new THREE.Euler();
  const legs = [-1, 1].map(q => { const u = group(B, q * .12, -.16, -.05), l = group(u, 0, -.62, 0); u.add(mesh(limb([[-.05, 0, .08, .1], [.2, 0, .045, .05], [.63, 0, .02, .02]], 7, { paint: (c, s, t) => (t < .4 ? white : '#7d6a5b') }), skin)); l.add(mesh(fuse([[limb([[0, 0, .024, .024], [.68, 0, .017, .017]], 5, { color: '#7d6a5b' })], ...[-.5, 0, .5].map(a => [loft([[0, 0, .016, .012], [.24, 0, .008, .006]], 4, { color: '#7d6a5b' }), [0, -.68, 0], [0, a, 0]]), [loft([[0, 0, .014, .01], [.12, 0, .006, .005]], 4, { color: '#7d6a5b' }), [0, -.68, 0], [0, Math.PI, 0]]]), skin)); return { u, l }; });
  const slot = group(B, 0, .3, .28), m = wire({ root: R, kind: 'heron', head: H }, eyes, slot, 1.3); R.scale.setScalar(1.35); let fly = 0, beat = 0, amp = 0;
  m.flap = () => { amp = 1; };
  m.pose = (dt, s) => { // s: fly, speed, phase, bank, pitch, turn
    const t = U.uTime.value; fly = damp(fly, s.fly ? 1 : 0, 5, dt); amp = damp(amp, s.fly ? .16 : 0, 1.7, dt); beat += dt * lerp(2.4, 11, amp); const w = Math.sin(beat) * (.1 + amp * .85), g = 1 - fly, wk = clamp(s.speed / 1.5) * g;
    for (const W of wings) { W.a.quaternion.slerpQuaternions(foldQ, flyQ.setFromEuler(eul.set(0, 0, w + .1)), fly); W.b.rotation.z = fly * (Math.sin(beat - .7) * (.06 + amp * .5) - .05); W.c.rotation.z = fly * (Math.sin(beat - 1.3) * (.06 + amp * .5) - .04); W.am.scale.set(lerp(.72, 1, fly), 1, lerp(.62, 1, fly)); W.b.position.x = 1.25 * lerp(.7, 1, fly); W.bm.scale.set(lerp(.02, 1, fly), 1, lerp(.5, 1, fly)); W.c.position.x = 1.25 * lerp(.0, 1, fly); W.cm.scale.set(lerp(.52, 1, fly), 1, lerp(.55, 1, fly)); }
    B.position.y = lerp(1.5 + Math.abs(Math.sin(s.phase * TAU)) * .04 * wk, .8 - w * .16, fly); B.rotation.x = lerp(-.42, s.pitch || 0, fly); B.rotation.z = damp(B.rotation.z, -(s.bank || 0), 6, dt);
    const S = [-1.05, .55, .75, .35], F = [-.5, .75, .15, -.32], idle = Math.sin(t * .8) * .05, dip = s.dip || 0; neck.forEach((n, i) => { n.rotation.x = lerp(S[i] + (i ? idle : -idle) + wk * Math.sin(s.phase * TAU * 2 + i) * .06 + dip * [1.5, .1, -.2, .1][i], F[i], fly); n.rotation.y = g * Math.sin(t * .31) * .12; }); H.rotation.x = lerp(.1 + dip * .4, .0, fly); H.rotation.y = (s.lookAt ?? 0) * .7;
    legs.forEach((L, i) => { const p = (s.phase + i * .5) * TAU; L.u.rotation.x = lerp(.42 - Math.sin(p) * .5 * wk, 1.42, fly); L.l.rotation.x = lerp(Math.max(0, Math.cos(p)) * .9 * wk, .12, fly); });
  };
  return m;
}

// ---------------------------------------------------------------- the colossus
export function makeTitan() {
  const R = group(), P = group(R, 0, 22.4, 0), rock = '#8f8790', pale = '#aaa2a6', moss = '#8b9a4c', bloom = '#c4b45c';
  const paint = g => { g.computeVertexNormals(); const N = g.attributes.normal, p = g.attributes.position; return tint(g, (x, y, z, i) => { const n = N.getY(i) + noise(x * .5, z * .5 + y * .2) * .35; return n > .5 ? (n > .85 ? bloom : moss) : noise(x * .3 + 4, y * .5) > .15 ? pale : rock; }); };
  const slab = (r, n, o, amp = .9) => paint(rough(loft(r, n, { box: 3, ...o }), amp, .35, r.length * 3.1));
  const slabDown = (r, n, amp = .7) => paint(rough(limb(r, n, { box: 3 }), amp, .4, r[1][0]));
  const T = group(P, 0, 2, 0);
  T.add(mesh(fuse([[slab([[-3.4, 0, 3, 2], [-2.6, 0, 5, 3], [2.2, 0, 5.2, 3], [3.2, 0, 3.4, 2]], 12), [0, -1.4, 0]], [slab([[-5, 9, 3.5, 4], [-4, 9, 6.4, 6.5], [0, 8.6, 7.6, 7.4], [3.4, 8, 6.2, 6.2], [4.6, 7.6, 3.6, 4]], 14)], [slab([[-3, 0, 4, 1.5], [-1, 0, 9.4, 2.6], [1, 0, 9.4, 2.6], [2.6, 0, 5, 1.4]], 12), [0, 14.4, -.6]]]), stone));
  const H = group(T, 0, 18, 1.4); H.add(mesh(fuse([[slab([[-2.6, 0, 1.6, 2], [-1.6, .2, 2.7, 3], [1.4, .1, 2.8, 2.9], [2.7, -.2, 1.8, 2]], 12, {}, .5), [0, 1.6, 0]], [slab([[-1.4, 0, 1.6, 1.4], [1.2, 0, 1.7, 1.5]], 8, {}, .3), [0, -1.4, -.5]]]), stone));
  const arms = [-1, 1].map(q => { const u = group(T, q * 9.6, 13.6, -.2), f = group(u, q * .6, -11.6, 0), h = group(f, 0, -12, 0);
    u.add(mesh(slabDown([[-2.6, 0, 2.2, 2.2], [-1, 0, 3.7, 3.6], [3, 0, 3, 3], [11, 0, 2.1, 2.2], [12.2, 0, 1.6, 1.7]], 10), stone)); f.add(mesh(slabDown([[-1.4, 0, 1.6, 1.6], [.4, 0, 2.6, 2.6], [6, 0, 3.1, 3.2], [11.4, 0, 2.1, 2.2], [12.4, 0, 1.4, 1.4]], 10), stone));
    h.add(mesh(fuse([[slabDown([[-.8, 0, 1.8, 1.5], [1.6, 0, 2.6, 1.5], [3, 0, 2.5, 1.2]], 8, .4)], ...[-1.6, -.5, .6, 1.6].map((x, i) => [slabDown([[0, 0, .55, .6], [1.6, 0, .5, .55], [2.8 - (i === 0 || i === 3 ? .5 : 0), 0, .3, .35]], 6, .2), [x, -2.7, .1], [-.18, 0, x * .06]]), [slabDown([[0, 0, .6, .65], [2.2, 0, .35, .4]], 6, .2), [-q * 2.3, -.8, .6], [-.4, 0, -q * .55]]]), stone)); return { u, f, h, q }; });
  const legs = [-1, 1].map(q => { const u = group(P, q * 3.9, .4, 0), l = group(u, 0, -11, 0), f = group(l, 0, -11, 0);
    u.add(mesh(slabDown([[-1.8, 0, 2, 2.2], [.4, 0, 3.4, 3.6], [6, 0, 3.1, 3.3], [11.4, 0, 2.2, 2.4]], 10), stone)); l.add(mesh(slabDown([[-1.4, 0, 1.8, 2], [.6, 0, 2.7, 2.9], [5, 0, 3, 3.3], [10.6, 0, 2.2, 2.3]], 10), stone)); f.add(mesh(paint(rough(loft([[-3, 0, 2.4, 1.2], [-1, .2, 3, 1.7], [3.6, -.1, 3.4, 1.2], [5.2, -.5, 2.4, .6]], 10, { box: 3.4 }), .35, .5, 4)), stone)); return { u, l, f }; });
  const trees = [], r = rand(5); for (let i = 0; i < 17; i++) { const a = r() * TAU, d = 2 + r() * 6; trees.push([Math.cos(a) * d * 1.1, 16.4 - d * .1, Math.sin(a) * d * .28 - 1, 1.1 + r() * 1.3, r() * TAU, r.pick(['#e59c84', '#8fa866', '#f0d9a6', '#a8627a'])]); }
  T.add(many(blob(3, .25, 1, [1, .85, 1], true).translate(0, 1.4, 0), mat({ flat: false, leaf: .4, rim: .5 }), trees), many(cyl(.09, .16, 1.4, 5).translate(0, .6, 0), mat({ color: 0x6d5347 }), trees.map(t => t.slice(0, 5))));
  // five marks: brow, heart, both hands, spine
  const mark = (p, x, y, z, s, ry = 0) => { const g = group(p, x, y, z); g.rotation.y = ry; const m = glow(MIND.own, .5), a = mesh(new THREE.TorusGeometry(s, s * .13, 6, 28), m, false), b = mesh(new THREE.CircleGeometry(s * .36, 5), m, false), h = halo(MIND.own, s * 7, .16); g.add(a, b, h); return { g, m, h, on: 0, set(k) { this.on = k; m.color.set(k ? '#ffd98a' : MIND.own).multiplyScalar(k ? 3.2 : .5); h.material.color.set(k ? '#ffd98a' : MIND.own).multiplyScalar(k ? .55 : .14); }, face(hex, k) { m.color.set(hex).multiplyScalar(k); h.material.color.set(hex).multiplyScalar(k * .15); } }; };
  const marks = [mark(arms[0].h, 0, -1.2, 2.1, .95), mark(arms[1].h, 0, -1.2, 2.1, .95), mark(T, 0, 9.6, 5.4, 1.7), mark(T, 0, 11.5, -6.3, 1.5, Math.PI), mark(H, 0, 1.8, 3.3, 1.05)];
  const m = { root: R, kind: 'titan', marks, head: H, torso: T, slot: group(H, 0, 5, 0) }, st = new Steps({ side: 4.3, stride: 7.2, time: 1.15, lift: 4.2 }), Q = new THREE.Quaternion(), v = new V3(); let bow = 0, lift = 0; m.steps = st;
  m.pose = (dt, s) => { // s: pos,yaw,vel,floor,bow,lift
    const t = U.uTime.value; bow = damp(bow, s.bow || 0, 1.3, dt); lift = damp(lift, s.lift || 0, 2.2, dt); R.updateMatrixWorld(true); R.getWorldQuaternion(Q); st.update(dt, s.pos, s.yaw, s.vel, s.floor, s.onStep);
    const sw = (st.f[1].t < 1 ? Math.sin(st.f[1].t * Math.PI) : 0) - (st.f[0].t < 1 ? Math.sin(st.f[0].t * Math.PI) : 0), low = (st.f[0].p.y + st.f[1].p.y) / 2 - s.pos.y;
    P.position.y = damp(P.position.y, 21.6 + low + Math.abs(sw) * .7 - bow * 9.4 - Math.sin(lift * Math.PI) * 3, 5, dt); P.position.x = damp(P.position.x, -sw * 1.1, 2.5, dt); P.position.z = -bow * 3.4; P.rotation.z = damp(P.rotation.z, sw * .025, 3, dt);
    T.rotation.x = bow * .62 + Math.sin(lift * Math.PI) * .3 + Math.sin(t * .5) * .012; T.rotation.y = damp(T.rotation.y, sw * .09, 2, dt); H.rotation.x = -bow * .1 + Math.sin(t * .33) * .04; H.rotation.y = damp(H.rotation.y, s.lookAt ?? 0, 1.5, dt);
    arms.forEach((A, i) => { const g = i ? 1 : -1; A.u.rotation.x = damp(A.u.rotation.x, g * sw * .3 - bow * .82 - lift * 1.35, 3, dt); A.u.rotation.z = A.q * (.1 + bow * .05 - lift * .02); A.f.rotation.x = -.16 - bow * .1 - (1 - Math.abs(lift - .5) * 2) * (lift > 0 ? .6 : 0) - lift * .25; A.h.rotation.x = bow * .1; });
    R.updateMatrixWorld(true); legs.forEach((L, i) => { v.copy(st.f[i].p); v.y += 1.3; bend(P, L.u, L.l, L.f, v, 11, 11, Q); });
  };
  return m;
}

// ---------------------------------------------------------------- your first body
export function makeFlyer() {
  const R = group(), B = group(R), w = '#f6f1ea', g = '#c8ccd4', ink = '#2a2a33', red = '#ff4b2b', S = (r, n, o) => loft(r, n, o);
  B.add(mesh(fuse([
    [S([[-.42, 0, .1, .07], [-.2, .01, .17, .11], [.1, .02, .21, .14], [.38, .03, .27, .15], [.52, .03, .15, .1]], 12, { box: 2.6, paint: (c, s, t) => (t < .22 ? ink : w) })],
    [S([[.5, .04, .07, .06], [.62, .05, .06, .05]], 8, { color: ink })], [S([[.58, .07, .05, .06], [.66, .09, .115, .12], [.8, .09, .12, .125], [.93, .07, .07, .08], [.97, .06, .03, .03]], 12, { paint: (c, s, t) => (t > .55 && s < .2 && s > -.6 ? '#1c1a20' : w) })],
    ...[-1, 1].flatMap(q => [[S([[-1.42, 0, .035, .03], [-1.3, 0, .05, .05], [-.92, 0, .07, .075], [-.5, 0, .095, .1], [-.36, 0, .08, .08]], 9, { paint: (c, s, t) => (t < .12 || (t > .42 && t < .58) ? ink : w) }), [q * .11, 0, 0], [0, q * .02, 0]], [S([[-.42, 0, .035, .035], [-.2, 0, .05, .05], [0, 0, .06, .06], [.1, 0, .045, .045]], 8, { paint: (c, s, t) => (t < .3 ? ink : w) }), [q * .27, .0, .34], [0, -q * .1, 0]]]),
    [S([[-.3, .13, .05, .03], [.05, .17, .09, .06], [.36, .16, .1, .04]], 8, { color: g })],
  ]), skin));
  const seam = glow(red, 4), plate = (a, b, l, sw, th = .03) => { const s = new THREE.Shape(); s.moveTo(0, a * .35); s.lineTo(l, b * .35 - sw); s.lineTo(l + .02, -b * .65 - sw); s.lineTo(0, -a * .65); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: .014, bevelThickness: .012, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, th / 2, 0); };
  const wings = [1, -1].map(q => { const s = group(B, q * .16, .12, .22); s.scale.x = q; const a = group(s), b = group(a, 1.15, 0, -.18), c = group(b, 1.05, 0, -.3); a.add(mesh(tint(plate(.78, .66, 1.12, .18), w), facet)); b.add(mesh(tint(plate(.64, .46, 1.02, .3), g), facet)); c.add(mesh(tint(plate(.44, .1, 1.0, .55), ink), facet)); [[a, 1.1, .5, .18], [b, 1.0, .42, .3], [c, .98, .3, .55]].forEach(([n, l, z, sw]) => { const e = mesh(box(Math.hypot(l, sw), .018, .022), seam, false); e.position.set(l / 2, .012, -z * .72 - sw / 2); e.rotation.y = Math.atan2(sw, l); n.add(e); }); return { a, b, c, tip: group(c, 1.0, 0, -.5) }; });
  const eng = [-1, 1].map(q => { const h = halo(red, .9, 1.1); h.position.set(q * .11, 0, -1.45); B.add(h); return h; }), slot = group(B, 0, .22, .52), lamp = halo(red, .6, 1); slot.add(lamp); R.scale.setScalar(1.5);
  const m = { root: R, body: B, wings, eng, slot, kind: 'flyer', broken: 0 };
  m.pose = (dt, s) => { const t = U.uTime.value; wings.forEach((W, i) => { const q = i ? -1 : 1, f = Math.sin(t * 2.2) * .03 + (s.vy || 0) * -.012 + (s.bank || 0) * q * -.1; W.a.rotation.z = .1 + f; W.b.rotation.z = -.04 + f * .8; W.c.rotation.z = -.1 + f; W.a.rotation.y = -(s.boost || 0) * .32; W.b.rotation.y = -(s.boost || 0) * .18; if (m.broken && i === 0) { W.b.visible = false; W.a.rotation.z = -.6 + Math.sin(t * 23) * .2; } else W.b.visible = true; }); eng.forEach((h, i) => { h.scale.setScalar((.75 + (s.boost || 0) * 1.1) * (1 + Math.sin(t * 40 + i) * .08) * (m.broken ? .3 + Math.random() * .5 : 1)); }); };
  return m;
}

// ---------------------------------------------------------------- the one on the ledge
export function makeRebel(cloak = '#8a5a3c', scarf = '#c8932f') { // kneeling at the edge, facing +z
  const R = group(), dark = '#33262a', sk = '#a96f4e', B = group(R), trunk = '#5b4a44';
  B.add(mesh(fuse([
    [loft([[0, 0, .4, .46], [.1, 0, .39, .45], [.3, .02, .3, .34], [.52, .03, .235, .23]], 12, { paint: (c, s, t) => (t < .3 ? '#6d452f' : cloak) }).rotateX(-Math.PI / 2), [0, 0, -.06], [0, 0, 0]],
    [limb([[-.62, 0, .13, .1], [-.54, 0, .235, .15], [-.4, 0, .25, .165], [-.15, 0, .2, .15], [.02, 0, .2, .16]], 12, { box: 2.4, color: cloak }), [0, .5, -.02], [.24, 0, 0]],
    [limb([[-.02, 0, .1, .11], [.22, 0, .085, .09], [.42, 0, .07, .075]], 8, { color: trunk }), [.17, .34, .1], [-1.25, .1, 0]], [limb([[-.03, 0, .075, .08], [.3, 0, .06, .06]], 8, { color: trunk }), [.2, .4, .5], [.05, 0, 0]], [loft([[-.09, 0, .055, .05], [.06, 0, .06, .05], [.17, -.015, .05, .03]], 8, { color: dark }), [.2, .06, .53]],
    [new THREE.TorusGeometry(.125, .062, 7, 14).rotateX(Math.PI / 2), [0, 1.11, .15], [.2, 0, 0], [1, 1.15, 1], scarf], [bone([.05, 1.09, .03], [.1, .87, -.17], .055, .062, { color: scarf }, 6)], [bone([.1, .87, -.17], [.15, .66, -.27], .06, .03, { color: scarf }, 6)],
    [bone([-.22, 1.0, .1], [-.25, .78, .36], .078, .06, { color: cloak })], [bone([-.25, .78, .36], [.06, .86, .84], .058, .042, { paint: (c, s, t) => (t > .8 ? sk : cloak) })], [ball(.052, 9, 7), [.08, .87, .88], , [1, .8, 1.2], sk],
    [bone([.22, 1.0, .1], [.33, .76, .24], .078, .06, { color: cloak })], [bone([.33, .76, .24], [.15, .85, .5], .058, .042, { paint: (c, s, t) => (t > .8 ? sk : cloak) })], [ball(.05, 9, 7), [.12, .85, .54], , [.8, 1, 1], sk],
  ]), skin));
  const H = group(B, 0, 1.3, .2); H.add(mesh(fuse([[ball(.122, 14, 11), , , [.92, 1.1, 1], sk], [ball(.137, 14, 10), [0, .03, -.026], , [.98, 1.05, 1], dark], [ball(.066, 9, 7), [0, .1, -.145], , , dark], [ball(.02, 6, 5), [0, -.012, .122], , , sk]]), skin)); H.rotation.x = .1;
  const slot = group(B, 0, 1.17, .02), eyes = [-1, 1].map(q => { const e = mesh(ball(.013, 6, 5)); e.position.set(q * .044, .012, .113); H.add(e); return e; }); return wire({ root: R, kind: 'rebel', head: H, body: B }, eyes, slot, .45);
}
const metal = mat({ vc: true, flat: true, rim: .06 });
export function makeRifle() {
  const wood = '#6d4229', iron = '#34343c', g = group(); g.add(mesh(fuse([
    [box(.05, .1, .52), [0, -.03, -.42], [.08, 0, 0], , wood], [box(.055, .075, .5), [0, 0, .02], , , wood], [box(.045, .06, .3), [0, .045, -.02], , , iron], [cyl(.013, .016, 1.1, 8), [0, .05, .62], [Math.PI / 2, 0, 0], , iron], [cyl(.024, .024, .1, 8), [0, .05, 1.16], [Math.PI / 2, 0, 0], , iron], [cyl(.03, .03, .34, 10), [0, .125, 0], [Math.PI / 2, 0, 0], , iron], [cyl(.042, .034, .08, 10), [0, .125, .2], [Math.PI / 2, 0, 0], , iron], [cyl(.036, .036, .06, 10), [0, .125, -.19], [Math.PI / 2, 0, 0], , iron], [box(.03, .1, .05), [0, -.09, -.1], [.3, 0, 0], , wood], [box(.052, .02, .06), [0, .002, .2], , , '#c8432b'], [box(.012, .012, .07), [.045, .05, -.1], [0, .6, 0], , '#8c8c94'],
  ]), metal)); return g;
}

// ---------------------------------------------------------------- keepers: the valley's lamplighters
export function makeKeeper() {
  const R = group(), B = group(R, 0, 2.2, 0), paper = new THREE.MeshLambertMaterial({ color: 0xf3e2c4, emissive: 0x9ff3d8, emissiveIntensity: .55, flatShading: true });
  const lamp = mesh(new THREE.SphereGeometry(.52, 10, 7).scale(1, 1.15, 1), paper); B.add(lamp);
  B.add(mesh(fuse([[cyl(.24, .3, .12, 10), [0, .62, 0], , , '#5b4a4a'], [cyl(.3, .22, .12, 10), [0, -.62, 0], , , '#5b4a4a'], [new THREE.TorusGeometry(.78, .035, 5, 24), , [Math.PI / 2, 0, 0], , '#d08f36'], ...[0, 1, 2].map(i => [ball(.07, 6, 5), [Math.cos(i * 2.1) * .78, 0, Math.sin(i * 2.1) * .78], , , '#d08f36'])]), skin));
  const cloth = mat({ color: 0xc4574a, flat: false, side: THREE.DoubleSide, rim: .3 }), tails = [0, 1, 2, 3, 4].map(i => { const g = new THREE.PlaneGeometry(.17, 2.1, 1, 8).translate(0, -1.05, 0), a = i / 5 * TAU, t = mesh(g, cloth); t.position.set(Math.cos(a) * .2, -.6, Math.sin(a) * .2); t.rotation.y = -a; B.add(t); t.userData.a = a; return t; });
  const h = halo('#9ff3d8', 5, .3); B.add(h); const base = tails[0].geometry.attributes.position.array.slice();
  return { root: R, body: B, lamp: h, paper, pose(dt, alert, vx, vz) { const t = U.uTime.value; B.position.y = 2.2 + Math.sin(t * 1.3 + R.id) * .22; paper.emissive.set(alert ? '#ffb27a' : '#9ff3d8'); paper.emissiveIntensity = alert ? 1.15 : .55; h.material.color.set(alert ? '#ff9a5c' : '#9ff3d8').multiplyScalar(alert ? .55 : .3); tails.forEach((c, k) => { const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = -base[i * 3 + 1]; p.array[i * 3 + 2] = Math.sin(t * 2.4 - y * 2 + k) * .09 * y - (vx * Math.sin(c.rotation.y) + vz * Math.cos(c.rotation.y)) * .05 * y * y; } p.needsUpdate = true; }); } };
}

// the small folk who look after the valley
export function makeTender(i) {
  const R = group(), c = ['#e7b48f', '#cfd8c2', '#e8d6a2', '#c79aa6'][i % 4], B = group(R, 0, .5, 0), legs = [-1, 1].map(q => { const l = group(R, q * .13, .28, 0); l.add(mesh(limb([[0, 0, .045, .045], [.24, 0, .04, .04], [.28, .03, .07, .1]], 6, { color: '#4a4048' }), skin)); return l; });
  B.add(mesh(fuse([[ball(.34, 12, 9), , , [1, 1.1, 1], c], [cone(.42, .3, 9), [0, .4, 0], , , ['#8b6a4a', '#7f9448', '#b05a4a', '#6f7f98'][i % 4]], [ball(.06, 6, 5), [0, .56, 0], , , '#f6e6cf']]), skin));
  const eyes = [-1, 1].map(q => { const e = mesh(ball(.04, 7, 5), glow(MIND.own, 2), false); e.position.set(q * .12, .05, .31); B.add(e); return e; });
  return { root: R, eyes, pose(dt, sp, ph) { B.position.y = .52 + Math.abs(Math.sin(ph * TAU)) * .07 * clamp(sp); B.rotation.z = Math.sin(ph * TAU) * .12 * clamp(sp); legs.forEach((l, k) => { l.rotation.x = Math.sin((ph + k * .5) * TAU) * .7 * clamp(sp); }); } };
}
