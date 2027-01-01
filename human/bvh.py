# Reads recorded motion (BVH) and turns it into poses
import numpy as np, sys, json
def load(p):
    L=open(p).read().split('\n'); J=[];st=[];i=0;ch=[]
    while i<len(L):
        t=L[i].split(); i+=1
        if not t: continue
        if t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=st[-1] if st else -1,o=None,c=[])); cur=len(J)-1
        elif t[0]=='End': J.append(dict(n='End',p=st[-1],o=None,c=[])); cur=len(J)-1
        elif t[0]=='{': st.append(cur)
        elif t[0]=='}': st.pop()
        elif t[0]=='OFFSET': J[st[-1]]['o']=np.array([float(x) for x in t[1:4]])
        elif t[0]=='CHANNELS': J[st[-1]]['c']=t[2:]; 
        elif t[0]=='Frames:': n=int(t[1])
        elif t[0]=='Frame': break
    D=np.array([[float(x) for x in l.split()] for l in L[i:] if l.strip()]); return J,D
def rot(a,d):
    c,s=np.cos(d),np.sin(d); return {'X':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'Y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'Z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[a]
def fk(J,row):
    k=0;M=[];P=[]
    for j in J:
        R=np.eye(3);t=j['o'].copy()
        for c in j['c']:
            v=row[k];k+=1
            if c.endswith('position'): t['XYZ'.index(c[0])]+= v if j['p']>=0 else v
            else: R=R@rot(c[0],np.radians(v))
        if j['p']<0: M.append(R);P.append(t)
        else: M.append(M[j['p']]@R);P.append(P[j['p']]+M[j['p']]@t)
    return M,P
if __name__=='__main__':
    for f in sys.argv[1:]:
        J,D=load(f); n={j['n']:i for i,j in enumerate(J)}; print(f,D.shape)
        for r in D[:: max(1,len(D)//14)]:
            M,P=fk(J,r); g=lambda k:P[n[k]]
            print(' '.join(f"{k}:{np.round(g(k),1)}" for k in ['Root','Head','Foot_L','Foot_R','Hand_L','Hand_R']))
