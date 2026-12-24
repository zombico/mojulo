from desk import *
from setup16 import domain
import re
out=[]
limits=dict(zoom=(1,1.6),bloom=(0,3),mist=(0,.85),glint=(0,3),moonGlow=(0,3),texture=(0,3),vignette=(0,.9),grain=(0,.3))
def load(p):
 return json.loads(p.read_text())
def changes(p):
 a=load(p)
 assert isinstance(a,dict) and len(a)<=4
 for k,v in a.items():
  if k in domain:assert v in domain[k]
  elif k in limits:assert type(v) in (int,float) and limits[k][0]<=v<=limits[k][1]
  else:assert k in ['sky','horizon','sea','ink','light'] and re.fullmatch('#[0-9a-fA-F]{6}',v)
 return a
import tempfile
from collections import Counter
for n,g in enumerate(order,1):
 id=f'{n:02}'
 folder=root/id
 assert load(folder/'sheet.json')==config(g)
 s=seed(g)
 d=changes(folder/'draft.json')
 f=changes(folder/'final.json')
 assert 'welcome' in f and (g[0] in 'AB' or 'welcome' not in d)
 assert load(folder/'lock.json')==d
 a=load(folder/'attempts.json') if g[0]=='D' else []
 if g[0]=='D':
  assert len(a) in (1,2) and (len(a)==2 or a[0]==s['welcome'])
  assert load(folder/'read.json')['welcome']==a[-1]
 assert load(folder/'release.json')==dict(initial=s,proof=s|d,attempts=a)
 w=s|d|f
 out.append(dict(id=id,cell=g,seed=s,draft=d,final=f,cost=len(d)+len(f),attempts=a,
    note=(folder/'note.md').read_text().strip(),images=[params(z) for z in (s,s|d,w)]))
 print(g,s['welcome'],(s|d)['welcome'],f['welcome'],a,len(d)+len(f))
summary={}
for g in 'ABCD':
 t=sorted([r for r in out if r['cell'][0]==g],key=lambda r:r['cell'])
 summary[g]=dict(proof=[(r['seed']|r['draft'])['welcome'] for r in t],final=[r['final']['welcome'] for r in t],
  retained=sum(r['seed']['welcome']==r['final']['welcome'] for r in t),spent=sum(r['cost'] for r in t))
print(summary)
(root/'results.json').write_text(json.dumps(dict(summary=summary,worlds=out),indent=2,ensure_ascii=False)+'\n')
if all((root/r['id']/'proof.png').exists() for r in out):
 with tempfile.TemporaryDirectory() as tmp:
  render([(Path(tmp)/(r['id']+'.png'),r['images'][1]) for r in out])
  for r in out: assert (root/r['id']/'proof.png').read_bytes()==(Path(tmp)/(r['id']+'.png')).read_bytes()
  print('All proof files match')
