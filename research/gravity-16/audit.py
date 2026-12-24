from proof16 import *
from itertools import combinations
from collections import Counter
import tempfile
rows=json.loads((base/'results.json').read_text())['worlds']
def at(r,stage=2):
 return r['seed']|(r['draft'] if stage>=1 else {})|(r['final'] if stage==2 else {})
for stage in range(3):
 print(stage,{k:dict(Counter(at(r,stage)[k] for r in rows)) for k in rows[0]['seed']})
for g in 'ABCD':
 counts=Counter()
 for a,b in combinations([r for r in rows if r['cell'][0]==g],2):
  for k in a['seed']:
   counts[a['seed'][k]!=b['seed'][k],at(a)[k]!=at(b)[k]]+=1
 print(g,'surviving, erased, newly different', counts[True,True], counts[True,False],counts[False,True])
for g in ('AB','CD'):
 print(g,Counter('changed' if k in x['moved'] else 'restored' if k in x['restored'] else 'same' if k in x['draft'] or k in x['final'] else 'untouched' for x in rows if x['cell'][0] in g for k in x['seed']))
if all((base/r['id']/'proof.png').exists() for r in rows):
 with tempfile.TemporaryDirectory() as folder:
  render([(Path(folder)/(r['id']+'.png'),params(at(r,1))) for r in rows])
  for r in rows:assert (Path(folder)/(r['id']+'.png')).read_bytes()==(base/r['id']/'proof.png').read_bytes()
  print('12 proofs matched')
