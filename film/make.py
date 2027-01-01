#!/usr/bin/env python3
"""The film: from the game's own scenes to finished clips.

  python film/make.py try                    three small frames of her, about five minutes on a laptop: film/clips/04-eyes.jpg
  python film/make.py all [shots]            everything for these shots (default: all ten)
  python film/make.py scenes [shots]         only: take the shots out of the game, frame by frame   -> film/anim
  python film/make.py render [shots]         only: Blender, one EXR a frame, and the clip           -> film/tr, film/clips
  python film/make.py finish [shots]         only: fog, glow, colour and captions again             -> film/clips

  shots: 01-hall,02-works,03-rise,04-eyes,05-flight,06-shot,08-hill,09-face,10-army,11-sea (film/edl.json)
  options: --size 1920x1080  --spp 96  --gpu  --jobs 3  --frames "first last step"

Needs Python 3.13 with film/requirements.txt (Blender comes as a module), node with playwright, and ffmpeg.
Size and samples by default: 640x360 and 8 on a processor, 1920x1080 and 96 with --gpu. Everything can be stopped and started again.
"""
import os, sys, json, subprocess, time, socket, shutil, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; A = sys.argv[1:]
if not A or A[0] in ('-h', '--help'): print(__doc__); sys.exit()
def opt(n, d=None): return A[A.index('--'+n)+1] if '--'+n in A else d
what, rest = A[0], [a for i, a in enumerate(A[1:], 1) if not a.startswith('--') and A[i-1] not in ('--size', '--spp', '--jobs', '--frames')]; gpu = '--gpu' in A; edl = json.load(open(HERE/'edl.json')); ids = rest[0].split(',') if rest else [x['id'] for x in edl if x.get('s')]
size = opt('size', '1920x1080' if gpu else '640x360'); spp = opt('spp', '96' if gpu else '8'); jobs = opt('jobs', '3' if gpu else '1'); frames = opt('frames', '')
if what == 'try': ids = rest[0].split(',') if rest else ['04-eyes']; frames = frames or '0 117 50'
if not shutil.which('ffmpeg'):
    try: import imageio_ffmpeg; d = HERE/'bin'; d.mkdir(exist_ok=True); f = d/('ffmpeg.exe' if os.name == 'nt' else 'ffmpeg'); f.exists() or shutil.copy(imageio_ffmpeg.get_ffmpeg_exe(), f); os.environ['PATH'] = str(d)+os.pathsep+os.environ['PATH']
    except ImportError: sys.exit('ffmpeg is missing. Install it, or run: pip install imageio-ffmpeg')
def up(script, port): # a small server, only while we need it
    with socket.socket() as s: busy = s.connect_ex(('127.0.0.1', port)) == 0
    if busy:
        import urllib.request
        try: where = urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{port}/__root', timeout=5).read().decode()
        except OSError: where = '?'
        if os.path.exists(where) and os.path.samefile(where, ROOT): return None
        sys.exit(f'Port {port} is used by something else ({where}). Stop that first, then try again.')
    p = subprocess.Popen(['node', str(ROOT/'test'/script)], cwd=ROOT/'test'); time.sleep(1.5); return p
def scenes():
    L = [x for x in (up('srv.mjs', 8123), up('save2.mjs', 8125)) if x]
    try: subprocess.run(['node', 'dump.mjs', ','.join(ids)]+(['24', str(int(frames.split()[1])+1)] if frames else []), cwd=ROOT/'test', check=True)
    finally: [p.terminate() for p in L]
def env(): w, h = size.split('x'); return {**os.environ, 'GPU': '1' if gpu else '', 'W': w, 'H': h, 'SPP': spp, 'JOBS': jobs, 'FRAMES': frames, 'DEST': str(HERE/'clips'), 'OUT': str(HERE/'tr')+os.sep}
def render(): subprocess.run([sys.executable, str(HERE/'py/render_all.py'), ','.join(ids)], env=env(), check=True)
def finish(): (HERE/'clips').mkdir(exist_ok=True); [subprocess.run([sys.executable, str(HERE/'py/finish.py'), i, str(HERE/'clips'/(i+'.mp4'))], env=env(), check=True) for i in ids]
t = time.time(); {'scenes': scenes, 'render': render, 'finish': finish, 'all': lambda: (scenes(), render()), 'try': lambda: (scenes(), render())}[what](); print(f'done in {time.time()-t:.0f} s')
