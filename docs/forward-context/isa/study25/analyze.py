import pandas as pd
import numpy as np
from pathlib import Path
import json
from study import scene,names,arms,SEEDS
a=pd.read_csv('trials.csv')
assert not a.duplicated(['seed','shock','arm','mask']).any()
assert (a.edits>=a.missing).all()
w=a.pivot(index=['seed','shock'],columns=['arm','mask'],values='edits')
assert not w.isna().any().any() and (w.loc[:,(slice(None),0)].max(axis=1)==w.loc[:,(slice(None),0)].min(axis=1)).all()
d=w['D'].to_numpy()
out=[]
for k in range(5):
    dif=np.concatenate([d[:,m]-d[:,m|1<<i] for m in range(32) if m.bit_count()==k for i in range(5) if not m&(1<<i)])
    out.append(dict(to=k+1,saved=dif.mean(),better=(dif>0).mean(),worse=(dif<0).mean(),same=(dif==0).mean()))
print(out)
# Resample seeds together, keeping all feasible shocks and arms paired.
f=a[a.depth==5].pivot(index=['seed','shock'],columns='arm',values='edits')
tot=f.groupby('seed').sum().reindex(range(SEEDS),fill_value=0)
counts=f.groupby('seed').size().reindex(range(SEEDS),fill_value=0)
rng=np.random.default_rng(25)
idx=rng.integers(0,SEEDS,(10000,SEEDS))
z={arm:tot[arm].to_numpy()[idx].sum(1)/counts.to_numpy()[idx].sum(1) for arm in arms}
def interval(x):return np.percentile(x,[2.5,97.5]).tolist()
boot={'reduction':interval(100*(1-z['D']/z['A'])),'interaction':interval(z['B']+z['C']-z['A']-z['D']),'randomPenalty':interval(z['R']-z['A'])}
print(boot)
bad=json.loads(Path('audit.json').read_text())['infeasible']
zero=sum(bool(scene(s,names.index(j))[2].sum(1).min()==0) for s,j in bad)
means=a.groupby(['depth','arm']).edits.mean().unstack()
outcome=a[a.depth==5].groupby('arm')[['edits','missing','probes','unattended']].sum()
assert len(bad)+len(f)==SEEDS*5
controls={n:pd.read_csv(n+'.csv').iloc[:,2:].mean().to_dict() for n in ['scan','stale','choices']}
stats=dict(feasible=len(f),infeasible=len(bad),noOption=zero,depth=means.to_dict('list'),totals=outcome.to_dict('index'),marginals=out,intervals=boot,controls=controls)
Path('summary.json').write_text(json.dumps(stats,indent=2)+'\n')
