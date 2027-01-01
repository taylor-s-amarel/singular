# A better queue: renders JOBS scenes at a time on the GPU and finishes up to FIN others at the same time on the processor.
# Picks up whatever is already running or done. python3 queue_all.py [shots] ; same settings as render_all.py, plus FIN
import os, sys, json, subprocess, time, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); E = os.environ; PY = ROOT+'/py/'; DEST = E.get('DEST', ROOT+'/clips'); os.makedirs(DEST, exist_ok=True); TR = E.get('OUT', ROOT+'/tr/'); ids = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] else [x['id'] for x in json.load(open(ROOT+'/edl.json')) if os.path.exists(f"{ROOT}/anim/{x['id']}_list.json")]
def log(*a): t = time.strftime('%H:%M:%S ')+' '.join(map(str, a)); print(t, flush=True); open(DEST+'/log.txt', 'a').write(t+'\n')
alive = lambda s: subprocess.run(['pgrep', '-f', s], capture_output=True).returncode == 0
env = {**E, 'GPU': '1', 'W': E.get('W', '1920'), 'H': E.get('H', '1080'), 'SPP': E.get('SPP', '96'), 'OUT': TR}; jobs, fin = int(E.get('JOBS', 3)), int(E.get('FIN', 8)); want = {i: len(glob.glob(f'{ROOT}/anim/{i}_f*.json')) for i in ids}; have = lambda i: len(glob.glob(f'{TR}/{i}/[0-9]*.exr')); S = {i: 'wait' for i in ids}; t0 = time.time(); tries = {i: 0 for i in ids}
while any(s not in ('done', 'broken') for s in S.values()):
    for i in ids:
        if S[i] in ('wait', 'render'):
            if alive(f'anim.py {i}'): S[i] = 'render'; continue
            if have(i) >= want[i]: S[i] = 'ready'; log('rendered', i, have(i)); continue
            if S[i] == 'render' or sum(s == 'render' for s in S.values()) < jobs:
                tries[i] += 1
                if tries[i] > 4: S[i] = 'broken'; log('broken', i, open(f'{ROOT}/{i}.log').read()[-600:]); continue
                subprocess.Popen([sys.executable, '-W', 'ignore', PY+'anim.py', i], env=env, stdout=open(f'{ROOT}/{i}.log', 'w'), stderr=subprocess.STDOUT); S[i] = 'render'; log('start', i); time.sleep(1)
        if S[i] == 'ready':
            if os.path.exists(f'{DEST}/{i}.mp4') and not alive(f'finish.py {i}'): S[i] = 'done'; continue
            if alive(f'finish.py {i}'): S[i] = 'finish'; continue
            if sum(s == 'finish' for s in S.values()) < fin: subprocess.Popen([sys.executable, PY+'finish.py', i, f'{DEST}/{i}.mp4'], env=env, stdout=open(f'{ROOT}/{i}.fin.log', 'w'), stderr=subprocess.STDOUT); S[i] = 'finish'; log('finishing', i)
        if S[i] == 'finish' and not alive(f'finish.py {i}'): S[i] = 'done'; log('finished', i, open(f'{ROOT}/{i}.fin.log').read()[-300:] if os.path.exists(f'{ROOT}/{i}.fin.log') else '')
    time.sleep(3)
log('all done in', round(time.time()-t0), 's', json.dumps(S))
