from policy import schedule,src,root,json
import random,statistics

def score(ref,wakes):
    carried=ref[0]
    wrong=[]; late=[]; extra=[]; recover=[]; calls=[]
    for t,on in enumerate(wakes,1):
        if on:
            calls.append(t)
            if carried==ref[t]:extra.append(t)
            elif ref[t]==ref[t-1]:recover.append(t)
            carried=ref[t]
        if ref[t]!=ref[t-1] and not on:late.append(t)
        if carried!=ref[t]:wrong.append(t)
    return dict(calls=calls,missed=late,stale=wrong,extra=extra,recover=recover)

def run():
    rows=json.loads((root/'trace.json').read_text())
    ref={int(k):sorted(v) for k,v in json.loads((src/'review.json').read_text()).items()}
    choices=schedule(rows)
    def evaluate(steps,arm):
        return score(ref,[x['wakes'][arm] for x in steps])
    totals={a:evaluate(choices,a) for a in choices[0]['wakes']}
    # Exploratory guard, added after the four main arms were scored.
    guarded=[x['wakes']['inputs'] or rows[t]['state']['intent']!=rows[t-1]['state']['intent']
             for t,x in enumerate(choices,1)]
    totals['guard']=score(ref,guarded)
    raw=schedule(rows,False)
    unchecked={a:evaluate(raw,a) for a in ('inputs','relations')}
    phases=[score(ref,[t%4==p for t in range(1,len(rows))]) for p in range(4)]
    n=len(totals['relations']['calls'])
    samples=[]
    for seed in range(1000):
        ticks=set(random.Random(seed).sample(range(1,len(rows)),n))
        samples.append(score(ref,[t in ticks for t in range(1,len(rows))]))
    rand={k:statistics.mean(len(x[k]) for x in samples) for k in samples[0]}
    out=dict(totals=totals,unchecked=unchecked,phases=phases,randomMean=rand,decisions=choices,
        changes=[t for t in range(1,len(rows)) if ref[t]!=ref[t-1]],new=[x['new'] for x in rows])
    (root/'results.json').write_text(json.dumps(out,indent=1)+'\n')
    for a,v in {**totals,**{'unchecked '+a:v for a,v in unchecked.items()}}.items():
        print(a,{k:len(x) for k,x in v.items()},v['stale'])
    print(rand,len(out['changes']),sum(out['new'][1:]))
if __name__=='__main__':run()
