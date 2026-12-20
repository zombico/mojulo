"""One-minute fork experiment. Run next to Study 27 engine.py."""
from engine import create, reference, graph, N
from itertools import product
from functools import cache
from time import perf_counter
from statistics import median
import json
def compare(seed,lag=4,H=60,decision=8):
    rain=create(seed)[2]
    plans=list(product([0,3],repeat=4))
    independent=[reference(([(decision,i,v) for i,v in enumerate(plan)],H,rain,0),lag) for plan in plans]
    parents=graph(lag)
    masks=[1<<i for i in range(4)]
    for i in range(4,N):
        mask=0
        for parent,_ in parents[i]:
            mask |= masks[parent]
        masks.append(mask)
    @cache
    def region(i,key):
        series=[];level=24
        inputs=[(region(p,key&masks[p]),delay) for p,delay in parents[i]]
        for t in range(H):
            incoming=0
            for src,d in inputs:
                if t>=d:incoming+=src[t-d][1]
            level+=rain[i][t]+incoming
            release=level//6+(3 if t==decision and i<4 and key&(1<<i) else 0)
            release=min(level,release);level-=release
            series.append((level,release,incoming))
        return series
    # Both modes use the identical evaluator. Only cross-plan reuse changes.
    def measure(shared):
        region.cache_clear()
        start=perf_counter()
        combined=[]
        computed=0
        for plan in plans:
            if not shared:region.cache_clear()
            code=sum((1<<i) for i,x in enumerate(plan) if x)
            before=region.cache_info().misses
            combined.append([region(i,code&masks[i]) for i in range(N)])
            computed+=region.cache_info().misses-before
        elapsed=perf_counter()-start
        assert independent==combined
        assert computed==(24 if shared else 128)
        return elapsed
    times={flag:measure(flag) for flag in [bool(seed%2),not bool(seed%2)]}
    region.cache_clear()
    return times[False],times[True]
if __name__=='__main__':
    trials=[compare(s) for s in range(64)]
    print(json.dumps(dict(worlds=64,alternatives=16,ticks=60,referenceRegionHistories=128,sharedRegionHistories=24,
        exactRegionTicks=64*16*60*8,medianWallRatio=median(a/b for a,b in trials)),indent=2))
