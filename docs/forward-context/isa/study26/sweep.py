from audit import audit
import csv,statistics as st
from engine import *
rows=[];logs={};summary=[]
for seed in range(N):
    world=make(seed)
    for variant in ['live','pause','replace','slow','fast','perfect','blind']:
        for speed in SPEEDS:
            for a in ('D' if variant in ['perfect','blind'] else ARMS):
                trace=[] if variant=='live' else None
                d=run(world,a,speed,variant,trace)
                rows.append(dict(seed=seed,variant=variant,speed=speed,arm=a,**d))
                if trace is not None:
                    assert sum(v.get('tokens',v.get('input',0)+v.get('output',0)) for v in trace)==d['used']
                    audit(trace,d,seed,speed,a)
                    if seed==0:logs[f'{a}-{speed}']=trace
for variant,speed,a in sorted(set((r['variant'],r['speed'],r['arm']) for r in rows)):
    group=[r for r in rows if (r['variant'],r['speed'],r['arm'])==(variant,speed,a)]
    assert len(group)==N
    med=lambda k:st.median(r[k] for r in group)
    times=[r['seconds'] for r in group]
    d=dict(variant=variant,speed=speed,arm=a,minimum=min(times),median=med('seconds'),maximum=max(times),
       budget=sum(r['stop']=='budget' for r in group),breach=sum(r['stop']=='breach' for r in group),
       surprises=sum(r['unannouncedBreach'] for r in group),tokens=med('used'),calls=med('calls'),
       local=med('localSteps'),projections=med('projectionSteps'),mae=med('mae'),
       reached5min=sum(t>=300 for t in times),replaced=sum(r['swaps'] for r in group))
    summary.append(d)
    if variant=='live' or a=='D':print(variant,speed,a,*list(d.values())[3:12],d['mae'],d['reached5min'])
for name,rs in [('runs',rows),('summary',summary)]:
    with open(name+'.csv','w') as f:
        w=csv.DictWriter(f,fieldnames=list(rs[0]),lineterminator='\n');w.writeheader();w.writerows(rs)
with open('messages.json','w') as f:json.dump(logs,f,indent=2)
