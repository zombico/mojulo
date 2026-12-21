"""Native RGB measurements and out-of-view checks. No data from this file drives rendering."""
from rank import rgb,crop
import numpy as np, json
from pathlib import Path
from statistics import median
read=lambda name:json.loads(Path(name+'.json').read_text())
scope=read('scope')
ref=rgb('reference.png')
def mean(z):return round(float(z.mean()),4)
data={}
for id in 'ABCDEF':
 rec=read(id)
 assert len(rec['shots'])==6 and len(rec['walks'])==2
 assert all(not any(w[k] for k in ('failures','holes','steps')) for w in rec['walks'])
 assert sum(w['rays'] for w in rec['walks'])==2230
 r=rgb(id+'0.png')
 assert r.shape==ref.shape==(1024,1536,3)
 err=abs(r-ref)
 rec.update(mae=mean(err),within=mean((err.max(2)<=16)*100),
   areas={k:mean(crop(err,v)) for k,v in scope.items()},
   medianMs=median(s['ms'] for s in rec['shots'][1:]),
   viewChange=[mean(abs(rgb(id+str(i)+'.png')-rgb('A'+str(i)+'.png'))) for i in range(6)])
 data[id]=rec
 print(id,rec['mae'],rec['within'],rec['areas'],rec['medianMs'],rec['viewChange'])
 assert rec['viewChange'][4]==0
 assert [s['eye'] for s in rec['shots']]==[s['eye'] for s in data['A']['shots']]
for a,b in [('A','B'),('C','D')]:
 assert data[a]['shots'][0]['triangles']==data[b]['shots'][0]['triangles']
 assert data[b]['viewChange'][0]>0
 assert all((rgb(b+str(i)+'.png')<=rgb(a+str(i)+'.png')+1).all() for i in range(6)), 'Unexpected brightening'
Path('report.json').write_text(json.dumps(data,indent=1))
