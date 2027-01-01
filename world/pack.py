# packs the world for the browser: lib/world/{h,w,p}.bin (16 bit, predicted, gzip), land.webp, past.webp, mask.webp, biome.png
import os, pathlib; HERE=pathlib.Path(__file__).resolve().parent; ROOT=HERE.parent; os.chdir(HERE); U=lambda p:(ROOT/p).as_uri() # works from any folder
import numpy as np, gzip, os, subprocess, json
from PIL import Image
N=2048; O=str(ROOT/'parts/lib/world')+'/'; PAINT=str(HERE/('paint.exe' if os.name=='nt' else 'paint')); os.makedirs(O,exist_ok=True)
rd=lambda d,n,t: np.fromfile(f'{d}/{n}',t)
def enc(a,step,lo,name):
    q=np.clip(np.round((a-lo)/step),0,65535).astype(np.int32); p=q.copy(); p[1:,1:]=q[1:,1:]-(q[1:,:-1]+q[:-1,1:]-q[:-1,:-1]); p[0,1:]=q[0,1:]-q[0,:-1]; p[1:,0]=q[1:,0]-q[:-1,0]; z=((p<<1)^(p>>31)).astype(np.uint32).astype(np.uint16)
    b=(z>>8).astype('u1').tobytes()+(z&255).astype('u1').tobytes(); g=gzip.compress(b,9,mtime=0); open(O+name,'wb').write(g); print(name,a.shape,len(g)//1024,'KB'); return dict(n=a.shape[0],step=step,lo=lo)
h=rd('out','h.f32','<f4').reshape(N,N); w=rd('out','w.f32','<f4').reshape(N,N).copy(); h0=rd('out0','h.f32','<f4').reshape(N,N); b=rd('out','b.u8','u1').reshape(N,N); mk=rd('out','mk.u8','u1').reshape(N,N,4)
# water reaches under its banks
w[w<-900]=-999
for it in range(7):
    m=w.copy()
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): m=np.maximum(m,np.roll(w,(dy,dx),(0,1)))
    ok=(w<-900)&(m>-900)&((it<2)|(h>m-1.5)|(m<=.5)); w=np.where(ok,m,w)
meta={'h':enc(h,.05,-80.,'h.bin'),'w':enc(np.where(w<-900,-50,w),.05,-50.,'w.bin'),'p':enc(h0.reshape(N//2,2,N//2,2).mean((1,3)),.1,-80.,'p.bin')}
Image.fromarray(b[::2,::2]).save(O+'biome.png',optimize=True)
Image.fromarray(mk[...,[0,1,3]]).resize((1024,1024),Image.LANCZOS).save(O+'mask.webp',quality=84,method=6)
for world,d,name in ((0,'out','land'),(4,'out0','past')):
    subprocess.run([PAINT,d,str(world),'out/al.rgb','0','0','1800','4096','flat'],check=True); im=Image.fromarray(np.fromfile('out/al.rgb','u1').reshape(4096,4096,3))
    if name=='land': im.save(O+'land.webp',quality=82,method=6); im.resize((2048,2048),Image.LANCZOS).save(O+'land2.webp',quality=84,method=6)
    else: im.resize((2048,2048),Image.LANCZOS).save(O+'past.webp',quality=80,method=6)
c=[list(map(float,l.split())) for l in open('out/craters.txt')]; meta['craters']=[[round(a,2),round(l,2)] for a,l in c]; json.dump(meta,open(O+'meta.json','w')); print({f:os.path.getsize(O+f)//1024 for f in sorted(os.listdir(O))})
# one script file instead of loose binary files: every web host serves those
import base64
bb=gzip.compress(b[::2,::2].tobytes(),9,mtime=0); js='// the big world: heights, water, the land before the war, countries. Packed by world/pack.py\n'+''.join(f"export const {k} = '{base64.b64encode(v).decode()}';\n" for k,v in {**{k.upper():open(O+k+'.bin','rb').read() for k in 'hwp'},'B':bb}.items())+'export const META = '+json.dumps(meta)+';\n'
open(O+'data.js','w').write(js); [os.remove(O+f) for f in ('h.bin','w.bin','p.bin','meta.json','biome.png')]; print('data.js',len(js)//1024,'KB')
