import json,hashlib,os
from pathlib import Path as P
import numpy as np
from PIL import Image
from render import render
read=lambda path:np.asarray(Image.open(path).convert('RGB'))
base=read('source.png');tags=np.fromfile('tags.bin','B').reshape(base.shape[:2])
y,x=np.indices(tags.shape)
stats={}
for k in 'ABC':
 events=list(map(json.loads,P(k+'/log.jsonl').read_text().splitlines())); prev='000';stats[k]=[]
 for phase in (1,2):
  row=[e for e in events if e['phase']==phase]
  assert row[-1]['op']=='keep' and len(row)<=7
  slots=set();full=low=0;last=prev
  for e in row:
   assert e['parent']==last
   c=e['code'];assert phase==1 or c[0]=='0'
   if e['op']=='test':
    dif=[i for i in range(3) if last[i]!=c[i]];assert len(dif)==1;slots.update(dif)
   if e['op']=='sample':low+=1
   else:full+=1
   last=c
   assert e['why']
  if k=='C':assert c in [e['code'] for e in row[:-1]]
  img=read(k+'/'+row[-1]['file']);assert np.array_equal(img,np.asarray(render(c,1440)))
  mask=np.zeros(tags.shape,bool)
  if c[0]=='1':
   for a,b in [(449,348),(622,331),(803,339),(1040,374)]:
    mask|=(x-a)**2+(y-b)**2<=400**2
  else:assert c[0]=='0'
  if c[1] in '134':mask|=(tags==4)
  if c[1] in '234':mask|=np.isin(tags,[3,7])
  if c[2]=='1':mask|=tags==10
  else:assert c[2]=='0'
  outside=int(np.any(img[~mask]!=base[~mask],axis=-1).sum())
  assert outside==0
  diff=lambda old:int(np.any(img!=np.asarray(render(old,1440)),axis=2).sum())
  requests=len(slots) if k!='C' else 1
  stats[k].append(dict(phase=phase,code=c,parent=prev,events=row,requests=requests,reissues=0 if k=='C' else len(row)-1-len(slots),effective=requests if prev!=c else 0,writes=sum(a!=b for a,b in zip(prev,c)),full=full,low=low,mp=(full*1440*900+low*480*300)/1e6,changed=diff(prev),afterRemoval=diff('0'+prev[1:]) if phase==2 else None,outside=outside,bytes=sum(len((json.dumps(e)+'\n').encode()) for e in row),digest=hashlib.sha256(img.tobytes()).hexdigest()))
  prev=c
  print(k,phase,{a:b for a,b in stats[k][-1].items() if a not in ['digest','events']})
P('ledger.json').write_text(json.dumps(stats,indent=2))
