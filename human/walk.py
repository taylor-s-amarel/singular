# the recorded walk -> directions of every limb, 13 steps of one cycle, in our axes (x her left, y up, z forward)
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, json
from bvh import load, fk
J,D=load('mh/makehuman/data/animations/walks/walk1.bvh'); n={j['n']:i for i,j in enumerate(J)}
C=np.array([[1,0,0],[0,0,1],[0,-1,0]])
out=[]
for r in D[:13]:
    M,P=fk(J,r); g=lambda a:C@P[n[a]]; d=lambda a,b:[round(float(x),3) for x in (g(b)-g(a))/np.linalg.norm(g(b)-g(a))]
    row={}
    for s in 'LR': row['th'+s]=d('UpLeg_'+s,'LoLeg_'+s); row['kn'+s]=d('LoLeg_'+s,'Foot_'+s); row['ft'+s]=d('Foot_'+s,'Toe_'+s); row['sh'+s]=d('UpArm_'+s,'LoArm_'+s); row['el'+s]=d('LoArm_'+s,'Hand_'+s)
    row['hips']=d('UpLeg_R','UpLeg_L'); row['chest']=d('UpArm_R','UpArm_L'); row['spine']=d('Root','Neck'); row['neck']=d('Neck','Head')
    low=min(g('Toe_L')[1],g('Toe_R')[1],g('Foot_L')[1]-.9,g('Foot_R')[1]-.9); row['y']=round(float(g('UpLeg_L')[1]/2+g('UpLeg_R')[1]/2-low),3); row['z']=[round(float(g('Foot_L')[2]-g('Root')[2]),2),round(float(g('Foot_R')[2]-g('Root')[2]),2)]
    out.append(row)
leg=np.linalg.norm(C@(P[n['UpLeg_L']]-P[n['LoLeg_L']]))+np.linalg.norm(P[n['LoLeg_L']]-P[n['Foot_L']]); print('leg',leg,[o['y'] for o in out],[o['z'] for o in out]); print(out[0])
json.dump({'leg':round(float(leg),3),'walk':out},open('walk.json','w'),separators=(',',':'))
