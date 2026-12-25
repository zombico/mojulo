import sys
mode=sys.argv[1]
from pathlib import Path
import json
s=json.load(open('start/settlement.json'))['data']['site']
allcases=[]
for t in (0,2,3):
 adj={p['id']:[] for p in s['points']}
 for a,b,h in s['paths']:
  if h>t:adj[a].append(b);adj[b].append(a)
 def walk(path):
  won=path[-1]=='light' and 'rose' in path and 'cobalt' in path
  rest=(7 if mode=='new' and t==3 else 8)-(len(path)-1)
  opts={}
  if not won and rest:
   for p in adj[path[-1]]:
    opts[p]=walk(path+[p])
  n=1 if won else sum(o[0] for o in opts.values())
  d=0 if won else min([o[1]+1 for o in opts.values() if o[0]] or [99])
  a=max([o[2] for o in opts.values()] or [len(set(path)) if won else 0])
  allcases.append(dict(tide=t,walk=path,won=won,opts=opts,n=n,d=d,a=a))
  return n,d,a
 print(t,walk(['slip']),len(allcases))
Path(mode+'.json').write_text(json.dumps(allcases,separators=(',',':')))
