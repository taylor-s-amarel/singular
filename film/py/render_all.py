# Renders scenes and finishes them into clips. python3 render_all.py [shots, comma separated] ; from the environment: W H SPP JOBS FRAMES ("first last step") DEST BLENDER
# Every shot is one process: it loads the scene, moves it frame by frame, writes one EXR per frame (and skips those that exist), then finish.py makes the mp4.
import os, sys, json, subprocess, time, glob, shutil
ROOT = os.environ.get('SP_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))); E = os.environ; PY = ROOT+'/py/'; DEST = E.get('DEST', ROOT+'/clips'); os.makedirs(DEST, exist_ok=True); TR = E.get('OUT', ROOT+'/tr/'); ids = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] else [x['id'] for x in json.load(open(ROOT+'/edl.json')) if os.path.exists(f"{ROOT}/anim/{x['id']}_list.json")]
def log(*a): t = time.strftime('%H:%M:%S ')+' '.join(map(str, a)); print(t, flush=True); open(DEST+'/log.txt', 'a').write(t+'\n')
env = {**E, 'GPU': E.get('GPU', '1'), 'W': E.get('W', '1920'), 'H': E.get('H', '1080'), 'SPP': E.get('SPP', '96'), 'OUT': TR}; jobs = int(E.get('JOBS', 3)); fr = E.get('FRAMES', '').split(); b = E.get('BLENDER'); todo, live, t0 = list(ids), {}, time.time()
while todo or live:
    while todo and len(live) < jobs: i = todo.pop(0); f = open(f'{ROOT}/{i}.log', 'w'); live[i] = (subprocess.Popen([b, '-b', '--factory-startup', '--python', PY+'anim.py', '--', i, *fr] if b else [sys.executable, '-W', 'ignore', PY+'anim.py', i, *fr], env=env, stdout=f, stderr=subprocess.STDOUT), time.time()); log('start', i)
    time.sleep(2)
    for i, (p, t) in list(live.items()):
        if p.poll() is None: continue
        n = len(glob.glob(f'{TR}/{i}/[0-9]*.exr')); log('rendered', i, n, 'frames in', round(time.time()-t), 's', '' if p.returncode == 0 else 'FAILED: '+open(f'{ROOT}/{i}.log').read()[-900:]); del live[i]; still = bool(fr); o = f"{DEST}/{i}.{'jpg' if still else 'mp4'}"; r = subprocess.run([sys.executable, PY+'finish.py', i, o], capture_output=True, text=True, env={**env, 'COLS': '2'}); log('finished', o, r.stdout.strip(), r.stderr[-500:])
log('done in', round(time.time()-t0), 's')
