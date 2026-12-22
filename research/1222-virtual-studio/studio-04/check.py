import json
from pathlib import Path as P
for d in ['images','play','combined','actions']:
 assert (P(d)/'initial.txt').read_text().strip()[:4]==(P(d)/'answer.txt').read_text().splitlines()[0].strip()
for p in [P('prior')/s/k for s in ['one','two'] for k in 'abc']+list(map(P,['elm','ash','oak','bay'])):
 a=json.loads((p/'audit.json').read_text())
 assert all(4<=int(k)<=7 for k in a['depth'])
 assert a['paths']==sum(a['depth'].values())==sum(a['ends'].values())
 print(p,a['paths'],len(a['ends']))
