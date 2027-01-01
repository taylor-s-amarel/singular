# Builds a real rig from a dressed character: bones, skin weights, moves and baked textures. Saves GLB and .blend.
import os as _os; ROOT = _os.environ.get('SP_HOME') or _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))) # the folder that holds film, parts, test
import bpy, json, sys, os, time, math, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import mats, grow, nodes; from nodes import G; from mathutils import Matrix, Vector
D = ROOT+'/film/dump/'; C3 = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]]); C = np.eye(4); C[:3, :3] = C3; Ci = np.linalg.inv(C); b3 = lambda p: np.asarray(p, float)@C3.T; unit = lambda v: v/(np.linalg.norm(v)+1e-9)
def T(p): m = np.eye(4); m[:3, 3] = p; return m
def m34(e): return np.vstack([np.array(e, float).reshape(3, 4), [0, 0, 0, 1]])
def pure(m): u, _, v = np.linalg.svd(m[:3, :3]); r = u@v; r = r if np.linalg.det(r) > 0 else u@np.diag([1, 1, -1.])@v; q = np.eye(4); q[:3, :3] = r; q[:3, 3] = m[:3, 3]; return q
def euler(x, y, z): cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z); X, Y, Z = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]), np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]), np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1.]]); m = np.eye(4); m[:3, :3] = X@Y@Z; return m
def tubes(b, a, z, prof, c0, c1, n=16): # a tapered, rounded limb segment
    d = z-a; l = np.linalg.norm(d); d = d/l; x = unit(np.cross(d, [.12, .2, 1.])); y = np.cross(d, x); t = np.linspace(0, 1, 26); ts, rs = np.array(prof).T; r = np.interp(t, ts, rs); r = np.convolve(np.pad(r, 2, 'edge'), [.1, .25, .3, .25, .1], 'valid'); an = np.arange(n)/n*2*np.pi; r[0] *= .55; r[-1] *= .55; V = (a[None]+np.outer(t*l, d))[:, None]+(np.cos(an)[None, :, None]*x+np.sin(an)[None, :, None]*y)*r[:, None, None]; V = np.concatenate([V.reshape(-1, 3), [a-d*r[0]*.3, z+d*r[-1]*.3]]); m = len(t); F = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(m-1) for k in range(n)]; F += [(m*n, (k+1) % n, k, k) for k in range(n)]+[(m*n+1, (m-1)*n+k, (m-1)*n+(k+1) % n, (m-1)*n+(k+1) % n) for k in range(n)]; col = np.outer(1-t, c0)+np.outer(t, c1); col = np.concatenate([np.repeat(col, n, 0), [c0, c1]]); b.append((V, np.array(F), col))
def spike(b, p, d, l, r, c, n=6): d = unit(d); x = unit(np.cross(d, [.3, .5, .8])); y = np.cross(d, x); an = np.arange(n)/n*2*np.pi; V = np.concatenate([p+(np.cos(an)[:, None]*x+np.sin(an)[:, None]*y)*r, [p+d*l]]); b.append((V, np.array([(k, (k+1) % n, n, n) for k in range(n)]), np.tile(c, (n+1, 1))))
class Rig:
    def __init__(s, id, keep=False):
        if not keep: bpy.ops.wm.read_factory_settings(use_empty=True)
        G.rest = True; bpy.context.scene.render.fps = 30; mats._c.clear(); mats._i.clear(); s.id = id; s.J = J = json.load(open(D+f'rig_{id}.json')); s.B = J['bones']; s.mesh(); s.bones(); s.skin(); s.moves()
    def load(s, id): b = open(D+id+'.bin', 'rb').read(); h = json.loads(b[:1020].decode()); a = {k: np.frombuffer(b, np.uint32 if k == 'i' else np.float32, n, 1024+o) for k, (o, n) in h['parts'].items()}; return {k: a[k].reshape(-1, {'p': 3, 'i': 3, 'c': 3, 's': 1, 'u': 2}[k]) for k in a}
    def mesh(s):
        V, F, K, O, U, SH, BN, MI = [], [], [], [], [], [], [], []; s.M = []; n = 0; s.pid = []
        def put(v, f, c, o, bone, mat, u=None, sh=None):
            nonlocal n
            if mat not in s.M: s.M.append(mat)
            f = np.asarray(f); f = np.concatenate([f[:, :3], f[f[:, 2] != f[:, 3]][:, [0, 2, 3]]]) if f.shape[1] == 4 else f; V.append(v); F.append(f+n); K.append(np.broadcast_to(c, (len(v), 3))); O.append(o); U.append(u if u is not None else np.zeros((len(v), 2))); SH.append(sh if sh is not None else np.ones(len(v))); BN.append(np.full(len(v), -1 if bone is None else s.names.index(bone))); MI.append(np.full(len(f), s.M.index(mat))); n += len(v)
        s.names = list(s.B); auto = any(b.get('auto') for b in s.B.values())
        for p in s.J['parts']:
            g = s.load(p['g']); m = np.array(p['m'], float).reshape(4, 4).T; v = g['p']@m[:3, :3].T+m[:3, 3]; o = p.get('o') or {}; f = g['i'].astype(int); f = f[:, [0, 2, 1]] if np.linalg.det(m[:3, :3]) < 0 else f; c = np.array(p['c'], float); vc = o.get('vc') and 'c' in g; col = g['c']*c if vc else np.tile(c, (len(v), 1)); mat = mats.get(p['k'], o, tuple(p['c']) if p['k'] == 'glow' else (1, 1, 1), False, p['k'] != 'glow'); bone = p['bone'] or (None if auto else s.J['base']); put(b3(v), f, np.clip(col, 0, 1), g['p'], bone, mat, g.get('u'), g['s'][:, 0] if 's' in g else None)
        chit = mats.get('chitin', {'irid': .5, 'scale': 3, 'vc': True}, (1, 1, 1), False, True)
        for k, b in s.B.items():
            if 'leg' not in b: continue
            a, z, r, c = b3(b['head']), b3(b['tail']), b['r'], np.array(b['c']); q = []; seg = k.split('_')[-1]; dk = c*.45
            if seg == 'femur': tubes(q, a, z, [(0, .7*r), (.08, .95*r), (.35, 1.22*r), (.7, 1.02*r), (.93, .74*r), (1, .8*r)], dk, c)
            if seg == 'tibia': tubes(q, a, z, [(0, 1.05*r), (.06, 1.12*r), (.2, .86*r), (.7, .92*r), (.95, 1.02*r), (1, .8*r)], c, c*.8); d = unit(z-a); side = unit(np.cross(d, [0, 0, 1.])); [spike(q, z-d*r*.8, d*.8+side*w*.7-np.array([0, 0, .3]), r*3.4, r*.32, dk) for w in (-1, 1)]; [spike(q, a+(z-a)*t+side*w*r*.7, d*.6+side*w, r*1.9, r*.14, dk) for t in (.25, .4, .55, .7, .85) for w in (-1, 1)]
            if seg == 'tarsus': L = 5; d = z-a; [tubes(q, a+d*i/L, a+d*(i+1)/L, [(0, .55*r), (.3, .8*r), (.85, 1.02*r), (1, .6*r)], c*.8, c*.65, 12) for i in range(L)]; u = unit(d); side = unit(np.cross(u, [0, 0, 1.]))+0; [spike(q, z-u*r*.3, u*.8+side*w*.8, r*3., r*.36, dk) for w in (-1, 1)]
            for v, f, col in q: put(v, f, np.clip(col, 0, 1), v@C3, k, chit)
        s.V, s.F = np.concatenate(V), np.concatenate(F); s.bn = np.concatenate(BN); me = grow.mesh(s.id, s.V, s.F, np.concatenate(K)); s.K = np.concatenate(K); [me.materials.append(m) for m in s.M]; me.polygons.foreach_set('material_index', np.concatenate(MI).astype(np.int32)); s.mi = np.concatenate(MI)
        for nm, a in (('O', np.concatenate(O)), ('R', s.V)): at = me.attributes.new(nm, 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', a.astype(np.float32).ravel())
        at = me.attributes.new('s', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.concatenate(SH).astype(np.float32)); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.concatenate(U)[s.F.ravel()].astype(np.float32).ravel()); s.ob = bpy.data.objects.new(s.id, me); bpy.context.scene.collection.objects.link(s.ob)
    def bones(s):
        a = bpy.data.armatures.new(s.id+'_rig'); s.arm = o = bpy.data.objects.new(s.id+'_rig', a); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
        for k, b in s.B.items():
            e = a.edit_bones.new(k); h, t = b3(b['head']), b3(b['tail']); t = t if np.linalg.norm(t-h) > 1e-3 else h+[0, -.2, 0]; e.head, e.tail = h, t; e.align_roll(Vector((0, 0, 1)) if abs(unit(t-h)[2]) < .95 else Vector((0, -1, 0)))
        for k, b in s.B.items():
            if b['parent']: e = a.edit_bones[k]; e.parent = a.edit_bones[b['parent']]; e.use_connect = False
        bpy.ops.object.mode_set(mode='OBJECT'); s.R = {k: np.array(a.bones[k].matrix_local) for k in s.B}; s.order = []; todo = list(s.B)
        while todo: k = todo.pop(0); p = s.B[k]['parent']; (s.order if not p or p in s.order else todo).append(k)
    def skin(s):
        n, B = len(s.V), s.names; W = np.zeros((n, len(B)), np.float32); fix = s.bn >= 0; W[np.flatnonzero(fix), s.bn[fix]] = 1; free = np.flatnonzero(~fix); au = [i for i, k in enumerate(B) if s.B[k].get('auto')]
        if len(free):
            P = s.V[free]; d = np.empty((len(free), len(au)))
            for j, i in enumerate(au): a, z = b3(s.B[B[i]]['head']), b3(s.B[B[i]]['tail']); ab = z-a; t = np.clip((P-a)@ab/(ab@ab), 0, 1); d[:, j] = np.linalg.norm(P-a-t[:, None]*ab, axis=1)
            w = 1/(d**5+1e-5); cut = np.sort(w, 1)[:, -4][:, None] if len(au) > 4 else 0; w = np.where(w >= cut, w, 0); w /= w.sum(1, keepdims=True); w[w < .02] = 0; w /= w.sum(1, keepdims=True); W[np.ix_(free, au)] = w
        s.W = W
        for i, k in enumerate(B):
            g = s.ob.vertex_groups.new(name=k); w = W[:, i]; one = np.flatnonzero(w > .999)
            if len(one): g.add(one.tolist(), 1., 'REPLACE')
            for q in range(1, 40): j = np.flatnonzero((np.round(w*40) == q) & (w <= .999)); (g.add(j.tolist(), q/40, 'REPLACE') if len(j) else 0)
        m = s.ob.modifiers.new('rig', 'ARMATURE'); m.object = s.arm; s.ob.parent = s.arm
    # ---- moves
    def deltas(s, c, fr): # how far every bone is from its rest place, in blender space
        D_, B = {}, s.B
        for k in s.order:
            b = B[k]; p = b['parent']
            if b.get('node'): D_[k] = C@pure(m34(fr[k]))@np.linalg.inv(pure(m34(b['w'])))@Ci if not c.get('bend') else (D_[p] if p else np.eye(4))
            if c.get('bend') and (b.get('auto') or b.get('node')): h = b3(b['head']); e = euler(*fr[k]) if k in fr else np.eye(4); D_[k] = (D_[p] if p else np.eye(4))@T(h)@C@e@Ci@T(-h)
            elif 'leg' in b and k.endswith('femur'):
                q = b['leg']; f = b; ti, ta = B[q+'tibia'], B[q+'tarsus']; H0, K0, A0, F0 = (b3(x) for x in (f['head'], ti['head'], ta['head'], ta['tail'])); base = D_[p]; H = (base@[*H0, 1])[:3]; F = b3(fr[q]) if q in fr else (base@[*F0, 1])[:3]; up = np.array([0, 0, 1.]); full = b['full']; d = np.linalg.norm(H-F); u = up*(math.sqrt(max(.02, (full*full-d*d)*.25))*b['up']+.06); A = H+(F-H)*.82+u*.28; c0 = np.linalg.norm(F0-A0); A = F+unit(A-F)*c0; la, lb = np.linalg.norm(K0-H0), np.linalg.norm(A0-K0); v = A-H; dd = np.clip(np.linalg.norm(v), abs(la-lb)+.01, la+lb-.002); n = unit(v); A = H+n*dd; x = (la*la-lb*lb+dd*dd)/(2*dd); y = math.sqrt(max(0, la*la-x*x)); pv = unit(up-n*(up@n)); K = H+n*x+pv*y; F = A+unit(F-A)*c0
                def fr_(a, z, N): y = unit(z-a); x = unit(np.cross(y, N)); return np.stack([x, y, np.cross(x, y)], 1)
                N0, N = unit(np.cross(A0-H0, up)), unit(np.cross(A-H, up))
                for g, (a0, z0, a, z) in zip((k, q+'tibia', q+'tarsus'), ((H0, K0, H, K), (K0, A0, K, A), (A0, F0, A, F))): m = np.eye(4); m[:3, :3] = fr_(a, z, N)@fr_(a0, z0, N0).T; D_[g] = T(a)@m@T(-a0)
        return D_
    def basis(s, D_):
        out = {}
        for k in s.B: p = s.B[k]['parent']; P = D_[k]@s.R[k]; R = s.R[k] if not p else np.linalg.inv(s.R[p])@s.R[k]; Q = P if not p else np.linalg.inv(D_[p]@s.R[p])@P; m = np.linalg.inv(R)@Q; out[k] = Matrix(pure(m)).decompose()[:2]
        return out
    def moves(s):
        s.clips = {}; [setattr(b, 'rotation_mode', 'QUATERNION') for b in s.arm.pose.bones]; s.arm.animation_data_create()
        for name, c in s.J['clips'].items():
            Q = [s.basis(s.deltas(c, f)) for f in c['frames']]; n, m = c['n'], c['blend']; out = []
            for i in range(n):
                q = {}
                for k in s.B:
                    l, r = Q[i][k]
                    if i < m: l2, r2 = Q[n+i][k]; w = i/m; l = l2.lerp(l, w); r = (r2 if r2.dot(r) >= 0 else -r2).slerp(r, w)
                    if out and out[-1][k][1].dot(r) < 0: r = -r
                    q[k] = (l, r)
                out.append(q)
            if c['loop']: out.append({k: (v[0], v[1] if out[-1][k][1].dot(v[1]) >= 0 else -v[1]) for k, v in out[0].items()})
            a = bpy.data.actions.new(name); s.arm.animation_data.action = a
            for i, q in enumerate(out):
                for k, (l, r) in q.items(): b = s.arm.pose.bones[k]; b.location, b.rotation_quaternion = l, r; b.keyframe_insert('location', frame=i); b.keyframe_insert('rotation_quaternion', frame=i)
            s.clips[name] = (a, len(out)-1)
        for name, (a, n) in s.clips.items(): t = s.arm.animation_data.nla_tracks.new(); t.name = name; st = t.strips.new(name, 0, a); t.mute = True
        s.arm.animation_data.action = None; s.rest()
    def rest(s):
        s.arm.animation_data.action = None
        for b in s.arm.pose.bones: b.location = (0, 0, 0); b.rotation_quaternion = (1, 0, 0, 0)
    def pose(s, clip=None, u=0.): # clip and how far through it
        if clip is None: s.rest(); bpy.context.view_layer.update(); return
        a, n = s.clips[clip]; s.arm.animation_data.action = a; bpy.context.scene.frame_set(int(u*n), subframe=(u*n) % 1); bpy.context.view_layer.update()
    # ---- textures any engine can read
    def bake(s, size=1024, out=ROOT+'/film/tex/'):
        os.makedirs(out, exist_ok=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.use_denoising = False; sc.render.bake.margin = 6; o = s.ob; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; me = o.data; t0 = time.time()
        uv = me.uv_layers.new(name='bake'); me.uv_layers.active = uv; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=.0015, scale_to_bounds=True); bpy.ops.object.mode_set(mode='OBJECT'); me.uv_layers['bake'].active_render = False; me.uv_layers['UVMap'].active_render = True; s.tex = {}; o.modifiers['rig'].show_render = False
        def target(im):
            for m in s.M: x = m.node_tree.nodes.get('BAKE') or m.node_tree.nodes.new('ShaderNodeTexImage'); x.name = 'BAKE'; x.image = im; m.node_tree.nodes.active = x
        def rewire(f): # look at one channel of each material as plain light
            old = []
            for m in s.M:
                t = m.node_tree; ou = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); old.append((t, ou, ou.inputs[0].links[0].from_socket)); b = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None); e = t.nodes.new('ShaderNodeEmission'); e.name = 'BK'; f(t, b, e, next((n for n in t.nodes if n.type == 'EMISSION' and n.name != 'BK'), None)); t.links.new(e.outputs[0], ou.inputs[0])
            return old
        def back(old):
            for t, ou, so in old: t.links.new(so, ou.inputs[0]); [t.nodes.remove(n) for n in list(t.nodes) if n.name.startswith('BK')]
        def tie(t, so, to):
            if so.is_linked: t.links.new(so.links[0].from_socket, to)
            else: v = so.default_value; to.default_value = v if hasattr(to.default_value, '__len__') == hasattr(v, '__len__') else (v, v, v, 1)
        def base(t, b, e, em):
            if b: tie(t, b.inputs['Base Color'], e.inputs[0])
            else: e.inputs[0].default_value = (.02, .02, .02, 1)
        def orm(t, b, e, em):
            k = t.nodes.new('ShaderNodeCombineColor'); k.name = 'BK2'; k.inputs[0].default_value = 1
            if b: tie(t, b.inputs['Roughness'], k.inputs[1]); tie(t, b.inputs['Metallic'], k.inputs[2])
            t.links.new(k.outputs[0], e.inputs[0])
        def emit(t, b, e, em):
            e.inputs[0].default_value = (0, 0, 0, 1)
            if em: tie(t, em.inputs[0], e.inputs[0]); v = em.inputs[1].default_value; e.inputs[1].default_value = 1.
            elif b and (b.inputs['Emission Strength'].is_linked or b.inputs['Emission Strength'].default_value > 0): x = t.nodes.new('ShaderNodeMath'); x.name = 'BK3'; x.operation = 'MINIMUM'; tie(t, b.inputs['Emission Strength'], x.inputs[0]); x.inputs[1].default_value = 1.; tie(t, b.inputs['Emission Color'], e.inputs[0]); t.links.new(x.outputs[0], e.inputs[1])
        def alpha(t, b, e, em):
            a = next((n for n in t.nodes if n.label == 'ALPHA'), None); e.inputs[0].default_value = (1, 1, 1, 1)
            if a: t.links.new(a.outputs[0], e.inputs[0])
        def run(name, kind, f, cs, fmt='JPEG'):
            im = bpy.data.images.new(f'{s.id}_{name}', size, size, alpha=False, float_buffer=False); im.colorspace_settings.name = cs; target(im); old = rewire(f) if f else None; bpy.ops.object.bake(type=kind, uv_layer='bake', use_clear=True); back(old) if old else None; a = np.empty(size*size*4, np.float32); im.pixels.foreach_get(a); return im, a.reshape(size, size, 4)
        def save(name, im, fmt): im.filepath_raw = f'{out}{s.id}_{name}.'+('png' if fmt == 'PNG' else 'jpg'); im.file_format = fmt; sc.render.image_settings.quality = 92; im.save(quality=92) if fmt == 'JPEG' else im.save(); s.tex[name] = im.filepath_raw
        im, a = run('base', 'EMIT', base, 'sRGB'); see = any(n.label == 'ALPHA' for m in s.M for n in m.node_tree.nodes)
        if see: im2, al = run('alpha', 'EMIT', alpha, 'Non-Color'); a[..., 3] = al[..., 0]; r = bpy.data.images.new(f'{s.id}_basea', size, size, alpha=True); r.colorspace_settings.name = 'sRGB'; r.pixels.foreach_set(a.ravel()); im = r
        save('base', im, 'PNG' if see else 'JPEG'); im, a = run('orm', 'EMIT', orm, 'Non-Color'); save('orm', im, 'JPEG'); im, a = run('emit', 'EMIT', emit, 'sRGB'); glows = a[..., :3].max() > .02; save('emit', im, 'JPEG') if glows else 0; im, a = run('normal', 'NORMAL', None, 'Non-Color'); save('normal', im, 'JPEG'); o.modifiers['rig'].show_render = True; s.see = see; print(s.id, 'baked', round(time.time()-t0), 's', s.tex.keys(), flush=True)
    def export(s, out=ROOT+'/film/glb/'): # one mesh, one material, one skeleton, every move
        os.makedirs(out, exist_ok=True); m = bpy.data.materials.new(s.id); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'bake'
        def tex(k, cs): x = t.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(s.tex[k]); x.image.colorspace_settings.name = cs; t.links.new(uv.outputs[0], x.inputs[0]); return x
        x = tex('base', 'sRGB'); t.links.new(x.outputs[0], b.inputs['Base Color']); (t.links.new(x.outputs[1], b.inputs['Alpha']) if s.see else 0); q = tex('orm', 'Non-Color'); sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(q.outputs[0], sp.inputs[0]); t.links.new(sp.outputs[1], b.inputs['Roughness']); t.links.new(sp.outputs[2], b.inputs['Metallic']); n = t.nodes.new('ShaderNodeNormalMap'); n.uv_map = 'bake'; t.links.new(tex('normal', 'Non-Color').outputs[0], n.inputs['Color']); t.links.new(n.outputs[0], b.inputs['Normal'])
        if 'emit' in s.tex: t.links.new(tex('emit', 'sRGB').outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 3.
        if s.see: m.surface_render_method = 'BLENDED'
        me = s.ob.data.copy(); old = s.ob.data; s.ob.data = me; me.materials.clear(); me.materials.append(m); me.polygons.foreach_set('material_index', np.zeros(len(me.polygons), np.int32)); me.uv_layers.remove(me.uv_layers['UVMap']); [me.attributes.remove(me.attributes[k]) for k in ('O', 'R', 's', 'c') if k in me.attributes]; s.rest(); bpy.ops.object.select_all(action='DESELECT'); s.ob.select_set(True); s.arm.select_set(True); bpy.context.view_layer.objects.active = s.arm; [setattr(tr, 'mute', False) for tr in s.arm.animation_data.nla_tracks]; p = f'{out}{s.id}.glb'; bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='AUTO', export_yup=True, export_skins=True, export_force_sampling=False, export_optimize_animation_size=True, export_extras=True); [setattr(tr, 'mute', True) for tr in s.arm.animation_data.nla_tracks]; s.ob.data = old; print(s.id, 'glb', os.path.getsize(p)//1024, 'KB', len(s.V), 'verts', len(s.F), 'tris', len(s.B), 'bones', flush=True); return p
if __name__ == '__main__':
    for id in sys.argv[1].split(','):
        try: r = Rig(id); r.bake(int(sys.argv[2]) if len(sys.argv) > 2 else 1024); r.export()
        except Exception: import traceback; traceback.print_exc()
