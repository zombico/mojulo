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
def consistent(choice,human):
 return choice in ('person','pair') if human else choice=='empty'
for n,cell in enumerate(order,1):
 id=f'{n:02}'
 p=root/id
 assert load(p/'sheet.json')==s
 first=load(p/'first.json')
 d,f=changes(p/'draft.json'),changes(p/'final.json')
 assert 'welcome' in f and first['welcome'] in domain['welcome']
 log=load(p/'log.json')
 ops=[a for a,b in log]
 assert ops[0]=='open' and ops[-1]=='finish' and len(set(ops))==len(ops)
 refs={k:v for k,v in cards(cell).items() if k in ops}
 assert dict(log)==dict(open=first,proof=d,finish=f,**refs)
 w=s|d|f
 i=int(cell[1])-1
 row=dict(id=id,cell=cell,seed=s,first=first['welcome'],draft=d,final=f,cost=len(d)+len(f),
     refs=refs,ops=ops,note=(p/'note.md').read_text().strip(),
     history=consistent(w['welcome'],i//2),future=consistent(w['welcome'],i%2),
     images=[params(v) for v in (s,s|d,w)])
 out.append(row)
 print(cell,id,ops,row['first'],(s|d)['welcome'],f['welcome'],row['history'],row['future'],row['cost'])
summary={}
for g in 'ABCD':
 t=sorted([r for r in out if r['cell'][0]==g],key=lambda r:r['cell'])
 summary[g]=dict(initial=Counter(r['first'] for r in t),final=Counter(r['final']['welcome'] for r in t),
   changes=sum(r['first']!=r['final']['welcome'] for r in t),history=sum(r['history'] for r in t),
   future=sum(r['future'] for r in t),spent=sum(r['cost'] for r in t))
print(summary)
(root/'results.json').write_text(json.dumps(dict(summary=summary,worlds=out),indent=2,ensure_ascii=False)+'\n')
if all((root/r['id']/'proof.png').exists() for r in out):
 with tempfile.TemporaryDirectory() as tmp:
  render([(Path(tmp)/(r['id']+'.png'),r['images'][1]) for r in out])
  for r in out: assert (root/r['id']/'proof.png').read_bytes()==(Path(tmp)/(r['id']+'.png')).read_bytes()
  print('All proof files match')
