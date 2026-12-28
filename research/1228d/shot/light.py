from pathlib import Path as P
import csv,json
rows=list(csv.DictReader(open("main.csv")))
def read(view,n,frame=22):
 r=next(x for x in rows if x['scene']==view and x['name']==n and int(x['frame'])==frame)
 return {k:float(r[k]) for k in ['facing','away','contrast','far','clipped']}
# Keep a bright local hit. Prefer dark distant metal and separation of lit and unlit planes.
def score(m):
 return m['contrast']-2*m['far']-m['clipped'] if m['facing']>=25 else -100
trials={p.stem:read('D',p.stem) for p in sorted(P('entries').glob('*.json')) if p.stem[0]!='U'}
winner=max(trials,key=lambda k:score(trials[k]))
log=dict(winner=winner,training=trials,comparisons={v:{n:read(v,n) for n in ['stock',winner]} for v in sorted({r['scene'] for r in rows})})
print(winner,log['comparisons']['D'])
P('light.json').write_text(json.dumps(log,indent=2))
