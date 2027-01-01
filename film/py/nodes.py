# Short way to write shader graphs.
import bpy
class G:
    skin = None; now = None; sig = None # another way of seeing: realm.py lays its rule over every finished material
    rest = False # rigged models keep their pattern while they move: read positions from the rest pose
    def __init__(s, name, tree=None):
        if tree is None:
            m = bpy.data.materials.new(name); m.use_nodes = True; tree = m.node_tree; s.mat = m
        s.t = tree; tree.nodes.clear(); s.k = {}
    def n(s, kind, inp=None, out=0, **p):
        x = s.t.nodes.new(kind)
        for a, v in p.items(): setattr(x, a, v)
        for a, v in (inp or {}).items():
            q = x.inputs[a]
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, q)
            elif v is not None:
                try: q.default_value = v
                except Exception:
                    q.default_value = (*v, 1) if hasattr(v, '__len__') and len(v) == 3 else v
        return x if out is None else x.outputs[out]
    # ---- coordinates
    @property
    def O(s): return s.once('O', lambda: s.attr('O', out='Vector') if G.rest else s.n('ShaderNodeTexCoord', out='Object'))
    @property
    def W(s): return s.once('W', lambda: s.attr('R', out='Vector') if G.rest else s.n('ShaderNodeNewGeometry', out='Position'))
    @property
    def Nz(s): return s.once('Nz', lambda: s.xyz(s.n('ShaderNodeNewGeometry', out='Normal'))[2])
    @property
    def Wz(s): return s.once('Wz', lambda: s.xyz(s.W)[2])
    def once(s, k, f):
        if k not in s.k: s.k[k] = f()
        return s.k[k]
    def xyz(s, v): return s.n('ShaderNodeSeparateXYZ', {0: v}, None).outputs
    def vec(s, x, y, z): return s.n('ShaderNodeCombineXYZ', {0: x, 1: y, 2: z})
    # ---- maths
    def m(s, op, a, b=0., c=None, clamp=False): return s.n('ShaderNodeMath', {0: a, 1: b, **({2: c} if c is not None else {})}, operation=op, use_clamp=clamp)
    def add(s, a, b): return s.m('ADD', a, b)
    def sub(s, a, b): return s.m('SUBTRACT', a, b)
    def mul(s, a, b): return s.m('MULTIPLY', a, b)
    def v(s, op, a, b=(0, 0, 0)): return s.n('ShaderNodeVectorMath', {0: a, 1: b}, operation=op)
    def scl(s, a, k): return s.n('ShaderNodeVectorMath', {0: a, 3: k}, operation='SCALE') if not hasattr(k, '__len__') else s.v('MULTIPLY', a, k)
    def step(s, lo, hi, x): return s.n('ShaderNodeMapRange', {0: x, 1: lo, 2: hi, 3: 0., 4: 1.}, interpolation_type='SMOOTHSTEP')
    def rng(s, x, a, b, c, d): return s.n('ShaderNodeMapRange', {0: x, 1: a, 2: b, 3: c, 4: d})
    # ---- patterns
    def noise(s, p, k=1., d=5., r=.55, dist=0., out='Fac'): return s.n('ShaderNodeTexNoise', {'Vector': s.scl(p, k) if hasattr(k, '__len__') else p, 'Scale': 1. if hasattr(k, '__len__') else k, 'Detail': d, 'Roughness': r, 'Distortion': dist}, out)
    def vor(s, p, k=1., feature='F1', out='Distance', rnd=1.): return s.n('ShaderNodeTexVoronoi', {'Vector': s.scl(p, k) if hasattr(k, '__len__') else p, 'Scale': 1. if hasattr(k, '__len__') else k, 'Randomness': rnd}, out, feature=feature)
    def attr(s, name, kind='GEOMETRY', out='Color'): return s.n('ShaderNodeAttribute', out=out, attribute_name=name, attribute_type=kind)
    # ---- colour
    def mix(s, a, b, f, mode='MIX'):
        x = s.n('ShaderNodeMix', None, None, data_type='RGBA', blend_type=mode); i = [q for q in x.inputs if q.enabled]
        for q, v in zip(i, (f, a, b)):
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, q)
            else: q.default_value = v if not hasattr(v, '__len__') else (*v, 1) if len(v) == 3 else v
        return [q for q in x.outputs if q.enabled][0]
    def ramp(s, f, *stops):
        x = s.n('ShaderNodeValToRGB', {0: f}, None); e = x.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1) if len(c) == 3 else c
        return x.outputs[0]
    def hsv(s, c, h=.5, sat=1., v=1.): return s.n('ShaderNodeHueSaturation', {'Color': c, 'Hue': h, 'Saturation': sat, 'Value': v})
    def bump(s, h, k=.3, d=.1, n=None): return s.n('ShaderNodeBump', {'Height': h, 'Strength': k, 'Distance': d, **({'Normal': n} if n else {})})
    # ---- surfaces
    def bsdf(s, **i):
        names = dict(color='Base Color', rough='Roughness', metal='Metallic', ior='IOR', sss='Subsurface Weight', ssr='Subsurface Radius', sscale='Subsurface Scale', spec='Specular IOR Level', coat='Coat Weight', crough='Coat Roughness', cnormal='Coat Normal', trans='Transmission Weight', emit='Emission Color', ek='Emission Strength', normal='Normal', sheen='Sheen Weight', stint='Sheen Tint', srough='Sheen Roughness', alpha='Alpha', aniso='Anisotropic', thin='Thin Film Thickness', thinior='Thin Film IOR')
        return s.n('ShaderNodeBsdfPrincipled', {names[k]: v for k, v in i.items()})
    def two(s, a, b, f): return s.n('ShaderNodeMixShader', {0: f, 1: a, 2: b})
    def plus(s, a, b): return s.n('ShaderNodeAddShader', {0: a, 1: b})
    def out(s, sh, disp=None, vol=None):
        if G.skin and G.now and sh: sh = G.skin(s, sh, *G.now)
        o = s.n('ShaderNodeOutputMaterial', None, None); s.t.links.new(sh, o.inputs[0]) if sh else None
        if disp: s.t.links.new(disp, o.inputs[2])
        if vol: s.t.links.new(vol, o.inputs[1])
        return s.mat
