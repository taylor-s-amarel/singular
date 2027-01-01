# MakeHuman base body (CC0) -> one small file with several people on the same mesh, a trimmed skeleton and weights
# python human/build.py : fetches the MakeHuman files it needs (about 110 MB, once), then writes parts/lib/people.bin and people.js. Needs git, numpy, scipy
import os, sys, subprocess, base64; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.environ.get('SP_HOME') or os.path.dirname(HERE); os.chdir(HERE)
import numpy as np, json, collections, struct
def fetch(rev='a8bc2d54ff0ac92e78ff71431b1023eda42bf482'): # the exact version these people were made from
    if os.path.exists('mh/makehuman/data/3dobjs/base.obj'): return
    g=lambda *a: subprocess.run(['git','-C','mh',*a],check=True); print('fetching MakeHuman'); os.makedirs('mh',exist_ok=True); g('init','-q'); subprocess.run(['git','-C','mh','remote','add','origin','https://github.com/makehumancommunity/makehuman.git']); g('fetch','-q','--depth','1','--filter=blob:none','origin',rev)
    d='makehuman/data/'; g('checkout','-q',rev,'--',*[d+x for x in ['3dobjs/base.obj','rigs','animations/walks','poses/tpose.bvh']+['targets/'+t for t in 'armslegs breast cheek chin expression eyebrows eyes forehead head hip macrodetails mouth neck nose torso'.split()]],'LICENSE.ASSETS.md','LICENSE.md')
fetch()
B='mh/makehuman/data/'; T=B+'targets/macrodetails/'
V=[];F=collections.defaultdict(list);g=None
for l in open(B+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f': F[g].append([int(x.split('/')[0])-1 for x in p[1:]])
V=np.array(V); N=len(V)
def target(path):
    d=np.zeros((N,3))
    for l in open(path):
        if l.startswith('#') or not l.strip(): continue
        a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
cache={}
def t(n):
    if n not in cache: cache[n]=target(T+n+'.target')
    return cache[n]
TT=B+'targets/'
def many(d):
    o=np.zeros((N,3))
    for k,w in d.items():
        if '*' in k:
            for s in 'lr': o+=w*target(TT+k.replace('*',s)+'.target')
        else: o+=w*target(TT+k+'.target')
    return o
def person(race, sex, ages, shapes, prop=None, height=None, extra={}):
    v=V.copy()
    for a,wa in ages.items():
        for r,wr in race.items(): v+=wa*wr*t(f'{r}-{sex}-{a}')
        for s,ws in shapes.items():
            v+=wa*ws*t(f'universal-{sex}-{a}-{s}')
            if prop: v+=wa*ws*prop[1]*t(f'proportions/{sex}-{a}-{s}-{prop[0]}')
            if height: v+=wa*ws*height[1]*t(f'height/{sex}-{a}-{s}-{height[0]}')
    return v+many(extra)
A='averagemuscle-averageweight'; TH='averagemuscle-minweight'; MU='maxmuscle-averageweight'; HV='averagemuscle-maxweight'; WK='minmuscle-minweight'
HER={'eyes/*-eye-scale-incr':.42,'eyes/*-eye-corner2-up':.30,'eyes/*-eye-height2-incr':.15,'mouth/mouth-upperlip-volume-incr':.45,'mouth/mouth-lowerlip-volume-incr':.40,'mouth/mouth-cupidsbow-incr':.35,'mouth/mouth-scale-horiz-decr':.12,'nose/nose-scale-horiz-decr':.45,'nose/nose-point-up':.22,'nose/nose-nostrils-width-decr':.35,'nose/nose-scale-vert-decr':.12,'head/head-oval':.55,'chin/chin-width-decr':.35,'chin/chin-triangle':.25,'cheek/*-cheek-bones-incr':.35,'cheek/*-cheek-volume-decr':.25,'neck/neck-scale-horiz-decr':.30,'breast/breast-point-decr':.8,'neck/neck-scale-vert-incr':.35,'armslegs/*-hand-fingers-length-incr':.25,'hip/hip-scale-horiz-decr':.10,'torso/torso-scale-horiz-decr':.12,'eyebrows/eyebrows-trans-up':.15}
P={
 'her': person({'caucasian':.50,'asian':.35,'african':.15},'female',{'young':1},{A:.45,TH:.55},('idealproportions',1.),('maxheight',.35),HER),
 'lady': person({'caucasian':.7,'african':.3},'female',{'young':.55,'old':.45},{A:.7,TH:.3},('idealproportions',.6),('maxheight',.2),{'head/head-diamond':.3,'nose/nose-hump-incr':.25,'mouth/mouth-angles-down':.3,'neck/neck-scale-vert-incr':.3,'breast/breast-point-decr':1}),
 'lord': person({'caucasian':.6,'asian':.4},'male',{'young':.4,'old':.6},{A:.6,HV:.4},('idealproportions',.4),('maxheight',.2),{'chin/chin-prominent-incr':.3,'nose/nose-greek-incr':.3,'neck/neck-double-incr':.3}),
 'worker': person({'african':.5,'caucasian':.5},'male',{'young':.8,'old':.2},{TH:.6,'maxmuscle-minweight':.4},None,None,{'cheek/*-cheek-volume-decr':.6,'eyes/*-eye-bag-incr':.6}),
 'oldman': person({'asian':.5,'caucasian':.5},'male',{'old':1},{WK:.6,TH:.4},('uncommonproportions',.25),('minheight',.3),{'cheek/*-cheek-volume-decr':.8,'eyes/*-eye-bag-incr':.9,'nose/nose-volume-incr':.3}),
 'woman': person({'african':.45,'asian':.35,'caucasian':.2},'female',{'young':.6,'old':.4},{TH:.5,WK:.5},None,('minheight',.15),{'cheek/*-cheek-volume-decr':.5,'eyes/*-eye-bag-incr':.5,'breast/breast-point-decr':1}),
}
X='expression/units/caucasian/'
MORPH={'shutL':{X+'eye-left-closure':1},'shutR':{X+'eye-right-closure':1},'open':{X+'mouth-open':1},'smile':{X+'mouth-corner-puller':1},'worry':{X+'eyebrows-left-inner-up':1,X+'eyebrows-right-inner-up':1},'wide':{X+'eye-left-opened-up':1,X+'eye-right-opened-up':1}}
MORPH={k:many(v) for k,v in MORPH.items()}
# clothes are cut from this surface, so the chest is smoothed into one plain shape first
nbr=collections.defaultdict(set)
for q in F['body']:
    for i in range(len(q)): a,b=q[i],q[(i+1)%len(q)]; nbr[a].add(b); nbr[b].add(a)
def plainchest(v):
    w=v.copy(); reg=[i for i in np.where((v[:13380,2]>.6)&(np.abs(v[:13380,0])<2.2)&(np.abs(v[:13380,0])>.25))[0] if i in nbr]; yb=V[8451][1]; reg=[i for i in reg if abs(V[i][1]-yb)<1.0]
    for _ in range(14):
        new={i:w[list(nbr[i])].mean(0) for i in reg}
        for i,p in new.items(): w[i]=p
    for sgn in (1,-1):
        R=[i for i in reg if v[i,0]*sgn>.3]; d=np.array([np.linalg.norm(v[i]-w[i]) if v[i,2]>w[i,2] else 0 for i in R]); c=R[int(d.argmax())]; near=[i for i in R if np.linalg.norm(v[i]-v[c])<.66]
        for _ in range(90):
            new={i:v[list(nbr[i])].mean(0) for i in near}
            for i,p in new.items(): v[i]=p
        print('chest',sgn,c,v[c].round(2),round(float(d.max()),3),len(near))
    return v
P={k:plainchest(v) for k,v in P.items()}
sk=json.load(open(B+'rigs/default.mhskel')); W=json.load(open(B+'rigs/default_weights.mhw'))['weights']
keep=['root']+[f'spine0{i}' for i in (5,4,3,2,1)]+['neck01','neck02','neck03','head','jaw']
for s in 'LR': keep+= [x+'.'+s for x in ['clavicle','shoulder01','upperarm01','upperarm02','lowerarm01','lowerarm02','wrist','upperleg01','upperleg02','lowerleg01','lowerleg02','foot','toe1-1']+[f'finger{i}-{j}' for i in range(1,6) for j in (1,2,3)]]
bones=sk['bones']; up=lambda b: bones[b].get('parent')
def kept(b):
    if b.startswith('toe'): return 'toe1-1.'+b[-1]
    while b and b not in keep: b=up(b)
    return b or 'root'
order=[]
def walk(b):
    if b in keep: order.append(b)
    for k,x in bones.items():
        if x.get('parent')==b: walk(k)
walk('root'); bi={b:i for i,b in enumerate(order)}; parent=[-1 if b=='root' else bi[kept(up(b))] for b in order]
M=np.zeros((N,len(order)))
for b,L in W.items():
    i=bi[kept(b)]
    for v,w in L: M[v,i]+=w
miss=M.sum(1)==0; print('no weights',miss.sum(), 'of', N)
groups={'body':F['body'],'eyes':F['helper-l-eye']+F['helper-r-eye'],'lash':sum([F[k] for k in F if 'eyelash' in k],[]),'tights':F['helper-tights'],'skirt':F['helper-skirt'],'hair':F['helper-hair'],'teeth':F['helper-upper-teeth']}
# verts without weights: copy from the nearest body vertex that has some
from scipy.spatial import cKDTree
good=np.where(~miss)[0]; kd=cKDTree(V[good]); q=np.where(miss)[0]; M[q]=M[good[kd.query(V[q])[1]]]
used=np.unique(np.concatenate([np.array(f).ravel() for f in groups.values()])); rm=-np.ones(N,int); rm[used]=np.arange(len(used)); print('used',len(used))
m=M[used]; top=np.argsort(-m,1)[:,:4]; w=np.take_along_axis(m,top,1); w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1)
K=34/16.9; out={}; blobs=[]; off=0
def put(name,a):
    global off
    b=a.tobytes(); pad=(-len(b))%4; blobs.append(b+b'\0'*pad); out[name]=[off,int(a.size),str(a.dtype)]; off+=len(b)+pad
for k,f in groups.items():
    seen=set(); tr=[]
    for q in f:
        key=tuple(sorted(q))
        if key in seen: continue
        seen.add(key); q=[rm[x] for x in q]; tr.append(q if len(q)==4 else q+[q[2]])
    put('q_'+k,np.array(tr,np.uint16).ravel()); print(k,len(tr))
put('si',top.astype(np.uint8).ravel()); put('sw',w8.astype(np.uint8).ravel()); Q=800.; J={}
for n,v in P.items():
    x=v[used]*K; y0=x[rm[np.unique(np.array(F['body']).ravel())],1].min(); x[:,1]-=y0; put('p_'+n,np.round(x*Q).clip(-32767,32767).astype(np.int16).ravel()); j=[]
    for b in order: p=v[sk['joints'][bones[b]['head']]].mean(0)*K; t_=v[sk['joints'][bones[b]['tail']]].mean(0)*K; p[1]-=y0; t_[1]-=y0; j.append([*p.round(4),*t_.round(4)])
    J[n]=np.array(j).round(3).tolist(); print(n,'height',round(float(x[:,1].max()),2))
# ---- where things are on a face: lips (the vertices that swell when the lips get fuller), and the eyelashes as little grids from root to tip
MORPH=MORPH
lip=np.zeros(N)
for k in ('upperlip','lowerlip'): d=np.linalg.norm(target(TT+f'mouth/mouth-{k}-volume-incr.target'),axis=1); d/=d.max(); lip=np.maximum(lip,d)
put('lip',np.round(lip[used]*255).astype(np.uint8))
def grid(quads):
    from collections import defaultdict
    cnt=defaultdict(int); nb=defaultdict(set); E=defaultdict(int)
    for q in quads:
        for i in range(4): cnt[q[i]]+=1; a,b=q[i],q[(i+1)%4]; nb[a].add(b); nb[b].add(a); E[frozenset((a,b))]+=1
    c=[v for v in cnt if cnt[v]==1]; rim={v for v in cnt if cnt[v]<4}; assert len(c)==4,len(c)
    def walk(a,b): # along the rim
        L=[a,b]
        while L[-1] not in c: n=[x for x in nb[L[-1]] if x in rim and x!=L[-2] and E[frozenset((L[-1],x))]==1]; L.append(n[0])
        return L
    s=c[0]; A,B=[walk(s,x) for x in nb[s] if E[frozenset((s,x))]==1]; L,S=(A,B) if len(A)>len(B) else (B,A); rows=[L]; seen=set(L)
    for v in S[1:]:
        R=[v]; seen.add(v); prev=rows[-1]
        for i in range(1,len(L)): x=[y for y in nb[prev[i]] if y in nb[R[-1]] and y not in seen]; R.append(x[0]); seen.add(x[0])
        rows.append(R)
    return rows
lg={}
for s_ in 'lr':
    for w in '12':
        qs=[];[qs.append(x) for x in F[f'helper-{s_}-eyelashes-{w}'] if x not in qs]; g=grid(qs); ec=V[np.unique(np.array(F[f'helper-{s_}-eye']).ravel())].mean(0); d=[np.linalg.norm(V[r]-ec,axis=1).mean() for r in g]
        if d[0]>d[-1]: g=g[::-1]
        if abs(V[g[0][0],0])>abs(V[g[0][-1],0]): g=[r[::-1] for r in g]
        lg[s_.upper()+('up' if w=='2' else 'lo')]=[[int(rm[x]) for x in r] for r in g]; print('lash',s_,w,len(g),'rows',len(g[0]),'cols',np.round(sorted(d),3))
bd=np.unique(np.array(F['body']).ravel()); FACE={}
for n,v in P.items():
    y0=v[bd][:,1].min(); q=lambda p:[round(float(x)*K,3) for x in (p-np.array([0,y0,0]))]; e={}
    for s_ in 'lr': ix=np.unique(np.array(F[f'helper-{s_}-eye']).ravel()); c=v[ix].mean(0); e['eye'+s_.upper()]=q(c)+[round(float(np.linalg.norm(v[ix]-c,axis=1).mean()*K),3)]
    L=bd[lip[bd]>.25]; lx=v[L]; e['lips']=q(lx.mean(0)); e['lipw']=round(float(np.abs(lx[:,0]).max()*K),3); e['lipy']=[round(float((lx[:,1].min()-y0)*K),3),round(float((lx[:,1].max()-y0)*K),3)]
    sm=np.linalg.norm(MORPH['smile'],axis=1); co=bd[(sm[bd]>.55*sm[bd].max())&(v[bd][:,0]>0)]; cx=v[co]; fr=cx[cx[:,2]>np.percentile(cx[:,2],40)]; e['corner']=q(fr.mean(0)*[1,1,1])
    up_=np.linalg.norm(target(TT+'mouth/mouth-upperlip-volume-incr.target'),axis=1); lo_=np.linalg.norm(target(TT+'mouth/mouth-lowerlip-volume-incr.target'),axis=1); mid=np.abs(v[bd][:,0])<.03
    U=v[bd[mid&(up_[bd]>.3*up_.max())]]; Lw=v[bd[mid&(lo_[bd]>.3*lo_.max())]]; zf=max(U[:,2].max(),Lw[:,2].max()); U=U[U[:,2]>zf-.16]; Lw=Lw[Lw[:,2]>zf-.16]; e['mouth']=[round(float((a-y0)*K),3) for a in (U[:,1].max(),U[:,1].min(),Lw[:,1].max(),Lw[:,1].min())]
    hd=bd[v[bd][:,1]>v[sk['joints'][bones['head']['head']]].mean(0)[1]-.1]; hx=v[hd]; e['top']=q(hx[hx[:,1].argmax()]); e['back']=q(hx[hx[:,2].argmin()]); e['nose']=q(hx[hx[:,2].argmax()]); ear=hx[hx[:,0].argmax()]; e['ear']=q(ear); ch=bd[(np.abs(v[bd][:,0])<.05)&(v[bd][:,2]>v[sk['joints'][bones['head']['head']]].mean(0)[2]+.35)]; e['chin']=q(v[ch][v[ch][:,1].argmin()]) if len(ch) else None; FACE[n]=e; print(n,e)
for k,d in MORPH.items():
    d=d[used]*K; ix=np.where(np.abs(d).max(1)>1e-4)[0]; put('mi_'+k,ix.astype(np.uint16)); put('md_'+k,np.round(d[ix]*8000).clip(-32767,32767).astype(np.int16).ravel()); print('morph',k,len(ix),np.abs(d).max().round(2))
h=json.dumps({'q':Q,'bones':order,'parent':parent,'joints':J,'parts':out,'n':len(used),'mq':8000,'lash':lg,'face':FACE,'walk':json.load(open('walk.json'))}).encode(); h+=b' '*((-len(h))%4)
open(ROOT+'/parts/lib/people.bin','wb').write(struct.pack('<I',len(h))+h+b''.join(blobs)); print(os.path.getsize(ROOT+'/parts/lib/people.bin')//1024,'KB',len(order),'bones')
b=open(ROOT+'/parts/lib/people.bin','rb').read(); open(ROOT+'/parts/lib/people.js','w').write('// Six people on one skeleton, packed. Made from the MakeHuman base body (CC0) by build.py\n'+'export default "'+base64.b64encode(b).decode()+'";\n') # the same as text, because some web hosts won't serve .bin
