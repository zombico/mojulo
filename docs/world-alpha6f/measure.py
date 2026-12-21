import numpy as np
from PIL import Image
import json
def load(f):
    with open(f+'.json') as src:return json.load(src)
def pixels(f):return np.asarray(Image.open(f+'.png').convert('RGB'),float)
def mae(a,b):return round(float(np.abs(a-b).mean()),5)
frames=load('frames')
walks=load('walks')
audit=load('audit')
assert all(w['failures']==0 and not w['steps'] and not w['holes'] for w in walks)
assert walks[0]['gap']>.18
result=[]
for i in range(5):
    views={m:pixels(m+str(i)) for m in 'ABCDE'}
    mask=np.any(views['A']!=views['D'],axis=2)
    row={}
    for m,v in views.items():
        r=frames[m][i]
        row[m]=dict(extra=r['triangles']-frames['A'][i]['triangles'],calls=r['calls'],levels=r['levels'],
           error=mae(v,views['D']),changed=mae(v[mask],views['D'][mask]) if mask.any() else None)
        if i==0:row[m]['plan']=mae(v,pixels('reference'))
    result.append(row)
print(result)
with open('results.json','w') as f:json.dump(dict(frames=result,walks=walks,audit=audit),f,indent=2)
