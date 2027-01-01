# All characters side by side, in the same light
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); from photos import *; import develop
ids = sys.argv[2].split(','); size = 480; T = []
for id in ids:
    try:
        s = Shoot(id, size, 10); A = sys.argv[3:] or ['35,18']
        for a in A:
            q = a.split(','); az, el = float(q[0]), float(q[1]); cl = q[2] if len(q) > 2 and q[2] in s.r.clips else None; d = s.rad*1.0/math.sin(math.radians(35)/2); e, z = math.radians(el), math.radians(az); s.take(0, 'x', s.c+d*np.array([math.cos(e)*math.sin(z), -math.cos(e)*math.cos(z), math.sin(e)]), s.c, 35, 0, cl, float(q[3]) if len(q) > 3 else 0.); T.append(develop.on(develop.cut(f'{OUT}{id}/000_t.exr'), (.30, .31, .30)))
    except Exception: import traceback; traceback.print_exc()
c = max(1, len(A)) if len(A) > 1 else 4; W = Image.new('RGB', (size*c, size*((len(T)+c-1)//c)))
for i, t in enumerate(T): W.paste(Image.fromarray((t*255).astype(np.uint8)), (size*(i % c), size*(i//c)))
W.save(sys.argv[1], quality=92)
