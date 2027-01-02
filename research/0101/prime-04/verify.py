"""Verify the archived requests, independent charge estimates and receipt relationships."""
from pathlib import Path
import json
from costs import cost,translate
here=Path(__file__).resolve().parent
def read(p):return json.loads((here/p).read_text())
results=read('results.json')
assert len(results)==4
assert {(v['arm'],v['port']) for v in results.values()}=={(a,b) for a in ['base','current'] for b in ['CLI','MCP']}
for slot,rec in sorted(results.items()):
    requests=read('requests/'+slot+'.json')
    assert rec['unchanged']==4
    calls=rec['operations']
    assert len(calls)<=6 and all(c['n']==i+1 for i,c in enumerate(calls))
    assert len(calls)==6 and all(c['characters']<=12000 for c in calls)
    assert len(rec['paintings'])==1 and not rec['pairs']
    shot,=rec['paintings'].values()
    assert shot['timeVerified'] and not shot['parts']
    current=rec['arm']=='current'
    guide=calls[1 if current else 2]
    assert guide['exit']==0 and guide['image'] in rec['paintings']
    assert guide['observation']==('inherited' if current else None)
    if current:assert guide['landing']==read('../prime-03/visit.json')['landing']
    for c in calls:
        argv=requests[c['request']]
        if 'cost' in c:
            req=json.loads(argv[-1])
            assert cost(req.get('args',req)['rehearse']['painting'])==c['cost']
    control=rec['unscoredControl']
    assert control and control['pair']['withinTwoPixels']
    if control:
        op=calls[control['operation']-1]
        if 'estimateAfterTranslation' in op:
            req=json.loads(requests[op['request']][-1])
            assert cost(translate(req['args']['rehearse']['painting']))==op['estimateAfterTranslation']
        assert control['original']==op.get('cost',op.get('estimateAfterTranslation'))
        assert control['scaled']['firstOver'] is None and control['pair']['changedPixels']>0
        assert control['original']['marks']==control['scaled']['marks']
    print(slot,rec['arm'],rec['port'],len(calls),'operations,',len(rec['pairs']),'pairs,',len(rec['paintings']),'images')
