# Turns the small scene files back into what the renderer reads. unpack.py <folder with scene-*.zip>
import os, sys, json, struct, glob, shutil, zipfile, numpy as np
ROOT = os.environ.get('SP_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = ROOT+'/anim/'; os.makedirs(D, exist_ok=True)
def bin_(parts): # the renderer's own file: a small table of contents, then the numbers
    head, L, n = {}, [], 0
    for k, a in parts.items(): b = a.tobytes(); head[k] = [n, int(a.size), str(a.dtype)]; pad = (4-len(b) % 4) % 4; L.append(b+b'\0'*pad); n += len(b)+pad
    h = json.dumps(head).encode(); h += b' '*((4-len(h) % 4) % 4); return struct.pack('<II', len(h), 0)+h+b''.join(L)
def unplane(b): n = len(b)//2; a = np.empty(2*n, np.uint8); q = np.frombuffer(b, np.uint8); a[::2], a[1::2] = q[:n], q[n:]; return a.view('<u2')
def scene(p):
    z = zipfile.ZipFile(p); m = json.loads(z.read('meta.json')); id = m['id']; F = json.loads(z.read('frames.json')); blob = z.read('moves.bin'); o = 0; prev = {}
    for k, (R, q) in enumerate(zip(F, m['q'])):
        parts = {}
        for name, key, w, n, abs_ in q:
            if key == '': dt = np.dtype(w); parts[name] = np.frombuffer(blob, dt, n, o); o += n*dt.itemsize; continue
            d = unplane(blob[o:o+n*w*2]).reshape(w, n).T; o += n*w*2; u = d.copy() if abs_ else prev[key]+d; prev[key] = u; lo, hi = np.array(m['rng'][key]); parts[name] = (lo+u/65535*np.maximum(hi-lo, 1e-9)).astype(np.float32).ravel()
        open(f'{D}{id}_f{k:04d}.bin', 'wb').write(bin_(parts)); json.dump(R, open(f'{D}{id}_f{k:04d}.json', 'w'))
    open(f'{D}{id}_list.json', 'wb').write(z.read('list.json'))
    for n in z.namelist():
        if n.endswith('.rgb16'): b = z.read(n); w, h = struct.unpack('<II', b[:8]); x = unplane(b[8:]).reshape(3, -1).T; x = np.concatenate([x, np.full((len(x), 1), 0x3c00, '<u2')], 1).astype(np.uint16); open(D+n[:-6], 'wb').write(bin_({'d': x.ravel(), 's': np.array([w, h], np.uint32)}))
        elif n.startswith(id+'_'): open(D+n, 'wb').write(z.read(n))
    return id, m['frames'], json.loads(z.read('shared.json'))
if __name__ == '__main__':
    L = [scene(p) for p in sorted(glob.glob(sys.argv[1]+'/scene-*.zip'))]
    for id, n, ref in L:
        for name, (_, src) in ref.items(): shutil.copy(D+src, D+name)
        print(id, n, 'frames ready', flush=True)
