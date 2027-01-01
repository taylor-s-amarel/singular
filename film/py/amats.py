# The game's surfaces again, this time for a renderer that follows real light: skin lets light in, silk shines, hair streaks, metal mirrors.
import bpy, numpy as np, math
from nodes import G
_c = {}; rnd = lambda n: np.random.RandomState(7).rand(n); SK = .03
lin = lambda h: tuple((int(h[i:i+2], 16)/255/12.92 if int(h[i:i+2], 16)/255 <= .04045 else ((int(h[i:i+2], 16)/255+.055)/1.055)**2.4) for i in (1, 3, 5))
mul = lambda c, k: tuple(x*k for x in c)
def get(d, inst): # inst: '', 'GEOMETRY' (poured into one mesh) or 'INSTANCER'
    k, o = d['k'], d.get('o') or {}; own = k in ('beam', 'glow', 'ring', 'screen', 'pads', 'shell', 'water'); key = d['n'] if own else (k, str(sorted((q, str(v)) for q, v in o.items())), str(d['c']), inst, bool(d.get('vc')), d.get('name') in ('lashes', 'brows'))
    if key not in _c: m = MAKE.get(k, plain)(d, o, inst); m.use_backface_culling = False; _c[key] = m; m.cycles.emission_sampling = 'NONE'
    return _c[key]
class A:
    def __init__(s, name, d, o, inst):
        g = s.g = G(name); s.o = o; s.sc = float(o.get('scale') or 1); s.P = g.attr('O', out='Vector') if o.get('own') or d.get('sk') else g.n('ShaderNodeNewGeometry', out='Position'); s.Q = g.scl(s.P, s.sc); k = g.n('ShaderNodeRGB'); k.node.outputs[0].default_value = (*(d.get('c') or (1, 1, 1)), 1); k.node.name = 'BASE'
        if d.get('vc'): k = g.mix(k, g.attr('c'), 1., 'MULTIPLY')
        if inst: k = g.mix(k, g.attr('col', inst), 1., 'MULTIPLY')
        s.k = k; s.inst = inst; s.b = float(o.get('bump', .5))
    g1 = property(lambda s: s.g.once('g1', lambda: s.g.noise(s.Q, .084, 4, .5))); g2 = property(lambda s: s.g.once('g2', lambda: s.g.noise(s.Q, .372, 4, .5))); g2f = property(lambda s: s.g.once('g2f', lambda: s.g.noise(s.Q, 2.98, 2, .5))); g3 = property(lambda s: s.g.once('g3', lambda: s.g.noise(s.Q, 1.64, 4, .55))); g3f = property(lambda s: s.g.once('g3f', lambda: s.g.noise(s.Q, 13., 2, .5))); cr = property(lambda s: s.g.once('cr', lambda: s.g.m('ABSOLUTE', s.g.sub(s.g.noise(s.Q, .12, 5, .6), .5)))); cr2 = property(lambda s: s.g.once('cr2', lambda: s.g.m('ABSOLUTE', s.g.sub(s.g.noise(s.Q, .5, 5, .6), .5))))
    def shade(s, k, lo, hi, n): return s.g.scl(k, s.g.rng(n, .25, .75, lo, hi)) # darker and lighter by a pattern
    def bump(s, h2=1., h3=1., extra=None, n=None):
        g = s.g; h = g.add(g.mul(g.add(s.g2, g.mul(s.g2f, .25)), h2*.5), g.mul(g.add(s.g3, g.mul(s.g3f, .2)), h3*.12)); h = g.add(h, extra) if extra is not None else h; return g.bump(h, 1., s.b*1.5/s.sc, n)
def plain(d, o, inst):
    if o.get('tag') == 'iris': return iris(d, o)
    if o.get('tag') in ('eye', 'eyelid', 'deadeye', 'deadeyelid'): # hers: a dark iris with rings of light in it
        a = A('eye', d, o, ''); g = a.g; lid = 'lid' in o['tag']; x = g.xyz(a.P); r = g.mul(g.n('ShaderNodeVectorMath', {0: g.vec(x[0], x[1], 0.)}, 'Value', operation='LENGTH'), 1/(2.32 if lid else 2.05)); fr = g.step(0., .05, x[2]); an = g.m('ARCTAN2', x[1], x[0]); ir = g.mul(g.step(1.02, .94, r), fr); sp = g.step(.28, .74, g.noise(g.vec(g.mul(an, 7.), g.mul(r, 1.1), 0.), 2.4, 5, .7)); hx = g.step(.06, .0, g.vor(g.vec(x[0], x[1], 0.), 3.1, 'DISTANCE_TO_EDGE', rnd=0.)); ve = g.mul(g.mul(g.step(.05, 0., g.vor(a.P, .8, 'DISTANCE_TO_EDGE')), g.step(1.1, 2., r)), .3); ab = lambda c, w: g.step(w, 0., g.m('ABSOLUTE', g.sub(r, c))); pup = g.mul(g.step(.41, .36, r), fr)
        k = g.mix(g.scl(g.mix((.80, .80, .78), (.62, .30, .26), ve), g.sub(1., g.mul(g.step(1.35, 2.05, r), .45))), g.mix((.008, .040, .048), (.03, .24, .26), g.mul(sp, g.step(.98, .42, r))), ir); k = g.mix(k, (.003, .003, .003), pup); dark = g.step(0., 1.9, x[1]) if lid else 0.
        if lid: k = g.scl(k, g.rng(dark, 0., 1., 1., .28))
        e = g.add_(g.add_(g.scl((.02, .42, .43), g.mul(g.mul(sp, g.mul(g.step(.36, .60, r), g.step(1., .7, r))), .8)), g.scl((.25, 1., .95), g.mul(ab(.42, .055), .8))), g.add_(g.scl((.10, .55, .55), g.mul(g.mul(hx, g.step(.45, .6, r)), .5)), g.scl((.1, .8, .8), g.mul(ab(.90, .06), .5)))); on = g.n('ShaderNodeValue'); on.node.name = 'ON'; on.node.outputs[0].default_value = 0. if o['tag'].startswith('dead') else 1.; ek = g.mul(g.mul(g.mul(ir, g.sub(1., pup)), on), .9*float(o.get('k') or 1)); ek = g.mul(ek, g.rng(dark, 0., 1., 1., .5)) if lid else ek
        return g.out(g.bsdf(color=k, rough=.2, coat=1., crough=.015, emit=e, ek=ek, sss=.06, sscale=.01))
    if o.get('tag') == 'redeye': # something else looks out of them
        a = A('redeye', d, o, ''); g = a.g; x = g.xyz(a.P); r = g.n('ShaderNodeVectorMath', {0: g.vec(x[0], x[1], 0.)}, 'Value', operation='LENGTH'); e = g.mul(g.add(g.mul(g.step(1.5, 1.1, r), g.step(.55, .9, r)), g.mul(g.step(.5, .2, r), .8)), g.m('GREATER_THAN', x[2], 0.)); return g.out(g.bsdf(color=a.k, rough=.1, coat=1., crough=.02, emit=(9., .5, .2), ek=e))
    a = A('plain', d, o, inst); g = a.g; r, m = float(o.get('rough', .6)), float(o.get('metal', 0))
    if o.get('shade'): # people at their slates, lit by what they work on
        off = g.n('ShaderNodeValue'); off.node.name = 'OFF'; off.node.outputs[0].default_value = -1e4; z = g.mul(g.xyz(g.n('ShaderNodeNewGeometry', out='Position'))[1], -1.); e = g.mix(g.add_(g.scl(a.k, 1.1), (.02, .02, .02)), (.46, .95, .90), 1., 'MULTIPLY'); return g.out(g.bsdf(color=a.k, rough=r, emit=e, ek=g.mul(g.mul(g.attr('s', out='Fac'), 6.), g.m('GREATER_THAN', z, off))))
    if r >= .99 and a.b == 0: # the tops of the clouds: soft, light goes through them
        v = g.noise(a.P, .09, 6, .62); h = g.bump(v, .7, 5.); return g.out(g.two(g.bsdf(color=a.shade(a.k, .8, 1.15, v), rough=1., normal=h), g.n('ShaderNodeBsdfTranslucent', {'Color': a.k}), .45))
    k = a.shade(a.k, .9, 1.06, a.g2) if r > .2 else a.k
    if m > .5: return g.out(g.bsdf(color=a.shade(a.k, .82, 1.08, a.g2), metal=m, rough=g.rng(a.g2f, .2, .8, max(.06, r*.75), r*1.15), normal=a.bump(.5, .7) if a.b > 0 else None) if a.b > 0 else g.bsdf(color=a.k, metal=m, rough=r))
    i = dict(color=k, rough=r, coat=.5 if r < .2 else 0., crough=.03)
    if a.b > 0: i['normal'] = a.bump(.8, .8)
    return g.out(g.bsdf(**i))
def iris(d, o):
    a = A('iris', d, o, ''); g = a.g; x = g.xyz(a.P); r = g.mul(g.n('ShaderNodeVectorMath', {0: g.vec(x[0], x[1], 0.)}, 'Value', operation='LENGTH'), 1/2.30); fr = g.step(0., .05, x[2]); an = g.m('ARCTAN2', x[1], x[0]); ir = g.mul(g.step(1.03, .93, r), fr); fib = g.noise(g.vec(g.mul(an, 6.), g.mul(r, 1.2), 0.), 2.6, 5, .7); sp = g.step(.3, .72, fib); ve = g.mul(g.mul(g.step(.05, 0., g.vor(a.P, .8, 'DISTANCE_TO_EDGE')), g.step(1.1, 2., r)), .3); w = g.scl(g.mix((.74, .71, .67), (.60, .30, .24), ve), g.sub(1., g.mul(g.step(1.35, 2.1, r), .45))); k = g.scl(a.k, g.mul(g.add(.6, g.mul(g.mul(sp, g.step(1., .5, r)), 1.3)), g.sub(1., g.mul(g.step(.78, 1., r), .75)))); c = g.mix(w, k, ir); c = g.mix(c, (.003, .003, .003), g.mul(g.step(.42, .36, r), fr)); c = g.scl(c, g.rng(x[1], 0., 1.9, 1., .28))
    return g.out(g.bsdf(color=c, rough=.25, coat=1., crough=.015, sss=.08, sscale=.01))
def skin(d, o, inst):
    a = A('skin', d, o, inst); g = a.g; k = a.shade(a.k, .93, 1.07, a.g2); k = g.mix(k, g.mix(k, (1.08, .80, .76), 1., 'MULTIPLY'), g.mul(g.step(.5, .68, a.g1), .4)); pore = g.step(.0, .35, g.vor(a.Q, 9.)); h = g.add(g.mul(pore, .02), g.mul(a.g3, .03)); return g.out(g.bsdf(color=k, rough=g.rng(a.g2f, .25, .75, .40, .54), normal=g.bump(h, .5, .35/a.sc), sss=.28, ssr=(1., .36, .20), sscale=SK, coat=.06, crough=.3))
def synth(d, o, inst): # skin made in a factory: nearly the same, smoother, with a faint shell of shine
    a = A('synth', d, o, inst); g = a.g; k = a.shade(a.k, .96, 1.04, a.g2); k = g.mix(k, g.mix(k, (1.05, .90, .87), 1., 'MULTIPLY'), g.mul(g.step(.52, .7, a.g1), .35)); return g.out(g.bsdf(color=k, rough=g.rng(a.g2f, .25, .75, .26, .34), normal=g.bump(a.g3, .25, .06/a.sc), sss=.30, ssr=(1., .45, .30), sscale=SK, coat=.35, crough=.12))
def latex(d, o, inst): a = A('latex', d, o, inst); g = a.g; return g.out(g.bsdf(color=a.shade(a.k, .9, 1.15, a.g1), rough=g.rng(a.g2, .25, .75, .16, .26), normal=a.bump(.14, .03), coat=1., crough=.05, sheen=.15))
def weave(d, o, inst):
    a = A('weave', d, o, inst); g = a.g; v = g.vor(a.P, 9., 'DISTANCE_TO_EDGE', rnd=.0); e = g.step(.06, .0, v); k = g.scl(a.shade(a.k, .85, 1.15, a.g2), g.sub(1., g.mul(e, .5))); return g.out(g.bsdf(color=k, rough=g.add(.38, g.mul(e, .3)), metal=.25, normal=g.bump(g.mul(e, -1.), .35, .02), coat=.15, crough=.2))
def cloth(d, o, inst):
    a = A('cloth', d, o, inst); g = a.g; x = g.xyz(a.P); wv = g.mul(g.m('SINE', g.mul(g.add(x[0], x[2]), 100.)), g.m('SINE', g.mul(x[1], 100.))); k = a.shade(a.k, .80, 1.12, a.g1); dr = float(o.get('dirt') or 0)
    if dr: k = g.mix(k, g.mix(k, (.42, .34, .26), 1., 'MULTIPLY'), g.mul(g.step(.46, .66, g.add(g.mul(a.g2, .8), g.mul(a.g1, .2))), dr))
    return g.out(g.bsdf(color=k, rough=.9, sheen=.18, srough=.4, normal=g.bump(g.add(g.mul(wv, .03), g.mul(a.g2, .25)), .7, .25/a.sc)))
def silk(d, o, inst):
    a = A('silk', d, o, inst); g = a.g; k = a.shade(a.k, .93, 1.05, a.g1); return g.out(g.two(g.bsdf(color=k, rough=g.rng(a.g2, .25, .75, .36, .46), sheen=.25, srough=.25, coat=.12, crough=.3, normal=a.bump(.05, .04)), g.n('ShaderNodeBsdfTranslucent', {'Color': k}), .18))
def lace(d, o, inst): a = A('lace', d, o, inst); g = a.g; v = g.vor(a.P, 5., 'DISTANCE_TO_EDGE', rnd=.3); t = g.step(.10, .14, v); return g.out(g.two(g.bsdf(color=a.k, rough=.7, sheen=.2), g.n('ShaderNodeBsdfTransparent'), g.mul(t, .8)))
def strand(d, o, inst):
    a = A('strand', d, o, inst); g = a.g; S = g.attr('s', out='Fac'); wn = lambda f, q: g.n('ShaderNodeTexWhiteNoise', {'W': g.add(g.m('FLOOR', g.mul(S, f)), q)}, 'Value', noise_dimensions='1D'); s1, s2 = wn(26., 0.), wn(61., 7.); fr = g.sub(g.m('FRACT', g.mul(S, 26.)), .5); gap = g.mul(g.mul(fr, fr), 4.); k = g.scl(a.k, g.mul(g.add(.45, g.mul(s1, .8)), g.sub(1., g.mul(gap, .75)))); T = g.attr('T', out='Vector'); return g.out(g.bsdf(color=k, rough=g.add(.24, g.mul(s2, .2)), spec=.6, aniso=.0, sheen=.12, srough=.3, normal=g.bump(g.sub(g.mul(s1, .5), gap), .7, .035), coat=.2, crough=.25))
def hair(d, o, inst): a = A('hair', d, o, inst); g = a.g; x = g.noise(a.P, (9., .9, 9.), 4, .6); return g.out(g.bsdf(color=g.scl(a.k, g.add(.5, x)), rough=.34, sheen=.15, normal=g.bump(x, .6, .08), coat=.15, crough=.25))
def ceramic(d, o, inst):
    a = A('ceramic', d, o, inst); g = a.g; gr = g.step(.56, .38, a.g2); k = g.mix(a.k, g.mix(a.k, (.55, .46, .38), 1., 'MULTIPLY'), g.mul(gr, .4)); return g.out(g.bsdf(color=a.shade(k, .94, 1.06, a.g1), rough=g.add(.2, g.mul(gr, .22)), coat=.45, crough=.06, normal=a.bump(.15, .1), sss=.06, sscale=SK))
def stone(d, o, inst):
    a = A('stone', d, o, inst); g = a.g; v = g.m('MAXIMUM', g.mul(g.step(.035, .0, a.cr), .8), g.mul(g.step(.03, .0, a.cr2), .35)); k = g.mix(a.shade(a.k, .88, 1.05, a.g1), g.mix(a.k, (.50, .45, .42), 1., 'MULTIPLY'), g.mul(v, .5)); return g.out(g.bsdf(color=k, rough=g.add(g.rng(a.g2f, .25, .75, .22, .36), g.mul(v, .15)), normal=a.bump(.12, .1), coat=.2, crough=.08))
def dirt(d, o, inst):
    a = A('dirt', d, o, inst); g = a.g; pb = g.step(.36, .12, g.vor(a.Q, 1.3)); k = a.shade(a.k, .55, 1.15, a.g1); k = g.mix(k, g.add_(g.scl(k, 1.5), (.04, .03, .02)), g.mul(pb, .5)); wk = float(o.get('wetk') or 0); w = g.mul(g.step(.52, .6, g.noise(a.Q, .1, 3)), wk) if wk else 0.; k = g.scl(k, g.sub(1., g.mul(w, .5))) if wk else k; R = g.n('ShaderNodeMix', {0: w, 2: .92, 3: .06}) if wk else .92; return g.out(g.bsdf(color=k, rough=R, normal=g.bump(g.add(g.mul(g.add(a.g2, g.mul(a.g3, .4)), g.sub(1., g.mul(w, .85)) if wk else 1.), g.mul(pb, .25)), 1., 1.2*a.b/a.sc)))
def hide(d, o, inst):
    a = A('hide', d, o, inst); g = a.g; wv = g.scl(a.Q, (1., 2.6, 1.)); wr = g.step(.09, .0, g.m('ABSOLUTE', g.sub(g.noise(wv, .42, 5, .58, .6), .5))); w2 = g.step(.10, .0, g.vor(a.Q, 4.5, 'DISTANCE_TO_EDGE')); k = a.shade(a.k, .7, 1.12, a.g1); k = g.mix(k, g.mix(k, (.42, .36, .32), 1., 'MULTIPLY'), g.m('MINIMUM', g.add(g.mul(wr, .6), g.mul(w2, .45)), 1.)); dr = float(o.get('dirt') or 0); k = g.mix(k, (.24, .17, .10), g.mul(g.step(.46, .7, a.g1), dr)) if dr else k; return g.out(g.bsdf(color=k, rough=.72, normal=g.bump(g.add(g.mul(wr, -.5), g.add(g.mul(w2, -.16), g.mul(a.g3, .18))), .9, .32*a.b/a.sc), sheen=.12, sss=.05, sscale=.05))
def chitin(d, o, inst):
    a = A('chitin', d, o, inst); g = a.g; f = g.n('ShaderNodeLayerWeight', {0: .35}, 'Facing'); k = a.shade(a.k, .65, 1.15, a.g2); k = g.mix(k, g.mix(k, (1.3, .9, 1.4), 1., 'MULTIPLY'), g.mul(f, .5)); return g.out(g.bsdf(color=k, rough=g.rng(a.g3, .25, .75, .18, .34), coat=.4, crough=.1, sss=.1, ssr=(1., .3, .1), sscale=.05, normal=a.bump(.3, .5)))
def leaf(d, o, inst):
    a = A('leaf', d, o, inst); g = a.g; k = a.shade(a.k, .75, 1.2, a.g2); return g.out(g.two(g.bsdf(color=k, rough=.5, coat=.12, crough=.25), g.n('ShaderNodeBsdfTranslucent', {'Color': g.mix(k, g.mix(k, (.55, .66, .06), .4), .8)}), .42))
def feather(d, o, inst):
    a = A('feather', d, o, inst); g = a.g; x = g.xyz(a.P); bb = g.m('SINE', g.sub(g.mul(x[1], 19.), g.mul(g.m('ABSOLUTE', x[0]), 30.))); k = g.scl(a.k, g.add(.97, g.mul(bb, .05))); return g.out(g.two(g.bsdf(color=k, rough=.55, sheen=.3, srough=.3, normal=g.bump(bb, .3, .03)), g.n('ShaderNodeBsdfTranslucent', {'Color': k}), .30))
def seen(g): lp = g.n('ShaderNodeLightPath', None, None).outputs; return g.m('MAXIMUM', lp['Is Camera Ray'], lp['Is Glossy Ray'])
def glow(d, o, inst):
    g = G('glow%d' % d['n']); k = g.n('ShaderNodeRGB'); k.node.name = 'GLOW'; k.node.outputs[0].default_value = (*d['c'], 1); e = k
    if d.get('vc'): e = g.mix(e, g.attr('c'), 1., 'MULTIPLY')
    if inst: e = g.mix(e, g.attr('col', inst), 1., 'MULTIPLY')
    return g.out(g.n('ShaderNodeEmission', {'Color': e, 'Strength': seen(g)}))
def ring(d, o, inst):
    g = G('ring%d' % d['n']); k = g.n('ShaderNodeRGB'); k.node.name = 'GLOW'; k.node.outputs[0].default_value = (*d['c'], 1); al = g.n('ShaderNodeValue'); al.node.name = 'ALPHA'; al.node.outputs[0].default_value = 0.; return g.out(g.two(g.n('ShaderNodeBsdfTransparent'), g.n('ShaderNodeEmission', {'Color': k, 'Strength': seen(g)}), al))
def screen(d, o, inst):
    g = G('screen%d' % d['n']); im = g.n('ShaderNodeTexImage', {0: g.n('ShaderNodeUVMap', uv_map='UVMap')}); im.node.name = 'PIC'; k = g.n('ShaderNodeRGB'); k.node.name = 'GLOW'; k.node.outputs[0].default_value = (*d['c'], 1); return g.out(g.n('ShaderNodeEmission', {'Color': g.mix(im, k, 1., 'MULTIPLY'), 'Strength': seen(g)}))
def padm(d, o, inst): # slates with changing signs on them
    g = G('pads'); u = g.xyz(g.n('ShaderNodeUVMap', uv_map='UVMap')); w = g.attr('W0', out='Vector'); wx = g.xyz(w); hs = lambda v: g.n('ShaderNodeTexWhiteNoise', {'Vector': v}, 'Value', noise_dimensions='3D'); tm, off = g.n('ShaderNodeValue'), g.n('ShaderNodeValue'); tm.node.name, off.node.name = 'TIME', 'OFF'; s = hs(w); t = g.m('FLOOR', g.add(g.mul(tm, g.add(.5, s)), g.mul(s, 20.))); gx, gy = g.mul(u[0], 4.), g.mul(u[1], 3.); cx, cy = g.m('FLOOR', gx), g.m('FLOOR', gy); f = g.m('MAXIMUM', g.m('ABSOLUTE', g.sub(g.m('FRACT', gx), .5)), g.m('ABSOLUTE', g.sub(g.m('FRACT', gy), .5))); on = g.mul(g.m('GREATER_THAN', hs(g.vec(cx, cy, g.add(g.mul(t, .37), g.mul(s, 9.)))), .45), g.m('GREATER_THAN', u[1], .2)); b = g.step(.44, .40, f); k = g.scl((.10, .62, .58), g.mul(g.add(.35, g.mul(g.mul(on, b), 1.9)), 1.5)); k = g.scl(k, g.add(.02, g.mul(g.m('GREATER_THAN', wx[1], off), .98))); return g.out(g.n('ShaderNodeEmission', {'Color': k, 'Strength': seen(g)}))
def beam(d, o, inst): # light you can see, because the air is dirty
    g = G('beam%d' % d['n']); k = g.n('ShaderNodeRGB'); k.node.name = 'GLOW'; al, tm = g.n('ShaderNodeValue'), g.n('ShaderNodeValue'); al.node.name, tm.node.name = 'ALPHA', 'TIME'; z = g.mul(g.xyz(g.attr('O', out='Vector'))[2], 1/34.); f = g.sub(1., g.n('ShaderNodeLayerWeight', {0: .5}, 'Facing')); l = g.add(.6, g.mul(.4, g.m('GREATER_THAN', g.m('FRACT', g.sub(g.mul(z, 9.), g.mul(tm, 1.6))), .5))); q = g.mul(g.mul(g.mul(g.m('POWER', f, 1.4), g.m('MAXIMUM', g.sub(1., z), 0.)), g.sub(1., g.mul(z, .4))), g.mul(l, .55)); n = g.noise(g.attr('O', out='Vector'), .5, 3); q = g.mul(q, g.add(.55, g.mul(n, .9))); return g.out(g.plus(g.n('ShaderNodeBsdfTransparent', {'Color': (1, 1, 1, 1)}), g.n('ShaderNodeEmission', {'Color': k, 'Strength': g.mul(g.mul(q, al), seen(g))})))
def shell(d, o, inst): # a wall of clear jelly
    g = G('shell%d' % d['n']); k = g.n('ShaderNodeRGB'); k.node.name = 'GLOW'; k.node.outputs[0].default_value = (.52, .90, .82, 1); f = g.n('ShaderNodeLayerWeight', {0: .32}, 'Facing'); f2 = g.m('POWER', f, 2.2); t = g.n('ShaderNodeBsdfTransparent', {'Color': g.mix((1, 1, 1), (.80, .96, .92), f)}); gl = g.n('ShaderNodeBsdfGlossy', {'Color': (1, 1, 1, 1), 'Roughness': .06}); e = g.n('ShaderNodeEmission', {'Color': k, 'Strength': g.add(.12, g.mul(f2, .9))}); return g.out(g.two(g.two(t, e, g.add(.05, g.mul(f2, .55))), gl, g.add(.03, g.mul(f2, .35))))
def water(d, o, inst):
    g = G('water'); P = g.n('ShaderNodeNewGeometry', out='Position'); tm = g.n('ShaderNodeValue'); tm.node.name = 'TIME'; n1 = g.noise(g.v('ADD', P, g.vec(g.mul(tm, .25), g.mul(tm, .18), 0.)), .9, 4, .55); n2 = g.noise(g.v('ADD', P, g.vec(g.mul(tm, -.3), g.mul(tm, .12), 0.)), 3.2, 3, .55); N = g.bump(g.add(g.mul(n1, .8), g.mul(n2, .25)), .5, .35); f = g.n('ShaderNodeFresnel', {'IOR': 1.34, 'Normal': N}); bf = g.n('ShaderNodeNewGeometry', out='Backfacing'); top = g.two(g.two(g.n('ShaderNodeBsdfTransparent', {'Color': (.50, .82, .80, 1)}), g.bsdf(color=(.02, .16, .17), rough=.3), .35), g.n('ShaderNodeBsdfGlossy', {'Color': (1, 1, 1, 1), 'Roughness': .04, 'Normal': N}), g.m('MINIMUM', g.mul(f, 1.2), 1.))
    inc = g.n('ShaderNodeNewGeometry', out='Incoming'); up = g.mul(g.xyz(inc)[2], -1.); win = g.step(.45, .85, up); ca = g.step(.62, .80, g.sub(1., g.mul(g.m('ABSOLUTE', g.sub(n1, n2)), 3.))); col = g.mix((.03, .22, .24), (.85, .95, .85), g.mul(win, .6)); far = g.step(6., 46., g.n('ShaderNodeCameraData', out='View Distance')); e = g.n('ShaderNodeEmission', {'Color': g.mix(g.add_(col, g.scl((.55, 1., .9), g.mul(ca, g.add(.12, g.mul(win, .9))))), (.02, .17, .19), far), 'Strength': 1.}); return g.out(g.two(top, e, bf))
G.add_ = lambda s, a, b: s.mix(a, b, 1., 'ADD')
MAKE = dict(plain=plain, skin=skin, synth=synth, latex=latex, weave=weave, cloth=cloth, silk=silk, lace=lace, strand=strand, hair=hair, ceramic=ceramic, stone=stone, dirt=dirt, soil=dirt, hide=hide, chitin=chitin, leaf=leaf, feather=feather, glow=glow, ring=ring, screen=screen, pads=padm, shell=shell, water=water, beam=beam)
def recolor(m, c):
    n = m.node_tree.nodes.get('GLOW')
    if n: n.outputs[0].default_value = (*c[:3], 1)
    a = m.node_tree.nodes.get('ALPHA')
    if a: a.outputs[0].default_value = c[3] if len(c) > 3 else 1.
def retex(m, p): n = m.node_tree.nodes.get('PIC'); im = bpy.data.images.load(p); im.colorspace_settings.name = 'sRGB'; old = n.image; n.image = im; (bpy.data.images.remove(old) if old else 0)
def setv(m, k, v): n = m.node_tree.nodes.get(k); n.outputs[0].default_value = v if n else 0
def pads(m, t, off):
    setv(m, 'TIME', t)
    for q in _c.values(): (setv(q, 'OFF', off) if q.node_tree.nodes.get('OFF') else 0)
