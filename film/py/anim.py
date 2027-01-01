# Renders a moving scene from the game with Cycles. anim.py <shot> [first] [last] [step]; W, H, SPP from the environment.
import bpy, json, sys, os, time, math, struct, numpy as np
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nodes import G
import amats
ROOT = os.environ.get('SP_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = ROOT+'/anim/'; OUT = os.environ.get('OUT', ROOT+'/tr/'); E = lambda k, d: type(d)(os.environ.get(k, d))
C4 = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]], float); M4 = lambda e: np.array(e, float).reshape(4, 4).T
T = {'float32': np.float32, 'uint32': np.uint32, 'uint16': np.uint16, 'uint8': np.uint8}
def rd(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[8:8+n]); return {k: np.frombuffer(b, T[t], c, 8+n+q) for k, (q, c, t) in h.items()}
def quat(R): # rotation matrices to wxyz, many at once
    m = R; t = np.stack([1+m[:, 0, 0]+m[:, 1, 1]+m[:, 2, 2], 1+m[:, 0, 0]-m[:, 1, 1]-m[:, 2, 2], 1-m[:, 0, 0]+m[:, 1, 1]-m[:, 2, 2], 1-m[:, 0, 0]-m[:, 1, 1]+m[:, 2, 2]], 1); k = t.argmax(1); q = np.zeros((len(m), 4)); a, b, c = m[:, 2, 1]-m[:, 1, 2], m[:, 0, 2]-m[:, 2, 0], m[:, 1, 0]-m[:, 0, 1]; d, e, f = m[:, 1, 0]+m[:, 0, 1], m[:, 0, 2]+m[:, 2, 0], m[:, 2, 1]+m[:, 1, 2]; s = np.sqrt(np.maximum(t[np.arange(len(m)), k], 1e-12))
    for i, r in enumerate(((s*s, a, b, c), (a, s*s, d, e), (b, d, s*s, f), (c, e, f, s*s))): w = k == i; q[w] = np.stack(r, 1)[w]
    return q/np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-12)
def look_at(d): # a lamp that shines from d
    z = np.array(d, float); z /= np.linalg.norm(z); x = np.cross((0, 0, 1) if abs(z[2]) < .99 else (0, 1, 0), z); x /= np.linalg.norm(x); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2] = x, np.cross(z, x), z; return m
def weld(p, n): # points that belong together become one, unless there is a hard edge between them
    q = np.round(p/max(1e-6, np.ptp(p, axis=0).max())*4e5).astype(np.int64); _, g = np.unique(q, axis=0, return_inverse=True); g = g.ravel(); N = len(p); to = np.full(N, -1)
    if n is None: first = np.full(g.max()+1, -1); first[g[::-1]] = np.arange(N)[::-1]; return first[g]
    l = np.linalg.norm(n, axis=1, keepdims=True); n = n/np.maximum(l, 1e-9)
    for _ in range(8):
        left = np.nonzero(to < 0)[0]
        if not len(left): break
        first = np.full(g.max()+1, -1); first[g[left[::-1]]] = left[::-1]; f = first[g[left]]; ok = (np.einsum('ij,ij->i', n[left], n[f]) > .8) | (f == left); to[left[ok]] = f[ok]
    w = to < 0; to[w] = np.nonzero(w)[0]; return to
class Geo:
    def __init__(s, id):
        a = rd(D+id+'.bin'); p = a['p'].reshape(-1, 3); n = a['n'].reshape(-1, 3) if 'n' in a else None; i = a['i'].reshape(-1, 3).astype(np.int64); to = weld(p, n); s.keep, new = np.unique(to, return_inverse=True); new = new.ravel(); F = new[i]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); s.F = F[ok]; s.src = i[ok]; s.p = p[s.keep]; s.a = {k: a[k].reshape(len(p), -1)[s.keep] for k in ('c', 's', 'u', 'x', 'w', 'a') if k in a}; s.uv = a['u'].reshape(-1, 2) if 'u' in a else None; s.m = [a['m%d' % q].reshape(-1, 3)[s.keep] for q in range(99) if 'm%d' % q in a]
def mesh(name, V, F, mat, at=None, uv=None, src=None):
    m = bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); m.loops.add(len(F)*3); m.loops.foreach_set('vertex_index', np.asarray(F, np.int32).ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, len(F)*3, 3, dtype=np.int32)); m.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); m.update(calc_edges=True)
    for k, v in (at or {}).items():
        t = {1: ('FLOAT', 'value'), 3: ('FLOAT_VECTOR', 'vector'), 4: ('FLOAT_COLOR', 'color')}[v.shape[1]]; a = m.attributes.new(k, t[0], 'POINT'); a.data.foreach_set(t[1], np.asarray(v, np.float32).ravel())
    if uv is not None: u = m.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', uv[src.ravel()].astype(np.float32).ravel())
    m.materials.append(mat); return m
one = lambda c: np.concatenate([c, np.ones((len(c), 1))], 1)
def gpu(c): # use a graphics card when there is one
    if not os.environ.get('GPU'): return False
    p = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = kind
        except TypeError: continue
        p.get_devices(); on = 0
        for d in p.devices: d.use = d.type == kind; on += d.use
        if on: c.device = 'GPU'; c.denoising_use_gpu = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.adaptive_min_samples = 16; c.denoising_prefilter = 'ACCURATE'; c.transparent_max_bounces = 24; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4; print('GPU', kind, [d.name for d in p.devices if d.use], flush=True); return True
    print('no GPU found', flush=True); return False
class Shot:
    def __init__(s, id, w=854, h=480, spp=4):
        s.id = id; s.L = json.load(open(D+id+'_list.json')); s.defs = {o['n']: o for o in s.L['objs']}; bpy.ops.wm.read_factory_settings(use_empty=True); s.sc = sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = False; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'FAST'; c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 3; c.transparent_max_bounces = 16; c.volume_bounces = 0; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 0; c.use_light_tree = False; c.blur_glossy = 1.; sc.render.use_persistent_data = True; c.seed = 3; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.5; gpu(c)
        r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; r.threads_mode = 'AUTO'; sc.view_settings.view_transform = 'Raw'; i = r.image_settings; i.media_type = 'MULTI_LAYER_IMAGE'; i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; i.exr_codec = 'ZIPS'; v = sc.view_layers[0]; v.use_pass_z = True; v.use_pass_object_index = True
        s.cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(s.cam); sc.camera = s.cam; s.sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(s.sun); s.sun.data.angle = .03; s.geo = {}; s.obs = {}; s.lamps = []; s.proto = bpy.data.collections.new('protos'); s.world(); s.last = {}
    def world(s):
        a = rd(D+s.id+'_sky.bin'); w, h = a['s']; x = a['d'].view(np.float16).reshape(h, w, 4)[..., :3].astype(np.float32); u = (((1.25-(np.arange(w)+.5)/w) % 1)*w).astype(int) % w; x = np.nan_to_num(x[:, u]); im = bpy.data.images.new('sky', w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.concatenate([x, np.ones((h, w, 1), np.float32)], -1).ravel()); im.update(); im.pack()
        W = bpy.data.worlds.new('w'); s.sc.world = W; W.use_nodes = True; g = G('w', W.node_tree); d = g.n('ShaderNodeTexCoord', out='Generated'); e = g.n('ShaderNodeTexEnvironment', {0: d}, image=im, interpolation='Linear'); lp = g.n('ShaderNodeLightPath', None, None).outputs; s.top, s.low, s.veil = [g.n('ShaderNodeRGB') for _ in range(3)]; hemi = g.mix(s.low, s.top, g.add(g.mul(g.xyz(d)[2], .5), .5)); s.gain = g.n('ShaderNodeValue'); s.veilk = g.n('ShaderNodeValue'); s.envk = g.n('ShaderNodeValue'); soft = g.n('ShaderNodeVectorMath', {0: e, 1: (6, 6, 6)}, operation='MINIMUM'); lit = g.mix(g.scl(soft, s.envk), hemi, 1., 'ADD'); see = g.mix(g.scl(e, s.gain), s.veil, s.veilk); seen = g.m('MAXIMUM', lp['Is Camera Ray'], g.mul(lp['Is Glossy Ray'], .0)); col = g.mix(lit, see, seen); b = g.n('ShaderNodeBackground', {0: col, 1: 1.}); o = g.n('ShaderNodeOutputWorld', None, None); g.t.links.new(b, o.inputs[0]); W.cycles.sampling_method = 'MANUAL'; W.cycles.sample_map_resolution = 512
    def g(s, id):
        if id not in s.geo: s.geo[id] = Geo(id)
        return s.geo[id]
    def set_geo(s, o, gid): # first time, or another shape
        g = o['g'] = s.g(gid); d = o['d']; at = {'O': g.p}
        if 'c' in g.a and d.get('vc'): at['c'] = one(g.a['c'])
        if 's' in g.a: at['s'] = g.a['s']
        if 'a' in g.a: at['T'] = g.a['a']
        o['at'] = at; o['gid'] = gid
        if o.get('ob') is not None and not o['inst']: old = o['ob'].data; o['ob'].data = mesh(str(d['n']), g.p, g.F, o['mat'], at, g.uv, g.src); bpy.data.meshes.remove(old); s.flags(o)
    def flags(s, o): pass
    def add(s, n, x, B):
        d = s.defs[n]; inst = bool(d.get('inst')); o = {'d': d, 'inst': inst, 'n': n, 'mat': None}; s.obs[n] = o; s.set_geo(o, x['g']); g = o['g']; o['bake'] = inst and n in s.moving and len(g.p)*(len(B[x['i']])//16) < 260000; o['mat'] = amats.get(d, ('GEOMETRY' if o['bake'] else 'INSTANCER') if inst and 'ic' in x else ''); hero = bool(d.get('sk')) or 'p' in x or d['k'] in ('feather', 'strand')
        if inst:
            o['col'] = B[x['ic']].reshape(-1, 3) if 'ic' in x else None; o['cnt'] = 0; o['first'] = True; return o
        ob = o['ob'] = bpy.data.objects.new(d.get('name') or d['k'], mesh(str(n), g.p, g.F, o['mat'], o['at'], g.uv, g.src)); s.sc.collection.objects.link(ob); ob.matrix_world = Matrix(C4); s.look(o, ob, hero); return o
    def look(s, o, ob, hero=False):
        k = o['d']['k']; ob.pass_index = 1 if hero else 0
        if k in ('glow', 'ring', 'screen', 'pads', 'beam'): ob.visible_shadow = False; ob.visible_diffuse = False
        if k in ('shell', 'water'): ob.visible_shadow = False; ob.visible_diffuse = False
    def skin(s, o, B, x):
        g = o['g']; v = g.p.astype(np.float32)
        for m, k in zip(g.m, x.get('mi', [])):
            if abs(k) > 1e-4: v = v+m*k
        b = B[x['b']].reshape(-1, 4, 4).transpose(0, 2, 1)[:, :3]; X = g.a['x'].astype(int); W = g.a['w'].astype(np.float32); h = one(v).astype(np.float32); r = np.zeros_like(v)
        for q in range(X.shape[1]): r += W[:, q:q+1]*np.einsum('nij,nj->ni', b[X[:, q]], h)
        return r
    def inst_(s, o, M, moving): # many copies: small moving ones are poured into one mesh, the rest are real instances
        g = o['g']; n = len(M); nv = len(g.p); W = (C4@M.reshape(n, 4, 4).transpose(0, 2, 1).astype(float)); bake = o['bake']
        if bake:
            o['bake'] = True; live = np.abs(W[:, :3, :3]).sum((1, 2)) > 1e-7; W[~live, :3, 3] = (0, 0, -9999); V = np.einsum('nij,vj->nvi', W[:, :3, :3], g.p)+W[:, None, :3, 3]; V = V.reshape(-1, 3)
            if o.get('ob') is None or o['cnt'] != n:
                F = (g.F[None]+(np.arange(n)*nv)[:, None, None]).reshape(-1, 3); at = {k: np.tile(v, (n, 1)) for k, v in o['at'].items()}; c = o['col']
                if c is not None: c = np.repeat(one(np.resize(c, (n, 3))), nv, 0); at['col'] = c
                at['rnd'] = np.repeat(amats.rnd(n), nv)[:, None]
                if o['d']['k'] == 'pads': w0 = M.reshape(n, 4, 4)[:, 3, [0, 2]]; at['W0'] = np.repeat(np.concatenate([w0, np.zeros((n, 1))], 1), nv, 0)
                uv = np.tile(g.uv, (n, 1)) if g.uv is not None else None; src = (g.src[None]+(np.arange(n)*(len(g.uv) if g.uv is not None else 0))[:, None, None]).reshape(-1, 3); me = mesh(str(o['n']), V, F, o['mat'], at, uv, src)
                if o.get('ob') is None: o['ob'] = bpy.data.objects.new(o['d']['k'], me); s.sc.collection.objects.link(o['ob']); s.look(o, o['ob'], o['d']['k'] == 'feather')
                else: old = o['ob'].data; o['ob'].data = me; bpy.data.meshes.remove(old)
                o['cnt'] = n
            else: o['ob'].data.vertices.foreach_set('co', V.astype(np.float32).ravel()); o['ob'].data.update()
            return
        sc_ = np.linalg.norm(W[:, :3, :3], axis=1); R = W[:, :3, :3]/np.maximum(sc_[:, None, :], 1e-9); neg = np.linalg.det(R) < 0; R[neg, :, 0] *= -1; sc_[neg, 0] *= -1; live = np.abs(sc_).max(1) > 1e-6; P, Q, S = W[live, :3, 3], quat(R[live]), sc_[live]; m = int(live.sum())
        if o.get('ob') is None:
            pr = o['pr'] = bpy.data.objects.new('proto%d' % o['n'], mesh('p%d' % o['n'], g.p, g.F, o['mat'], o['at'], g.uv, g.src)); s.proto.objects.link(pr); me = bpy.data.meshes.new('pts%d' % o['n']); ob = o['ob'] = bpy.data.objects.new('inst%d' % o['n'], me); s.sc.collection.objects.link(ob); mo = ob.modifiers.new('s', 'NODES'); mo.node_group = s.instancer(pr); s.look(o, ob, o['d']['k'] == 'feather')
        me = o['ob'].data
        if o.get('pts') != m:
            o['pts'] = m; me.clear_geometry(); me.vertices.add(m)
            for k, t in (('q', 'QUATERNION'), ('sc', 'FLOAT_VECTOR'), ('rnd', 'FLOAT'), ('col', 'FLOAT_COLOR')): me.attributes.new(k, t, 'POINT')
            me.attributes['rnd'].data.foreach_set('value', amats.rnd(len(M))[live].astype(np.float32)); c = o['col']; me.attributes['col'].data.foreach_set('color', one(np.resize(c, (len(M), 3))[live] if c is not None else np.ones((m, 3))).astype(np.float32).ravel())
        me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.attributes['q'].data.foreach_set('value', Q.astype(np.float32).ravel()); me.attributes['sc'].data.foreach_set('vector', S.astype(np.float32).ravel()); me.update()
    def instancer(s, o):
        t = bpy.data.node_groups.new('inst_'+o.name, 'GeometryNodeTree'); t.interface.new_socket('G', in_out='INPUT', socket_type='NodeSocketGeometry'); t.interface.new_socket('G', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N, L = t.nodes, t.links; a, z = N.new('NodeGroupInput'), N.new('NodeGroupOutput'); i = N.new('GeometryNodeInstanceOnPoints'); ob = N.new('GeometryNodeObjectInfo'); ob.inputs[0].default_value = o; ob.transform_space = 'ORIGINAL'; ob.inputs['As Instance'].default_value = True; q = N.new('GeometryNodeInputNamedAttribute'); q.data_type = 'QUATERNION'; q.inputs[0].default_value = 'q'; c = N.new('GeometryNodeInputNamedAttribute'); c.data_type = 'FLOAT_VECTOR'; c.inputs[0].default_value = 'sc'; L.new(a.outputs[0], i.inputs['Points']); L.new(ob.outputs['Geometry'], i.inputs['Instance']); L.new([x for x in q.outputs if x.enabled][0], i.inputs['Rotation']); L.new([x for x in c.outputs if x.enabled][0], i.inputs['Scale']); L.new(i.outputs[0], z.inputs[0]); return t
    def frame(s, k): # move everything to where it is in this frame
        f = '%s%s_f%04d' % (D, s.id, k); R = s.R = json.load(open(f+'.json')); B = rd(f+'.bin') if os.path.getsize(f+'.bin') > 16 else {}; seen = set()
        for n, x in R['o']:
            seen.add(n); o = s.obs.get(n); new = o is None
            if new: o = s.add(n, x, B)
            elif 'g' in x and x['g'] != o['gid']: s.set_geo(o, x['g'])
            if o['inst']:
                if 'i' in x: s.inst_(o, B[x['i']].reshape(-1, 16), not o['first'] or o['d']['n'] in s.moving); o['first'] = False
            elif 'b' in x: o['ob'].data.vertices.foreach_set('co', s.skin(o, B, x).ravel()); o['ob'].data.update()
            else:
                if 'm' in x: o['ob'].matrix_world = Matrix(C4@M4(x['m']))
                if 'p' in x: o['ob'].data.vertices.foreach_set('co', B[x['p']].reshape(-1, 3)[o['g'].keep].ravel()); o['ob'].data.update()
            if o['d']['k'] == 'water': s.wave(o, R['time'], x.get('up', 0)); amats.setv(o['mat'], 'TIME', R['time'])
            if 'c' in x: amats.recolor(o['mat'], x['c'])
            if o['d']['k'] == 'beam': amats.setv(o['mat'], 'TIME', R['time'])
            if 'on' in x: amats.setv(o['mat'], 'ON', x['on'])
            if 't' in x: amats.retex(o['mat'], D+x['t'])
            if 'off' in x: amats.pads(o['mat'], R['time'], x['off'])
            ob = o.get('ob')
            if ob is not None and ob.hide_render: ob.hide_render = False
        for n, o in s.obs.items():
            if n not in seen and o.get('ob') is not None and not o['ob'].hide_render: o['ob'].hide_render = True
        s.light(R); s.lens(R)
    def wave(s, o, t, up): p = o['g'].p.copy(); x, z = p[:, 0], p[:, 2]; p[:, 1] += (np.sin(x*.34+t*1.1)+.6*np.sin(z*.52-t*1.4+x*.2)+.35*np.sin(x*.9-z*.7+t*2.1))*.085+up; o['ob'].data.vertices.foreach_set('co', p.ravel()); o['ob'].data.update()
    def light(s, R):
        k = LOOK.get(s.id, {}); S = R['sun']; d = S['d']; s.sun.matrix_world = Matrix(look_at((d[0], -d[2], d[1]))); u = s.sun.data; u.energy = S['k']*k.get('sun', 1.); u.color = S['c']; A = R['amb']; a = A['k']/math.pi*k.get('amb', 1.); s.top.node.outputs[0].default_value = (*[c*a for c in A['a']], 1); s.low.node.outputs[0].default_value = (*[c*a for c in A['b']], 1); s.gain.node.outputs[0].default_value = R['gain']; s.envk.node.outputs[0].default_value = k.get('env', 1.); v = R['veil']; s.veil.node.outputs[0].default_value = (*v[:3], 1); s.veilk.node.outputs[0].default_value = v[3]; L = R['l']
        while len(s.lamps) < len(L): o = bpy.data.objects.new('lamp', bpy.data.lights.new('lamp', 'POINT')); s.sc.collection.objects.link(o); s.lamps.append(o); o.data.use_shadow = True; o.visible_transmission = False
        for i, o in enumerate(s.lamps):
            if i >= len(L): o.hide_render = True; continue
            x, y, z, r, g, b, dist, dec = L[i]; m = max(r, g, b, 1e-6); q = o.data; o.hide_render = False; o.location = (x, -z, y); q.color = (r/m, g/m, b/m); ref = max(1., (dist or 20)*.3); q.energy = m*4*math.pi*ref**(2-dec)*k.get('lamp', 1.); q.shadow_soft_size = k.get('lampr', .25)
    def lens(s, R):
        c = R['cam']; s.cam.matrix_world = Matrix(C4@M4(c['m'])); q = s.cam.data; q.sensor_fit = 'VERTICAL'; q.angle = math.radians(c['fov']); q.clip_start = max(.01, c['near']*.5); q.clip_end = 20000; n0, n1, f0, f1 = c['dof']; h = 2*math.tan(q.angle/2); k = LOOK.get(s.id, {}); f = 2*n1*f0/(n1+f0) if f0 < 1e4 else n1*1.5; f = k.get('focus', f); A = .0125*h*f*f1/max(f1-f, .1*f); B = .03*h*f*n0/max(f-n0, 1e-3) if n0 > 1e-3 else 1e9; A = min(A, B, .05*f)*k.get('blur', 1.) ; q.dof.use_dof = k.get('blur', 1.) > 0; q.dof.focus_distance = f; lens = q.sensor_height/2/math.tan(q.angle/2)/1000; q.dof.aperture_fstop = max(.02, lens/(2*max(A, 1e-6)))
    def render(s, k, dst): s.sc.render.filepath = dst; bpy.ops.render.render(write_still=True)
LOOK = json.load(open(ROOT+'/look.json')) if os.path.exists(ROOT+'/look.json') else {}
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]; id = A[0]; a, b, st = [int(x) for x in (A[1:4]+['0', '99999', '1'][len(A)-1:])[:3]]; n = json.load(open(D+id+'_list.json'))['frames']; b = min(b, n-1); S = Shot(id, E('W', 854), E('H', 480), E('SPP', 4)); S.moving = set(); d = OUT+id+'/'; os.makedirs(d, exist_ok=True)
    for q in (1, 2): # which crowds move
        if q < n: S.moving |= {m for m, x in json.load(open('%s%s_f%04d.json' % (D, id, q)))['o'] if 'i' in x}
    for k in range(0, b+1):
        if k and k < a: # the steps in between still have to happen
            S.frame(k); continue
        t = time.time(); S.frame(k)
        if k < a or (k-a) % st: continue
        p = d+'%04d.exr' % k; t1 = time.time()
        if os.path.exists(p) and not os.environ.get('AGAIN'): continue
        S.render(k, d+'_w.exr'); os.replace(d+'_w.exr', p); json.dump({q: S.R[q] for q in ('cam', 'sun', 'fog', 'p', 'h', 'veil', 'gain', 'time')}, open(p.replace('.exr', '.json'), 'w')); print(id, k, 'set', round(t1-t, 2), 'render', round(time.time()-t1, 2), flush=True)
