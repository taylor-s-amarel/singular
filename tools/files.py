# Every file a page needs: follows its imports. tools/files.py <entry.js> [more files or folders] : prints them, and writes a list to OUT (or /tmp/files.json)
import re,os,sys,json
R=os.path.join(os.environ.get('SP_HOME') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'parts')+'/'; seen=[]
def go(p):
    if p in seen: return
    seen.append(p); s=open(R+p).read()
    for m in re.findall(r"""(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]""", s): go(os.path.normpath(os.path.join(os.path.dirname(p),m)))
go(sys.argv[1]); ex=[l for l in sys.argv[2:]]
for e in ex:
    if os.path.isdir(R+e): seen+= [os.path.join(e,f) for f in sorted(os.listdir(R+e))]
    elif e not in seen: go(e) if e.endswith('.js') else seen.append(e)
PAGE={"src/atlas/main.js":"atlas.html","src/land/main.js":"world.html"}.get(sys.argv[1],"index.html"); L=[{"as":"index.html","path":R+PAGE}]+[{"as":p,"path":R+p} for p in seen]; json.dump(L,open(os.environ.get('OUT','/tmp/files.json'),'w')); print(len(L), sum(os.path.getsize(x['path']) for x in L)//1024,'KB'); print(json.dumps(L))
