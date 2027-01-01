# Prints how the MakeHuman body is organized: groups, bones, weights
import numpy as np, json, collections
B='mh/makehuman/data/'
V=[];VT=[];F=collections.defaultdict(list);FT=collections.defaultdict(list);g=None;order=[]
for l in open(B+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g': g=p[1]; order.append(g)
    elif p[0]=='f': q=[x.split('/') for x in p[1:]]; F[g].append([int(x[0])-1 for x in q]); FT[g].append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in q])
V=np.array(V); print('verts',len(V),'uv',len(VT)); 
for k in order:
    if k.startswith('joint'): continue
    ix=np.unique(np.array(F[k]).ravel()); print(k,len(F[k]),'faces',len(ix),'verts', ix.min(),ix.max(), V[ix].min(0).round(2),V[ix].max(0).round(2))
sk=json.load(open(B+'rigs/default.mhskel')); print(sk.keys()); print(len(sk['bones'])); 
def tree(n,d=0):
    for k,b in sk['bones'].items():
        if b.get('parent')==n: print('  '*d+k,end=' | ' if d>4 else '\n'); tree(k,d+1)
tree(None)
w=json.load(open(B+'rigs/default_weights.mhw')); print(w.keys(), len(w['weights'])); print(list(sk['joints'].items())[:3])
