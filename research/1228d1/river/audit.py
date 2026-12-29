import csv, json, pathlib
from statistics import mean
from pathlib import Path
frames={}
for p in sorted(Path('out').glob('??.csv')):
 rows=list(csv.DictReader(p.open()))
 if p.stem[-1]!='0':rows+=list(csv.DictReader(Path('out',p.stem+'-extra.csv').open()))
 assert len(rows)==(88 if p.stem[-1]=='0' else 528)
 view=frames[p.stem]={}
 for m in range(6 if p.stem[-1]!='0' else 1):
  vals=[a for a in rows if int(a['mode'])==m]
  prev=set()
  for i,a in enumerate(vals):
   current=set(a['active_ids'].split())
   assert int(a['frame'])==i
   assert len(current)==int(a['active'])
   assert int(a['wakes'])==(len(current-prev) if i else 0)
   assert int(a['gas'])==66*len(current)+33*int(a['wakes'])<=970
   prev=current
  sums={k:sum(float(a[k]) for a in vals) for k in vals[0] if k!='active_ids'}
  assert all(sum(int(a['gas']) for a in vals[t:t+11])<=10670 for t in range(78))
  e=sums['rgb_l1']/88/1555200;t=sums['delta_l1']/87/1555200
  top=max(vals,key=lambda a:int(a['switch8']))
  v=view[m]=dict(eligible=int(sums['eligible']),active=int(sums['active']),gas=int(sums['gas']),wakes=int(sums['wakes']),changed=int(sums['switch8']),strong=int(sums['switch24']),peak=int(top['switch8']),frame=int(top['frame']),mae=e,temporal=t,score=e+.65*t,original=sums['base_s'],relit=sums['relight_s']+sums['detail_s']+sums['policy_s'],full=sums['relight_s']+sums['full_s'],selection=sums['policy_s'],detail=sums['detail_s'])
  print(p.stem,m,*[round(a,5) for a in v.values()])
if len(frames)==6:
 for m in range(6):
  rows=[v[m] for k,v in frames.items() if k[-1]!='0']
  print('Total',m,{k:round(sum(x[k] for x in rows)/(4 if k in ('mae','temporal','score') else 1),6) for k in rows[0] if k not in ('peak','frame')})
 Path('study.json').write_text(json.dumps(frames,indent=1))
