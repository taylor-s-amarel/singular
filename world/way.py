# The way, walked over the real land: round the mountains, along the water, never straight over a cliff. Writes src/map/path.js
import os, pathlib; HERE=pathlib.Path(__file__).resolve().parent; ROOT=HERE.parent; os.chdir(HERE); U=lambda p:(ROOT/p).as_uri() # works from any folder
import numpy as np, json, subprocess, heapq, sys
js="import {STOPS} from '"+U('parts/src/map/way.js')+"'; console.log(JSON.stringify(STOPS.map(s=>({id:s.id,at:s.at,via:s.via}))))"
ST=json.loads(subprocess.run(['node','--input-type=module','-e',js],capture_output=True,text=True,check=True).stdout)
S=3600; N0=2048; h=np.fromfile('out/h.f32',np.float32).reshape(N0,N0); w=np.fromfile('out/w.f32',np.float32).reshape(N0,N0); b=np.fromfile('out/b.u8',np.uint8).reshape(N0,N0)
K=4; N=N0//K; H=h.reshape(N,K,N,K).mean((1,3)); W=w.reshape(N,K,N,K).max((1,3)); HM=h.reshape(N,K,N,K).min((1,3)); cell=S/N
deep=np.clip(W-HM,0,40)*(W>-45); sea=(HM<0)&(np.abs(W)<.1); pen=1+np.where(sea,7,np.clip(deep,0,3)*1.6)
edge=np.hypot(*np.meshgrid(*(2*[(np.arange(N)+.5)*cell-S/2]))) ; pen+=np.clip((edge-1650)/60,0,20)
gz,gx=np.gradient(H,cell); slope=np.hypot(gx,gz); pen+=np.clip(slope-.35,0,3)*4
def ij(p): return int(np.clip((p[1]/S+.5)*N,1,N-2)),int(np.clip((p[0]/S+.5)*N,1,N-2))
def near(p,r): # a dry, flat place close to p
    i,j=ij(p); q=max(1,int(r/cell)); best=None
    for a in range(-q,q+1):
        for c in range(-q,q+1):
            I,J=i+a,j+c
            if 0<I<N-1 and 0<J<N-1:
                v=pen[I,J]*3+slope[I,J]*12+np.hypot(a,c)*cell*.035
                if best is None or v<best[0]: best=(v,I,J)
    return best[1:]
def walk(a,g,sw):
    P=pen if not sw else np.where(sea,1.2,pen); D={a:0}; F={}; Q=[(0,a)]; gi,gj=g; done=set()
    while Q:
        f,u=heapq.heappop(Q)
        if u in done: continue
        done.add(u)
        if u==g: break
        i,j=u; d=D[u]
        for a_,c in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1),(2,1),(2,-1),(-2,1),(-2,-1),(1,2),(1,-2),(-1,2),(-1,-2)):
            I,J=i+a_,j+c
            if not(0<=I<N and 0<=J<N): continue
            L=np.hypot(a_,c)*cell; s=abs(H[I,J]-H[i,j])/L; n=d+L*(1+min(9,(s/.30)**2*1.6))*float(P[I,J])
            if n<D.get((I,J),1e18): D[(I,J)]=n; F[(I,J)]=u; heapq.heappush(Q,(n+np.hypot(I-gi,J-gj)*cell*1.02,(I,J)))
    p=[g]
    while p[-1]!=a: p.append(F[p[-1]])
    return p[::-1]
xy=lambda u:((u[1]+.5)*cell-S/2,(u[0]+.5)*cell-S/2)
cur=ij((-22,1492)); line=[xy(cur)]; at=[]
for s in ST:
    for p in s['via']+[s['at']]:
        g=near(p,34 if p is not s['at'] else 26); q=walk(cur,g,s['id'] in('lagoon','glass')); line+=[xy(u) for u in q[1:]]; cur=g
    at.append(len(line)-1); print(s['id'],xy(cur),len(line))
L=np.array(line); d=np.r_[0,np.cumsum(np.hypot(*np.diff(L,axis=0).T))]
# smooth it, and put a point every 9 units
T=np.arange(0,d[-1],4.); X=np.interp(T,d,L[:,0]); Z=np.interp(T,d,L[:,1]); g=np.exp(-.5*(np.arange(-9,10)/3.6)**2); g/=g.sum(); pad=lambda a:np.r_[np.full(9,a[0]),a,np.full(9,a[-1])]
X=np.convolve(pad(X),g,'valid'); Z=np.convolve(pad(Z),g,'valid'); X=X[::2]; Z=Z[::2]; A=[int(round(d[i]/8)) for i in at]; A=[min(a,len(X)-1) for a in A]
bi=json.loads(subprocess.run(['node','--input-type=module','-e',"import {BIOMES,CRATERS} from '"+U('parts/src/map/world.js')+"'; console.log(JSON.stringify({b:BIOMES.map(b=>b.id),c:CRATERS.map(c=>[c.name,...c.at])}))"],capture_output=True,text=True).stdout)
seen={};
for x,z in zip(X,Z): k=bi['b'][b[int((z/S+.5)*N0)%N0,int((x/S+.5)*N0)%N0]%14]; seen[k]=seen.get(k,0)+8
hit=[c[0] for c in bi['c'] if np.hypot(X-c[1],Z-c[2]).min()<c[3]*1.02]; print(len(X),'points',round(d[-1]),'long'); print(seen); print('missing',[k for k in bi['b'] if k not in seen]); print(len(hit),'craters; not:',[c[0] for c in bi['c'] if c[0] not in hit])
open(ROOT/'parts/src/map/path.js','w').write('// Made by world/way.py from way.js and the land: one point every eight units, and where on it each stop is.\nexport const PATH = '+json.dumps([[int(round(x)),int(round(z))] for x,z in zip(X,Z)],separators=(',',':'))+';\nexport const AT = '+json.dumps(A)+';\n')
from PIL import Image, ImageDraw
im=Image.open(ROOT/'parts/maps/today.webp').convert('RGB').resize((1600,1600)); dr=ImageDraw.Draw(im); q=1600/S; P=[((x+S/2)*q,(z+S/2)*q) for x,z in zip(X,Z)]; dr.line(P,fill=(30,18,6),width=9); dr.line(P,fill=(255,196,90),width=5)
for k,a in enumerate(A): x,y=P[a]; dr.ellipse((x-13,y-13,x+13,y+13),fill=(255,196,90),outline=(20,12,4),width=3); dr.text((x-4 if k<9 else x-7,y-6),str(k+1),fill=(20,12,4))
im.save('out/way.jpg',quality=88); print('picture: world/out/way.jpg')
