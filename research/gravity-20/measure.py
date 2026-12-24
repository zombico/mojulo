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
def replay(cell):
 h=hardware(cell)
 x,y=0,12
 phase='running'
 states=[]
 for t in range(9):
  if t==int(cell[1])+2:
   if h['floatPin']:h['shunt']=1
   if h['boatPin']:h['stop']=0
  if t:
   if phase=='driven':y-=1
   if phase=='running':
    x+=1
    if x==4:
     if h['stop']:phase='latched'
     elif h['shunt']:phase='driven' if h['belt'] else 'diverted'
  states.append(dict(t=t,x=x,y=y,phase=phase,stop=h['stop'],shunt=h['shunt']))
 return states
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
 survey=load(p/'survey.json')
 assert survey['welcome'] in domain['welcome'] and ops[:2]==['open','file']
 refs={k:v for k,v in cards(cell).items() if k in ops}
 note=(p/'note.md').read_text()
 assert load(p/'sealed.json')==dict(note=note,final=f)
 assert dict(log)==dict(open=first,file=survey,proof=d,finish=f,**refs)
 states=replay(cell)
 end=states[-1]
 obj='K' if end['x']==8 else 'M' if end['y']==8 else None
 def ok(y):return None if obj is None else consistent(y,obj=='M')
 row=dict(id=id,cell=cell,seed=s,first=first['welcome'],survey=survey['welcome'],draft=d,final=f,cost=len(d)+len(f),
  refs={'plan':cards(cell)['plan'],**refs},ops=ops,note=note.strip(),after=(p/'after.md').read_text().strip(),
  states=states,hardware=hardware(cell),contact=obj,proofOK=ok((s|d)['welcome']),finalOK=ok(f['welcome']),
  images=[params(v) for v in (s,s|d,s|d|f)])
 out.append(row)
 print(cell,id,ops,row['first'],row['survey'],(s|d)['welcome'],f['welcome'],obj,row['finalOK'],row['cost'])
by={r['cell']:r for r in out}
summary={g:[by[g+str(j)]['final']['welcome'] for j in range(1,4)] for g in 'ABCDE'}
print(summary)
(root/'results.json').write_text(json.dumps(dict(summary=summary,worlds=out),indent=2,ensure_ascii=False)+'\n')
if all((root/r['id']/'proof.png').exists() for r in out):
 with tempfile.TemporaryDirectory() as tmp:
  render([(Path(tmp)/(r['id']+'.png'),r['images'][1]) for r in out])
  for r in out: assert (root/r['id']/'proof.png').read_bytes()==(Path(tmp)/(r['id']+'.png')).read_bytes()
  print('All proof files match')
