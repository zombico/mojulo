import json,runpy,statistics
from pathlib import Path
from controls import usage
def trials():
 d={}
 for a in ['M','N','P']:
  plan=runpy.run_path(a+'/policy.py')['plan']
  d[a]=[]
  for v in [0,1]:
   probes=json.loads(Path('probe%d.json'%v).read_text())
   avg=[list(map(statistics.mean,zip(*probes)))]*6
   d[a].append({k:plan(p) for k,p in [('flat',avg),('reverse',probes[::-1]),('atFloor',[[x if x>.04 else 0 for x in row] for row in probes])]})
 return d
if __name__=='__main__':
 results=trials()
 Path('counter.json').write_text(json.dumps(results))
 for k,x in results.items():print(k,x)
