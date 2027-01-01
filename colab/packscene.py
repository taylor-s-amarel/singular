# Makes the scene data small: numbers in 16 bits, each frame as the difference to the one before, shapes that scenes share only once.
import os, sys, json, struct, hashlib, glob, numpy as np, lzma, zipfile, io
HERE = os.path.dirname(os.path.abspath(__file__)); SRC, DST = os.path.dirname(HERE)+'/film/anim/', HERE+'/share/'; os.makedirs(DST, exist_ok=True); T = {'float32': np.float32, 'uint32': np.uint32, 'uint16': np.uint16, 'uint8': np.uint8}
def rd(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[8:8+n]); return {k: np.frombuffer(b, T[t], c, 8+n+q) for k, (q, c, t) in h.items()}
def planes(u): b = u.astype('<u2').tobytes(); a = np.frombuffer(b, np.uint8); return a[::2].tobytes()+a[1::2].tobytes()
def q16(a, w, lo, hi): a = a.reshape(-1, w).astype(np.float64); return np.round((a-lo)/np.maximum(hi-lo, 1e-9)*65535).clip(0, 65535).astype(np.uint16)
def scene(id):
    L = json.load(open(SRC+id+'_list.json')); N = L['frames']; F = [json.load(open('%s%s_f%04d.json' % (SRC, id, k))) for k in range(N)]; B = [rd('%s%s_f%04d.bin' % (SRC, id, k)) if os.path.getsize('%s%s_f%04d.bin' % (SRC, id, k)) > 12 else {} for k in range(N)]; rng = {}; out = []; meta = {'id': id, 'frames': N, 'q': []}
    def key(n, t): return f'{n}{t}'
    for R, b in zip(F, B): # how far each thing ever moves
        for n, x in R['o']:
            for t, w in (('p', 3), ('i', 16)):
                if t in x and len(b[x[t]]): a = b[x[t]].reshape(-1, w); k = key(n, t); lo, hi = a.min(0), a.max(0); rng[k] = (np.minimum(rng[k][0], lo), np.maximum(rng[k][1], hi)) if k in rng else (lo, hi)
    prev = {}; blobs = []
    for fi, (R, b) in enumerate(zip(F, B)):
        q = []
        for n, x in R['o']:
            for t, w in (('p', 3), ('i', 16)):
                if t not in x or not len(b[x[t]]): continue
                k = key(n, t); lo, hi = rng[k]; u = q16(b[x[t]], w, lo, hi); d = u if k not in prev or len(prev[k]) != len(u) else u-prev[k]; abs_ = k not in prev or len(prev[k]) != len(u); prev[k] = u; q.append([x[t], k, w, len(u), int(abs_)]); blobs.append(planes(d.T.ravel()))
        used = {c[0] for c in q}
        for k, a in b.items():
            if k not in used: q.append([k, '', str(a.dtype), len(a), 0]); blobs.append(a.tobytes())
        meta['q'].append(q)
    meta['rng'] = {k: [[float(v) for v in lo], [float(v) for v in hi]] for k, (lo, hi) in rng.items()}; return meta, F, b''.join(blobs), L
if __name__ == '__main__':
    ids = sys.argv[1:] or sorted({os.path.basename(p)[:-10] for p in glob.glob(SRC+'*_list.json')}); seen = {}; 
    for id in ids:
        m, F, blob, L = scene(id); z = zipfile.ZipFile(f'{DST}scene-{id}.zip', 'w', zipfile.ZIP_LZMA); z.writestr('meta.json', json.dumps(m)); z.writestr('frames.json', json.dumps(F)); z.writestr('moves.bin', blob); z.writestr('list.json', json.dumps(L)); ref = {}
        for p in sorted(glob.glob(f'{SRC}{id}_g*.bin'))+[f'{SRC}{id}_sky.bin']+sorted(glob.glob(f'{SRC}{id}_t*.png')):
            n = os.path.basename(p); d = open(p, 'rb').read(); h = hashlib.sha1(d).hexdigest()[:16]
            if h in seen and seen[h][0] != id: ref[n] = seen[h]; continue
            seen.setdefault(h, (id, n))
            if n.endswith('_sky.bin'): a = rd(p); x = a['d'].reshape(-1, 4)[:, :3]; w, hh = a['s']; z.writestr(n+'.rgb16', struct.pack('<II', int(w), int(hh))+planes(x.T.ravel())); continue
            z.writestr(n, d)
        z.writestr('shared.json', json.dumps(ref)); z.close(); print(id, m['frames'], 'frames', round(os.path.getsize(f'{DST}scene-{id}.zip')/1e6, 1), 'MB', 'shared', len(ref), flush=True)
