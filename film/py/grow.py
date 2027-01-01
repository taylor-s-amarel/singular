# Small living and lying things, built once and scattered by the thousand.
import bpy, numpy as np, mats
R = np.random.RandomState
def mesh(name, V, F, C=None, mat=None, smooth=True):
    V, F = np.asarray(V, np.float32), np.asarray(F, np.int32); m = bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co', V.ravel()); k = F.shape[1]; m.loops.add(F.size); m.loops.foreach_set('vertex_index', F.ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32)); m.update(calc_edges=True)
    if smooth: m.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    if C is not None: a = m.attributes.new('c', 'FLOAT_COLOR', 'POINT'); C = np.asarray(C, np.float32); a.data.foreach_set('color', np.c_[C, np.ones(len(C), np.float32)].ravel() if C.shape[1] == 3 else C.ravel())
    if mat: m.materials.append(mat)
    return m
class B: # collects leaves and stems into one mesh
    def __init__(s): s.V, s.F, s.C, s.n = [], [], [], 0
    def put(s, V, F, C): s.V.append(V); s.F.append(np.asarray(F) + s.n); s.C.append(np.broadcast_to(C, (len(V), 3)) if np.ndim(C) == 1 else C); s.n += len(V)
    def leaf(s, p, d, up, L, w, c0, c1, bend=.5, seg=3, fold=.35):
        d = d/np.linalg.norm(d); side = np.cross(d, up); side /= np.linalg.norm(side)+1e-9; nn = np.cross(side, d); V, C = [], []
        for i in range(seg+1):
            t = i/seg; q = w*np.sin(min(1, .22+t*.95)*np.pi)**.8*(1 if i < seg else 0) + .0005; o = p + d*L*t - up*bend*L*t*t*.6 + nn*0; V += [o - side*q + nn*fold*q, o, o + side*q + nn*fold*q]; k = c0*(1-t) + c1*t; C += [k, k*.82, k]
        F = []; [F.extend([(a, a+1, a+4, a+3), (a+1, a+2, a+5, a+4)]) for a in range(0, seg*3, 3)]; s.put(np.array(V), F, np.array(C))
    def stem(s, pts, r, c, n=5):
        pts = np.asarray(pts); V = []; r = np.broadcast_to(r, len(pts))
        for i, p in enumerate(pts):
            d = pts[min(i+1, len(pts)-1)] - pts[max(i-1, 0)]; d = d/np.linalg.norm(d); a = np.cross(d, [.3, .9, .2]); a /= np.linalg.norm(a); b = np.cross(d, a); V += [p + (a*np.cos(t) + b*np.sin(t))*r[i] for t in np.arange(n)/n*2*np.pi]
        F = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(len(pts)-1) for k in range(n)]; s.put(np.array(V), F, np.asarray(c))
    def mesh(s, name, mat): return mesh(name, np.concatenate(s.V), np.concatenate(s.F), np.concatenate(s.C), mat)
lin = lambda h: np.array(mats.lin(h)); Z = np.array([0., 0., 1.])
def star(seed): # an upright shoot with leaves in a spiral, open at the top
    r, b = R(seed), B(); lean = r.uniform(-.22, .22, 2); pts = [np.array([lean[0]*t*t, lean[1]*t*t, t]) for t in np.linspace(0, 1, 7)]; b.stem(pts, .018, lin('#6a4a22')); n = 46; at = lambda t: np.array([lean[0]*t*t, lean[1]*t*t, t]); hue = r.uniform(0, 1)
    for i in range(n):
        t = .12 + .88*(i/n)**.8; a = i*2.39996 + r.uniform(-.2, .2); el = np.interp(t, [0, .6, 1], [.05, .5, 1.25]) + r.uniform(-.15, .15); d = np.array([np.cos(a)*np.cos(el), np.sin(a)*np.cos(el), np.sin(el)]); L = np.interp(t, [0, .5, 1], [.2, .36, .22])*r.uniform(.8, 1.2); g0, g1 = lin('#4e6a16')*(.5+.6*t), lin('#a9c43a')*(1-.35*hue) if t > .6 else lin('#7d9a28')
        b.leaf(at(t), d, Z, L, L*.15, g0, g1, bend=.35*(1.2-t), seg=3)
    return b
def cushion(seed): # short, dense, soft: needles from one point
    r, b = R(seed), B(); n = 70
    for i in range(n):
        t = i/n; a = i*2.39996; el = np.arcsin(np.clip(.12 + .88*t, 0, 1)) + r.uniform(-.12, .12); d = np.array([np.cos(a)*np.cos(el), np.sin(a)*np.cos(el), np.sin(el)]); L = r.uniform(.42, .72); b.leaf(np.array([0, 0, .25*t]) + d*.03, d, Z, L, .024, lin('#3e5a12')*.7, lin(r.choice(['#9db83a', '#b8c94a', '#86a52c'])), bend=.3, seg=2, fold=.5)
    return b
def feather(seed): # creeping fronds, flat like a fern
    r, b = R(seed), B(); T = np.linspace(0, 1, 15); y = r.uniform(-.3, .3); at = lambda t: np.array([t*1.5, y*t*t, .16 + .5*np.sin(t*2.4)]); b.stem([at(t) for t in T], .016, lin('#6a4a22'))
    for i, t in enumerate(T[1:]):
        for s in (-1, 1):
            L = .62*np.sin(np.pi*min(1, .18 + t*.86))*r.uniform(.8, 1.15); d = np.array([.55, s*1., .12]); d /= np.linalg.norm(d); p0 = at(t); m = max(3, int(L*16))
            for k in range(m):
                q = p0 + d*L*k/m - Z*.1*L*(k/m)**2
                for w in (-1, 1): e = d*1. + np.array([.8*w*d[1], -.8*w*d[0], .25]); b.leaf(q, e, Z, .095, .021, lin('#5c7a1a'), lin('#b5cc4a'), bend=.2, seg=1, fold=.3)
    return b
def spore(seed): # a stalk with a capsule: the detail everybody zooms in for
    r, b = R(seed), B(); l = r.uniform(-.3, .3, 2); T = np.linspace(0, 1, 9); at = lambda t: np.array([l[0]*t**2, l[1]*t**2, t]); b.stem([at(t) for t in T], .009, lin('#a8441c'), 5); e = at(1.); q = np.array([[0, 0, 0], [.02, 0, -.02], [.05, 0, -.05], [.08, 0, -.12]]) + e; b.stem(q, [.012, .036, .045, .012], lin('#b86a24'), 8); return b
def sprout(seed): # a tuft of thin grass
    r, b = R(seed), B()
    for i in range(r.randint(3, 7)): a, e = r.uniform(0, 6.28), r.uniform(1., 1.45); b.leaf(np.array([r.uniform(-.06, .06), r.uniform(-.06, .06), 0]), np.array([np.cos(a)*np.cos(e), np.sin(a)*np.cos(e), np.sin(e)]), Z, r.uniform(.6, 1.1), .016, lin('#4a6a14'), lin(r.choice(['#9ab43a', '#b5a84a', '#7f9f2a'])), bend=r.uniform(.2, .8), seg=7, fold=.5)
    return b
def stone(seed): # grit
    r = R(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); o = bpy.context.object; m = o.data; V = np.empty(len(m.vertices)*3, np.float32); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    for _ in range(9): d = r.normal(size=3); d /= np.linalg.norm(d); h = r.uniform(.62, .95); q = V@d; V = V - np.maximum(q-h, 0)[:, None]*d*.92
    from noise import fbm2; V *= (1 + .09*fbm2(V[:, 0]*1.7+V[:, 2], V[:, 1]*1.7-V[:, 2]+seed))[:, None]; V *= r.uniform(.6, 1.2, 3); m.vertices.foreach_set('co', V.ravel().astype(np.float32)); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); bpy.data.objects.remove(o); return m
def needle(seed): r, b = R(seed), B(); k = r.uniform(-.12, .12); b.stem([np.array([t-.5, k*np.sin(t*3.1), .012 + .03*np.sin(t*3.1)]) for t in np.linspace(0, 1, 9)], [.004, .0075, .008, .008, .008, .008, .0075, .006, .002], lin(r.choice(['#8a5a28', '#6e4420', '#a37a3c'])), 5); return b
def twig(seed):
    r, b = R(seed), B(); p, q = np.zeros(3), [np.zeros(3)]; d = np.array([1., 0, 0])
    for _ in range(8): d += r.normal(size=3)*.12*np.array([.5, 1, .35]); d /= np.linalg.norm(d); p = p + d*.125; q.append(p.copy())
    b.stem(np.array(q)-[.5, 0, 0], np.linspace(.024, .013, 9)*r.uniform(.9, 1.1, 9), lin('#5a4028'), 9); return b
def scrap(seed): # a torn bit of dead leaf
    r = R(seed); n, V, C = 9, [], []; k = r.uniform(.3, .9)
    for i in range(n):
        for j in range(n): x, y = i/(n-1)-.5, j/(n-1)-.5; e = 1 + .25*r.uniform(-1, 1)*(abs(x) > .45 or abs(y) > .45); V.append([x*e, y*e*.7, .16*np.sin(x*4*k+y*2) + .05*r.uniform(-.5, .5)]); C.append(lin('#7a4a22')*r.uniform(.6, 1.2))
    F = [(i*n+j, (i+1)*n+j, (i+1)*n+j+1, i*n+j+1) for i in range(n-1) for j in range(n-1) if r.uniform() > .05 or 1 < i < 6]; b = B(); b.put(np.array(V), F, np.array(C)); return b
