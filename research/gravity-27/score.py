from setup import *
cases='base swap gate path watch link'.split()
def oracle(r,c):
 target=r['pier']
 if c=='swap':target='Stone' if target=='Reed' else 'Reed'
 edges=[('tower','arch',8),('arch','Reed',12),('arch','Stone',11 if c=='path' else 14)]
 if c=='link':edges.append(('Stone','Reed',1))
 dist=dict(tower=11 if c=='watch' else 10,arch=99,Reed=99,Stone=99)
 for _ in range(3):
  for u,v,t in edges:
   dist[u]=min(dist[u],dist[v]+t)
   dist[v]=min(dist[v],dist[u]+t)
 return dict(arrival='06:'+str(dist[target]),board=dist[target]<=(32 if c=='gate' else 30))
import string
out=[]
for i in string.ascii_lowercase[:24]:
 tag,r,s=packet(i)
 assert Path(i,'inherited.txt').read_text()==s
 path=Path(i,'answer.json')
 if not path.exists():continue
 ans=json.loads(path.read_text())
 assert set(ans)==set(cases)
 record=dict(id=i,tag=tag,world=r['k'],seed=s.strip(),tests=[])
 for c in cases:
  gt=oracle(r,c)
  a=ans[c]
  assert type(a['board']) in (bool,type(None))
  if len(a['reason'].split())>32:print('long reason',i,c)
  grade='error' if any(a[k]!=None and a[k]!=v for k,v in gt.items()) else 'open' if any(a[k]==None for k in gt) else 'exact'
  record['tests'].append(dict(case=c,truth=gt,answer=a,grade=grade))
 out.append(record)
 print(i,r['k'],''.join({'exact':'+','open':'?','error':'X'}[x['grade']] for x in record['tests']))
if len(out)==24:Path('results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
