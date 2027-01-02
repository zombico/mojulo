"""Audit the three revisions in each recorded visit against the actual saved evidence."""
import sys,hashlib,json
from replay import apply
from pathlib import Path
here=Path(__file__).resolve().parent
load=lambda path:json.loads(path.read_text())
def fields(expr):
    if isinstance(expr,list):
        for part in expr[1:]:yield from fields(part)
    elif isinstance(expr,str):yield expr
def closure(outputs,model):
    keys=set(outputs)
    pending=list(keys)
    while pending:
        for ref in fields(model['next'].get(pending.pop())):
            if ref not in keys:
                keys.add(ref)
                pending.append(ref)
    return {k:{name:v for name,v in model[k].items() if name in keys} for k in ['initial','next']}
for seat,name in [('1','meter'),('2','press')]:
    fixture=load(here/(name+'.json'))
    common=None
    for root in map(Path,sys.argv[1:]):
        folder=root/seat
        assert (folder/'turn').read_text()=='3'
        refs=[load(folder/f'initial-reply{n}.txt')['from'] for n in range(1,5)]
        if common:assert refs==common
        common=refs
        bodies={p.name:p.read_bytes() for p in (folder/'work-v1').glob('*/work_*')}
        assert sorted(refs)==sorted(bodies)
        for key,data in bodies.items():
            assert key=='work_'+hashlib.sha256(data).hexdigest()
        base=json.loads(bodies[refs[0]])['result']
        assert base['recipe']==fixture['start']
        answers={}
        seen={k:set() for k in refs[1:]}
        log=load(folder/'log.json')
        assert len(log)<=6
        for c in log:
            assert c['characters']==c['uncapped']
            if c['exit']:continue
            args=json.loads(c['argv'][-1])
            if 'manual' in args:continue
            work=args.get('args',args)['work']
            assert set(work)=={'from','ask'}
            ref=work['from']
            ask=work['ask']
            stored=json.loads(bodies[ref])
            ev=stored['evidence']
            reply=folder/f"reply{c['n']}.txt"
            assert reply.stat().st_size<=ask.get('bytes',4096)
            raw=load(reply)
            if raw.get('form')=='quote':continue
            key=ask.get('since',ask.get('against'))
            current=apply(answers[key] if key else None,raw)
            if 'anchor' in raw:answers[raw['anchor']]=current
            if 'ticket' in raw:answers[raw['ticket']]=current
            assert current['parent']==ev['parent']==refs[0]
            assert current['changed']==ev['changed']==fixture['edits'][refs.index(ref)-1]
            assert current['previous']=={k:base['recipe']['model']['initial'][k] for k in ev['changed']}
            assert current['checkedSteps']==ev['checkedSteps']==current['steps']+1
            assert current['steps']==base['measured']['steps'] and current['every']==base['measured']['every']
            outputs=ask.get('outputs',base['observe'])
            assert current['effects']=={k:ev['effects'][k] for k in outputs}
            if ask['need']=='why':
                assert current['form']=='dependencies'
                for k,v in closure(outputs,stored['result']['recipe']['model']).items():
                    assert current['rules'][k]==v
            else:assert current['form']=='difference'
            seen[ref].update(outputs)
        assert all(set(fixture['outputs'])<=s for s in seen.values())
        print(name,root.name,len(log),'calls',len(answers),'acknowledgeable answers, three complete rounds')
