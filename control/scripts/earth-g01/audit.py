import json,gzip,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
def read(p):return json.loads(Path(p).read_text())
ref=read('src/shared.json')
assert read('replay/shared.json')==ref
def pixels(file):return np.asarray(Image.open(file),dtype=np.int16)
base=np.array(read('replay/Clay-dry-support.json')['route'])
fields=read('records/fields.json')
summary=read('records/summary.json')
report={}
for backend in ['Clay','WebGPU']:
 for mode in (fields if backend=='Clay' else ['dry','near','far']):
  pre='replay/'+backend+'-'+mode
  r=read(pre+'.json');s=read(pre+'-support.json')
  assert r['contract']==ref['contract'] and r['stats']==ref['stats'] and r['anchors']==ref['anchors']
  assert not s['missing'] and not s['blockedAt'] and not r['fail'] and not r['gl']
  assert len(s['route'])==1401 and len(r['checks'])==9 and all(t['margin']>=.53 and t['wall'] for t in r['checks'])
  assert r['route']==ref['route']
  assert all(r['result'][k]['maxError']<1e-5 for k in ['upstream','downstream'])
  assert all(r['result'][k]==ref['result'][k] for k in ['archCrossing','archStop','boulderStop','roofStop'])
  rows=np.array(s['route']);err=float(np.max(abs(rows[:,4]-base[:,4]-rows[:,3])))
  assert err<1e-6
  obs=report[backend+'-'+mode]=dict(blocked=s['blockedAt'],missing=s['missing'],shifted=int(sum(rows[:,3]!=0)),maxDrop=float(-min(rows[:,3])),supportError=err,slabGap=float(max(rows[:,2]+rows[:,3]-rows[:,4])),minimumMargin=min(t['margin'] for t in r['checks']))
  if mode not in ['dry','near','far']:continue
  for k in ['0','2']:
   img=pixels(pre+k+'.png')
   d=np.abs(img-pixels('replay/'+backend+'-dry'+k+'.png')).max(axis=2)
   obs[k]=dict(pixels=int((d>0).sum()),atLeast8=int((d>=8).sum()),meanAbsolute=float(np.abs(img-pixels('replay/Clay-'+mode+k+'.png')).mean()))
   if mode=='dry' and backend=='Clay':
    files=['views/shared'+k+'.png','replay/shared'+k+'.png',pre+k+'.png']
    assert len({hashlib.sha256(Path(f).read_bytes()).digest() for f in files})==1
   if backend=='WebGPU':assert obs[k]['meanAbsolute']<1
  print(backend,mode,obs)
for mode in ['dry','native','near','far','single']:
 d=json.load(gzip.open('records/'+mode+'.json.gz'))
 assert len(d['rows'])==summary['samples']
 assert d['steps']==576
 water=0
 for i,x in enumerate(d['rows']):
  assert x[0]==i and x[22:25]==[0,0,0] and x[25]==fields[mode][i]
  assert all(x[26+j]==x[6+j]+x[9+j]*x[25] for j in range(3))
  assert (x[21] is not None)==(x[25]>0)
  if x[1]=='face' and abs(x[7])<=.3:
   water+=int(x[17]>0)
   assert x[25]==0
 if mode=='near':doses=[x[18] for x in d['rows']]
 if mode=='single':assert np.allclose(doses,[x[18] for x in d['rows']],rtol=0,atol=1e-12)
 print(mode,'waterline exposed',water)
assert all(not any(fields[k]) for k in ['dry','single','native'])
assert not any(a*b for a,b in zip(fields['near'],fields['far']))
Path('records/audit.json').write_text(json.dumps(report,indent=2))
