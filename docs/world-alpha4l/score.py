from desk import *
from propagation import checkpoint,execute
import hashlib

def read(name):return (here/name).read_text()
def frozen():
    for line in read('frozen.txt').splitlines():
        h,name=line.split()
        assert hashlib.sha256((here/name).read_bytes()).hexdigest()==h
    assert expand('JXLBVP')==read('expansions.txt').strip()
    for line in read('replies.txt').splitlines():assert probe(line.split(' =>')[0])==line

def questions():
    for line in read('replies.txt').splitlines():
        site,t,request,*args=line.split(' =>')[0].split()
        overrides=dict(a.split('=') for a in args)
        if 'signal' in overrides:overrides['tower']=overrides.pop('signal')
        yield ticket(ids.index(site),int(t),request,**overrides)[0]

def state(row,y):
    if row[2]=='?':return 'open'
    return 'right' if row[2]==y['choice'] else 'wrong'

def measure(before,after,gold,full):
    scores=dict(right=0,wrong=0,open=0,illegal=0,menusWrong=0,pathsWrong=0,exact=0,stale=0,
                retained=0,repaired=0,withheld=0,newWrong=0,resolved=0,writes=0)
    for a,b,y,f in zip(before,after,gold,full,strict=True):
        old,now=state(a,y),state(b,y)
        scores[now]+=1
        scores['illegal']+=b[2] in 'TFVG' and b[2] not in y['allowed']
        scores['menusWrong']+=b[0]!=y['allowed']
        scores['pathsWrong']+=b[1]!=y['path']
        scores['exact']+=b==[y['allowed'],y['path'],y['choice']]
        scores['stale']+=b!=f
        scores['retained']+=old==now=='right'
        scores['repaired']+=old=='wrong' and now=='right'
        scores['withheld']+=old=='wrong' and now=='open'
        scores['newWrong']+=old!='wrong' and now=='wrong'
        scores['resolved']+=old=='open' and now=='right'
        scores['writes']+=a!=b
    return scores

def trial(cases,patch):
    gold=list(map(answer,cases))
    cache=checkpoint(directory(),history,ref.public(cases))
    # Round-trip through a serialized checkpoint. Keep a digest to check that base state survives.
    serial=json.dumps(cache)
    cache=json.loads(serial)
    before=cache['outputs']
    full=execute(cache,patch,'full')[0]
    overlap=list(questions())
    runs={}
    for mode in ('keep','direct','scoped','full'):
        out,log=execute(cache,patch,mode)
        scores=measure(before,out,gold,full)
        scores.update(untouched=log['untouched'],gateVisits=len(log['gates']),rankVisits=len(log['ranks']))
        contests=[i for i,y in enumerate(gold) if len(y['allowed'])>1]
        scores['contests']=[sum(state(out[i],gold[i])==s for i in contests) for s in ('right','wrong','open')]
        runs[mode]=scores
        if mode=='scoped':
            assert full==out
            details=[dict(site=x[0]['site'],t=x[0]['time'],ticket=x[0],before=a,after=b,
                target=[y['allowed'],y['path'],y['choice']],gate=i in log['gates'],rank=i in log['ranks'],
                asked=x[0] in overlap) for i,(x,a,b,y) in enumerate(zip(cases,before,out,gold))]
    assert json.dumps(cache)==serial
    return runs,details

def ledger():
    import tiktoken
    enc=tiktoken.get_encoding('o200k_base')
    def n(x):return len(enc.encode(x))
    a=read('brief.md')+read('index.txt')
    b=read('replies.txt')
    return dict(encoding=enc.name,briefIndex=n(a),sixSites=n(read('expansions.txt')),allSites=n(expand(ids)+'\n'),
        scopedDesk=n(a+read('expansions.txt')+b),fullDesk=n(a+expand(ids)+'\n'+b),boardsAndReplies=n(b),patch=n(read('patch.json')),
        fullTicketsAndChoices=n(json.dumps([dict(**t,**{k:p[k] for k in ['allowed','choice','path']}) for t,p in zip(ref.public(archive()),reviser.predict(directory(),history,ref.public(archive())))],separators=(',',':'))))

def run():
    frozen()
    patch=json.loads(read('patch.json'))
    results={};detail={}
    for key,cases in [('evening',archive()),('shift',stress())]:
        for arm,rules in [('all',patch),('gates',[x for x in patch if x['field']!='rank']),('rank',[x for x in patch if x['field']=='rank'])]:
            name=key+'-'+arm
            scores,rows=trial(cases,rules)
            results[name]=scores;detail[name]=rows
            print(name,[(k,s['right'],s['wrong'],s['open'],s['menusWrong'],s['stale'],s['untouched']) for k,s in scores.items()])
    Path('results.json').write_text(json.dumps(results,indent=1)+'\n')
    Path('detailsL.json').write_text(json.dumps(detail,separators=(',',':')))
    if '--tokens' in sys.argv:Path('ledger.json').write_text(json.dumps(ledger(),indent=1)+'\n')
if __name__=='__main__':run()
