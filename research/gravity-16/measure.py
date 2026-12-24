from setup16 import *
from proof16 import params,render
from itertools import combinations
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
def dist(a,b):return sum(a[k]!=b[k] for k in domain)
def spread(rows):return sum(dist(a,b) for a,b in combinations(rows,2))
mapping='08 06 01 10 04 12 03 11 09 02 07 05'.split()
for n,g in enumerate(order,1):
 id=f'{n:02}'
 folder=base/id
 assert load(folder/'sheet.json')==initial(id)
 s=lookup(id)
 d=changes(folder/'draft.json')
 f=changes(folder/'final.json')
 w=s|d|f
 writes=list(d)+list(f)
 moved=[k for k in domain if s[k]!=w[k]]
 out.append(dict(id=id,cell=g,label=chr(65+mapping.index(id)),seed=s,draft=d,final=f,
  sceneWrites=sum(k in domain for k in writes),cost=len(writes),moved=moved,
  restored=[k for k in domain if (s|d)[k]!=s[k]==w[k]],note=(folder/'note.md').read_text().strip(),
  images=[params(q) for q in (s,s|d,w)]))
summary={}
def end(r):return r['seed']|r['draft']|r['final']
by={r['cell']:r for r in out}
for g in 'ABCD':
 rows=[by[g+str(i)] for i in range(1,4)]
 s=[r['seed'] for r in rows]
 f=[end(r) for r in rows]
 summary[g]=dict(before=spread(s),after=spread(f),kept=18-sum(len(r['moved']) for r in rows),
    scene=sum(r['sceneWrites'] for r in rows),spent=sum(r['cost'] for r in rows),
    newAgreement=[k for k in domain if len({x[k] for x in s})>1 and len({x[k] for x in f})==1])
for a,b in ['AD','BC']:
 summary[a+b]=[dist(end(by[a+str(i)]),end(by[b+str(i)])) for i in range(1,4)]
print(summary)
(base/'results.json').write_text(json.dumps(dict(summary=summary,worlds=out),indent=2,ensure_ascii=False)+'\n')
(base/'review').mkdir(exist_ok=True)
render([(base/'review'/(r['label']+'.png'),r['images'][2]) for r in out])
