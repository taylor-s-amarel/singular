# Checks a finished photo set against its own camera data, fixes clip timing in the GLB, shrinks the normals, and packs it.
import os as _os; ROOT = _os.environ.get('SP_HOME') or _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))) # the folder that holds film, parts, test
import sys, json, os, struct, shutil, zipfile, numpy as np; from PIL import Image
S = ROOT+'/film/set/'; OUT = ROOT+'/out/'
def retime(p, k): # clips were written at 24 frames a second; they are 30
    b = bytearray(open(p, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); 
    if j.get('extras', {}).get('fps') == 30: return
    base = 20+n+8; done = set(); acc = j['accessors']; bv = j['bufferViews']
    for a in j.get('animations', []):
        for s in a['samplers']:
            i = s['input']
            if i in done: continue
            done.add(i); v = bv[acc[i]['bufferView']]; o = base+v.get('byteOffset', 0)+acc[i].get('byteOffset', 0); t = np.frombuffer(b, np.float32, acc[i]['count'], o).copy()*k; b[o:o+t.nbytes] = t.astype(np.float32).tobytes(); acc[i]['min'] = [float(t.min())]; acc[i]['max'] = [float(t.max())]
    j['extras'] = {'fps': 30}; q = json.dumps(j, separators=(',', ':')).encode(); q += b' '*(-len(q) % 4); rest = bytes(b[20+n:]); open(p, 'wb').write(b'glTF'+struct.pack('<II', 2, 12+8+len(q)+len(rest))+struct.pack('<I', len(q))+b'JSON'+q+rest)
def check(id):
    D = S+id+'/'; j = json.load(open(D+'transforms.json')); w = j['w']; worst = 0; dz = []; seen = 0
    for f in j['frames']+j['action_frames']:
        M = np.linalg.inv(np.array(f['transform_matrix'])); z = np.asarray(Image.open(D+f['depth_file_path'])).astype(float)*j['depth_scale']; P = np.asarray(Image.open(D+f['parts_file_path'])); al = np.asarray(Image.open(D+f['file_path']))[..., 3]
        for k, h in f['joints'].items():
            p = M@np.array([*h['head3'], 1]); u, v = f['fl_x']*p[0]/-p[2]+f['cx'], -f['fl_y']*p[1]/-p[2]+f['cy']; worst = max(worst, abs(u-h['head'][0]), abs(v-h['head'][1])); x, y = int(u), int(v)
            if 0 <= x < w and 0 <= y < w and P[y, x]: dz.append((-p[2])-z[y, x])
        a, b = al > 127, P > 0; seen += (a & b).sum()/max(1, (a | b).sum())
    n = len(j['frames'])+len(j['action_frames']); dz = np.array(dz); print(f'{id}: {n+len(j["ortho_frames"])} pictures, joints land within {worst:.2f} px of the camera maths, masks agree {seen/n*100:.1f}%, joints sit {np.median(dz):.3f} units under the surface (negative would be wrong; {np.mean(dz > -.12)*100:.0f}% ok)'); return j
def pack(ids, name):
    z = zipfile.ZipFile(OUT+name, 'w', zipfile.ZIP_STORED); z.write(ROOT+'/film/README-photos.md', 'README.md')
    for id in ids:
        for a, _, fs in os.walk(S+id):
            for f in sorted(fs): p = os.path.join(a, f); z.write(p, os.path.relpath(p, S), zipfile.ZIP_DEFLATED if f.endswith('.json') else zipfile.ZIP_STORED)
    z.close(); print(name, os.path.getsize(OUT+name)//1024//1024, 'MB')
def slim(id): # normals as lossless webp: a third smaller, same values
    D = S+id+'/'; L = [f for f in os.listdir(D+'normal') if f.endswith('.png')]
    for f in L: q = Image.open(D+'normal/'+f); q.save(D+'normal/'+f[:-3]+'webp', lossless=True, quality=60, method=4, exact=True); assert np.array_equal(np.asarray(q), np.asarray(Image.open(D+'normal/'+f[:-3]+'webp').convert('RGB'))); os.remove(D+'normal/'+f)
    if L: t = open(D+'transforms.json').read().replace('normal/', 'normal/'); j = json.loads(t); [q.update(normal_file_path=q['normal_file_path'].replace('.png', '.webp')) for k in ('frames', 'ortho_frames', 'action_frames') for q in j[k]]; json.dump(j, open(D+'transforms.json', 'w'), separators=(',', ':'))
if __name__ == '__main__':
    ids = sys.argv[1].split(',')
    for id in ids: retime(S+id+f'/{id}.glb', 24/30 if len(sys.argv) < 4 else float(sys.argv[3])); slim(id); check(id)
    if len(sys.argv) > 2: pack(ids, sys.argv[2])
