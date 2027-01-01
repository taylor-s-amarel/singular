# Other ways of seeing the same place. A realm is one rule per material laid over what is already there, plus a little weather.
import os as _os; ROOT = _os.environ.get('SP_HOME') or _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))) # the folder that holds film, parts, test
import bpy, os, math, numpy as np
from nodes import G
lin = lambda h: tuple(((int(h[i:i+2], 16)/255)/12.92 if int(h[i:i+2], 16)/255 <= .04045 else ((int(h[i:i+2], 16)/255+.055)/1.055)**2.4) for i in (1, 3, 5))
class R: name = None; cut = None # cut = (centre z-up, radius): inside it another day answers
LOOK = {
    'ice': dict(sun=10., suncol=(.80, .90, 1.), sky=1.05, tint=.72, skycol=(.52, .70, .95), fog=.0013, fogcol=(.66, .82, 1.), motes=5., moss=.75, exposure=-.12, dapple=.3, sat=1.05, warm=0),
    'fire': dict(sun=3.2, suncol=(1., .40, .14), sky=.16, tint=.9, skycol=(.95, .36, .12), fog=.0032, fogcol=(1., .46, .20), motes=1., moss=.30, exposure=-.25, dapple=.2, sat=1.1),
    'water': dict(sun=17., suncol=(.74, 1., .92), sky=.42, tint=.82, skycol=(.07, .30, .33), fog=.0052, fogtop=62, fogcol=(.40, .86, .84), motes=2.6, dapple=.95, exposure=.0, sat=1.05),
    'root': dict(sun=.0, sky=.05, tint=1., skycol=(.10, .06, .20), fog=0, motes=0, moss=.5, dapple=0, exposure=.0, sat=1.1, vig=.5, bloom=.2),
    'signal': dict(sun=.0, sky=.04, tint=1., skycol=(.03, .07, .22), fog=0, motes=0, moss=.35, dapple=0, exposure=.1, sat=1.1, vig=.5, bloom=.22),
    'sand': dict(sun=17., suncol=(1., .84, .60), sky=.8, tint=.6, skycol=(1., .86, .66), fog=.0036, fogcol=(1., .86, .64), motes=4., moss=.10, exposure=-.1, dapple=.12, sat=1.05),
    'old': dict(sun=11., suncol=(1., .86, .58), sky=.50, tint=.25, skycol=(.55, .75, .5), fog=.0021, fogcol=(.86, .95, .74), motes=2.2, moss=1.9, exposure=.1, dapple=.62, eye=.5),
    'then': dict(sun=14., suncol=(1., .82, .62), sky=.72, tint=.25, skycol=(.55, .66, .8), fog=.0026, fogcol=(1., .86, .74), motes=2., moss=0., dapple=.18),
}
def facing(g, p=2.): return g.m('POWER', g.n('ShaderNodeLayerWeight', {0: .5}, 'Facing'), p)
def ghost(g, col, k, p=2.2, base=.0, e=1.): f = g.m('MINIMUM', g.add(g.mul(facing(g, p), k), base), 1.); return g.two(g.n('ShaderNodeBsdfTransparent'), g.n('ShaderNodeEmission', {'Color': (*col, 1), 'Strength': e}), f)
HOT = ((0., (.0, .0, .0)), (.22, (.16, .008, .0)), (.48, (.95, .10, .005)), (.74, (1., .40, .05)), (1., (1., .82, .40)))
def soot(g, n, a=.012, b=.06): return g.bsdf(color=g.mix((a, a*.9, a*.82), (b, b*.94, b*.88), n), rough=.94, spec=.2)
def ice(g, sh, kind, o, inst):
    tag = o.get('tag')
    if kind in ('glow', 'dew', 'wing') or tag in ('eye', 'core') or o.get('_you'): return sh
    W = g.W; n = g.noise(W, .55, 6, .6); f = g.noise(W, 6., 5, .68)
    if kind == 'water':
        p = g.v('ADD', g.scl(W, .15), g.scl(g.noise(W, .3, 4, out='Color'), .9)); e, e2 = g.vor(p, 1., 'DISTANCE_TO_EDGE'), g.vor(p, 3.3, 'DISTANCE_TO_EDGE'); cr = g.m('MAXIMUM', g.step(.020, .0, e), g.mul(g.step(.018, .0, e2), .45)); sn = g.mul(g.step(.50, .68, n), .9); k = g.mix(g.mix(lin('#123c52'), lin('#6fb0c8'), g.noise(W, .2, 5)), lin('#eef7fc'), g.m('MAXIMUM', cr, sn)); return g.bsdf(color=k, rough=g.add(.04, g.mul(sn, .7)), sss=.25, sscale=.8, ssr=(.35, .8, 1.), coat=1., crough=.02, normal=g.bump(g.add(g.mul(cr, -.6), g.mul(g.mul(sn, f), .9)), .5, .12))
    cry = g.vor(W, 9., 'F1'); rime = g.bsdf(color=g.mix((.62, .80, .93), (.95, .98, 1.), f), rough=.38, sss=.35, ssr=(.4, .75, 1.), sscale=.25, coat=.3, crough=.15, normal=g.bump(g.add(cry, g.mul(f, .5)), .8, .06)); snow = g.bsdf(color=(.90, .94, 1.), rough=.75, sss=.6, ssr=(.35, .65, 1.), sscale=.45, normal=g.bump(g.add(g.noise(W, 1.3, 4), g.mul(g.noise(W, 30., 2), .25)), .6, .2))
    if kind in ('moss', 'leaf', 'bark', 'hair'): fr = .72 if kind == 'moss' else .60; a = g.two(sh, rime, g.mul(g.step(.30, .62, f), fr+.2)); return a if tag not in ('clover', 'dead') else g.two(a, snow, g.mul(g.step(.35, .75, g.Nz), .9))
    a = g.two(sh, rime, g.mul(g.step(.42, .66, g.add(g.mul(f, .6), g.mul(n, .45))), .7 if kind != 'chitin' else .85)); return g.two(a, snow, g.step(.30, .58, g.add(g.mul(g.Nz, .72), g.mul(g.sub(n, .5), 1.1)))) if kind != 'chitin' else g.two(a, snow, g.mul(g.step(.55, .9, g.Nz), .8))
def fire(g, sh, kind, o, inst):
    tag = o.get('tag')
    if kind in ('glow', 'dew', 'water', 'wing') or tag in ('eye', 'core') or o.get('_you'): return sh
    W = g.W; n1, n2 = g.noise(W, .22, 6, .62), g.noise(W, 1.7, 7, .68); heat = lambda t, k: g.n('ShaderNodeEmission', {'Color': g.ramp(t, *HOT), 'Strength': k})
    if kind == 'chitin': f = g.m('SUBTRACT', 1., g.n('ShaderNodeLayerWeight', {0: .45}, 'Facing')); t = g.m('POWER', f, 1.15); return g.two(sh, heat(g.add(g.mul(t, .78), g.mul(g.sub(n2, .5), .35)), 1.5), .85)
    if kind == 'leaf' and tag != 'dead' or kind == 'moss':
        b = g.add(g.mul(g.noise(W, 1.1 if kind == 'leaf' else 2.6, 6, .7), .75), g.mul(n1, .32)); hole = g.step(.565, .575, b); rim = g.mul(g.step(.50, .565, b), g.sub(1., hole)); a = g.plus(soot(g, n2), heat(g.add(.30, g.mul(rim, .45)), g.mul(g.mul(rim, g.step(.54, .70, g.noise(W, .13, 3))), 1.5))); return g.two(a, g.n('ShaderNodeBsdfTransparent'), g.mul(hole, 1. if kind == 'leaf' else .6))
    if kind in ('wood', 'bark') or tag == 'dead':
        e = g.vor(g.v('ADD', g.scl(W, (.8, .8, .8)), g.scl(g.noise(W, .7, 4, out='Color'), .8)), 1., 'DISTANCE_TO_EDGE'); em = g.mul(g.step(.13, .0, e), g.step(.42, .60, n1)); return g.plus(soot(g, n2, .010, .05), heat(g.add(.30, g.mul(em, .55)), g.mul(em, 2.8)))
    if kind == 'soil':
        e = g.vor(g.v('ADD', g.scl(W, .42), g.scl(g.noise(W, .5, 5, out='Color'), .9)), 1., 'DISTANCE_TO_EDGE'); em = g.mul(g.step(.075, .0, e), g.step(.40, .62, n1)); em = g.m('MAXIMUM', em, g.mul(g.step(.70, .80, g.noise(W, 6., 5, .7)), g.step(.45, .65, n1))); return g.plus(g.bsdf(color=g.mix((.010, .009, .008), (.17, .155, .14), g.step(.42, .7, n2)), rough=.96, normal=g.bump(g.add(n2, g.mul(em, -.8)), .9, .2)), heat(g.add(.32, g.mul(em, .55)), g.mul(em, 2.6)))
    if kind == 'cap': return g.plus(soot(g, n2), heat(g.add(.25, g.mul(g.step(.55, .7, n2), .4)), g.mul(g.step(.55, .7, n2), 1.1)))
    e = g.vor(g.v('ADD', g.scl(W, .2), g.scl(g.noise(W, .45, 5, out='Color'), .8)), 1., 'DISTANCE_TO_EDGE'); cr = g.mul(g.step(.022, .0, e), g.step(.44, .60, n1)); a = g.two(sh, soot(g, n2, .012, .08), g.mul(g.step(.36, .66, g.add(g.mul(n1, .6), g.mul(n2, .42))), .86)); k = g.mul(cr, 3.2)
    if kind in ('metal', 'board'): k = g.add(k, g.mul(g.step(.60, .78, n1), .35))
    return g.plus(a, heat(g.add(.34, g.mul(cr, .56)), k))
def water(g, sh, kind, o, inst):
    if kind == 'water': return g.n('ShaderNodeBsdfTransparent')
    if kind in ('glow', 'dew', 'wing') or o.get('tag') in ('eye', 'core'): return sh
    W = g.W; p = g.v('ADD', g.scl(W, (.22, .22, .06)), g.scl(g.noise(W, .5, 3, out='Color'), .55)); a, b = g.vor(p, 1., 'DISTANCE_TO_EDGE'), g.vor(p, 1.7, 'DISTANCE_TO_EDGE'); c = g.m('POWER', g.sub(1., g.m('MINIMUM', g.mul(g.m('MINIMUM', a, g.mul(b, .8)), 3.2), 1.)), 5.); return g.plus(sh, g.n('ShaderNodeEmission', {'Color': (.55, 1., .88, 1), 'Strength': g.mul(g.mul(c, g.step(-.1, .8, g.Nz)), .42)}))
def root(g, sh, kind, o, inst):
    tag = o.get('tag')
    if kind == 'glow' or tag == 'eye': return g.n('ShaderNodeEmission', {'Color': (.25, .4, .5, 1), 'Strength': .5})
    if tag == 'core': return sh
    if kind == 'chitin': return g.two(g.n('ShaderNodeBsdfTransparent'), g.n('ShaderNodeEmission', {'Color': (1., .66, .22, 1), 'Strength': 1.5 if not o.get('_you') else 2.1}), g.m('MINIMUM', g.add(g.mul(facing(g, 1.6), 1.), .10), 1.))
    if kind == 'cap': return g.two(g.n('ShaderNodeBsdfTransparent'), g.n('ShaderNodeEmission', {'Color': (1., .80, .42, 1), 'Strength': 2.0}), g.m('MINIMUM', g.add(g.mul(facing(g, 1.4), .9), .16), 1.))
    col, k, b = {'leaf': ((.30, .95, .42), .34, .012), 'wood': ((.45, .95, .40), .55, .015), 'moss': ((.30, .95, .50), .10, .008), 'bark': ((.5, .8, .4), .2, .0), 'soil': ((.17, .11, .30), .22, .02), 'stone': ((.2, .16, .34), .3, .0), 'shell': ((.34, .40, .62), .42, .006), 'water': ((.10, .25, .45), .12, .0), 'dew': ((.6, .8, 1.), .3, .0), 'wing': ((1., .8, .4), .3, .02)}.get(kind, ((.20, .24, .36), .30, .0)); return ghost(g, col, k, 2.4, b)
def signal(g, sh, kind, o, inst):
    tag = o.get('tag')
    if kind == 'glow' or tag in ('eye', 'core'): return sh
    if kind == 'board':
        P = g.O; x = g.xyz(P); uv = g.vec(g.add(g.mul(x[0], 1/46.), .5), g.add(g.mul(x[2], 1/46.), .5), 0.); import mats; f = g.n('ShaderNodeTexImage', {0: uv}, None, image=mats.img(os.environ.get('DUMP', ROOT+'/film/dump/')+'board_flow.png', 'Non-Color'), extension='MIRROR').outputs[0]; q = g.n('ShaderNodeSeparateColor', {0: f}, None).outputs; cu = g.step(.3, .7, q[0]); ph = g.m('FRACT', g.add(g.mul(q[1], .9), g.mul(q[2], 7.))); return g.two(ghost(g, (.05, .30, .60), .35, 2., .01), g.n('ShaderNodeEmission', {'Color': (.06, 1., .84, 1), 'Strength': g.add(.55, g.mul(g.step(.72, 1., ph), 7.))}), g.mul(cu, .9))
    if kind == 'chitin': return ghost(g, (.35, .55, 1.) if not o.get('_you') else (1., .45, .22), .42, 2.2, .008)
    col, k, b = {'shell': ((.12, .48, 1.), .75, .010), 'metal': ((.10, .75, 1.), .6, .012), 'plastic': ((.10, .75, 1.), .6, .012), 'ceramic': ((.10, .75, 1.), .6, .012), 'plain': ((.1, .7, 1.), .5, .01), 'water': ((.05, .1, .3), .1, 0.), 'soil': ((.04, .06, .20), .13, .010)}.get(kind, ((.04, .07, .22), .13, .002)); return ghost(g, col, k, 2.2, b)
def then(g, sh, kind, o, inst): # the day you fell: clean, whole, still smoking
    P = g.W; n1, n2 = g.noise(P, .16, 6, .6), g.noise(P, 1.8, 6, .64)
    if kind == 'shell': s = g.mul(g.step(.56, .74, g.add(g.mul(n1, .7), g.mul(n2, .35))), .55); fine = g.noise(g.O, 9., 4, .6); return g.bsdf(color=g.mix((.86, .855, .83), (.05, .045, .04), s), rough=g.add(.20, g.mul(s, .5)), sss=.10, ssr=(1., .6, .35), sscale=.5, coat=.75, crough=.05, normal=g.bump(fine, .12, .03))
    if kind == 'board': return g.two(sh, g.bsdf(color=g.mix((.015, .16, .10), (.02, .22, .13), n2), rough=.22, coat=.7, crough=.04), .55)
    if kind == 'soil': em = g.mul(g.step(.66, .76, g.noise(P, 5., 5, .7)), g.step(.50, .66, n1)); return g.plus(g.bsdf(color=g.mix(g.mix((.045, .026, .014), (.16, .09, .05), n2), (.012, .010, .009), g.step(.46, .62, n1)), rough=.95, normal=g.bump(g.noise(P, 2.4, 8, .7), 1., .35)), g.n('ShaderNodeEmission', {'Color': (1., .22, .02, 1), 'Strength': g.mul(em, 5.)}))
    return sh
def sand(g, sh, kind, o, inst): # the sea went, the trees went, the wind stayed
    tag = o.get('tag')
    if kind in ('glow', 'wing') or tag in ('eye', 'core') or o.get('_you'): return sh
    W = g.W; n = g.noise(W, .28, 6, .6); f = g.noise(W, 22., 4, .75); tan = g.mix(g.mix(lin('#b8915c'), lin('#e6c996'), g.noise(W, 1.2, 6, .6)), lin('#7a5636'), g.mul(g.step(.66, .78, f), .5)); rip = g.m('SINE', g.add(g.mul(g.xyz(W)[0], 1.7), g.mul(g.noise(W, .18, 4), 15.))); dune = g.bsdf(color=tan, rough=.95, normal=g.bump(g.add(g.mul(rip, .5), g.mul(f, .25)), .6, .16))
    if kind == 'water': e = g.vor(g.v('ADD', g.scl(W, .22), g.scl(g.noise(W, .6, 4, out='Color'), .5)), 1., 'DISTANCE_TO_EDGE'); cr = g.step(.05, .0, e); return g.bsdf(color=g.mix(g.mix(lin('#a8865a'), lin('#c9a878'), n), lin('#3a2818'), cr), rough=.95, normal=g.bump(g.mul(cr, -1.), .9, .25))
    if kind in ('leaf', 'moss', 'bark', 'cap'): dry = g.bsdf(color=g.mix(lin('#8a6a3c'), lin('#c9a868'), g.noise(W, 1.4, 5)), rough=.9); return g.two(sh, dry, .86)
    return g.two(g.two(sh, dune, .28), dune, g.step(.10, .44, g.add(g.mul(g.Nz, .66), g.mul(g.sub(n, .5), 1.3)))) if kind != 'chitin' else g.two(sh, dune, g.mul(g.step(.5, .9, g.Nz), .6))
def old(g, sh, kind, o, inst): # the forest has had a few thousand years more
    tag = o.get('tag')
    if kind not in ('shell', 'board', 'plastic', 'metal', 'ceramic', 'wood') or o.get('_you'): return sh
    W = g.W; n, f = g.noise(W, .20, 7, .64), g.noise(W, 9., 6, .74); gr = g.bsdf(color=g.mix(g.mix(lin('#2c3c10'), lin('#6f8a24'), f), lin('#5a4a24'), g.mul(g.step(.60, .74, n), .6)), rough=.92, sheen=.5, normal=g.bump(g.add(f, g.mul(g.noise(W, 2.4, 5), .9)), 1., .22)); return g.two(sh, gr, g.mul(g.step(.16, .52, g.add(g.mul(g.Nz, .46), g.mul(g.sub(n, .34), 1.5))), .97))
RULE = dict(sand=sand, old=old, ice=ice, fire=fire, water=water, root=root, signal=signal, then=then)
def skin(g, sh, kind, o, c, inst):
    lay = o.get('_layer')
    if str(lay).startswith('ghost'): i = int(lay[5:] or 0); return ghost(g, (1., .50, .10), (1.3, .95, .65, .40)[i], 1.7, (.07, .035, .02, .01)[i], (5.5, 4., 3., 2.2)[i])
    if o.get('tag') == 'whole' and lay != 'then': return then(g, sh, kind, o, inst)
    if R.name and not (R.name == 'then' and lay == 'now'): sh = RULE[R.name](g, sh, kind, o, inst)
    if R.cut and kind != 'glow':
        (cx, cy, cz), r = R.cut; d = g.n('ShaderNodeVectorMath', {0: g.v('SUBTRACT', g.n('ShaderNodeNewGeometry', out='Position'), (cx, cy, cz))}, 'Value', operation='LENGTH'); ins = g.step(r+.02, r-.02, d); rim = g.mul(g.step(.42, .0, g.m('ABSOLUTE', g.sub(d, r))), 1.); T = g.n('ShaderNodeBsdfTransparent'); edge = g.n('ShaderNodeEmission', {'Color': (.55, .95, 1., 1), 'Strength': g.mul(g.m('POWER', rim, 2.), 7.)})
        if kind == 'soil': return g.plus(g.two(sh, then(g, sh, kind, o, inst), g.mul(ins, R.burn)), edge)
        if lay == 'both' or o.get('_you') or kind in ('dew',): return sh
        if lay == 'then': return g.two(T, g.plus(then(g, sh, kind, o, inst), edge), ins)
        return g.two(g.plus(sh, edge), T, ins)
    return sh
R.burn = 1.
def keep(P, layer='now'): # which scattered bits belong on this side of the bubble
    if not R.cut: return None
    c, r = R.cut; d = np.linalg.norm(P-np.array(c), axis=1); return d > r+.1 if layer != 'then' else d < r
def flames(seed, w=320, h=448): # one painted tongue of fire: colour in rgb, how solid in alpha
    from noise import fbm2
    v, u = np.mgrid[0:h, 0:w]; u = u/(w-1)*2-1; v = v/(h-1); D = np.zeros((h, w)); r = np.random.RandomState(seed)
    for i in range(6):
        x0, hh, ww = r.uniform(-.55, .55)*(i > 0), r.uniform(.45, 1.)*(1 if i else 1.), r.uniform(.18, .42); q = np.clip(v/hh, 0, 1.4); wob = fbm2(u*1.6+seed*3.1+i*7, v*2.4-i*5.3, 4)*.62*q**.8+fbm2(u*5+i, v*7+seed*9, 4)*.16*q; e = ww*np.clip(1-q, 0, 1)**.75*np.clip(q*9, .55, 1)**.5; D = np.maximum(D, np.clip(1-np.abs(u-x0+wob)/np.maximum(e, 1e-3), 0, 1)*(q < 1)*(1-q*.35))
    det = fbm2(u*7+seed, v*5-seed*2, 5); D = np.clip(D+det*.22*(D > .0), 0, 1)*np.clip(v*14, 0, 1)*np.clip((1-np.abs(u))*6, 0, 1); T = np.clip(D**.85*(1.15-.55*v), 0, 1); st = [a for a, _ in HOT]; C = np.stack([np.interp(T, st, [c[j] for _, c in HOT]) for j in range(3)], -1); return np.dstack([C*(1.2+3.4*T[..., None]), np.clip(D*2.2, 0, 1)**1.3*.92]).astype(np.float32)
def sprite(s, key, arr): h, w = arr.shape[:2]; i = bpy.data.images.new(key, w, h, alpha=True, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; i.alpha_mode = 'CHANNEL_PACKED'; i.pixels.foreach_set(arr.astype(np.float32).ravel()); i.pack(); return i
def flame(s, p, size, n, k=1.): # stood facing the lens, rooted at p (z-up)
    from mathutils import Matrix; import grow
    im = s.once(f'flame{n}', lambda: sprite(s, f'flame{n}', flames(n+1))); e = np.array([s.eye[0], -s.eye[2], s.eye[1]]); v = e-p; v[2] = 0; v /= np.linalg.norm(v); x = np.cross([0, 0, 1.], v); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x*(1 if (n+int(p[0]*7)) % 2 else -1), [0, 0, 1.], v, p; me = s.once(f'flameq{n}{k:.1f}', lambda: flamequad(im, k)); o = bpy.data.objects.new('flame', me); o.matrix_world = Matrix(m@np.diag([size, size, size, 1.])); s.link(o); o.visible_shadow = False; return o
def flamequad(im, k): import grow; me = grow.mesh('flame', [(-.42, -.04, 0), (.42, -.04, 0), (.42, 1.1, 0), (-.42, 1.1, 0)], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); g = G('flame'); t = g.n('ShaderNodeTexImage', {0: g.n('ShaderNodeTexCoord', out='UV')}, None, image=im, extension='CLIP'); g.out(g.two(g.n('ShaderNodeBsdfTransparent'), g.n('ShaderNodeEmission', {'Color': t.outputs[0], 'Strength': 1.0*k}), t.outputs[1])); me.materials.append(g.mat); return me
def curves(s, name, L, rad, mat, cols=None): # many thin glowing threads at once
    n = [len(q) for q in L]; hc = bpy.data.hair_curves.new(name); hc.add_curves(n); hc.position_data.foreach_set('vector', np.concatenate(L).astype(np.float32).ravel()); a = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.concatenate(rad).astype(np.float32)); c = hc.attributes.new('col', 'FLOAT_COLOR', 'POINT'); C = np.concatenate(cols); c.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype(np.float32).ravel()); hc.materials.append(mat); return s.link(bpy.data.objects.new(name, hc))
def threadmat(k=1.): g = G('thread'); return g.out(g.n('ShaderNodeEmission', {'Color': g.attr('col'), 'Strength': k}))
def wander(r, a, b, n, amp): # an organic path from a to b
    t = np.linspace(0, 1, n)[:, None]; p = a+(b-a)*t; w = np.cumsum(r.normal(size=(n, 3)), 0); w -= w[0]+(w[-1]-w[0])*t; return p+w*amp*np.sin(np.pi*t)**.5
def dress(s):
    L, F, r = s.L, s.F, np.random.RandomState(11); e = np.array([s.eye[0], -s.eye[2], s.eye[1]]); Z = np.array([0, 0, 1.]); top = lambda x, z: s.top(x, z) if L.get('set', 'wreck') == 'wreck' else np.zeros_like(x)
    m = np.array(F['cam']['m']).reshape(4, 4).T; view = lambda n, near, far, sx=1., sy=.62: (lambda d, a: (np.stack([a[0]*d*sx, a[1]*d*sy, -d], -1)@m[:3, :3].T+m[:3, 3])[:, [0, 2, 1]]*[1, -1, 1])(near+(far-near)*r.rand(n)**.8, r.rand(2*n).reshape(2, n)*2-1)
    if R.name == 'ice':
        gl = s.once('icemat', lambda: (lambda g: g.out(g.bsdf(color=(.80, .92, 1.), rough=.07, trans=.75, ior=1.31, sss=.0, coat=.5, normal=g.bump(g.noise(g.W, 3., 4), .4, .05))))(G('icicle')))
        P = view(260, 5, 60); drop = s.once('icedrop', lambda: ico(gl, 2)); s.scatter('hang', drop, P, np.tile([1., 0, 0, 0], (len(P), 1)), np.exp(r.normal(-2.35, .35, len(P)))[:, None]*np.array([[1., 1., 1.7]])*np.clip(np.linalg.norm(P-e, axis=1)/16, .55, 2.2)[:, None])
        big = lambda q: q['k'] in ('shell', 'board', 'metal', 'plastic', 'wood') and q['st']; want = lambda c, n, sh: np.clip((-n[:, 2]-.35)*2.2, 0, 1)*(c[:, 2] > 1.4)*(np.linalg.norm(c-e, axis=1) < 75); q = s.pick(1.0, want, 51, big)
        if len(q): cone = s.once('icicle', lambda: icicle(gl)); n = len(q); h = np.exp(r.normal(-.15, .5, n)); w = .085+.045*h; s.scatter('icicles', cone, q[:, :3]+Z*.08, np.tile([1., 0, 0, 0], (n, 1)), np.c_[w, w, h])
    if R.name == 'fire':
        n = int(L.get('flames', 30)); x, z, q, _ = s.spread(n*9, 95, 61, 1.0); k = (s.height(x, z) > -.4)&(q > 24)&(s.room(x, z) > 3.2); x, z, q = x[k][:n], z[k][:n], q[k][:n]
        for i in range(len(x)): p = np.array([x[i], -z[i], top(x[i:i+1], z[i:i+1])[0]-.1]); flame(s, p, min(r.uniform(3.2, 7.2)*np.clip(q[i]/26, .8, 3.2), 2.2*s.room(x[i:i+1], z[i:i+1])[0]), int(r.randint(0, 6)))
        w = s.pick(.03, lambda c, n_, sh: (n_[:, 2] > .25)*1., 62, lambda q_: q_['k'] == 'wood'); w = w[np.linalg.norm(w[:, :3]-e, axis=1) > 14][:40] if len(w) else w
        for i in range(len(w)): flame(s, w[i, :3]-Z*.2, r.uniform(1.8, 4.6)*np.clip(w[i, 6]/30, .8, 2.), int(r.randint(0, 6)))
        for i in range(0, len(x), 5): s.lamp(np.array([x[i], top(x[i:i+1], z[i:i+1])[0]+2.2, z[i]]), (1., .38, .10), 700*np.clip(q[i]/22, .6, 3.), 1.6)
        P = view(int(L.get('embers', 260)), 7, 70); d = np.linalg.norm(P-e, axis=1); g = s.once('spark', lambda: (lambda g: g.out(g.n('ShaderNodeEmission', {'Color': g.attr('col', 'INSTANCER'), 'Strength': 4.})))(G('spark'))); dot = s.once('dot_h', lambda: ico(g, 1)); a = r.normal(size=(len(P), 4))*[1, .25, .25, .1]; a[:, 0] = np.abs(a[:, 0])+1; a /= np.linalg.norm(a, axis=1)[:, None]; sz = np.exp(r.normal(-3.7, .5, len(P)))*np.clip(d/12, .5, 2.6); s.scatter('embers', dot, P, a, sz[:, None]*np.array([[.8, .8, 2.6]]), np.array([[1., .34, .05]])*r.uniform(.8, 4., len(P))[:, None])
    if R.name == 'then' and L.get('flames'):
        for i, (x_, z_, sz) in enumerate([(19, -3, 9), (25, -14, 13), (31, -22, 15), (-17, 3, 6), (-22, -5, 9), (-30, -14, 12), (12, -16, 12), (-8, -18, 11), (27, 4, 6), (-26, 8, 5)]): p = np.array([x_, -z_, s.top(np.array([x_*1.]), np.array([z_*1.]))[0]-.3]); flame(s, p, sz, i % 6); s.lamp(np.array([x_, p[2]+sz*.5, z_]), (1., .40, .12), 160*sz, 1.5)
    if R.name == 'water':
        P = view(420, 4, 60); d = np.linalg.norm(P-e, axis=1); g = s.once('bub', lambda: (lambda g: g.out(g.two(g.n('ShaderNodeBsdfTransparent'), g.n('ShaderNodeBsdfGlossy', {'Color': (.8, 1., .95, 1), 'Roughness': .02}), g.m('MINIMUM', g.mul(facing(g, 2.6), 1.1), 1.))))(G('bubble'))); s.scatter('bubbles', s.once('bubm', lambda: ico(g, 3)), P, np.tile([1., 0, 0, 0], (len(P), 1)), np.exp(r.normal(-2.6, .6, len(P)))*np.clip(d/14, .6, 2.2))
        for w in F['wearers'][:1]:
            p = np.array([w['p'][0], -w['p'][2], w['p'][1]]); Q = p+np.c_[r.normal(size=(60, 2))*.5*(1+np.linspace(0, 2, 60))[:, None], np.linspace(1., 13., 60)]; s.scatter('breath', s.once('bubm', lambda: ico(g, 3)), Q, np.tile([1., 0, 0, 0], (60, 1)), np.exp(r.normal(-2.3, .5, 60)))
    if R.name == 'root':
        tm = s.once('threadm', lambda: threadmat(1.)); nodes = []; gold, green = np.array([1., .70, .28]), np.array([.45, 1., .55])
        for q in F['objs']:
            if q['t'] == 'mesh' and '_P' in q and (q['k'] == 'cap' or (q.get('o') or {}).get('tag') in ('stem', 'clover')): nodes += [p_ for p_ in q['_P'][0] if np.linalg.norm(p_-e) < 95]
        N = np.array(nodes) if nodes else np.zeros((0, 3)); N = N[r.permutation(len(N))[:150]] if len(N) else N; x, z, q_, _ = s.spread(210, 80, 63, 1.0); E = np.stack([x, -z, s.height(x, z)-r.uniform(.2, 3., len(x))], -1); N[:, 2] = s.height(N[:, 0], -N[:, 1])-.1 if len(N) else 0; A = np.concatenate([N, E]); S_, Rd, Cl, bead = [], [], [], []
        for w in F['wearers'][:14]: A = np.concatenate([A, [[w['p'][0], -w['p'][2], w['p'][1]]]])
        for i in range(len(A)):
            d = np.linalg.norm(A-A[i], axis=1); near = np.argsort(d)[1:5]
            for j in near:
                if d[j] > 26 or j < i and r.rand() < .5: continue
                nn = 26; p = wander(r, A[i], A[j], nn, .10*d[j]**.5); gz = s.height(p[:, 0], -p[:, 1]); p[:, 2] = np.minimum(p[:, 2], gz-.05+.25*np.sin(np.linspace(0, 9, nn)+i)); w0 = r.uniform(.022, .075); S_.append(p); Rd.append(w0*np.clip(np.linalg.norm(p-e, axis=1)/16, .7, 3.)); c = (gold if r.rand() < .72 else green)*r.uniform(.7, 2.6); Cl.append(np.tile(c, (nn, 1)))
                if r.rand() < .55: bead.append(p[r.randint(3, nn-3)])
                for _ in range(5): # fine side threads
                    a = p[r.randint(2, nn-2)]; b = a+np.array([r.normal()*2.6, r.normal()*2.6, r.uniform(-2.2, .15)]); t = wander(r, a, b, 9, .12); S_.append(t); Rd.append(np.linspace(w0*.42, .004, 9)*np.clip(np.linalg.norm(a-e)/16, .7, 3.)); Cl.append(np.tile(c*.55, (9, 1)))
        curves(s, 'mycelium', S_, Rd, tm, Cl); B = np.array(bead); g = s.once('spark', lambda: (lambda g: g.out(g.n('ShaderNodeEmission', {'Color': g.attr('col', 'INSTANCER'), 'Strength': 4.})))(G('spark'))); s.scatter('pulse', s.once('dot_h', lambda: ico(g, 1)), B, np.tile([1., 0, 0, 0], (len(B), 1)), r.uniform(.05, .13, len(B))*np.clip(np.linalg.norm(B-e, axis=1)/16, .7, 3.), np.tile(gold*3., (len(B), 1)))
    if R.name == 'signal': wires(s, r, e)
    if R.cut: bubble(s)
def wires(s, r, e): # the city's network: straight lines, right angles, one direction
    tm = s.once('threadm', lambda: threadmat(1.)); L = s.L; S_, Rd, Cl = [], [], []; teal = np.array([.10, 1., .86]); H = np.array(L['brain'], float) if L.get('brain') else None
    for a, b, k in L.get('lines', []): # hand-laid roads
        a, b = np.array(a, float), np.array(b, float); a, b = a[[0, 2, 1]]*[1, -1, 1], b[[0, 2, 1]]*[1, -1, 1]; t = np.linspace(0, 1, 14)[:, None]; S_.append(a+(b-a)*t); Rd.append(np.full(14, .07*k)); Cl.append(np.tile(teal*3.*k, (14, 1)))
    if H is not None: # what is left of your mind
        c = H[:3][[0, 2, 1]]*[1, -1, 1]; n = 230; v = r.normal(size=(n, 3)); v /= np.linalg.norm(v, axis=1)[:, None]; P = c+v*(r.rand(n)**.4)[:, None]*H[3]*np.array([1., 1.1, .85])
        for i in range(n):
            d = np.linalg.norm(P-P[i], axis=1)
            for j in np.argsort(d)[1:4]:
                a, b = P[i], P[j]; m = np.array([b[0], a[1], a[2]]); m2 = np.array([b[0], b[1], a[2]]); q = np.array([a, m, m2, b]); q = np.concatenate([np.linspace(q[k_], q[k_+1], 6) for k_ in range(3)]); S_.append(q); Rd.append(np.full(18, r.uniform(.03, .075))); Cl.append(np.tile((teal if r.rand() < .85 else np.array([1., .45, .2]))*r.uniform(.4, 2.4), (18, 1)))
        s.sigdots = P
    x, z, q_, _ = s.spread(60, 75, 65, .9)
    for i in range(len(x)): # everything reports upwards
        p = np.array([x[i], -z[i], s.height(x[i:i+1], z[i:i+1])[0]]); S_.append(np.stack([p, p+[0, 0, r.uniform(30, 160)]])); Rd.append(np.array([.03, .012])*np.clip(q_[i]/20, .6, 2.5)); Cl.append(np.array([teal*.9, teal*.05]))
    curves(s, 'wires', S_, Rd, tm, Cl)
def bubble(s): # the skin of a dropped memory
    (c, r) = R.cut; g = G('bubble'); f = facing(g, 3.4); W = g.n('ShaderNodeNewGeometry', out='Position'); n = g.noise(W, .35, 5, .6); col = g.ramp(g.add(g.n('ShaderNodeLayerWeight', {0: .5}, 'Facing'), g.mul(g.sub(n, .5), .35)), (0., (.35, .8, 1.)), (.4, (.5, 1., .8)), (.65, (1., .85, .5)), (.85, (1., .5, .75)), (1., (.6, .85, 1.))); a = g.m('MINIMUM', g.add(g.mul(f, .85), g.mul(g.step(.62, .74, n), .05)), 1.); g.out(g.two(g.n('ShaderNodeBsdfTransparent'), g.plus(g.n('ShaderNodeEmission', {'Color': col, 'Strength': 1.1}), g.n('ShaderNodeBsdfGlossy', {'Color': (.8, .95, 1., 1), 'Roughness': .03})), a)); bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=80, radius=1); o = bpy.context.object; bpy.context.scene.collection.objects.unlink(o); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); o.data.materials.append(g.mat); o.location = c; o.scale = (r, r, r); s.link(o); o.visible_shadow = o.visible_diffuse = False
def ico(mat, sub): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub+1, radius=1); o = bpy.context.object; m = o.data; bpy.data.objects.remove(o); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); m.materials.append(mat); return m
def icicle(mat): # hangs from 0 to -1
    import grow; r = np.random.RandomState(5); n, k = 10, 9; V, F_ = [], []
    for i in range(k): t = i/(k-1); a = np.arange(n)/n*2*np.pi; q = (1-t)**.8*(1+.18*math.sin(t*21))*(1+r.normal(size=n)*.05); V += [(math.cos(x)*y, math.sin(x)*y, -t) for x, y in zip(a, q)]
    for i in range(k-1): F_ += [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for j in range(n)]
    m = grow.mesh('icicle', V, F_, None, mat); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); return m
