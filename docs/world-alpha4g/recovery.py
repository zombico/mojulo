"""Exploratory adapters after the original test. Never change the frozen watch."""
from trial import read,src,prev,Path,score,json

def support(reasons):
    tags=set()
    for r in reasons:
        for name,key in [('stalls','cloth'),('river','water'),('bridge','bridge'),
                         ('belfry','signal'),('water stair','stair')]:
            if name in r: tags.add(key)
    return tags

def replay(log,ref,judgments=None):
    before=set()
    held=set()
    silent=[]
    withdrawn={}
    calls=[]
    for x in log:
        t=x['t']
        after=support(x['reasons'])
        lost=before-after
        calls.append(x['wake'] or bool(lost))
        if x['wake']:
            held=set(ref[t] if judgments is None else judgments[t-1])
        elif lost & held:
            withdrawn[t]=sorted(lost & held)
            held-=lost
        silent.append(sorted(held))
        before=after
    return dict(on_clear=score(ref,calls),withdrawn=withdrawn,
                stale=[t for t,v in enumerate(silent,1) if v!=ref[t]],held=silent)
if __name__=='__main__':
    ref=read(prev/'review.json')
    results=replay(read(Path('trial.json'))['log'],[sorted(ref[str(i)]) for i in range(33)])
    actual=replay(read(Path('trial.json'))['log'],[sorted(ref[str(i)]) for i in range(33)],read(Path('assessment.json'))['actual'])
    results['actual']={k:actual[k] for k in ('withdrawn','stale','held')}
    print(results['actual'])
    Path('recovery.json').write_text(json.dumps(results,indent=1)+'\n')
