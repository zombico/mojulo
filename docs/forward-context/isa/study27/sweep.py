from engine import *
import csv,sys,gc,platform,statistics as st
from pathlib import Path
def write(name,rows):
    with open(name,'w') as f:
        out=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        out.writeheader();out.writerows(rows)
def sweep():
    rows=[];sample={};timing=[]
    configs=[(2,4,64),(4,4,64),(8,4,16),(4,1,16),(4,24,16)]
    for workers,lag,count in configs:
        for seed in range(count):
            w=create(seed);events,H,_,paid=w
            assert paid<=CAP
            ref=reference(w,lag)
            # Cross-check the token meter, controller and conservation over all reservoirs.
            assert paid==tokens(brief)+sum(len(enc.encode_ordinary(q))+len(enc.encode_ordinary(ans)) for *_,q,ans in events)
            for t,g,v,d,q,ans in events:
                r=json.loads(q)
                assert json.loads(ans)==dict(at=t,gate=g,release=3*int(r['high']))
            for i in range(N):
                assert 24+sum(w[2][i])+sum(x[2]-x[1] for x in ref[i])==ref[i][-1][0]
            arms=list('ABCDX')
            random.Random(seed+3000).shuffle(arms)
            for a in arms:
                wall=time.perf_counter_ns();cpu=time.process_time_ns()
                hist,metrics=simulate(w,lag,a,workers)
                cpu=time.process_time_ns()-cpu;wall=time.perf_counter_ns()-wall
                timing.append(dict(seed=seed,workers=workers,lag=lag,arm=a,cpuNs=cpu,wallNs=wall,
                    measuredRegionTicksPerSecond=round(N*H*1e9/wall,2)))
                mismatch=0;first=H
                for i in range(N):
                    assert len(hist[i])==H
                    if hist[i]!=ref[i]:
                        for t,(x,y) in enumerate(zip(hist[i],ref[i])):
                            if x!=y:mismatch+=1;first=min(first,t)
                if a!='X':assert mismatch==0,(a,seed,first)
                if a in 'ABC':assert metrics['late']==0
                if a=='D':assert metrics['badGuess']==metrics['rollback']
                rows.append(dict(workers=workers,lag=lag,seed=seed,arm=a,H=H,tokens=paid,calls=len(events),
                    mismatch=mismatch,exactPrefix=first,**metrics))
            if seed==0 and lag==4 and workers==4:
                sample['brief']=brief;sample['packets']=events
                for arm in arms:
                    log=[];simulate(w,lag,arm,workers,log=log);sample[arm]=log
        print(workers,lag,count,flush=True)
    write('runs.csv',rows);write('timing.csv',timing)
    Path('trace.json').write_text(json.dumps(sample,indent=2)+'\n')
    summarize(rows,timing,configs)
def summarize(rows,timing,configs):
    summary=[]
    for workers,lag,count in configs:
        groups={a:sorted([r for r in rows if r['workers']==workers and r['lag']==lag and r['arm']==a],key=lambda z:z['seed']) for a in 'ABCDX'}
        for a,rs in groups.items():
            ts=[r for r in timing if r['workers']==workers and r['lag']==lag and r['arm']==a]
            med=lambda k:st.median(r[k] for r in rs)
            speed=lambda b:round(st.median(x['slots']/r['slots'] for x,r in zip(groups[b],rs)),4)
            passed=sum(r['mismatch']==0 for r in rs)
            summary.append(dict(workers=workers,lag=lag,arm=a,passes=passed,n=count,
                rate=round(st.median(r['H']*1000/SLOT/r['slots'] for r in rs),3),vsFixed=speed('A'),vsBarrier=speed('B'),
                slots=med('slots'),tokens=med('tokens'),horizon=med('H'),prefix=med('exactPrefix'),
                errors=med('mismatch'),rollbacks=med('rollback'),redo=med('replayed'),descendants=med('downstream'),
                redoPct=round(100*st.median(r['replayed']/N/r['H'] for r in rs),2),
                waits=med('waits'),checks=med('checks'),
                regionTicksPerToken=round(st.median(r['exactPrefix']*N/r['tokens'] for r in rs),3),
                wallMs=round(st.median(t['wallNs'] for t in ts)/1e6,3),
                cpuMs=round(st.median(t['cpuNs'] for t in ts)/1e6,3),
                regionTicksPerRealSecond=round(st.median(t['measuredRegionTicksPerSecond'] for t in ts))))
    write('summary.csv',summary)
if __name__=='__main__':sweep()
