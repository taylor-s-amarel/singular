# Paints a set of real-looking clouds once, by marching light through a noisy volume, and keeps them as pictures.
import os as _os; ROOT = _os.environ.get('SP_HOME') or _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))) # the folder that holds film, parts, test
import numpy as np, os, sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); from scipy.ndimage import map_coordinates, zoom, gaussian_filter; import OpenEXR
P = np.random.RandomState(9).permutation(256); P = np.concatenate([P]*3); A = np.random.RandomState(4).normal(size=(256, 3)); A /= np.linalg.norm(A, axis=1)[:, None]
def lattice(shape, f, seed): # one octave of gradient noise on a grid, computed separably
    X = [np.arange(n)*f*k+seed*(17.3+i*5.1) for i, (n, k) in enumerate(zip(shape, (1, 1, 1)))]; I = [np.floor(x).astype(int) for x in X]; U = [x-i for x, i in zip(X, I)]; S = [u*u*u*(u*(u*6-15)+10) for u in U]; out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = P[(P[(P[(I[0]+a) & 255][:, None]+I[1][None]+b) & 255][:, :, None]+I[2][None, None]+c) & 255]; g = A[h]; w = (S[0] if a else 1-S[0])[:, None, None]*(S[1] if b else 1-S[1])[None, :, None]*(S[2] if c else 1-S[2])[None, None]; out = out+w*(g[..., 0]*(U[0]-a)[:, None, None]+g[..., 1]*(U[1]-b)[None, :, None]+g[..., 2]*(U[2]-c)[None, None]).astype(np.float32)
    return out*1.5
def cloud(seed, L, shape=(96, 200, 320), round_=False): # z (depth, towards you), y (up), x
    r = np.random.RandomState(seed); Z, Y, X = [np.linspace(-1, 1, n, dtype=np.float32) for n in shape]; d = np.full(shape, -9., np.float32); n = 16
    for i in range(n): t = r.uniform(-1, 1); x, y, z, R = t*.66, -.42+(1-t*t)*r.uniform(.0, .62), r.uniform(-.3, .3), r.uniform(.2, .42)*(1.1-.55*abs(t)); q = 1-np.sqrt(((X[None, None]-x)/R)**2+((Y[None, :, None]-y)/(R*1.12))**2+((Z[:, None, None]-z)/(R*1.6))**2); d = np.maximum(d, q)
    if round_: # a burst of dust or smoke, thickest low in the middle
        d[:] = -9.
        for i in range(14): an = r.uniform(0, 6.28); q_ = r.uniform(0, .42); x, y, z, R = np.cos(an)*q_, np.sin(an)*q_*.9-.04, r.uniform(-.3, .3), r.uniform(.26, .46); d = np.maximum(d, 1-np.sqrt(((X[None, None]-x)/R)**2+((Y[None, :, None]-y)/R)**2+((Z[:, None, None]-z)/(R*1.6))**2))
    f = .017; N = 0; a = 1.
    for o in range(5): k = lattice(shape, f*2.1**o, seed+o); N = N+a*(1-np.abs(k)*2.2 if o < 3 else k); a *= .5
    N = (N-N.mean())/N.std(); e = np.clip((d*1.5+N*(.3 if round_ else .19)-.02)*(1.5 if round_ else 3.2), 0, 1)*(.45 if round_ else 1); flat = np.clip((Y+(1. if round_ else .5))*6, 0, 1)[None, :, None]; dn = e*flat*np.clip((1-np.abs(X))*6, 0, 1)[None, None]; sig = 9.; G = np.stack(np.meshgrid(*[np.arange(n, dtype=np.float32) for n in shape], indexing='ij')); lx, ly, lz = L; step = np.array([lz*shape[0]/2*.55, ly*shape[1]/2, lx*shape[2]/2*.62]); od = 0
    for i in range(1, 11): s = (i/10)**1.6*.7; od = od+map_coordinates(dn, G+(step*s)[:, None, None, None], order=1, mode='constant')*((i/10)**1.6-((i-1)/10)**1.6)*.7
    T = np.exp(-od*sig*1.0)+.38*np.exp(-od*sig*.22); pw = 1-np.exp(-(dn*3+od*2)*1.6); c = -L[2]; g = .55; hg = lambda g: (1-g*g)/(1+g*g-2*g*c)**1.5; ph = .5*hg(.6)+.55*hg(-.15); lit = T*ph*(.55+.45*pw); amb = (.40+.32*(Y+1)/2)[None, :, None]*np.exp(-np.clip(gaussian_filter(dn, 6), 0, 1)*.9); ds = 2/shape[0]*.9; al = 1-np.exp(-dn*sig*ds); tr = np.cumprod(1-al[::-1], 0); tr = np.concatenate([np.ones((1, *shape[1:]), np.float32), tr[:-1]]); w = tr*al[::-1]; sun, sky = (w*lit[::-1]).sum(0), (w*amb[::-1]).sum(0); a = w.sum(0); return np.stack([sun, sky, a], -1)[::-1]
if __name__ == '__main__':
    out = ROOT+'/film/clouds/'; os.makedirs(out, exist_ok=True)
    for s in range(4): im = zoom(cloud(s*5+40, np.array((-.6, .5, -.62)), (72, 200, 200), True), (2, 2, 1), order=1); np.save(f'{out}puff{s}.npy', im.astype(np.float16)); print('puff', s, im.max((0, 1)), flush=True)
    if len(sys.argv) > 1: sys.exit()
    for k, L in (('back', (-.5, .34, -.8)), ('side', (-.72, .5, .48))):
        for s in range(5): im = cloud(s*7+3, np.array(L)/np.linalg.norm(L)); im = zoom(im, (2, 2, 1), order=1); np.save(f'{out}{k}{s}.npy', im.astype(np.float16)); print(k, s, im.shape, im.max((0, 1)), flush=True)
