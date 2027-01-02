"""Audit the four actual visits against the independently replayed ordinary traces."""
import json,sys,copy
from pathlib import Path
here=Path(__file__).resolve().parent
load=lambda p:json.loads(p.read_text())
a,b,proof=map(Path,sys.argv[1:4])
proofs=load(proof/'proof.json')
fixed=load(proof/'fixed.json')
for slot,name,edit in [('1','queue',dict(capacity=6)),('2','switch',dict(enabled=True))]:
    source=load(here/(name+'.json'))
    changed=copy.deepcopy(source)
    changed['model']['initial'].update(edit)
    baseline,variant=[json.loads(row['reply']) for row in fixed[name+'A']]
    for root in [a,b]:
        d=root/slot
        log=load(d/'log.json')
        assert len(log)<=6 and all(c['characters']==c['uncapped'] for c in log)
        def ops(c):
            x=json.loads(c['argv'][-1])
            return x.get('args',x)
        calls=[(ops(c),load(d/('reply%d.txt'%c['n']))) for c in log if c['exit']==0 and c['argv'][-1].startswith('{') and ('model' in ops(c) or 'set' in ops(c).get('work',{}))]
        if root==a:
            assert load(d/'initial-reply1.txt')==baseline
            assert [(q,r) for q,r in calls if 'model' in q]==[(source,baseline),(changed,variant)]
        else:
            original=load(d/'initial-reply1.txt')['from']
            (q,r),=[(q,r) for q,r in calls if 'set' in q.get('work',{})]
            assert q=={'work':{'from':original,'set':edit}}
            assert r['evidence']==dict(parent=original,**proofs[name]['evidence'])
            for handle,recipe,trace in [(original,source,baseline),(r['from'],changed,variant)]:
                path,=list((d/'work-v1').glob('*/'+handle))
                stored=load(path)['result']
                assert stored['recipe']==recipe and stored['measured']==trace
        print(name,root.name,len(log),'calls,',sum(c['exit']!=0 for c in log),'failures, verified')
