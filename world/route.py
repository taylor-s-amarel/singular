import numpy as np, re, json, subprocess, sys
js="import {ROUTE,BIOMES} from '/home/claude/parts/src/map/world.js'; console.log(JSON.stringify({r:ROUTE,b:BIOMES.map(b=>b.id)}))"
d=json.loads(subprocess.run(['node','--input-type=module','-e',js],capture_output=True,text=True).stdout)
b=np.fromfile('out/b.u8',np.uint8); h=np.fromfile('out/h.f32',np.float32); w=np.fromfile('out/w.f32',np.float32); N=int(len(b)**.5); S=3600
print(N,len(h),len(w)); b=b.reshape(N,N); h=h.reshape(N,N); w=w.reshape(N,N)
def at(A,x,z): i=int(np.clip((z/S+.5)*N,0,N-1)); j=int(np.clip((x/S+.5)*N,0,N-1)); return A[i,j]
seen=[]; L=0; R=d['r']; tot={}
for (x0,z0),(x1,z1) in zip(R,R[1:]):
    n=int(np.hypot(x1-x0,z1-z0)/5)+1
    for t in np.linspace(0,1,n,endpoint=False):
        x=x0+(x1-x0)*t; z=z0+(z1-z0)*t; k=d['b'][at(b,x,z)%16] if at(b,x,z)%16<14 else '?'; tot[k]=tot.get(k,0)+5; 
        if not seen or seen[-1]!=k: seen.append(k)
print(seen); print(tot); print('missing',[q for q in d['b'] if q not in tot])
