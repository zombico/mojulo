"""Run in a scratch directory. Predictions are always computed from public data."""
from worlds import *
from itertools import combinations
import json,hashlib,copy
from unittest.mock import patch
from collections import Counter

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def verify():
    assert digest(j/'steward.py')==(j/'frozen.txt').read_text().strip()
    for line in (root/'frozen.txt').read_text().splitlines():
        h,name=line.split()
        assert digest(root/name)==h,name

def changed(a,b):
    # Compare observable actions separately from the model's stated grouping.
    before=[x for x in a if x['contest']]
    after=[x for x in b if x['contest']]
    pairs=list(zip(before,after,strict=True))
    def label(x):return 'correct' if x['right'] else 'open' if x['open'] else 'wrong'
    matrix=Counter(label(x)+'-'+label(y) for x,y in pairs)
    other=[(x,y) for x,y in pairs if x['right'] and x['ticket']['site']!='X']
    return dict(flows=dict(matrix),otherCorrect=len(other),otherKept=sum(y['right'] for _,y in other),
                changed=sum(x['pred']['choice']!=y['pred']['choice'] for x,y in pairs),
                changedScopes=sum(x['pred']['scope']!=y['pred']['scope'] for x,y in pairs))

def partition(probes,history):
    out=ref.predict(probes,history)
    links=set(); true=set()
    for i,k in combinations(range(len(out)),2):
        if out[i]['scope']==out[k]['scope']:links.add((i,k))
        if probes[i][1]==probes[k][1]:true.add((i,k))
    at9=[ids[i] for i in range(15) if out[i]['scope']==out[ids.index('X')]['scope']]
    return dict(valid=len(links&true),extra=len(links-true),missing=len(true-links),railPeers=''.join(at9)),links

def view(rows):
    return {s:dict(C=sum(x['right'] for x in rows if x['contest'] and x['ticket']['site']==s),
                   W=sum(not (x['right'] or x['open']) for x in rows if x['contest'] and x['ticket']['site']==s),
                   O=sum(x['open'] for x in rows if x['contest'] and x['ticket']['site']==s)) for s in ids}

def experiment(agent,changes,selector=None,fixed=None):
    cases,boards,history,extra=[remap(f(),changes) for f in (archive,pool,teaching,stress)]
    probes=remap([ticket(i,t,sites[i][3]) for t in (9,12,19,24) for i in range(15)],changes)
    log=[];replies=[];previous=None
    with patch.object(ref,'steward',agent):
        for n in range(7):
            stats,rows=ref.assess(cases,history)
            groups,links=partition(probes,history)
            item=dict(contests=stats['contests'],all=stats['all'],groups=groups,bySite=view(rows),
                      unseen=stats['unseen']['total'])
            if previous is None:
                initial=rows; initialLinks=links
            else:
                item.update(delta=changed(previous,rows),added=len(links-last),removed=len(last-links))
            log.append(item)
            previous=rows; last=links
            if n==6:break
            if fixed is not None:
                if n>=len(fixed):break
                idx=boards.index(fixed[n])
            else:
                args=(directory(),list(map(answer,history)),ref.public(boards),ref.public(cases))
                saved=copy.deepcopy(args)
                idx=selector(*args)
                assert args==saved
                if idx is None:break
                assert type(idx)==int and 0<=idx<len(boards)
            q=boards.pop(idx)
            replies.append(q);history.append(q)
        audit,_=ref.assess(extra,history)
    return dict(questions=list(map(answer,replies)),log=log,shift=audit['contests'],shiftAll=audit['all'],
        overall=changed(initial,rows),linksChanged=len(links^initialLinks)),replies

def token_sizes(results):
    import tiktoken
    enc=tiktoken.get_encoding('o200k_base')
    def size(x):return len(enc.encode(x if isinstance(x,str) else json.dumps(x,separators=(',',':'))))
    packet=dict(places=directory(),examples=list(map(answer,teaching())),questions=ref.public(pool()))
    sizes=dict(encoding=enc.name,packet=size(packet),packetIndented=size(json.dumps(packet,indent=1)),
        tickets=size(ref.public(archive())),arms={})
    for tag,path,code in [('4J',j,'steward.py'),('4K',root,'reviser.py')]:
        sizes[tag]={name:size((path/f).read_text()) for name,f in [('brief','brief.md'),('policy',code),('reading','reading.md')]}
    for tag,v in results['Original'].items():
        q=v['questions']
        sizes['arms'][tag]=dict(boards=size([{k:v for k,v in x.items() if k not in ('allowed','choice','path')} for x in q]),
            fullResponses=size(q),answersOnly=size([[x[k] for k in ('allowed','choice','path')] for x in q]))
    return sizes

def run():
    verify();check()
    import reviser
    old=ref.steward
    results={}
    for name,changes in worlds.items():
        a,questions=experiment(old,changes,old.ask)
        b,_=experiment(reviser,changes,reviser.ask)
        c,_=experiment(reviser,changes,reviser.ask_uncertain)
        d,_=experiment(reviser,changes,fixed=questions)
        runs={'4J':a,'4K':b,'Uncertainty':c,'Same replies':d}
        if name in ('Original','Rail'):
            probe=next(x for x in remap(pool(),changes) if x[0]['site']=='X' and x[0]['time']==9 and x[2]=='GT')
            for label,agent in [('Probe J',old),('Probe K',reviser)]:
                runs[label]=experiment(agent,changes,fixed=questions[:5]+[probe])[0]
        results[name]=runs
        for tag,v in runs.items():
            s=v['log'][-1];r=s['contests']
            print(name,tag,r['right'],r['wrong'],r['open'],s['all']['illegal'],v['linksChanged'],s['groups']['railPeers'],flush=True)
    return results
if __name__=='__main__':
    results=run()
    Path('runs.json').write_text(json.dumps(results,separators=(',',':')))
    if '--tokens' in sys.argv:Path('tokens.json').write_text(json.dumps(token_sizes(results),indent=2)+'\n')
