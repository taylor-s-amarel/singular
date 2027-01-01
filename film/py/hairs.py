# Fur, bristles and fuzz as real strands. Roots are chosen once on the resting body, so they stay put when it moves.
import bpy, numpy as np; from nodes import G
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
SPEC = { # strands per square unit, length, thickness, how flat they lie, how much lighter the tip is
  'ant': dict(dens=90, ln=.12, r=.0055, lay=.75, tip=1.9, tint=(.55, .33, .14)), 'worker': dict(dens=90, ln=.12, r=.0055, lay=.75, tip=1.9, tint=(.5, .3, .14)),
  'mite': dict(dens=60, ln=.15, r=.006, lay=.55, tip=1.6, tint=(.75, .42, .2)), 'spider': dict(dens=520, ln=.19, r=.0085, lay=1., tip=1.8, mix=.8, k=.42),
  'dragonfly': dict(dens=170, ln=.17, r=.006, lay=.5, tip=1.4, tint=(.5, .42, .26), where=lambda p: (p[:, 1] < 1.15) & (np.abs(p[:, 0]) < 1.1) & (p[:, 2] > -.9)), 'beetle': dict(dens=26, ln=.16, r=.008, lay=.7, tip=1.5, tint=(.5, .3, .12), where=lambda p: p[:, 2] < 1.5),
  'moth': dict(dens=950, ln=.42, r=.0085, lay=1.15, tip=1.3, mix=1., only='fur', curl=.12), 'squirrel': dict(dens=330, ln=.46, r=.0135, lay=1.5, tip=1.5, mix=1., only='fur', curl=.06, length=lambda p: np.where(p[:, 2] > 4.3, np.interp(-p[:, 1], [1.2, 2.2, 3.2], [.75, .5, .16]), np.where(p[:, 2] < .55, .25, 1.))*np.where((p[:, 2] > 6.5), 1.5, 1.)),
}
def hair_mat():
    g = G('fur_strand'); c = g.attr('col'); return g.out(g.n('ShaderNodeBsdfHairPrincipled', {'Color': c, 'Roughness': .32, 'Radial Roughness': .4, 'Coat': .1, 'IOR': 1.55, 'Random Roughness': .2}, parametrization='COLOR'))
class Coat:
    def __init__(s, V, F, col, spec, axis=(0, 1, 0), seed=3, pick=None, grow=1.):
        r = np.random.RandomState(seed); T = V[F]; c = T.mean(1); n = np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0]); A = np.linalg.norm(n, axis=1)*.5; ok = np.ones(len(F), bool) if pick is None else pick.copy()
        if spec.get('where'): ok &= spec['where'](c)
        k = r.poisson(np.clip(A*spec['dens']/grow**2, 0, 400)*ok); i = np.repeat(np.arange(len(F)), k); s.i, s.F = i, F; m = len(i); s.m = m
        if not m: return
        u, v = r.rand(2, m); f = u+v > 1; u[f], v[f] = 1-u[f], 1-v[f]; s.b = np.stack([1-u-v, u, v], 1); root = (T[i]*s.b[..., None]).sum(1); nn = unit(n[i]); ax = np.asarray(axis, float); t = ax-(nn@ax)[:, None]*nn; lay = spec['lay']; clump = np.stack([np.sin(root@[3.1, 1.7, 2.3]+j*2.1)*np.cos(root@[1.3, 2.9, 3.7]+j) for j in range(3)], 1)*.35; d = unit(nn+t*lay+np.array([0, 0, -.28])*lay+r.normal(size=(m, 3))*.2+clump*min(lay, 1)); L = r.uniform(.6, 1.25, m)*spec['ln']*grow
        if spec.get('length'): L = L*spec['length'](root)
        s.L = L; s.keep(T, d, i); s.curl = spec.get('curl', 0.)*L[:, None]*unit(r.normal(size=(m, 3))); C = col[F[i]].mean(1) if col is not None else np.full((m, 3), .3); q = spec.get('mix', 0.); C = C*q+np.array(spec.get('tint', (.4, .3, .2)))*(1-q); C = C*spec.get('k', 1.)*r.uniform(.6, 1.35, m)[:, None]; s.C, s.tip = C, spec.get('tip', 1.4); s.r = spec['r']*grow*r.uniform(.7, 1.2, m)
    def keep(s, T, d, i): e1, e2 = unit(T[i, 1]-T[i, 0]), None; n = unit(np.cross(T[i, 1]-T[i, 0], T[i, 2]-T[i, 0])); e2 = np.cross(n, e1); s.d = np.stack([(d*e1).sum(1), (d*e2).sum(1), (d*n).sum(1)], 1)
    def build(s, V, name, mat, steps=5):
        T = V[s.F[s.i]]; root = (T*s.b[..., None]).sum(1); e1 = unit(T[:, 1]-T[:, 0]); n = unit(np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0])); e2 = np.cross(n, e1); d = e1*s.d[:, :1]+e2*s.d[:, 1:2]+n*s.d[:, 2:]; t = np.linspace(0, 1, steps)[None, :, None]; X = root[:, None]+d[:, None]*s.L[:, None, None]*t+np.array([0, 0, -.18])*s.L[:, None, None]*t*t+s.curl[:, None]*np.sin(t*4.)*t; hc = bpy.data.hair_curves.new(name); hc.add_curves([steps]*s.m); hc.position_data.foreach_set('vector', X.astype(np.float32).ravel()); a = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); prof = np.interp(np.linspace(0, 1, steps), [0, .5, 1], [1, .8, .1]); a.data.foreach_set('value', (s.r[:, None]*prof[None]).astype(np.float32).ravel()); c = hc.attributes.new('col', 'FLOAT_COLOR', 'POINT'); g = np.linspace(1, s.tip, steps)[None, :, None]; K = np.clip(s.C[:, None]*g, 0, .96); c.data.foreach_set('color', np.concatenate([K, np.ones((*K.shape[:2], 1))], -1).astype(np.float32).ravel()); hc.materials.append(mat); return bpy.data.objects.new(name, hc)
