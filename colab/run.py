# Runs on the GPU machine: scenes out of the game, pictures out of Blender, finished clips into Drive. run.py <what> [shots] ; W, H, SPP, JOBS, OUTDIR from the environment
import os, sys, json, subprocess, time, glob, shutil
H = '/home/claude'; E = os.environ; OUTD = E.get('OUTDIR', '/content/drive/MyDrive/Small Parts/trailer'); os.makedirs(OUTD, exist_ok=True); EDL = json.load(open(H+'/trailer/edl.json')); what = sys.argv[1]; ids = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else [x['id'] for x in EDL]
def log(*a):
    t = time.strftime('%H:%M:%S ')+' '.join(map(str, a)); print(t, flush=True); open(OUTD+'/log.txt', 'a').write(t+'\n')
def up(name, port):
    import socket
    s = socket.socket(); ok = s.connect_ex(('127.0.0.1', port)) == 0; s.close()
    if not ok: subprocess.Popen(['node', name], cwd=H+'/test', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); time.sleep(1.5)
def dump():
    up('srv.mjs', 8123); up('save2.mjs', 8125); t = time.time(); r = subprocess.run(['node', 'dump.mjs', ','.join(ids)], cwd=H+'/test', capture_output=True, text=True); log('scenes', round(time.time()-t), 's', r.stdout.strip().replace('\n', ' | '), r.stderr[-600:])
def render():
    env = {**E, 'GPU': '1', 'W': E.get('W', '1920'), 'H': E.get('H', '1080'), 'SPP': E.get('SPP', '96'), 'OUT': H+'/film/tr/'}; jobs = int(E.get('JOBS', 3)); todo = list(ids); live = {}; t0 = time.time()
    while todo or live:
        while todo and len(live) < jobs: i = todo.pop(0); f = open(f'{H}/film/{i}.log', 'w'); live[i] = (subprocess.Popen(['/opt/blender/blender', '-b', '--factory-startup', '--python', H+'/film/py/anim.py', '--', i, *E.get('FRAMES', '').split()], env=env, stdout=f, stderr=subprocess.STDOUT), time.time()); log('start', i)
        time.sleep(3)
        for i, (p, t) in list(live.items()):
            if p.poll() is None: continue
            n = len(glob.glob(f'{H}/film/tr/{i}/[0-9]*.exr')); log('rendered', i, n, 'frames', round(time.time()-t), 's', '' if p.returncode == 0 else open(f'{H}/film/{i}.log').read()[-700:]); del live[i]; finish(i)
    log('all rendered', round(time.time()-t0), 's')
def finish(i):
    o = f'{H}/film/{i}.mp4'; r = subprocess.run([sys.executable, H+'/film/py/finish.py', i, o], capture_output=True, text=True, env={**E, 'OUT': H+'/film/tr/'}); log('finished', i, r.stdout.strip(), r.stderr[-500:]); (shutil.copy(o, f'{OUTD}/{i}.mp4') if os.path.exists(o) else 0)
def still(): # one frame of each, side by side
    for i in ids: subprocess.run([sys.executable, H+'/film/py/finish.py', i, f'{OUTD}/{i}.jpg'], env={**E, 'OUT': H+'/film/tr/', 'COLS': '2'}); log('still', i)
{'dump': dump, 'render': render, 'finish': lambda: [finish(i) for i in ids], 'still': still, 'all': lambda: (dump(), render())}[what]()
