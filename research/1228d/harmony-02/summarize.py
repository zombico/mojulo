"""Validate the geometry allowance and print comparison rows from replay logs."""
import json,sys
from pathlib import Path
def load(path):
 return json.loads((Path(path)/'log.json').read_text())
if __name__=='__main__':
 groups=[load(name) for name in sys.argv[1:]]
 assert len(groups)>=2 and all(len(g)==len(groups[0]) for g in groups)
 print('view,u,light,pages,'+','.join('draws'+str(i) for i in range(len(groups)))+','+','.join('triangles'+str(i) for i in range(len(groups))))
 for row in zip(*groups):
  ref=row[0]
  assert ref['art']==2 and not ref['enabled']
  for r in row:
   assert r['api']=='WebGPU' and r['triangles']>0 and not r['faults']
   assert r['rock']=={'added':5760,'inverted':0,'count':4900} and r['art']==2
   assert all(r[k]==ref[k] for k in ['shot','pages','limit','light'])
   assert r['pages']<=r['limit']
   omitted=ref['draws']-r['draws']
   assert omitted in (0,1)
   assert 0<=r['triangles']-ref['triangles']+7000*omitted<=5760
   assert sum(n for role,n in r['bill'])<=5760
  print(*ref['shot'],ref['pages'],*(r['draws'] for r in row),*(r['triangles'] for r in row),sep=',')
