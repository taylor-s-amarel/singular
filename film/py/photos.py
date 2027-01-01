# The photo shoot: one character, a turntable's worth of cameras, and everything a learning system needs to know about each picture.
import os as _os; ROOT = _os.environ.get('SP_HOME') or _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))) # the folder that holds film, parts, test
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); from rig import *; import grade, hairs; from PIL import Image, ImageDraw; import OpenEXR
from bpy_extras.object_utils import world_to_camera_view as wcv
OUT = ROOT+'/film/set/'
def cams(c, r): # 96 places to stand: four rings, a few odd lenses, close-ups, and the blueprint views
    L = []; dist = lambda f, k=1.12: r*k/math.sin(math.radians(f)/2); at = lambda az, el, d, o=c: o+d*np.array([math.cos(el)*math.sin(az), -math.cos(el)*math.cos(az), math.sin(el)])
    for el, n, off in ((-12, 16, .5), (12, 24, 0), (35, 24, .5), (62, 8, 0)):
        for i in range(n): az = (i+off)/n*2*math.pi; L.append(('ring', at(az, math.radians(el), dist(35)), c, 35, 0))
    for i, (az, el, f) in enumerate(((25, 18, 70), (-50, 8, 75), (140, 30, 65), (-150, 5, 70), (0, 45, 80), (80, -20, 72), (30, 22, 14), (-75, 12, 14), (160, 18, 12), (95, 40, 16), (-20, 60, 12), (210, 3, 14))): L.append(('lens', at(math.radians(az), math.radians(el), dist(f, 1.2)), c, f, 0))
    return L
def close(rig, c, r): # close-ups of the parts that matter
    P = []; heads = [k for k in rig.B if k in ('head', 'body', 'gaster', 'abdomen', 'laser_L', 'mandible_L', 'railgun', 'wing_front_L', 'wing_1_L', 'hand_L', 'tail_5', 'tail_9', 'leg_L1_tibia', 'leg_R2_tibia', 'spine', 'hips', 'arm_1', 'prong_1', 'tail_1', 'foot_L')][:8]
    for i, k in enumerate(heads): b = rig.B[k]; o = (b3(b['head'])+b3(b['tail']))/2; az = math.radians((35, -40, 150, 70, -20, 20, 60, -110)[i]); el = math.radians((15, 25, 35, 10, 30, -5, 20, 12)[i]); R = max(r*.3, np.linalg.norm(b3(b['tail'])-b3(b['head']))*.9); d = R*1.2/math.sin(math.radians(28)/2); P.append(('close', o+d*np.array([math.cos(el)*math.sin(az), -math.cos(el)*math.cos(az), math.sin(el)]), o, 28, 0))
    for az, el in ((0, 0), (90, 0), (180, 0), (0, 89.9)): a, e = math.radians(az), math.radians(el); P.append(('ortho', c+r*6*np.array([math.cos(e)*math.sin(a), -math.cos(e)*math.cos(a), math.sin(e)]), c, 0, r*2.24))
    return P
def studio(sc, r, floor=None):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; g = G('w', w.node_tree); p = __import__('os').path.dirname(bpy.__file__)+'/5.3/datafiles/studiolights/world/'; e = g.n('ShaderNodeTexEnvironment', None, image=bpy.data.images.load(p+'forest.exr')); b = g.n('ShaderNodeBackground', {0: e, 1: .9}); o = g.n('ShaderNodeOutputWorld', None, None); g.t.links.new(b, o.inputs[0])
    for d, k, c, a in (((-.55, -.5, .75), 3.4, (1, .93, .82), .12), ((.8, .35, .35), 1.5, (.72, .85, 1.), .3), ((.1, .9, .5), 2.6, (1, .9, .7), .08)): l = bpy.data.lights.new('s', 'SUN'); l.energy = k; l.color = c; l.angle = a; x = bpy.data.objects.new('s', l); z = unit(np.array(d)); m = np.eye(4); q = unit(np.cross([0, 0, 1.], z)); m[:3, 0], m[:3, 1], m[:3, 2] = q, np.cross(z, q), z; x.matrix_world = Matrix(m); sc.collection.objects.link(x)
PAL = [tuple(int(255*v) for v in __import__('colorsys').hsv_to_rgb((i*.61803) % 1, .55+.4*((i*7) % 3)/2, .65+.35*((i*5) % 4)/3)) for i in range(80)]
class Shoot:
    def __init__(s, id, size=640, spp=12):
        s.r = r = Rig(id); s.id = id; sc = s.sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'FAST'; c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 3; c.transparent_max_bounces = 8; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 5; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = size; sc.render.resolution_percentage = 100; sc.view_settings.view_transform = 'Raw'; sc.render.use_persistent_data = True; i = sc.render.image_settings; i.file_format = 'OPEN_EXR'; i.color_depth = '16'; i.color_mode = 'RGBA'; s.size = size
        lo, hi = np.percentile(r.V, .2, 0), np.percentile(r.V, 99.8, 0); s.c = (lo+hi)/2; s.rad = np.percentile(np.linalg.norm(r.V-s.c, axis=1), 99.7); s.cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(s.cam); sc.camera = s.cam; s.cam.data.clip_start = s.rad*.01; s.cam.data.clip_end = s.rad*60; studio(sc, s.rad); r.ob.data.polygons.foreach_set('use_smooth', np.ones(len(r.ob.data.polygons), bool)); s.setup(); os.makedirs(OUT+id, exist_ok=True); s.furry()
    def furry(s):
        s.coat = None; p = hairs.SPEC.get(s.id); r = s.r; s.hob = None; s.last = 'x'
        if not p: return
        pick = np.isin(r.mi, [i for i, m in enumerate(r.M) if m.name.split('.')[0] in (('fur',) if p.get('only') else ('chitin', 'fur'))]); s.coat = hairs.Coat(r.V, r.F, r.K, p, pick=pick, grow=1.); s.hmat = hairs.hair_mat(); print(s.id, 'strands', s.coat.m)
    def comb(s, key): # hair follows the pose
        if s.coat is None or key == s.last: return
        s.last = key; d = bpy.context.evaluated_depsgraph_get(); o = s.r.ob.evaluated_get(d); m = o.to_mesh(); V = np.empty(len(m.vertices)*3, np.float32); m.vertices.foreach_get('co', V); o.to_mesh_clear(); old = s.hob; s.hob = s.coat.build(V.reshape(-1, 3).astype(float), 'coat', s.hmat); s.sc.collection.objects.link(s.hob)
        if old: h = old.data; bpy.data.objects.remove(old); bpy.data.hair_curves.remove(h)
    def setup(s): # exact data, no blur: a second, one-sample look with flat materials
        r = s.r; me = r.ob.data; w = np.argmax(r.W, 1); a = me.attributes.new('part', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.array([PAL[i % 80] for i in w])/255, np.ones(len(w))].astype(np.float32).ravel()); g = G('data'); s.data = g.out(g.n('ShaderNodeEmission', {'Color': g.attr('part'), 'Strength': 1.})); v = s.sc.view_layers[0]; v.use_pass_z = True; v.use_pass_normal = True
    def aim(s, p, t, f, ow):
        z = unit(np.asarray(p)-t); x = np.cross([0, 0, 1.], z); x = unit(x) if np.linalg.norm(x) > .01 else np.array([1., 0, 0]); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, np.cross(z, x), z, p; s.cam.matrix_world = Matrix(m); d = s.cam.data; d.sensor_fit = 'HORIZONTAL'
        if ow: d.type = 'ORTHO'; d.ortho_scale = ow
        else: d.type = 'PERSP'; d.angle = math.radians(f)
        bpy.context.view_layer.update(); return m
    def joints(s): return {k: (np.array(s.r.arm.pose.bones[k].head), np.array(s.r.arm.pose.bones[k].tail)) for k in s.r.B}
    def px(s, p): v = wcv(s.sc, s.cam, Vector(p)); return [round(v.x*s.size, 2), round((1-v.y)*s.size, 2), round(v.z, 4)]
    def take(s, n, kind, p, t, f, ow, clip=None, u=0.):
        s.r.pose(clip, u); s.comb((clip, round(u, 3))); m = s.aim(p, t, f, ow); base = f'{OUT}{s.id}/{n:03d}'; sc = s.sc; sc.render.filepath = base+'_t.exr'; bpy.ops.render.render(write_still=True); J = s.joints(); K = {k: {'head': s.px(a), 'tail': s.px(b), 'head3': [round(float(x), 5) for x in a], 'tail3': [round(float(x), 5) for x in b]} for k, (a, b) in J.items()}; fl = None if ow else s.size/2/math.tan(math.radians(f)/2); return {'file': f'{n:03d}', 'kind': kind, 'pose': clip or 'rest', 'phase': round(u, 3), 'clip': clip, 'fov': f or None, 'ortho': ow or None, 'fl_x': fl, 'fl_y': fl, 'cx': s.size/2, 'cy': s.size/2, 'w': s.size, 'h': s.size, 'transform_matrix': [[round(float(x), 6) for x in row] for row in m], 'joints': K}
    def flat(s, on): # switch to exact data: one ray through the middle of each pixel, no blending
        sc, c, v = s.sc, s.sc.cycles, s.sc.view_layers[0]; i = sc.render.image_settings
        if s.hob: s.hob.hide_render = True
        if on: v.material_override = s.data; c.samples = 1; c.use_denoising = False; c.use_adaptive_sampling = False; c.pixel_filter_type = 'BOX'; c.filter_width = .01; i.media_type = 'MULTI_LAYER_IMAGE'; i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '32'
    def facts(s, n, f): # depth, direction and parts for picture n
        s.r.pose(f['clip'], f['phase'] if f['clip'] else 0.); s.cam.matrix_world = Matrix(np.array(f['transform_matrix'])); d = s.cam.data
        if f['ortho']: d.type = 'ORTHO'; d.ortho_scale = f['ortho']
        else: d.type = 'PERSP'; d.angle = math.radians(f['fov'])
        bpy.context.view_layer.update(); p = f'{OUT}{s.id}/t.exr'; s.sc.render.filepath = p; bpy.ops.render.render(write_still=True); c = {q: v for t in OpenEXR.File(p, separate_channels=True).parts for q, v in t.channels.items()}; g = lambda k: np.asarray(next(v for q, v in c.items() if q.endswith(k)).pixels, np.float32); al = g('Combined.A') > .5; dep = g('Depth.Z' if any(q.endswith('Depth.Z') for q in c) else 'Depth.V'); nw = np.stack([g('Normal.'+k) for k in 'XYZ'], -1); par = np.stack([g('Combined.'+k) for k in 'RGB'], -1); M = np.array(f['transform_matrix'])[:3, :3]; nc = nw@M; nc /= np.maximum(np.linalg.norm(nc, axis=-1, keepdims=True), 1e-6); D_ = f'{OUT}{s.id}/'; far = s.far; Image.fromarray(np.where(al, np.clip(dep/far*65535, 1, 65535), 0).astype(np.uint16)).save(f'{D_}depth/{n:03d}.png', optimize=True); Image.fromarray((np.where(al[..., None], nc*.5+.5, 0)*255+.5).astype(np.uint8)).save(f'{D_}normal/{n:03d}.png'); idx = np.zeros(al.shape, np.uint8); q = (par*255+.5).astype(int); key = q[..., 0]*65536+q[..., 1]*256+q[..., 2]
        for i in range(len(s.r.names)): c_ = PAL[i % 80]; idx[(key == c_[0]*65536+c_[1]*256+c_[2]) & al] = i+1
        im = Image.fromarray(idx, 'P'); im.putpalette([0, 0, 0]+[v for c_ in PAL for v in c_]+[0]*(768-3-240)); im.save(f'{D_}parts/{n:03d}.png', optimize=True); return al, idx
    def bones2d(s, img, f, al=.38, w=2): # the skeleton, drawn over the dimmed photo
        S = s.size*w; a = np.asarray(img, np.float32)/255; bg = np.array([.075, .08, .085]); g = (a[..., :3]@[.3, .59, .11])[..., None]; k = (a[..., :3]*.35+g*.65)*al*1.5; o = k*a[..., 3:]+bg*(1-a[..., 3:]); im = Image.fromarray((np.clip(o, 0, 1)*255).astype(np.uint8)).resize((S, S), 3); d = ImageDraw.Draw(im); J = f['joints']; T_ = sorted(J, key=lambda k: -J[k]['head'][2])
        for k in T_:
            j = J[k]; h, t = np.array(j['head'][:2])*w, np.array(j['tail'][:2])*w; c = PAL[s.r.names.index(k) % 80]; v = t-h; l = np.hypot(*v)
            if l > 2: u = v/l; n = np.array([-u[1], u[0]]); b = min(l*.12, S*.018)+1.5; m = h+u*min(l*.2, S*.03); d.polygon([tuple(h), tuple(m+n*b), tuple(t), tuple(m-n*b)], fill=c, outline=(12, 13, 14)); d.line([tuple(h), tuple(t)], fill=tuple(int(x*.55) for x in c), width=1)
        for k in T_: h = np.array(J[k]['head'][:2])*w; r = S*.0058+1; d.ellipse([*(h-r), *(h+r)], fill=(250, 246, 236), outline=(12, 13, 14), width=2)
        return im.resize((s.size, s.size), 1)
def run(id, size=640, spp=12, tex=1024, glb=True):
    import develop, shutil; t0 = time.time(); shutil.rmtree(OUT+id, ignore_errors=True); s = Shoot(id, size, spp); D_ = OUT+id+'/'; [os.makedirs(D_+k, exist_ok=True) for k in ('photo', 'depth', 'normal', 'parts', 'skeleton')]; V = [(*v, None, 0.) for v in cams(s.c, s.rad)+close(s.r, s.c, s.rad)]; V = [v for v in V if v[0] != 'ortho']+[v for v in V if v[0] == 'ortho']; r = np.random.RandomState(4); C_ = list(s.r.clips); per = math.ceil(24/len(C_)); d = s.rad*1.25/math.sin(math.radians(35)/2)
    for q in C_[:int(os.environ.get("CL", 99))]:
        for i in range(per): az, el = r.uniform(0, 6.28), math.radians(r.uniform(-4, 42)); V.append(('action', s.c+d*np.array([math.cos(el)*math.sin(az), -math.cos(el)*math.cos(az), math.sin(el)]), s.c, 35, 0, q, (i+.5)/per if per > 1 else .5))
    s.far = float(max(np.linalg.norm(np.asarray(v[1])-s.c) for v in V)+s.rad*2.5); F = []; im = []
    for n, v in enumerate(V):
        f = s.take(n, *v); e = f'{D_}{n:03d}_t.exr'; a = (develop.cut(e)*255+.5).astype(np.uint8); os.remove(e); p = Image.fromarray(a, 'RGBA'); p.save(f'{D_}photo/{n:03d}.webp', quality=93, method=3, exact=False); s.bones2d(p, f).save(f'{D_}skeleton/{n:03d}.webp', quality=86, method=3); F.append(f)
        if n % 30 == 0: print(id, n, '/', len(V), round(time.time()-t0), 's', flush=True)
    s.flat(True)
    for n, f in enumerate(F):
        al, idx = s.facts(n, f)
        for i, k in enumerate(s.r.names): h = f['joints'][k]; h['seen_pixels'] = int((idx == i+1).sum())
    if os.path.exists(D_+'t.exr'): os.remove(D_+'t.exr')
    def row(n, f): q = {'file_path': f'photo/{n:03d}.webp', 'depth_file_path': f'depth/{n:03d}.png', 'normal_file_path': f'normal/{n:03d}.png', 'mask_from': 'photo alpha', 'parts_file_path': f'parts/{n:03d}.png', 'skeleton_file_path': f'skeleton/{n:03d}.webp', 'view': f['kind'], 'pose': f['pose']}; q.update({'phase': f['phase']} if f['clip'] else {}); q.update({'ortho_scale': f['ortho']} if f['ortho'] else {k: round(f[k], 4) for k in ('fl_x', 'fl_y', 'cx', 'cy')}); q.update(transform_matrix=f['transform_matrix'], joints=f['joints']); return q
    R_ = [row(n, f) for n, f in enumerate(F)]; json.dump({'character': s.r.J['title'], 'id': id, 'w': size, 'h': size, 'camera_model': 'PINHOLE', 'convention': 'camera-to-world, OpenGL/Blender axes: +x right, +y up, -z forward; world is z-up', 'depth': f'16-bit PNG, distance along the lens axis = value/65535*{s.far:.6f}, 0 = nothing there', 'depth_scale': s.far/65535, 'normal': 'camera space, rgb = n*0.5+0.5', 'parts': 'palette PNG, pixel value = index in part_names, 0 = background', 'part_names': ['background']+s.r.names, 'joint_fields': 'head/tail: pixel x, pixel y, distance; head3/tail3: world position; seen_pixels: how much of that part shows', 'frames': [q for q in R_ if q['pose'] == 'rest' and q['view'] != 'ortho'], 'ortho_frames': [q for q in R_ if q['view'] == 'ortho'], 'action_frames': [q for q in R_ if q['view'] == 'action']}, open(D_+'transforms.json', 'w'), separators=(',', ':'))
    json.dump({'character': s.r.J['title'], 'id': id, 'bones': [{'name': k, 'parent': s.r.B[k]['parent'], 'head': [round(float(x), 5) for x in b3(s.r.B[k]['head'])], 'tail': [round(float(x), 5) for x in b3(s.r.B[k]['tail'])], 'part': i+1, 'color': '#%02x%02x%02x' % PAL[i % 80]} for i, k in enumerate(s.r.names)], 'clips': {k: {'frames': v[1], 'fps': 30} for k, v in s.r.clips.items()}, 'vertices': len(s.r.V), 'triangles': len(s.r.F)}, open(D_+'rig.json', 'w'), indent=1)
    c = 12; g = 160; W = Image.new('RGB', (c*g, math.ceil(len(F)/c)*g), (30, 32, 33))
    for n in range(len(F)): k = 'skeleton' if (n % 12) in (3, 7, 11) else 'photo'; q = Image.open(f'{D_}{k}/{n:03d}.webp').convert('RGBA').resize((g, g), 3); W.paste(q, ((n % c)*g, (n//c)*g), q)
    W.save(D_+'sheet.jpg', quality=90); print(id, 'photos', len(F), round(time.time()-t0), 's', flush=True)
    if glb: G.rest = True; r2 = Rig(id); r2.bake(tex); p = r2.export(); shutil.copy(p, D_+id+'.glb')
    print(id, 'done', round(time.time()-t0), 's', sum(os.path.getsize(os.path.join(a, f)) for a, _, fs in os.walk(D_) for f in fs)//1024, 'KB', flush=True)
if __name__ == '__main__':
    import OpenEXR
    for id in sys.argv[1].split(','):
        try: run(id, int(sys.argv[2]), int(sys.argv[3]), 2048 if id in ('ant', 'android') else 1024)
        except Exception: import traceback; traceback.print_exc()
