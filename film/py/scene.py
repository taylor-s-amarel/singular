# Rebuilds a dressed set from the game and photographs it.
import os as _os; ROOT = _os.environ.get('SP_HOME') or _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))) # the folder that holds film, parts, test
import bpy, json, sys, os, time, math, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); import mats, grow, hairs; from nodes import G; from noise import fbm2, noise2, smooth
D = ROOT+'/film/dump/'; OUT = os.environ.get('OUT', ROOT+'/film/exr/'); os.makedirs(OUT, exist_ok=True)
C4 = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]], float) # y up -> z up
y2z = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); M4 = lambda e: np.array(e, float).reshape(4, 4).T
from mathutils import Matrix
import realm
class Film:
    def __init__(s):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.sc = sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.denoiser = 'OPENIMAGEDENOISE'; c.use_denoising = True; c.denoising_prefilter = 'ACCURATE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 4; c.transparent_max_bounces = 24; c.debug_use_spatial_splits = True; c.volume_bounces = 0; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 0; c.use_light_tree = True; sc.render.use_persistent_data = False
        sc.view_settings.view_transform = 'Raw'; i = sc.render.image_settings; i.media_type = 'MULTI_LAYER_IMAGE'; i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; sc.view_layers[0].use_pass_z = True; s.geo = {}; s.proto = {}; s.live = []
        s.stat = bpy.data.collections.new('static'); s.act = bpy.data.collections.new('actors'); s.bits = bpy.data.collections.new('protos'); [sc.collection.children.link(x) for x in (s.stat, s.act)]; g = json.load(open(D+'ground.json')); s.gn = int(g['n']); s.rect = g['rect']; s.H = np.fromfile(D+'ground.bin', np.float32).reshape(s.gn, s.gn); cv = np.fromfile(D+'cover.bin', np.float16).reshape(s.gn, s.gn, 4); s.cov = cv[..., 1].astype(np.float32); s.x0 = s.rect[0] + s.rect[2]/s.gn/2; s.cell = s.rect[2]/s.gn; s.statics = {}
        s.cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(s.cam); sc.camera = s.cam; s.sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(s.sun); s.world(); s.gobo_ = None
    # ---- the light
    def world(s):
        w = bpy.data.worlds.new('w'); s.sc.world = w; w.use_nodes = True; g = G('w', w.node_tree); s.wmap = g.n('ShaderNodeMapping', {0: g.n('ShaderNodeTexCoord', out='Generated')}, None, vector_type='POINT'); p = os.path.join(bpy.utils.resource_path('SYSTEM') if os.path.isdir(bpy.utils.resource_path('SYSTEM')+'/datafiles') else __import__('os').path.dirname(bpy.__file__)+'/5.3', 'datafiles/studiolights/world/forest.exr'); e = g.n('ShaderNodeTexEnvironment', {0: s.wmap.outputs[0]}, image=bpy.data.images.load(p)); s.wcol = g.n('ShaderNodeRGB', None, None); s.wcol.outputs[0].default_value = (1, 1, 1, 1); s.wmix = g.n('ShaderNodeMix', None, None, data_type='RGBA'); q = [i for i in s.wmix.inputs if i.enabled]; q[0].default_value = 0.; g.t.links.new(e, q[1]); g.t.links.new(s.wcol.outputs[0], q[2]); s.wk = q[0]; s.bg = g.n('ShaderNodeBackground', {0: [o for o in s.wmix.outputs if o.enabled][0], 1: 1.}, None); o = g.n('ShaderNodeOutputWorld', None, None); g.t.links.new(s.bg.outputs[0], o.inputs[0])
    def heaven(s): # open sky, computed from where the sun stands
        w = s.sc.world; L = s.L; t = w.node_tree; sky = L.get('env') == 'sky'; n = t.nodes.get('SKY') or t.nodes.new('ShaderNodeTexSky'); n.name = 'SKY'; n.sky_type = 'MULTIPLE_SCATTERING'; n.sun_disc = False; n.sun_elevation = math.asin(max(-.1, min(1, s.sundir[2]))); n.sun_rotation = math.atan2(s.sundir[0], s.sundir[1]); n.altitude = 1800; n.air_density = 1.; n.aerosol_density = L.get('dust', 1.6); n.ozone_density = 1.2; mixed = [o for o in s.wmix.outputs if o.enabled][0]; t.links.new(n.outputs[0] if sky else mixed, s.bg.inputs[0]); s.bg.inputs[1].default_value = L['sky']*(.16 if sky else 1.)
    # ---- the ground
    def height(s, x, z):
        u, v = np.clip((x-s.x0)/s.cell, 0, s.gn-1.001), np.clip((z-s.x0)/s.cell, 0, s.gn-1.001); i, j = u.astype(int), v.astype(int); a, b = u-i, v-j; h = s.H; return (h[j, i]*(1-a)+h[j, i+1]*a)*(1-b) + (h[j+1, i]*(1-a)+h[j+1, i+1]*a)*b
    def cover(s, x, z): i, j = np.clip((x-s.x0)/s.cell+.5, 0, s.gn-1).astype(int), np.clip((z-s.x0)/s.cell+.5, 0, s.gn-1).astype(int); return s.cov[j, i]
    def relief(s, x, z):
        r = .30*fbm2(x*.33, z*.33, 4) + .15*np.abs(fbm2(x*1.1+9, z*1.1, 4)) + .06*fbm2(x*3.7, z*3.7+4, 3); k = np.ones_like(x)
        for w in s.F['wearers']: k = np.minimum(k, .12+.88*smooth(1.2*w['k'], 4.5*w['k'], np.hypot(x-w['p'][0], z-w['p'][2])))
        return r*k
    def top(s, x, z): return s.height(x, z) + s.relief(x, z)
    def ground(s): # one sheet: fine where the lens is, coarse where it isn't
        cx, cz = s.eye[0]+s.fwd[0]*s.near, s.eye[2]+s.fwd[2]*s.near; n = 620; t = np.linspace(-1, 1, n); R = 148.; f = np.sign(t)*(np.abs(t)*.17 + np.abs(t)**3.2*.83)*R; X, Z = np.meshgrid(f+cx, f+cz); m = R-3 if False else 146.; X, Z = np.clip(X, -m, m), np.clip(Z, -m, m); Y = s.top(X, Z); Y = np.where(s.under(X.ravel(), Z.ravel()).reshape(X.shape), np.minimum(Y, s.height(X, Z))-.9, Y); V = np.stack([X, -Z, Y], -1).reshape(-1, 3); I = np.arange(n*n).reshape(n, n); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); a = V[F[:, 0]]-V[F[:, 2]]; b = V[F[:, 1]]-V[F[:, 3]]; ok = np.linalg.norm(np.cross(a, b), axis=1) > 1e-5; o = bpy.data.objects.new('ground', grow.mesh('ground', V, F[ok], None, mats.get('soil'))); s.link(o)
    # ---- objects
    def link(s, o, col=None): (col or s.act).objects.link(o); s.live.append(o); return o
    def load(s, id):
        if id in s.geo: return s.geo[id]
        b = open(D+id+'.bin', 'rb').read(); h = json.loads(b[:1020].decode()); a = {k: np.frombuffer(b, np.uint32 if k == 'i' else np.float32, n, 1024+o) for k, (o, n) in h['parts'].items()}; g = {'p': a['p'].reshape(-1, 3), 'i': a['i'].reshape(-1, 3).astype(np.int32)}
        for k, w in (('c', 3), ('s', 1), ('u', 2)):
            if k in a: g[k] = a[k].reshape(-1, w)
        s.geo[id] = g; return g
    def mesh(s, id, mat):
        k = (id, mat.name)
        if k in s.proto: return s.proto[k]
        g = s.load(id); m = grow.mesh(id, g['p'], g['i'], g.get('c'), mat)
        if 's' in g: a = m.attributes.new('s', 'FLOAT', 'POINT'); a.data.foreach_set('value', g['s'].ravel().astype(np.float32))
        if 'u' in g: a = m.uv_layers.new(name='UVMap'); a.data.foreach_set('uv', g['u'][g['i'].ravel()].ravel().astype(np.float32))
        s.proto[k] = m; return m
    def scatter(s, name, me, P, Q, S, col=None, rnd=None, coll=None): # P points, Q quaternions wxyz, S scales
        if not len(P): return None
        o = bpy.data.objects.new(name, me) if isinstance(me, bpy.types.Mesh) else me
        if o.name not in s.bits.objects: s.bits.objects.link(o)
        m = bpy.data.meshes.new(name+'_p'); n = len(P); m.vertices.add(n); m.vertices.foreach_set('co', P.astype(np.float32).ravel()); a = m.attributes.new('q', 'QUATERNION', 'POINT'); a.data.foreach_set('value', Q.astype(np.float32).ravel()); a = m.attributes.new('sc', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.broadcast_to(S if np.ndim(S) == 2 else np.asarray(S).reshape(-1, 1), (n, 3)).astype(np.float32).ravel())
        if col is not None: a = m.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel())
        a = m.attributes.new('rnd', 'FLOAT', 'POINT'); a.data.foreach_set('value', (np.random.RandomState(3).rand(n) if rnd is None else rnd).astype(np.float32)); h = bpy.data.objects.new(name+'_s', m); s.link(h, coll); mod = h.modifiers.new('s', 'NODES'); mod.node_group = s.instancer(o); return h
    def instancer(s, o):
        t = bpy.data.node_groups.new('inst_'+o.name, 'GeometryNodeTree'); t.interface.new_socket('G', in_out='INPUT', socket_type='NodeSocketGeometry'); t.interface.new_socket('G', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N, L = t.nodes, t.links; a, z = N.new('NodeGroupInput'), N.new('NodeGroupOutput'); i = N.new('GeometryNodeInstanceOnPoints'); ob = N.new('GeometryNodeObjectInfo'); ob.inputs[0].default_value = o; ob.transform_space = 'ORIGINAL'; ob.inputs['As Instance'].default_value = True; q = N.new('GeometryNodeInputNamedAttribute'); q.data_type = 'QUATERNION'; q.inputs[0].default_value = 'q'; c = N.new('GeometryNodeInputNamedAttribute'); c.data_type = 'FLOAT_VECTOR'; c.inputs[0].default_value = 'sc'; L.new(a.outputs[0], i.inputs['Points']); L.new(ob.outputs['Geometry'], i.inputs['Instance']); L.new([x for x in q.outputs if x.enabled][0], i.inputs['Rotation']); L.new([x for x in c.outputs if x.enabled][0], i.inputs['Scale']); L.new(i.outputs[0], z.inputs[0]); return t
    def instances(s, e, W): # the game's own instanced things
        n = e['i']['n']; a = np.fromfile(D+e['i']['f'], np.float32); m = a[:n*16].reshape(n, 4, 4).transpose(0, 2, 1).astype(float); c = a[n*16:].reshape(n, 3) if e['i']['c'] else None; m = W @ m; s_ = np.linalg.norm(m[:, :3, :3], axis=1); R = m[:, :3, :3]/np.maximum(s_[:, None, :], 1e-9); neg = np.linalg.det(R) < 0; R[neg, :, 0] *= -1; s_[neg, 0] *= -1; return m[:, :3, 3], quat(R), s_, c
    # ---- one frame
    def frame(s, id, look=None):
        s.F = F = json.load(open(D+id+'.json')); s.L = L = {**dict(fog=.0042, sun=6.5, sky=.85, f=None, blur=.55, moss=1., dapple=.5, exposure=0.), **F.get('look', {}), **realm.LOOK.get((look or {}).get('realm') or F.get('look', {}).get('realm'), {}), **F.get('look', {}).get('over', {}), **(look or {})}; R = realm.R; R.name = L.get('realm'); R.cut = (np.array([L['cut'][0], -L['cut'][2], L['cut'][1]]), L['cut'][3]) if L.get('cut') else None; R.burn = L.get('burn', 1.); G.skin = realm.skin if R.name or R.cut or L.get('ghosts') else None; sig = (R.name, str(L.get('cut')), R.burn) if G.skin else None; fresh = sig != G.sig; G.sig = sig; (s.proto.clear() if fresh else 0); s.sc.cycles.transparent_max_bounces = 72 if R.name in ('root', 'signal') or R.cut else 24
        for o in s.live: me = o.data; bpy.data.objects.remove(o)
        s.live = []; s.memo = {}; cm = M4(F['cam']['m']); s.eye = cm[:3, 3]; s.fwd = -cm[:3, 2]; s.near = 16.; c = s.cam.data; c.sensor_fit = 'VERTICAL'; c.angle = math.radians(F['cam']['fov']); s.cam.matrix_world = Matrix(C4 @ cm); c.clip_start = .02; c.clip_end = 4000; c.dof.use_dof = True; f = L['f']
        if not f: w = [q['p'] for q in F['wearers']]; f = np.dot(np.array(w[0])-s.eye, s.fwd)+L.get('fplus', 1.) if w else 30.
        c.dof.focus_distance = f; c.dof.aperture_blades = 0; s.f = f; lens = c.sensor_height/2/math.tan(c.angle/2)/1000; c.dof.aperture_fstop = lens/L['blur'] # blur = lens opening in ant-lengths
        sd = np.array(F['sun']); s.sundir = y2z(sd); s.sun.matrix_world = Matrix(look_at(s.sundir)); d = s.sun.data; d.energy = L['sun']; d.angle = .022; d.color = L.get('suncol', (1., .80, .54)); s.bg.inputs[1].default_value = L['sky']; az = math.atan2(s.sundir[1], s.sundir[0]); s.wmap.inputs['Rotation'].default_value = (0, 0, -az + L.get('hdri', 2.4)); s.wk.default_value = L.get('tint', 0.); s.wcol.outputs[0].default_value = (*L.get('skycol', (.5, .6, .65)), 1); s.heaven()
        t = time.time(); s.objects(); set_ = L.get('set', 'wreck')
        s.far_ = set_ != 'wreck'
        if set_ == 'wreck': s.ground(); s.litter(); s.gobo()
        else: s.memo['boards'] = []; (s.gobo() if L['dapple'] > 0 else 0); (s.branch() if set_ in ('branch', 'under') else 0)
        (None if R.name in ('root', 'signal') else s.setae())
        s.extras(); (realm.dress(s) if R.name or R.cut else 0); s.air(); print('dressed', round(time.time()-t, 1), 's', flush=True); return s
    def objects(s):
        F = s.F; dark = F['dark']; s.solid = []
        for n, e in enumerate(F['objs']):
            if e['t'] != 'mesh' or e['k'] == 'soil' or (e.get('o') or {}).get('tag') == 'fuzz': continue
            o, inst = dict(e.get('o') or {}), 'i' in e; lay = e.get('l') or ('now' if e['st'] and e['k'] != 'chitin' else 'both'); o['_layer'] = lay; o['_you'] = e.get('crew') == 0; g = s.load(e['g']); vc = bool(o.get('vc')) and 'c' in g; tag = o.get('tag')
            if tag == 'eye' and 'eye' in s.L: o['_eye'] = s.L['eye']
            if tag == 'core' and 'core' in s.L: o['_core'] = s.L['core']
            mat = mats.get(e['k'], o, tuple(e['c']), inst and e['i']['c'], vc, dark); W = C4 @ M4(e['m']); me = s.mesh(e['g'], mat)
            if inst:
                P, Q, S, c = s.instances(e, W)
                if tag in ('blade', 'clover', 'stem') or e['k'] in ('cap', 'dew'): k = s.open_(P, tag or e['k'], S); P, Q, S, c = P[k], Q[k], S[k], (c[k] if c is not None else None) # nothing tall stands between the lens and the subject
                if realm.R.cut and lay != 'both': k = realm.keep(P, lay); P, Q, S, c = P[k], Q[k], S[k], (c[k] if c is not None else None)
                s.scatter(e['g']+'_'+str(n), me, P, Q, S, c); e['_P'] = (P, Q, S); e['_C'] = c if c is not None else np.ones((len(P), 3))
            else: h = s.link(bpy.data.objects.new(e['g'], me)); h.matrix_world = Matrix(W); s.solid.append((e, g, W))
    def open_(s, P, tag, S):
        k = np.ones(len(P), bool); e = y2z(s.eye); T_ = [y2z(np.array(t[:3], float)) for t in s.L.get('see', [])]+[y2z(np.array(w['p'])) for w in s.F['wearers'][:max(1, s.L.get('stars', 1))]]+[y2z(np.array(t[:3], float)) for t in s.L.get('clear', [])]; r0 = s.L.get('trim', {'blade': 7, 'clover': 9, 'stem': 9, 'cap': 5, 'dew': 1.5}.get(tag, 5))
        for t in T_:
            d = t-e; l = np.linalg.norm(d); d = d/l; v = P-e; flat = tag == 'blade'
            if flat: v = v*[1, 1, 0]; d = d*[1, 1, 0]; l = np.linalg.norm((t-e)*[1, 1, 0]); d = d/max(np.linalg.norm(d), 1e-6)
            a = np.clip(v@d, 0, l*.96); k &= np.linalg.norm(v-a[:, None]*d, axis=1) > r0*(.5+.5*np.clip(a/max(l, 1e-6), 0, 1))
        return k
    def pick(s, dens, want, seed=1, only=None): # points on up-facing surfaces of the big solids: want(P, N, shade) -> 0..1
        out = []; r = np.random.RandomState(seed)
        for e, g, W in s.solid:
            if only and not only(e): continue
            V = g['p']@W[:3, :3].T + W[:3, 3]; T = V[g['i']]; c = T.mean(1); d = c-y2z(s.eye); q = np.linalg.norm(d, axis=1); n = np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0]); A = np.linalg.norm(n, axis=1); n /= np.maximum(A, 1e-9)[:, None]; sh = g['s'][g['i']].mean((1, 2)) if 's' in g else np.ones(len(c)); p = want(c, n, sh)*A*.5*dens*np.clip((45/np.maximum(q, 1))**1.6, .05, 2.5); k = r.poisson(np.clip(p, 0, 60)); i = np.repeat(np.arange(len(k)), k)
            if not len(i): continue
            u, v = r.rand(2, len(i)); f = u+v > 1; u[f], v[f] = 1-u[f], 1-v[f]; out.append(np.c_[T[i, 0]+(T[i, 1]-T[i, 0])*u[:, None]+(T[i, 2]-T[i, 0])*v[:, None], n[i], q[i]])
        return np.concatenate(out) if out else np.zeros((0, 7))
    def spread(s, n, R, seed, p=1.6): # points on the soil, thickest where the lens is
        r = np.random.RandomState(seed); a = math.atan2(s.fwd[0], s.fwd[2]) + (r.rand(n)-.5)*2*(math.radians(s.F['cam']['fov'])*.89*1.25+.25); q = R*r.rand(n)**p + .4; x, z = s.eye[0]+np.sin(a)*q, s.eye[2]+np.cos(a)*q; k = np.hypot(x, z) < 140; return x[k], z[k], q[k], r
    def boards(s): # flat things lying on the soil: nothing grows through them
        return s.once_f('boards', lambda: [(np.linalg.inv(W), g['p'].min(0), g['p'].max(0), W) for e, g, W in s.solid if e['k'] == 'board'])
    def under(s, x, z): # is there a board above this bit of soil?
        k = np.zeros(len(x), bool); h = s.height(x, z)
        for I, a, b, W in s.boards():
            up = np.array([0, 0, 1.])@W[:3, :3]; p = np.stack([x, -z, h], -1); q = p@I[:3, :3].T+I[:3, 3]; k |= (q[:, 0] > a[0]-.2) & (q[:, 0] < b[0]+.2) & (q[:, 2] > a[2]-.2) & (q[:, 2] < b[2]+.2) & (q[:, 1] < b[1]+.4)
        return k
    def room(s, x, z): # how tall something may grow here before it hides the subject
        e = s.eye; out = np.full(len(x), 99.); y = s.height(x, z)
        for t in s.L.get('see', []) + [[w['p'][0], w['p'][1]-.1, w['p'][2], 1.8*w['k']] for w in s.F['wearers'][:s.L.get('stars', 1)]]:
            d = np.array([t[0]-e[0], t[2]-e[2]]); l = np.hypot(*d); d = d/max(l, 1e-6); a = (x-e[0])*d[0]+(z-e[2])*d[1]; w = np.abs(-(x-e[0])*d[1]+(z-e[2])*d[0]); k = np.clip(a/l, 0, 1); inn = (a > -.5) & (a < l) & (w < .5+(t[3]+.6)*k); line = e[1]+(t[1]-e[1])*k; out = np.where(inn, np.minimum(out, np.maximum(line-y-.1, .12)), out)
        return out
    def clear(s, x, z, y=None): # keep the hero readable: low growth around it and between it and the lens
        k = np.ones_like(x); e = s.eye
        for i, w in enumerate(s.F['wearers']):
            p = w['p']; k = np.minimum(k, .3+.7*smooth(1.*w['k'], 2.6*w['k'], np.hypot(x-p[0], z-p[2])))
            if i == 0: d = np.array([p[0]-e[0], p[2]-e[2]]); l = np.hypot(*d); d = d/max(l, 1e-6); t = np.clip((x-e[0])*d[0]+(z-e[2])*d[1], 0, l+1.5); k = np.minimum(k, .22+.78*smooth(1.2, 3.4, np.hypot(x-e[0]-d[0]*t, z-e[2]-d[1]*t)))
        return k
    def protos(s):
        if 'star' in s.proto: return s.proto
        m, st, bk = mats.get('moss'), mats.get('stone'), mats.get('bark'); s.proto.update(star=[grow.star(i).mesh(f'star{i}', m) for i in range(5)], cushion=[grow.cushion(i).mesh(f'cushion{i}', m) for i in range(4)], feather=[grow.feather(i).mesh(f'feather{i}', m) for i in range(4)], spore=[grow.spore(i).mesh(f'spore{i}', m) for i in range(3)], sprout=[grow.sprout(i).mesh(f'sprout{i}', m) for i in range(5)], needle=[grow.needle(i).mesh(f'needle{i}', mats.get('bark')) for i in range(4)], twig=[grow.twig(i).mesh(f'twig{i}', bk) for i in range(4)], scrap=[grow.scrap(i).mesh(f'scrap{i}', mats.get('leaf', {'tag': 'scrap', 'vc': True}, (1, 1, 1), False, True)) for i in range(4)])
        s.proto['stone'] = [grow.stone(i) for i in range(6)]; [q.materials.append(st) for q in s.proto['stone']]; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4); o = bpy.context.object; s.proto['drop'] = [o.data]; o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); bpy.data.objects.remove(o); s.proto['drop'][0].materials.append(mats.get('dew')); return s.proto
    def sow(s, kind, P, N, S, seed, tilt=.35, yaw=None): # split over the variants of one plant
        r = np.random.RandomState(seed); L = s.protos()[kind]; n = len(P); w = r.randint(0, len(L), n); up = N + r.normal(size=(n, 3))*tilt; up /= np.linalg.norm(up, axis=1)[:, None]; a = r.rand(n)*2*np.pi if yaw is None else yaw; Q = quat(frame_up(up, a)); S = np.asarray(S); good = realm.keep(P) if realm.R.cut else np.ones(n, bool)
        for i, m in enumerate(L): k = (w == i) & good; s.scatter(f'{kind}{i}', m, P[k], Q[k], S[k] if len(S) == n else S)
    def litter(s):
        K = s.L['moss']; Z = np.array([0, 0, 1.]); up = lambda n: np.tile(Z, (n, 1)); put = lambda x, z, dy=0: np.stack([x, -z, s.top(x, z)+dy], -1); s.gz = lambda x, z: s.height(x, z)
        x, z, q, r = s.spread(int(150000*K), 105, 1, 1.35); c = s.cover(x, z); h = s.height(x, z); m = c*smooth(-.55, .35, fbm2(x*.09+3, z*.09, 4)+.35); k = (r.rand(len(x)) < m*np.clip((30/q)**.7, .25, 1)) & (h > .25) & ~s.under(x, z); x, z, q = x[k], z[k], q[k]; cl = s.clear(x, z); t = fbm2(x*.06, z*.06+7, 3); sz = (.62+.5*r.rand(len(x)))*(.75+.65*smooth(-.4, .6, fbm2(x*.17, z*.17, 3)))*cl*np.clip(q/34, 1, 2.6); sz = np.minimum(sz, s.room(x, z)/1.5)
        a = t > .12; b = (t <= .12) & (t > -.22); f = ~a & ~b; P = put(x, z, -.06); s.sow('star', P[a], up(a.sum()), sz[a]*1.55, 2, .2); s.sow('cushion', P[b], up(b.sum()), sz[b]*1.05, 3, .25); s.sow('feather', P[f], up(f.sum()), sz[f]*1.15, 4, .25); k = (r.rand(len(x)) < .006) & (q < 60) & (cl > .8) & (s.room(x, z) > 5); s.sow('spore', P[k], up(k.sum()), sz[k]*r.uniform(2.2, 4.6, k.sum()), 5, .12); s.mossy = P, sz
        x, z, q, r = s.spread(5200, 110, 6, 1.2); h = s.height(x, z); k = (s.cover(x, z) > .25) & (h > .3) & (fbm2(x*.1-4, z*.1, 3) > .02) & ~s.under(x, z); cl = s.clear(x, z)[k]; k2 = (cl > .75) & (s.room(x[k], z[k]) > 7); s.sow('sprout', put(x[k][k2], z[k][k2], -.1), up(k2.sum()), r.uniform(2.6, 7.5, k2.sum())*np.clip(q[k][k2]/40, 1, 2), 7, .15)
        x, z, q, r = s.spread(26000, 70, 8, 1.7); k = (s.height(x, z) > -.9) & ~s.under(x, z); x, z, q = x[k], z[k], q[k]; S = np.exp(r.normal(-2.35, .62, len(x)))*np.clip(q/16, 1, 3); S = np.minimum(S, .9)*np.minimum(1, s.clear(x, z)+.25); s.sow('stone', put(x, z, .25*S), up(len(x)), S, 9, 2.)
        x, z, q, r = s.spread(1100, 85, 10, 1.1); k = (s.height(x, z) > .15) & (s.clear(x, z) > .7) & ~s.under(x, z); x, z = x[k], z[k]; n = len(x); s.sow('needle', put(x, z, .1), up(n), r.uniform(4, 9, n), 11, .16); x, z, q, r = s.spread(260, 90, 12, 1.2); k = (s.height(x, z) > .15) & (s.clear(x, z) > .9) & ~s.under(x, z); x, z = x[k], z[k]; n = len(x); s.sow('twig', put(x, z, .2), up(n), r.uniform(6, 17, n), 13, .12); x, z, q, r = s.spread(900, 90, 14, 1.2); k = (s.height(x, z) > .2) & (s.clear(x, z) > .85) & ~s.under(x, z) & (s.room(x, z) > 3); x, z = x[k], z[k]; n = len(x); s.sow('scrap', put(x, z, .22), up(n), r.uniform(.9, 3.6, n), 15, .3)
        big = lambda e: e['k'] in ('shell', 'board', 'metal', 'plastic', 'wood') and e['st'] # moss on everything that has lain still
        def want(c, n, sh): v = fbm2(c[:, 0]*.13+c[:, 2]*.07, c[:, 1]*.13-c[:, 2]*.05, 4); return smooth(.12, .75, n[:, 2])*smooth(-.05, .32, v+(1-sh)*.55-.02)*(c[:, 2] > .3)
        p = s.pick(3.4*K, want, 21, big); cl = s.clear(p[:, 0], -p[:, 1]) if len(p) else np.zeros(0); r = np.random.RandomState(4); k = r.rand(len(p)) < .55; S = r.uniform(.42, 1.0, len(p))*np.clip(p[:, 6]/40, 1, 2.2)*np.where(np.abs(p[:, 2]-0) > 6, 1, cl); s.sow('cushion', p[k, :3], p[k, 3:6]*.6+Z*.6, S[k]*.82, 22, .3); s.sow('feather', p[~k, :3], p[~k, 3:6]*.8+Z*.3, S[~k]*.8, 23, .3); s.crust = p
        def want2(c, n, sh): return smooth(.2, .8, n[:, 2])*(c[:, 2] > .3)*(np.linalg.norm(c-y2z(s.eye), axis=1) < 70)
        p = s.pick(1.1, want2, 24, big); r = np.random.RandomState(6); S = np.exp(r.normal(-2.7, .5, len(p))); s.sow('stone', p[:, :3], p[:, 3:6], S, 25, 1.5); p = s.pick(.9, want2, 26, lambda e: e['k'] in ('shell', 'board', 'plastic', 'metal')); S = np.exp(r.normal(-2.35, .5, len(p))); s.sow('drop', p[:, :3]+p[:, 3:6]*S[:, None]*.45, p[:, 3:6], np.c_[S, S, S*.72], 27, .05)
        P, sz = s.mossy; r = np.random.RandomState(8); q = np.linalg.norm(P-y2z(s.eye), axis=1); k = (r.rand(len(P)) < .16) & (q < 45); n = k.sum(); S = r.uniform(.035, .12, n); s.sow('drop', P[k]+np.c_[r.normal(size=(n, 2))*.18*sz[k, None], sz[k]*r.uniform(.75, 1.35, n)], up(n), S, 28, .05)
        for e in s.F['objs']: # beads along the big blades
            if e['t'] == 'mesh' and (e.get('o') or {}).get('tag') in ('blade', 'clover') and '_P' in e:
                P_, Q_, S_ = e['_P']; V = s.load(e['g'])['p']; r = np.random.RandomState(31); n = 1500; i, j = r.randint(0, len(P_), n), r.randint(0, len(V), n); w = P_[i] + rot(Q_[i], V[j]*S_[i]); k = np.linalg.norm(w-y2z(s.eye), axis=1) < 95; m = k.sum(); s.sow('drop', w[k], up(m), np.exp(r.normal(-1.75, .5, m)), 32, .1)
    def branch(s): # moss and bits on whatever is up here
        K = s.L['moss']; Z = np.array([0, 0, 1.]); s.gz = None; wood = lambda e: e['k'] == 'wood' or e['k'] == 'metal'; under = s.L.get('set') == 'under'
        def want(c, n, sh): v = fbm2(c[:, 0]*.21+c[:, 2]*.1, c[:, 1]*.21-c[:, 2]*.07, 4); return smooth(-.05, .7, n[:, 2])*smooth(-.12, .3, v+.05)
        p = s.pick((15 if not under else 7)*K, want, 41, wood); r = np.random.RandomState(4); q = r.rand(len(p)); k, f = q < .45, (q >= .45) & (q < .86); S = r.uniform(.35, .8, len(p)); s.sow('cushion', p[k, :3], p[k, 3:6]*.6+Z*.6, S[k]*.9, 42, .3); s.sow('feather', p[f, :3], p[f, 3:6]*.8+Z*.3, S[f], 43, .3); g = q >= .86; s.sow('star', p[g, :3], p[g, 3:6]*.4+Z*.8, S[g]*1.6, 44, .25)
        if not under: k = r.rand(len(p)) < .012; s.sow('spore', p[k, :3], np.tile(Z, (k.sum(), 1)), r.uniform(1.6, 3., k.sum()), 45, .15); k = r.rand(len(p)) < .1; s.sow('drop', p[k, :3]+p[k, 3:6]*.45, p[k, 3:6], r.uniform(.03, .1, k.sum()), 46, .05)
    def gobo(s): # leaves far overhead: they break the sun into patches and shafts
        k = s.L['dapple']
        if k <= 0: return
        r = np.random.RandomState(int(s.L.get('gseed', 5))); at = y2z(s.eye+s.fwd*s.L.get('gat', 26)); d = s.sundir; a = np.cross(d, [0, 0, 1.]); a /= np.linalg.norm(a); b = np.cross(d, a); n = int(420*k); V, F = [], []; hole = s.L.get('holes', [[0, 0, 9]])
        for i in range(n):
            u, v = r.uniform(-1, 1, 2)*150; w = r.uniform(5, 15)
            if any(np.hypot(u-h[0], v-h[1]) < h[2]+w*.6 for h in hole): continue
            c = at + d*r.uniform(215, 260) + a*u + b*v; t = r.uniform(0, 6.28); e1, e2 = (a*np.cos(t)+b*np.sin(t)+d*r.uniform(-.4, .4))*w, (-a*np.sin(t)+b*np.cos(t)+d*r.uniform(-.4, .4))*w*.55; m = len(V); V += [c-e1, c-e1*.4+e2, c+e1*.3+e2*.9, c+e1, c+e1*.3-e2*.9, c-e1*.4-e2]; F += [(m, m+1, m+2, m+3), (m, m+3, m+4, m+5)]
        g = G('gobo'); g.out(g.n('ShaderNodeBsdfDiffuse', {'Color': (.03, .05, .01, 1)})); o = bpy.data.objects.new('gobo', grow.mesh('gobo', V, F, None, g.mat)); s.link(o); o.visible_camera = o.visible_diffuse = o.visible_glossy = False
    def setae(s): # the fine hairs that make a macro photo a macro photo
        eye = y2z(s.eye); hm = s.once('hairmat', hairs.hair_mat); mv = lambda W, p: p@W[:3, :3].T+W[:3, 3]
        for n, w in enumerate(s.F['wearers']):
            sp = hairs.SPEC.get(w.get('who')); p = y2z(np.array(w['p'])); q = np.linalg.norm(p-eye); k = w['k']
            if not sp or q > 75*max(1, k): continue
            R = C4@M4(w['m']); ax = -R[:3, 2]/np.linalg.norm(R[:3, 2]); far = np.clip((16*k/q)**1.5, .06, 1); fat = far**-.35; V, F, K, m0 = [], [], [], 0
            for e, g, W in s.solid:
                if e.get('crew') != n or e['k'] != 'chitin' or ((e.get('o') or {}).get('tag') == 'fur') != (sp.get('only') == 'fur'): continue
                v = mv(W, g['p']); f = g['i']; V.append(v); F.append(f+m0 if np.linalg.det(W[:3, :3]) > 0 else f[:, [0, 2, 1]]+m0); K.append(g['c'] if 'c' in g else np.tile(e['c'], (len(v), 1))); m0 += len(v)
            if not V: continue
            V, F, K = np.concatenate(V), np.concatenate(F), np.concatenate(K); q_ = {**sp, 'dens': sp['dens']*far, 'r': sp['r']*fat, 'where': None, 'length': None}
            if sp.get('length') or sp.get('where'): Ri = np.linalg.inv(R); loc = lambda P: np.stack([(P@Ri[:3, :3].T+Ri[:3, 3])[:, 0], -(P@Ri[:3, :3].T+Ri[:3, 3])[:, 2], (P@Ri[:3, :3].T+Ri[:3, 3])[:, 1]], 1); q_['where'] = (lambda P: sp['where'](loc(P))) if sp.get('where') else None; q_['length'] = (lambda P: sp['length'](loc(P))) if sp.get('length') else None
            c = hairs.Coat(V, F, K, q_, axis=ax, seed=3+n, grow=k)
            if c.m: s.link(c.build(V, f'coat{n}', hm))
        L = next((e for e in s.F['objs'] if e.get('k') == 'chitin' and '_P' in e and e.get('crew') is None and e['i']['n'] > 5 and not e.get('st')), None) or next((e for e in s.F['objs'] if e.get('k') == 'chitin' and '_P' in e and 'limb' in str(e.get('name', 'limb'))), None)
        if not L: return
        p, q, z = L['_P']; col = L['_C']; r = np.random.RandomState(12); P, N, Ln, C, Rd = [], [], [], [], []
        for w in s.F['wearers']:
            sp = hairs.SPEC.get(w.get('who')) or (dict(ln=.1, r=.005, dens=60, tint=(.5, .35, .2)) if w.get('who') == 'pillbug' else None)
            if not sp or not w.get('limb'): continue
            a, b = w['limb']; k = w['k']; d = np.linalg.norm(p[a:b]-eye, axis=1); furry = w['who'] in ('spider', 'moth'); per = np.where(d < 26*k, 420 if furry else 52, np.where(d < 60*k, 120 if furry else 14, 0)); i = np.repeat(np.arange(a, b), per)
            if not len(i): continue
            t, an = r.rand(len(i))**.85, r.rand(len(i))*6.283; rr = np.interp(t, [0, .05, .16, .45, .8, .93, 1], [.92, 1.06, .96, .86, .7, .74, .66]); lo = np.c_[np.cos(an)*rr, np.sin(an)*rr, t]; P.append(p[i]+rot(q[i], lo*np.abs(z[i]))); d1 = rot(q[i], np.c_[np.cos(an), np.sin(an), np.full(len(i), .95)])+r.normal(size=(len(i), 3))*.15; N.append(d1/np.linalg.norm(d1, axis=1)[:, None]); Ln.append(r.uniform(.5, 1.2, len(i))*sp['ln']*k*(1. if furry else .9)); mx = sp.get('mix', 0.); C.append((col[i]*mx+np.array(sp.get('tint', (.4, .3, .2)))*(1-mx))*sp.get('k', 1.)*r.uniform(.6, 1.35, len(i))[:, None]); Rd.append(np.full(len(i), sp['r']*k))
        if P: P, N, Ln, C, Rd = map(np.concatenate, (P, N, Ln, C, Rd)); n = len(P); hc = bpy.data.hair_curves.new('legs'); hc.add_curves([4]*n); t = np.linspace(0, 1, 4)[None, :, None]; X = P[:, None]+N[:, None]*Ln[:, None, None]*t+np.array([0, 0, -.16])*Ln[:, None, None]*t*t; hc.position_data.foreach_set('vector', X.astype(np.float32).ravel()); a = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', (Rd[:, None]*np.array([1., .8, .5, .1])).astype(np.float32).ravel()); c = hc.attributes.new('col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([np.clip(C[:, None]*np.linspace(1, 1.6, 4)[None, :, None], 0, .95), np.ones((n, 4, 1))], -1).astype(np.float32).ravel()); hc.materials.append(hm); s.link(bpy.data.objects.new('leghair', hc)); print('leg hairs', n)
    def extras(s):
        F = s.F; dark = F['dark']; r = np.random.RandomState(2)
        for x, y, z, cr, cg, cb, k, rad in s.L.get('lampat', []): s.lamp(np.array([x, y, z]), (cr, cg, cb), k, rad)
        for q in s.L.get('text', []): # signs
            c = bpy.data.curves.new('sign', 'FONT'); c.body = q[0]; c.size = q[5]; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('sign', c); R = np.eye(4); a = q[4]; R[:3, :3] = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); R[:3, 3] = q[1:4]; o.matrix_world = Matrix(C4@R); g = G('sign'); g.out(g.plus(g.bsdf(color=mats.lin(q[6]), rough=.6), g.n('ShaderNodeEmission', {'Color': (*mats.lin(q[6]), 1), 'Strength': .25}))); c.materials.append(g.mat); s.act.objects.link(o); s.live.append(o)
        for q in s.L.get('smoke', []): s.puff(np.array(q[:3], float), q[3], mats.lin(q[4]), q[5], q[6] if len(q) > 6 else 0)
        for o in F['objs']:
            if o['t'] == 'cloud' and s.L.get('clouds', 1) and s.L.get('set') == 'sky': s.puff(np.array(o['p']), o['s'][1]*.5, o['c'], s.L.get('cloudk', .05), 0, True)
        for b in F['beams']: tube(s, y2z(np.array(b['a'])), y2z(np.array(b['b'])), b['w'], b['c'])
        for k, hot in (('sparks', 0), ('hot', 1)):
            q = F[k]
            if not q: continue
            q = np.array(q); P = y2z(q[:, :3]); c = np.clip(q[:, 4:7], 0, 40)
            if hot: g = s.once('spark', lambda: spark_mat()); me = s.once('dot_h', lambda: ico(g, 1))
            else: g = s.once('crumb', lambda: crumb_mat()); me = s.once('dot_c', lambda: rock(g))
            rq = r.normal(size=(len(P), 4)); rq /= np.linalg.norm(rq, axis=1)[:, None]; s.scatter('sp'+k, me, P, rq if not hot else np.tile([1., 0, 0, 0], (len(P), 1)), q[:, 3]*(.5 if hot else .42), c if hot else np.clip(c*r.uniform(.6, 2.2, len(P))[:, None], 0, 1))
        for o in F['objs']:
            if o['t'] == 'lamp': s.lamp(np.array(o['p']), o['c'], o['k']*s.L.get('lamp', 9.)*(1+2*dark), 2.4)
        if s.L.get('motes', 1): n = int(260*s.L.get('motes', 1)); d = r.rand(n)**.7*60+3; a = (r.rand((n)*2).reshape(2, n)-.5)*[[1.9], [1.2]]; m = M4(F['cam']['m']); lo = np.stack([a[0]*d, a[1]*d, -d], -1); P = y2z(lo@m[:3, :3].T+m[:3, 3]); s.scatter('motes', s.once('mote', lambda: ico(mote_mat(), 1)), P, np.tile([1., 0, 0, 0], (n, 1)), np.exp(r.normal(-3.9, .5, n))*np.clip(d/12, .6, 2.4))
    def sprite(s, name): # one painted cloud: sunlight, skylight and how solid it is
        def f(): a = np.load(f'{ROOT}/film/clouds/{name}.npy').astype(np.float32)[::-1]; h, w = a.shape[:2]; i = bpy.data.images.new(name, w, h, alpha=True, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; i.alpha_mode = 'CHANNEL_PACKED'; i.pixels.foreach_set(np.dstack([a[..., 0], a[..., 1], np.zeros((h, w)), a[..., 2]]).astype(np.float32).ravel()); i.pack(); return i
        return s.once('im_'+name, f)
    def puff(s, p, r, c, k, hot=0, cloud=False): # clouds, dust, steam and smoke: painted once, stood facing the lens
        n = s.memo.get('n', 0); s.memo['n'] = n+1; sc = np.array(s.L.get('suncol', (1., .8, .54)))*s.L['sun']; e = y2z(s.eye); q = y2z(np.asarray(p, float)); v = e-q; v /= np.linalg.norm(v); right = np.cross([0, 0, 1.], v); right /= np.linalg.norm(right); flip = -1 if s.sundir@right > 0 else 1
        if cloud: name = ('back' if s.sundir@v < -.25 else 'side')+str(n % 5); w, h = r*2.6, r*1.62; kk = 1.
        else: name = f'puff{n % 4}'; w = h = r*1.25; kk = min(1., k*3.2)
        up = np.cross(v, right); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = right*flip, up, v*flip, q; V = [(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)]; me = grow.mesh('puff', V, [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); o = bpy.data.objects.new('puff', me); o.matrix_world = Matrix(m); g = G('puff'); t = g.n('ShaderNodeTexImage', {0: g.n('ShaderNodeTexCoord', out='UV')}, None, image=s.sprite(name), extension='CLIP'); x = g.n('ShaderNodeSeparateColor', {0: t.outputs[0]}, None).outputs; al = t.outputs[1]; ia = g.m('DIVIDE', 1., g.m('MAXIMUM', al, .004)); c = np.array(c[:3]); sun = sc*(.20 if cloud else .13)*c; sky = np.array(s.L.get('skylit', (.34, .47, .68)) if cloud else s.L.get('smokelit', (.5, .56, .6)))*c*(1.0 if cloud else .9)*(s.L['sky'] if not cloud else 1); col = g.v('ADD', g.scl(g.n('ShaderNodeCombineColor', {0: float(sun[0]), 1: float(sun[1]), 2: float(sun[2])}), g.mul(x[0], ia)), g.scl(g.n('ShaderNodeCombineColor', {0: float(sky[0]), 1: float(sky[1]), 2: float(sky[2])}), g.mul(x[1], ia)))
        if hot: core = g.m('POWER', al, 2.2); col = g.v('ADD', col, g.scl(g.n('ShaderNodeCombineColor', {0: 1., 1: .30, 2: .05}), g.mul(core, float(hot)*2.2)))
        em = g.n('ShaderNodeEmission', {'Color': col}); g.out(g.two(g.n('ShaderNodeBsdfTransparent'), em, g.mul(al, kk))); me.materials.append(g.mat); s.link(o); o.visible_diffuse = o.visible_shadow = False; return o
    def lamp(s, p, c, k, size): l = bpy.data.lights.new('l', 'POINT'); l.energy = k; l.color = np.array(c)/max(c); l.shadow_soft_size = size; o = bpy.data.objects.new('l', l); o.location = y2z(p); o.visible_camera = False; o.visible_transmission = False; return s.link(o)
    def once_f(s, k, f):
        if k not in s.memo: s.memo[k] = f()
        return s.memo[k]
    def once(s, k, f):
        if k not in s.proto: s.proto[k] = f()
        return s.proto[k]
    def air(s):
        k = s.L['fog']
        if k <= 0: return
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; bpy.context.scene.collection.objects.unlink(o); s.link(o); h = s.L.get('fogtop', 120); o.scale = (420, 420, h+8); o.location = (0, 0, h/2-4); g = G('air'); v = g.n('ShaderNodeVolumeScatter', {'Color': (*s.L.get('fogcol', (.95, .96, .9)), 1), 'Density': k, 'Anisotropy': .62}); g.out(None, vol=v); o.data.materials.append(g.mat); o.visible_shadow = False
    def render(s, name, w=1280, h=720, spp=32):
        json.dump({**s.L, 'cam': s.F['cam'], 'sundir': s.F['sun']}, open(OUT+name+'.json', 'w'));
        r = s.sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; s.sc.cycles.samples = spp; r.filepath = OUT+name+'.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print(name, 'rendered', round(time.time()-t), 's', flush=True)
def look_at(d): z = d/np.linalg.norm(d); x = np.cross([0, 0, 1.], z); x /= np.linalg.norm(x)+1e-9; y = np.cross(z, x); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2] = x, y, z; return m
def frame_up(up, a): t = np.where(np.abs(up[:, [2]]) > .95, [[1., 0, 0]], [[0, 0, 1.]]); x = np.cross(t, up); x /= np.linalg.norm(x, axis=1)[:, None]; y = np.cross(up, x); c, s = np.cos(a)[:, None], np.sin(a)[:, None]; return np.stack([x*c+y*s, y*c-x*s, up], -1)
def quat(R): # wxyz, many at once
    m = R; t = m[:, 0, 0]+m[:, 1, 1]+m[:, 2, 2]; q = np.empty((len(m), 4)); K = np.empty((len(m), 4, 4)); K[:, 0, 0] = t; K[:, 1, 1] = m[:, 0, 0]*2-t; K[:, 2, 2] = m[:, 1, 1]*2-t; K[:, 3, 3] = m[:, 2, 2]*2-t; K[:, 0, 1] = m[:, 2, 1]-m[:, 1, 2]; K[:, 0, 2] = m[:, 0, 2]-m[:, 2, 0]; K[:, 0, 3] = m[:, 1, 0]-m[:, 0, 1]; K[:, 1, 2] = m[:, 0, 1]+m[:, 1, 0]; K[:, 1, 3] = m[:, 0, 2]+m[:, 2, 0]; K[:, 2, 3] = m[:, 1, 2]+m[:, 2, 1]; i = np.argmax(np.stack([t, *(K[:, j, j] for j in (1, 2, 3))], -1), 1)
    w = np.stack([1+t, m[:, 2, 1]-m[:, 1, 2], m[:, 0, 2]-m[:, 2, 0], m[:, 1, 0]-m[:, 0, 1]], -1); x = np.stack([m[:, 2, 1]-m[:, 1, 2], 1+m[:, 0, 0]-m[:, 1, 1]-m[:, 2, 2], m[:, 0, 1]+m[:, 1, 0], m[:, 0, 2]+m[:, 2, 0]], -1); y = np.stack([m[:, 0, 2]-m[:, 2, 0], m[:, 0, 1]+m[:, 1, 0], 1-m[:, 0, 0]+m[:, 1, 1]-m[:, 2, 2], m[:, 1, 2]+m[:, 2, 1]], -1); z = np.stack([m[:, 1, 0]-m[:, 0, 1], m[:, 0, 2]+m[:, 2, 0], m[:, 1, 2]+m[:, 2, 1], 1-m[:, 0, 0]-m[:, 1, 1]+m[:, 2, 2]], -1); q = np.stack([w, x, y, z], 1)[np.arange(len(m)), i]; return q/np.linalg.norm(q, axis=1)[:, None]
def rot(q, v): w, u = q[:, :1], q[:, 1:]; return v + 2*np.cross(u, np.cross(u, v)+w*v)
def tube(s, a, b, w, c): d = b-a; l = np.linalg.norm(d); d = d/l; x = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0]); x /= np.linalg.norm(x); y = np.cross(d, x); t = np.arange(10)/10*2*np.pi; V = np.concatenate([p+(x*np.cos(t)[:, None]+y*np.sin(t)[:, None])*r*.42 for p, r in ((a, w[0]), (b, w[1]))]); F = [(i, (i+1) % 10, 10+(i+1) % 10, 10+i) for i in range(10)]; m = max(c); g = G('beam'); g.out(g.n('ShaderNodeEmission', {'Color': (*(np.array(c)/m*.7+.3*np.array([1, .8, .7])), 1), 'Strength': 26.})); s.link(bpy.data.objects.new('beam', grow.mesh('beam', V, F, None, g.mat)))
def ico(mat, sub): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub+1, radius=1); o = bpy.context.object; m = o.data; bpy.data.objects.remove(o); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); (m.materials.append(mat) if mat else 0); return m
def rock(mat): m = grow.stone(3); m.materials.append(mat); return m
def spark_mat(): g = G('spark'); return g.out(g.n('ShaderNodeEmission', {'Color': g.attr('col', 'INSTANCER'), 'Strength': 4.}))
def crumb_mat(): g = G('crumb'); return g.out(g.bsdf(color=g.attr('col', 'INSTANCER'), rough=.8))
def mote_mat(): g = G('mote'); return g.out(g.plus(g.n('ShaderNodeBsdfTranslucent', {'Color': (1, .95, .8, 1)}), g.n('ShaderNodeBsdfDiffuse', {'Color': (1, .95, .8, 1)})))
if __name__ == '__main__':
    a = sys.argv[1:]; w, h, spp = int(a[1]), int(a[2]), int(a[3]); f = Film()
    for id in a[0].split(','):
        x = OUT+id+os.environ.get('TAG', '')+'.exr'
        if os.environ.get('SKIP') and os.path.exists(x) and os.path.getmtime(x) > os.path.getmtime(D+id+'.json'): continue
        try: f.frame(id, json.loads(a[4]) if len(a) > 4 else None).render(id+os.environ.get('TAG', ''), w, h, spp)
        except Exception: import traceback; traceback.print_exc()
