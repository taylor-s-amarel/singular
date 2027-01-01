// Hands a dressed set to the film renderer: every shape, where it stands, and what it is made of.
import { THREE, V3 } from '../src/engine/math.js';
import { U } from '../src/engine/mats.js';
export const conf = { pre: 'g' };
export const send = (n, b) => fetch('http://localhost:8124/' + n, { method: 'POST', body: b }), ids = new Map(); let next = 0;
const f3 = a => Array.from(a, x => +x.toFixed(5));
export async function geo(g) {
  if (ids.has(g.uuid)) return ids.get(g.uuid); const id = conf.pre + next++; ids.set(g.uuid, id); const p = g.attributes.position, n = p.count, ix = g.index?.array, parts = {}; const F = a => a.isInterleavedBufferAttribute ? Float32Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent(i / a.itemSize | 0, i % a.itemSize)) : Float32Array.from(a.array);
  parts.p = F(p); if (g.attributes.color) parts.c = F(g.attributes.color); if (g.attributes.shade) parts.s = F(g.attributes.shade); if (g.attributes.uv) parts.u = F(g.attributes.uv); parts.i = ix ? Uint32Array.from(ix) : Uint32Array.from({ length: n }, (_, i) => i);
  const head = {}, L = []; let o = 0; for (const k in parts) { head[k] = [o, parts[k].length]; L.push(parts[k]); o += parts[k].byteLength; } const h = new TextEncoder().encode(JSON.stringify({ n, parts: head }).padEnd(1020, ' ')), b = new Uint8Array(1024 + o); b.set(h, 0); let q = 1024; for (const a of L) { b.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), q); q += a.byteLength; } await send(id + '.bin', b); return id;
}
export async function dump(S, id, cam) {
  const { v, P } = S, sc = v.scene, objs = [], jobs = []; sc.updateMatrixWorld(true); const list = []; sc.traverseVisible(o => list.push(o)); const statics = S.base;
  for (const o of list) {
    if (o.isSprite) { const c = o.material.color, w = o.getWorldPosition(new V3()), k = o.getWorldScale(new V3()); objs.push({ t: o.material.map === S.puffTex ? 'cloud' : 'halo', p: f3(w), s: f3([k.x, k.y]), c: f3([c.r, c.g, c.b]), a: o.material.opacity }); continue; }
    if (o.isPointLight || o.isSpotLight) { objs.push({ t: 'lamp', p: f3(o.getWorldPosition(new V3())), c: f3([o.color.r, o.color.g, o.color.b]), k: o.intensity }); continue; }
    if (!o.isMesh || o.isPoints) continue; const m = o.material, g = o.geometry; if (g.isInstancedBufferGeometry || m.isShaderMaterial && !m.userData.kind) { continue; } const e = { t: 'mesh', g: await geo(g), m: f3(o.matrixWorld.elements), name: o.name || undefined, st: 0 };
    let r = o; while (r && !statics.has(r)) r = r.parent; e.st = r ? 1 : 0; { let q = o; while (q && !q.userData.who) q = q.parent; if (q) e.crew = S.crew.findIndex(c => c.m.root === q); } { let q = o; while (q && !q.userData.layer) q = q.parent; if (q) e.l = q.userData.layer; } if (m.isMeshBasicMaterial) { e.k = 'glow'; e.c = f3([m.color.r, m.color.g, m.color.b]); } else { e.k = m.userData.kind ?? 'plain'; e.o = m.userData.o ?? {}; e.c = m.color ? f3([m.color.r, m.color.g, m.color.b]) : [1, 1, 1]; }
    if (o.isInstancedMesh) { const n = o.count; if (!n) continue; const a = Float32Array.from(o.instanceMatrix.array.subarray(0, n * 16)), c = o.instanceColor ? Float32Array.from(o.instanceColor.array.subarray(0, n * 3)) : null, nm = `${id}_i${objs.length}.bin`; const b = new Uint8Array(a.byteLength + (c?.byteLength ?? 0)); b.set(new Uint8Array(a.buffer), 0); if (c) b.set(new Uint8Array(c.buffer), a.byteLength); e.i = { f: nm, n, c: !!c }; jobs.push(send(nm, b)); }
    objs.push(e);
  }
  const B = S.beams, beams = []; for (let i = 0; i < B.n; i++) if (B.C[i * 4 + 3] > 0) beams.push({ a: f3(B.A.subarray(i * 3, i * 3 + 3)), b: f3(B.B.subarray(i * 3, i * 3 + 3)), c: f3(B.C.subarray(i * 4, i * 4 + 3)), w: f3(B.W.subarray(i * 2, i * 2 + 2)) });
  const sp = [S.sp, S.sp2].map(q => { const L = []; for (let i = 0; i < q.n; i++) if (q.l[i] > 0) L.push([...f3(q.P.subarray(i * 3, i * 3 + 3)), +q.S[i].toFixed(4), ...f3(q.C.subarray(i * 4, i * 4 + 4))]); return L; });
  if (!S.sentGround) { S.sentGround = 1; const G = P.ground; await send('ground.bin', new Float32Array(G.h).buffer); await send('cover.bin', new Uint16Array(G.map.image.data).buffer); await send('tint.bin', new Uint8Array(G.tint.image.data).buffer); await send('ground.json', JSON.stringify({ n: Math.sqrt(G.h.length), rect: G.rect })); const bm = P.city.boardMat; for (const [k, t] of Object.entries(S.boardTex ?? {})) await send(k, await new Promise(r => t.toBlob(r))); }
  const c = v.cam; c.updateMatrixWorld(); await Promise.all(jobs); await send(id + '.json', JSON.stringify({ id, cam: { m: f3(c.matrixWorld.elements), fov: c.fov }, sun: f3(U.uSunDir.value), dark: P.dark, water: v.mirrorOn ? 1 : 0, objs, beams, sparks: sp[0], hot: sp[1], look: S.look_ ?? {}, wearers: S.crew.map(e => ({ p: f3(e.pos), k: e.k, who: e.m.who, m: f3(e.m.root.matrixWorld.elements), limb: e.limb })) })); return [id, objs.length, next];
}
