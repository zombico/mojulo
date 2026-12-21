import numpy as np
from PIL import Image
import json
def load(name):
    with open(name+'.json') as f:return json.load(f)
def pixels(name):return np.asarray(Image.open(name+'.png').convert('RGB'),float)
def mae(a,b):return round(float(np.abs(a-b).mean()),6)
records=load('captures')
frames=[]
for i in range(7):
    ref=pixels('D'+str(i))
    row={}
    for m in 'DEFG':
        k=m+str(i)
        r=records[k]
        v=pixels(k)
        row[m]={**r,'error':mae(v,ref),'changedPixels':int(np.any(v!=ref,axis=2).sum())}
        if i==0:row[m]['plan']=mae(v,pixels('reference'))
    frames.append(row)
for m in 'DEFG':
    print(m,[r[m]['error'] for r in frames],sum(r[m]['triangles'] for r in frames[:5]),sum(r[m]['levels'].count('H') for r in frames[:5]))
assert frames[4]['G']['error']==0 and frames[2]['G']['error']<frames[2]['E']['error']
assert len({frames[i]['G']['levels'] for i in [3,5,6]})==3
with open('results.json','w') as f:json.dump(dict(frames=frames,audit=load('audit')),f,indent=2)
