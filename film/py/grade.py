# The darkroom: bloom, lens, film curve, grain. Works on the linear render, so looks can change without rendering again.
import numpy as np, sys, os, json
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'; import OpenEXR
from PIL import Image; from scipy.ndimage import gaussian_filter, zoom
def read(p, depth=False):
    c = {}
    for t in OpenEXR.File(p, separate_channels=True).parts: c.update({k: v.pixels for k, v in t.channels.items()})
    g = lambda k: next((np.asarray(v, np.float32) for q, v in c.items() if q == k or q.endswith('.'+k)), None); x = np.stack([g('Combined.'+k) if g('Combined.'+k) is not None else g(k) for k in 'RGB'], -1); return (x, g('Depth.Z')) if depth else x
def air(x, z, L): # distance washes things out, more so towards the sun
    h, w = z.shape; m = np.array(L['cam']['m']).reshape(4, 4).T[:3, :3]; t = np.tan(np.radians(L['cam']['fov'])/2); Y, X = np.mgrid[0:h, 0:w]; d = np.stack([(X/w*2-1)*t*w/h, (1-Y/h*2)*t, -np.ones_like(X, float)], -1); d = d/np.linalg.norm(d, axis=-1, keepdims=True); d = d@m.T; s = np.clip(d@np.array(L['sundir']), 0, 1)[..., None]; c = np.array(L.get('hazecol', [.42, .52, .62]))*(1-s**3)+np.array(L.get('hazesun', [1.5, 1.02, .62]))*s**3+np.array(L.get('suncol', [1, .8, .5]))*s**40*1.6; f = np.where(z > 9e4, L.get('hazesky', 0), 1-np.exp(-np.maximum(z-L.get('hazefrom', 30), 0)*L['haze']))[..., None]; return x*(1-f)+c*L.get('hazek', .55)*f
def agx(x): # the way film rolls off
    M = np.array([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]]); I = np.array([[1.19687900512017, -.0980208811401368, -.0990297440797205], [-.0528968517574562, 1.15190312990417, -.0989611768448433], [-.0529716355144438, -.0980434501171241, 1.15107367264116]]); x = np.maximum(x@M.T, 1e-10); x = np.clip((np.log2(x)+12.47393)/(4.026069+12.47393), 0, 1); x2, x4 = x*x, x**4; x = 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232; return x, I
def grade(src, dst, exposure=0., contrast=1.18, sat=1.18, warm=.0, bloom=.09, vig=.34, grain=.009, ab=.0011, lift=(0, 0, 0), tone=(1, 1, 1), **_):
    x, z = read(src, True); x = np.nan_to_num(x); x = air(x, z, _['look']) if _.get('look', {}).get('haze') and z is not None else x; h, w = x.shape[:2]; s = h/720; x = x*2**exposure*np.array(tone); b = np.zeros_like(x); lo = np.minimum(x, 30)[::2, ::2]
    for r, k in ((2, .34), (6, .26), (18, .22), (50, .18)): b += k*zoom(np.stack([gaussian_filter(lo[..., c], r*s/2) for c in range(3)], -1), (h/lo.shape[0], w/lo.shape[1], 1), order=1)[:h, :w]
    x = x*(1-bloom)+b*bloom; Y, X = np.mgrid[0:h, 0:w]; u, v = (X-w/2)/(w/2), (Y-h/2)/(h/2); r2 = (u*u*1.0+v*v*.75)
    if ab: 
        from scipy.ndimage import map_coordinates
        for c, k in ((0, 1+ab), (2, 1-ab)): x[..., c] = map_coordinates(x[..., c], [(Y-h/2)*k+h/2, (X-w/2)*k+w/2], order=1, mode='nearest')
    x *= (1-vig*np.clip(r2/1.75, 0, 1)**1.35)[..., None]; y, I = agx(x); l = y@np.array([.2126, .7152, .0722]); y = np.clip(y, 0, 1)**contrast*1.0; y = l[..., None]**contrast+(y-l[..., None]**contrast)*sat; y = np.clip(y@I.T, 0, 1)
    y = np.where(y <= .0031308, y*12.92, 1.055*np.maximum(y, 1e-9)**(1/2.4)-.055) if False else y; r = np.random.RandomState(7); g = gaussian_filter(r.normal(size=(h, w)), .6*s)*1.8; y = y+(g*grain*(1.2-y.mean(-1)))[..., None]+np.array(lift); Image.fromarray((np.clip(y, 0, 1)*255+.5).astype(np.uint8)).save(dst, quality=93)
if __name__ == '__main__':
    k = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}; j = sys.argv[1].replace('.exr', '.json'); L = json.load(open(j)) if os.path.exists(j) else {}
    grade(sys.argv[1], sys.argv[2], **{'exposure': .25+(L.get('exposure') or 0), 'contrast': 1.22, 'look': L, **{q: L[q] for q in ('sat', 'vig', 'bloom', 'tone', 'contrast') if q in L}, **k})
