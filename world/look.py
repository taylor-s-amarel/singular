# A quick picture of the land to look at while changing it. look.py [angle] [x z halfwidth]
import os, pathlib; HERE=pathlib.Path(__file__).resolve().parent; ROOT=HERE.parent; os.chdir(HERE); U=lambda p:(ROOT/p).as_uri() # works from any folder
import numpy as np, sys
from PIL import Image
N=2048; D='out/'; h=np.fromfile(D+'h.f32','<f4').reshape(N,N); w=np.fromfile(D+'w.f32','<f4').reshape(N,N); ao=np.fromfile(D+'ao.f32','<f4').reshape(N,N); c=(np.fromfile(D+'rgb.u8','u1').reshape(N,N,3)/255.)**2.2
cell=3600/N; gy,gx=np.gradient(np.maximum(h,-60),cell); l=np.sqrt(gx*gx+1+gy*gy); s=np.clip((gx*.55+.62-gy*.50*-1*-1)/l/.97,0,1)
s=np.clip((gx*.50+.66+gy*.56)/l,0,1)
img=c*(np.array([.30,.36,.44])+np.array([1.9,1.75,1.5])*s[...,None])*(ao[...,None]**1.1); wet=(w>-900)&(w-h>0); d=np.clip((w-h)/34,0,1)[...,None]; sea=np.array([.05,.30,.30])*(1-d)**2+np.array([.008,.045,.075])*(1-(1-d)**2); img=np.where(wet[...,None],sea+img*np.exp(-np.maximum(w-h,0)*.5)[...,None]*.35,img)
img=np.clip(img,0,1)**(1/2.2); a=float(sys.argv[1]) if len(sys.argv)>1 else 0
im=Image.fromarray((img*255).astype('u1'))
if len(sys.argv)>4: x,z,r=map(float,sys.argv[2:5]); k=N/3600; im=im.crop((int((x-r+1800)*k),int((z-r+1800)*k),int((x+r+1800)*k),int((z+r+1800)*k)))
im.resize((1400,1400),Image.LANCZOS).save('out/look.jpg',quality=92); print(h.min(),h.max(),wet.mean())
