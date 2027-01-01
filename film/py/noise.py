# Fast 2D/3D gradient noise on whole arrays.
import numpy as np
P = np.random.RandomState(5).permutation(512).astype(np.int64); P = np.concatenate([P, P])
def h2(i, j): return P[(P[i & 511] + j) & 511]
def noise2(x, y):
    i, j = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); u, v = x - i, y - j; f = lambda t: t*t*t*(t*(t*6-15)+10); a, b = f(u), f(v)
    def g(ii, jj, uu, vv): t = h2(ii, jj)*(2*np.pi/512); return np.cos(t)*uu + np.sin(t)*vv
    n00, n10, n01, n11 = g(i, j, u, v), g(i+1, j, u-1, v), g(i, j+1, u, v-1), g(i+1, j+1, u-1, v-1); return ((n00*(1-a)+n10*a)*(1-b) + (n01*(1-a)+n11*a)*b)*1.45
def fbm2(x, y, o=4, g=.5):
    r, a = 0, 1.
    for k in range(o): r = r + a*noise2(x + k*17.3, y - k*9.1); x, y, a = x*2.03, y*2.03, a*g
    return r
def smooth(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
