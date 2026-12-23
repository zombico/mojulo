"""Exploratory policy: a hard floor on all three rain bearings."""
from addresses import *
from evaluate import review
import random
def conditions():
    rng=random.Random(38052)
    return [[round(rng.uniform(.55,3.3),3),round(rng.uniform(-54,54),2),round(rng.uniform(-.32,.32),3)]for i in range(64)]
def ok(x):return min(x[:3])*100>=80*117
def check(data,queries):
    d=connect(':memory:');setup(d)
    counts=dict(n=0,plain_below=0,guard_below=0,replaced=0,deferred=0,avoidable=0,optimal=0,feasible=0)
    logs=[]
    for j,w in enumerate(queries):
        event(d,'wind',wire(w));lease=attach(d)
        with tx(d):
            r=row(d);require(lease==r['lease'],'stale');s=load(r['seed'])
            for g in goals:
                f=fetch(d,w,g,'nearest',j)
                options={codes[i%256]:data[j][i%256] for i in f['ids']}
                plain=review(s,options,g)['candidate']
                safe={k:v for k,v in options.items()if ok(v)}
                choice=review(s,safe,g)['candidate'] if safe else None
                if choice:assert ok(options[choice])
                logs.append([j,g,plain,choice])
            d.execute("UPDATE resident SET phase='asleep',seed=?,lease=lease+1 WHERE world=?",(wire(s),WORLD))
    for j,g,p,c in logs:
        base=dict(zip(codes,data[j]));all_ok=[utility(x,g)for x in base.values() if ok(x)]
        counts['n']+=1
        counts['plain_below']+=not ok(base[p])
        counts['guard_below']+=bool(c and not ok(base[c]))
        counts['replaced']+=bool(c and c!=p)
        counts['deferred']+=not c
        counts['avoidable']+=bool(not c and all_ok)
        counts['feasible']+=bool(all_ok)
        counts['optimal']+=bool(c and abs(utility(base[c],g)-max(all_ok))<1e-8)
    return counts,logs
if __name__=='__main__':
    qs=conditions()
    assert len(set(map(tuple,qs+train+test)))==164
    Path('guardweather.json').write_text(wire(qs))
    if Path('guarddata.json').exists():
        stats,logs=check(read('guarddata'),qs)
        print(stats)
        Path('guardresults.json').write_text(wire(dict(summary=stats,log=logs)))
