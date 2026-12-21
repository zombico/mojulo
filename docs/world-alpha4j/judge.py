import copy,random,statistics,hashlib
from packet import *
import steward
places=directory()
orders=[''.join(p) for p in itertools.permutations('FGTV')]
def preference(o,e):
    return min(e,key=o.index) if e else '-'
def public(cases):return [x[0] for x in cases]
def normalized(r):return json.dumps(r,sort_keys=True)
def predict(cases,history):
    args=(places,[answer(x) for x in history],public(cases))
    frozen=copy.deepcopy(args)
    out=steward.predict(*args)
    assert frozen==args and len(out)==len(cases)
    for p in out:
        assert isinstance(p['scope'],str) and p['scope'] and isinstance(p['why'],str)
        assert p['path'] in ('required','unknown','none')
        assert p['choice'] in list('TFVG-?')
        assert set(p['allowed'])<=set('TFVG')
    return out
def interview(cases):
    known=teaching()
    boards=pool()
    replies=[]
    for _ in range(6):
        args=(places,[answer(x) for x in known],public(boards),public(cases))
        frozen=copy.deepcopy(args)
        n=steward.ask(*args)
        assert args==frozen
        if n is None:break
        assert type(n)==int and 0<=n<len(boards)
        x=boards.pop(n)
        replies.append(x);known.append(x)
    return replies
def remaining(history,split=False):
    groups={}
    def group(x):return (x[1],x[0]['site'] if split else '')
    for x in history:
        g=group(x)
        groups[g]=[p for p in groups.get(g,orders) if preference(p,x[2])==answer(x)['choice']]
        assert groups[g]
    return lambda x:''.join(sorted({preference(p,x[2]) for p in groups.get(group(x),orders)}))
def assess(cases,history):
    out=predict(cases,history)
    seen={normalized(x[0]) for x in history}
    grouped,split=remaining(history),remaining(history,True)
    rows=[]
    for x,p in zip(cases,out):
        y=answer(x);e=x[2];v=p['choice']
        allowed=''.join(sorted(set(p['allowed'])))
        rows.append(dict(ticket=x[0],key=x[1],correct=y['choice'],allowed=e,path=x[3],pred=p,
            same=normalized(x[0]) in seen,contest=len(e)>1,right=v==y['choice'],open=v=='?',
            illegal=v in 'FTGV' and v not in e,menu=allowed==e,route=p['path']==x[3],
            supported=grouped(x)==v,fine=split(x)==v,possible=grouped(x),local=split(x)))
    def stats(rs):
        counts={k:sum(r[k] for r in rs) for k in ['menu','route','right','open','illegal','supported','fine']}
        counts['total']=len(rs)
        counts['wrong']=len(rs)-counts['right']-counts['open']
        counts['exact']=sum(r['menu'] and r['route'] and r['right'] for r in rs)
        counts['forced']=sum(len(r['possible'])==1 for r in rs)
        return counts
    return dict(all=stats(rows),contests=stats([r for r in rows if r['contest']]),
                unseen=stats([r for r in rows if not r['same'] and r['contest']])),rows
def partitions(history):
    probes=[ticket(i,t,sites[i][3]) for t in (9,12,19,24) for i in range(15)]
    guesses=predict(probes,history)
    def score(indices):
        tp=fp=fn=tn=0
        for i,j in indices:
            match=probes[i][1]==probes[j][1]
            shared=guesses[i]['scope']==guesses[j]['scope']
            if shared and match:tp+=1
            elif shared:fp+=1
            elif match:fn+=1
            else:tn+=1
        return dict(sharedCorrect=tp,overShared=fp,underShared=fn,separateCorrect=tn,
                    precision=tp/(tp+fp) if tp+fp else None,recall=tp/(tp+fn) if tp+fn else None)
    pairs=list(itertools.combinations(range(60),2))
    return dict(all=score(pairs),temporal=score([(i,j) for i,j in pairs if i%15==j%15]),
        sites=[dict(site=x[0]['site'],time=x[0]['time'],expected=x[1],scope=p['scope']) for x,p in zip(probes,guesses)])
def run():
    code=hashlib.sha256((src/'steward.py').read_bytes()).hexdigest()
    assert code==(src/'frozen.txt').read_text().strip()
    cases=archive(); replies=interview(cases)
    assert replies==interview(cases)
    history=teaching()+replies
    scores=[];details=[]
    for n in range(len(replies)+1):
        counts,rows=assess(cases,teaching()+replies[:n]);scores.append(counts);details.append(rows)
    audit,extra=assess(stress(),history)
    parts=partitions(history)
    summary=dict(digest=code,approved=len(teaching()),questions=[answer(x) for x in replies],scores=scores,
        stress=audit,groups={k:parts[k] for k in ('all','temporal')})
    print('trajectory',[(a['contests']['right'],a['contests']['wrong'],a['contests']['open']) for a in scores])
    print(scores[-1],audit,summary['groups'],flush=True)
    draws=[]
    for seed in range(50):
        h=teaching()+random.Random(seed).sample(pool(),len(replies))
        draws.append(assess(cases,h)[0]['contests'])
    summary['randomMean']={k:statistics.mean(d[k] for d in draws) for k in draws[0]}
    summary['randomWins']=sum(d['right']>scores[-1]['contests']['right'] for d in draws)
    print(summary['randomMean'])
    (src/'results.json').write_text(json.dumps(summary,indent=1)+'\n')
    (src/'groups.json').write_text(json.dumps(parts['sites'],indent=1)+'\n')
    Path('details.json').write_text(json.dumps(dict(history=details,extra=extra)))
if __name__=='__main__':run()
