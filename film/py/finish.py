# The darkroom for moving scenes: fog by distance, smoke and glows, steadier noise from frame to frame, bloom, lens, colour. finish.py <shot> [out.mp4|jpg] [first] [last] [step]
import numpy as np, sys, os, json, glob, struct, subprocess
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'; import OpenEXR
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, zoom, map_coordinates, median_filter, uniform_filter
ROOT = os.environ.get('SP_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TR = os.environ.get('OUT', ROOT+'/tr/'); D = ROOT+'/anim/'; EDL = json.load(open(ROOT+'/edl.json')); LOOK = json.load(open(ROOT+'/look.json')) if os.path.exists(ROOT+'/look.json') else {}
F = np.float32; st = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def read(p):
    c = {}
    for t in OpenEXR.File(p, separate_channels=True).parts: c.update({k: v.pixels for k, v in t.channels.items()})
    def g(k): return next((np.asarray(v, F) for q, v in c.items() if q == k or q.endswith('.'+k)), None)
    x = np.stack([g('Combined.'+k) if g('Combined.'+k) is not None else g(k) for k in 'RGB'], -1); z = g('Depth.Z') if g('Depth.Z') is not None else g('Depth.V'); i = next((np.asarray(v, F) for q, v in c.items() if 'IndexOB' in q or 'Object Index' in q), None); return np.nan_to_num(x), z, i
def rays(h, w, cam): # where every pixel looks: depth 1 along the lens
    t = np.tan(np.radians(cam['fov'])/2); Y, X = np.mgrid[0:h, 0:w]; return np.stack([((X+.5)/w*2-1)*t*w/h, (1-(Y+.5)/h*2)*t, -np.ones((h, w))], -1).astype(F)
mat = lambda cam: np.array(cam['m'], F).reshape(4, 4).T
def fog(x, W, eye, z, R, q={}):
    d = W-eye; l = np.linalg.norm(d, axis=-1); n = d/np.maximum(l, 1e-3)[..., None]; f = R['fog']; s = np.clip(n@np.array(R['sun']['d'], F), 0, 1); c = np.array(f['c'], F)*(.72+.5*np.clip(n[..., 1]+.25, 0, 1))[..., None]; k = np.clip(s**2.5*.62+s**16*.5, 0, 1)[..., None]; c = c*(1-k)+np.array(f['s'], F)*k; a = 1-np.exp(-np.power(l*f['d']*q.get('fog', 1), 1.35)*np.exp(-np.maximum(W[..., 1], 0)*f['h'])); a = np.where(z > 1.5e4, q.get('skyfog', 0), np.clip(a, 0, 1)); a = median_filter(a, 5); a = gaussian_filter(a, .8)[..., None]; c = gaussian_filter(c, (1.2, 1.2, 0)); return x*(1-a)+c*a
def bin_(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[8:8+n]); T = {'float32': F, 'uint32': np.uint32, 'uint16': np.uint16, 'uint8': np.uint8}; return {k: np.frombuffer(b, T[t], c, 8+n+q) for k, (q, c, t) in h.items()}
_s = None
def smoke():
    global _s
    if _s is None: a = bin_(D+'smoke.bin'); w, h = a['s']; t = a['d'].reshape(h, w, 4).astype(F)/255; _s = (np.where(t[..., 0] <= .04045, t[..., 0]/12.92, ((t[..., 0]+.055)/1.055)**2.4), t[..., 3])
    return _s
def dot(r): # the soft spot every glow is made of
    return np.interp(r, [0, .16, .42, 1], [1, .5, .13, 0])
def sprites(x, z, R): # smoke and glows, far ones first, fading where they touch things
    z = median_filter(z, 5)
    cam = R['cam']; M = mat(cam); V = np.linalg.inv(M); h, w = z.shape; t = np.tan(np.radians(cam['fov'])/2); L = []
    for q in R['h']: p = V@np.array([q[0], q[1], q[2], 1], F); (L.append((-p[2], p, q)) if p[2] < -.05 else None)
    for d, p, q in sorted(L, key=lambda a: -a[0]):
        k = h/2/(t*d); cx, cy = w/2+p[0]*k, h/2-p[1]*k; rx, ry = q[3]/2*k, q[4]/2*k; e = max(rx, ry)*(1.42 if q[10] else 1.); x0, x1, y0, y1 = int(max(0, cx-e)), int(min(w, cx+e+1)), int(max(0, cy-e)), int(min(h, cy+e+1))
        if x1 <= x0 or y1 <= y0 or e < .3: continue
        Y, X = np.mgrid[y0:y1, x0:x1].astype(F); u, v = X+.5-cx, cy-Y-.5; c, s = np.cos(q[10]), np.sin(q[10]); a, b = (c*u+s*v)/max(rx, 1e-3), (-s*u+c*v)/max(ry, 1e-3); soft = max(.05, q[3]*(.22 if q[9] else .1)); vis = np.clip((z[y0:y1, x0:x1]-d)/soft+.5, 0, 1); vis = gaussian_filter(vis, 1.1*h/480) if vis.size > 60 else vis; col = np.array(q[5:8], F)
        if q[9]: l, al = smoke(); n = l.shape[0]; i, j = (1-(b*.5+.5))*n-.5, (a*.5+.5)*n-.5; A = map_coordinates(al, [i, j], order=1, mode='constant')*q[8]*vis; lum = map_coordinates(l, [i, j], order=1, mode='nearest'); near = np.clip((d-.5)/3, 0, 1); A = (A*near)[..., None]; x[y0:y1, x0:x1] = x[y0:y1, x0:x1]*(1-A)+col*lum[..., None]*A
        else: x[y0:y1, x0:x1] += (dot(np.hypot(a, b))*vis*q[8])[..., None]*col
    return x
class Steady: # remembers the last frame and lays it under the next one where the same thing is still there
    def __init__(s, keep=.62): s.p = None; s.keep = keep
    def __call__(s, x, z, ob, cam, flash=False):
        h, w = z.shape; r = rays(h, w, cam); M = mat(cam); W = (r*np.minimum(z, 9e4)[..., None])@M[:3, :3].T+M[:3, 3]; s.W = W; mv = None
        if s.p is not None:
            px, pz, pcam = s.p; V = np.linalg.inv(mat(pcam)); q = W@V[:3, :3].T+V[:3, 3]; t = np.tan(np.radians(pcam['fov'])/2); d = np.maximum(-q[..., 2], 1e-4); u, v = (q[..., 0]/d/(t*w/h)*.5+.5)*w-.5, (.5-q[..., 1]/d/t*.5)*h-.5; Y, X = np.mgrid[0:h, 0:w]; mv = np.stack([X-u, Y-v], -1); ok = (u > 0) & (u < w-1) & (v > 0) & (v < h-1); z1 = map_coordinates(np.minimum(pz, 9e4), [v, u], order=0, mode='nearest'); ok &= np.abs(z1-np.minimum(d, 9e4)) < .04*d+.02; H = np.stack([map_coordinates(px[..., c], [v, u], order=1, mode='nearest') for c in range(3)], -1); m = uniform_filter(x, (3, 3, 1)); sd = np.sqrt(np.maximum(uniform_filter(x*x, (3, 3, 1))-m*m, 0)); H = np.clip(H, m-1.6*sd-.004, m+1.6*sd+.004); k = np.where(ok, s.keep, 0.)
            if ob is not None: k = np.where(ob > .5, k*.55, k)
            x = x*(1-k[..., None])+H*k[..., None]
        s.p = (x, z, cam); s.mv = mv; return x
def streak(x, z, mv, ob, amount=.5, n=7): # a real shutter stays open for a moment
    if mv is None: return x
    h, w = z.shape; v = mv*amount; l = np.linalg.norm(v, axis=-1); 
    if np.percentile(l, 99) < .7: return x
    k = np.minimum(1, 28*h/480/np.maximum(l, 1e-3))[..., None]; v = v*k; v = np.where((ob > .5)[..., None], 0, v) if ob is not None else v; Y, X = np.mgrid[0:h, 0:w]; o = np.zeros_like(x); W = np.zeros((h, w, 1), F); keep = None if ob is None else (ob > .5)
    for i in range(n):
        f = i/(n-1)-.5; yy, xx = Y+v[..., 1]*f, X+v[..., 0]*f; s = np.stack([map_coordinates(x[..., c], [yy, xx], order=1, mode='nearest') for c in range(3)], -1); g = np.ones((h, w, 1), F) if keep is None else 1-map_coordinates(ob, [yy, xx], order=0, mode='nearest')[..., None].clip(0, 1)*(~keep)[..., None]*.999; o += s*g; W += g
    return o/np.maximum(W, 1e-3)
tone = lambda x: np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0, 1)
def finish(x, z, R, k=None, seed=0):
    k = k or {}; h, w = z.shape; p = R['p']; s = h/540; c = np.minimum(x, 14); b = np.zeros_like(x); l = c.max(-1, keepdims=True); hi = c*st(.85, 2.6, l); lo = hi[:h//2*2, :w//2*2].reshape(h//2, 2, w//2, 2, 3).mean((1, 3)) 
    for r, q in ((1.5, .8), (4, .9), (10, .9), (24, .85), (54, .8)):
        f = 1 if r < 8 else 4; q_ = lo[::f, ::f] if f == 1 else zoom(gaussian_filter(lo, (1.4, 1.4, 0)), (1/f, 1/f, 1), order=1); q_ = gaussian_filter(q_, (r*s/2/f*1., r*s/2/f*1., 0)); b += q*zoom(q_, (h/q_.shape[0], w/q_.shape[1], 1), order=1)[:h, :w]
    M = mat(R['cam']); sd = np.array(R['sun']['d'], F); v = M[:3, :3].T@sd; rk = p['rays']*np.clip(-v[2]*1.6, 0, 1); x = x+b*p['bloom']*.2*k.get('bloom', 1)
    if rk > .01 and v[2] < 0: # light that streams past things
        t = np.tan(np.radians(R['cam']['fov'])/2); su, sv = v[0]/-v[2]/(t*w/h)*.5+.5, .5-v[1]/-v[2]/t*.5; f = 4; lo = np.minimum(c, 3)*st(160, 1200, z)[..., None]; Y, X = np.mgrid[0:h, 0:w]; lo *= st(1.15, .05, np.hypot((X/w-su)*w/h, Y/h-sv))[..., None]; lo = zoom(gaussian_filter(lo, (1.5, 1.5, 0)), (1/f, 1/f, 1), order=1); H, W_ = lo.shape[:2]; Y, X = np.mgrid[0:H, 0:W_].astype(F)
        for L in (.34, .86):
            dx, dy = (su*W_-X)*L/14, (sv*H-Y)*L/14; a = np.zeros_like(lo); wt = 1.
            for i in range(14): a += np.stack([map_coordinates(lo[..., c_], [Y+dy*i, X+dx*i], order=1, mode='constant') for c_ in range(3)], -1)*wt; wt *= .93
            lo = a/9
        x = x+zoom(lo, (h/H, w/W_, 1), order=1)[:h, :w]*rk
    wa = p['wash']; x = x*(1-wa)+np.array(p['washCol'], F)*(x.mean(-1, keepdims=True)+.05)*1.6*wa if wa > 0 else x; x = tone(x*p['exposure']*.8*2**k.get('ev', 0)*np.array(k.get('tint', (1, 1, 1)), F)); x = x**(1/2.2); l = x@np.array([.3, .59, .11], F); x = l[..., None]+(x-l[..., None])*p['sat']*k.get('sat', 1); q = (p['con']*k.get('con', 1)-1)*2; x = x*(1-q)+x*x*(3-2*x)*q; x = x+(np.array([.02, .028, .05], F)*(1-l[..., None])-np.array([0, .006, .022], F)*l[..., None])*.8; Y, X = np.mgrid[0:h, 0:w]; r = np.hypot((X/w-.5)*(1+(w/h-1)*.4), Y/h-.5)*1.22; x = x*(1-p['vig']*st(.3, .98, r))[..., None]
    g = np.random.RandomState(seed % 97).normal(size=(h, w)).astype(F); g = gaussian_filter(g, .55)*1.5; x = x+(g*.011*(1.15-l))[..., None]; fl, fa = np.clip(p['flash'], 0, 1), np.clip(p['fade'], 0, 1); x = x*(1-fl)+np.array(p['flashCol'], F)*fl; x = x*(1-fa)+np.array(p['fadeCol'], F)*fa; return (np.clip(x, 0, 1)*255+.5).astype(np.uint8)
_f = {}
def font(s, wght=600):
    k = (s, wght)
    if k not in _f:
        p = ROOT+'/font.ttf'
        f = ImageFont.truetype(p, s)
        try: f.set_variation_by_axes([wght])
        except Exception: pass
        _f[k] = f
    return _f[k]
def caption(im, t, k, big=False):
    if k <= .004 or not t: return im
    h, w = im.shape[:2]; f = font(round(h*(.100 if big else .060)), 700 if big else 600); S = Image.new('L', (w, h), 0); d = ImageDraw.Draw(S); bb = d.textbbox((0, 0), t, font=f); x, y = (w-bb[2]-bb[0])//2, round(h*(.44 if big else .845)); d.text((x, y), t, font=f, fill=255); a = np.asarray(S, F)/255; sh = np.clip(gaussian_filter(a, h*.012)*1.5+gaussian_filter(a, h*.004)*.5, 0, 1); x = im.astype(F); Y = np.mgrid[0:h, 0:w][0]/h
    if not big: x = x*(1-.45*k*st(.62, 1., Y))[..., None]
    x = x*(1-sh*.6*k)[..., None]; x = x*(1-a*k)[..., None]+np.array([255, 244, 230], F)*(a*k)[..., None]; return (x+.5).astype(np.uint8)
def go(id, out=None, a=0, b=99999, step=1, cap=True):
    e = next((x for x in EDL if x['id'] == id), {}); k = LOOK.get(id, {}); L = [p for p in sorted(glob.glob(TR+id+'/[0-9]*.exr')) if a <= int(os.path.basename(p)[:4]) <= b][::step]; S = Steady(k.get('keep', .62)); ff = None; still = out and out.endswith('.jpg'); T = []
    for n, p in enumerate(L):
        i = int(os.path.basename(p)[:4]); R = json.load(open(p.replace('.exr', '.json'))); x, z, ob = read(p); x = S(x, z, ob, R['cam']) if not still else (S(x, z, None, R['cam']), x)[1]; y = x.copy(); M = mat(R['cam']); y = fog(y, S.W, M[:3, 3], z, R, k); y = sprites(y, z, R); y = streak(y, z, S.mv, ob, k.get('shutter', .5)) if not still else y; im = finish(y, z, R, k, i); u = i/24; im = caption(im, e.get('cap'), float(st(e.get('c0', 0), e.get('c0', 0)+.4, u)*(1-st(e.get('c1', 0)-.4, e.get('c1', 0), u)))) if cap and e.get('cap') else im
        if still: T.append(im); continue
        if ff is None: h, w = im.shape[:2]; ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', '24', '-i', '-', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-r', '24', '-video_track_timescale', '24000', out+'.tmp.mp4'], stdin=subprocess.PIPE)
        ff.stdin.write(im.tobytes())
    if ff: ff.stdin.close(); ff.wait(); os.replace(out+'.tmp.mp4', out)
    if still and T: c = int(os.environ.get('COLS', 2)); h, w = T[0].shape[:2]; r = -(-len(T)//c); B = np.zeros((r*h+(r-1)*6, c*w+(c-1)*6, 3), np.uint8)+10; [B.__setitem__((slice(j//c*(h+6), j//c*(h+6)+h), slice(j%c*(w+6), j%c*(w+6)+w)), q) for j, q in enumerate(T)]; Image.fromarray(B).save(out, quality=92)
    return len(L)
if __name__ == '__main__': a = sys.argv; print(go(a[1], a[2], *[int(x) for x in a[3:6]]), 'frames')
