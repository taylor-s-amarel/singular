#!/usr/bin/env python3
"""The big world, from a list of craters and countries to the files the browser loads.

  python world/build.py                 everything, about ten minutes
  python world/build.py pack maps way   only these steps

  list   reads parts/src/map/world.js (craters, countries, regions)      -> world/world.txt
  land   mountains, rain, rivers, craters, countries: today and before the war -> world/out, world/out0
  pack   heights, water, countries and colours for the 3D view           -> parts/lib/world
  maps   the five painted maps, 4096 wide                                -> parts/maps
  way    the way up, walked over the real land                           -> parts/src/map/path.js

Needs node, numpy and pillow, and a C compiler: gcc or clang, or simply  pip install ziglang
"""
import os, sys, shutil, subprocess, time, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; os.chdir(HERE); EXE = '.exe' if os.name == 'nt' else ''; STEPS = ['list', 'land', 'pack', 'maps', 'way']; want = [a for a in sys.argv[1:] if a in STEPS] or STEPS
def run(*c): print('  $', ' '.join(map(str, c)), flush=True); subprocess.run([str(x) for x in c], check=True)
def compiler():
    for c in (os.environ.get('CC'), 'gcc', 'clang', 'cc'):
        if c and shutil.which(c): return [c]
    try: import ziglang; return [sys.executable, '-m', 'ziglang', 'cc']
    except ImportError: sys.exit('No C compiler found. Install gcc or clang, or run: pip install ziglang')
def compiled(n): # plain, strict arithmetic: the same land from every compiler
    o = HERE/(n+EXE)
    if not o.exists() or o.stat().st_mtime < (HERE/(n+'.c')).stat().st_mtime: run(*compiler(), '-O2', '-ffp-contract=off', n+'.c', '-lm', '-o', o)
    return o
t0 = time.time()
for s in want:
    t = time.time(); print(s, flush=True)
    if s == 'list': run('node', 'gen.mjs')
    if s == 'land':
        g = compiled('gen'); [(HERE/d).mkdir(exist_ok=True) for d in ('out', 'out0')]; a = subprocess.Popen([str(g), 'world.txt', 'out']); b = subprocess.Popen([str(g), 'world.txt', 'out0', 'past']); assert a.wait() == 0 and b.wait() == 0
    if s == 'pack': compiled('paint'); run(sys.executable, 'pack.py')
    if s == 'maps':
        import numpy as np; from PIL import Image
        p = compiled('paint'); (ROOT/'parts/maps').mkdir(exist_ok=True)
        for name, d, w in (('today', 'out', 0), ('fire', 'out', 1), ('ice', 'out', 2), ('water', 'out', 3), ('earth', 'out0', 4)): run(p, d, w, 'out/map.rgb'); Image.fromarray(np.fromfile('out/map.rgb', 'u1').reshape(4096, 4096, 3)).save(ROOT/f'parts/maps/{name}.webp', quality=80, method=6)
        os.remove('out/map.rgb')
    if s == 'way': run(sys.executable, 'way.py')
    print(f'  {time.time()-t:.0f} s', flush=True)
print(f'done in {time.time()-t0:.0f} s')
