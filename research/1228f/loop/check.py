"""Validate the compact record with no browser or private workspaces."""
import json
from pathlib import Path

here=Path(__file__).resolve().parent
visits=json.loads((here/'results.json').read_text())
briefs=json.loads((here/'briefs.json').read_text())
assert briefs['courtyard']==json.loads((here.parent/'beauty/briefs.json').read_text())['courtyard']
for key,v in visits.items():
    calls=v['calls']
    assert v['brief'] in briefs and 1<=len(calls)<=6
    frames=[]
    for index,c in enumerate(calls,1):
        if 'image' not in c:
            assert not c.get('observation',{}).get('captured')
            continue
        replay=v['replay'][str(index)]
        assert c['exit']==0 and c['observation']['captured']
        assert c['ref']==replay['ref'] and c['image']==replay['image']
        assert c['page']==c['observation']['sha256']==replay['page']
        assert not replay['errors'] and not replay['network']
        assert replay['differentOnReopen']==0
        frames.append(index)
    if len(frames)>=2:
        first,last=frames[0],frames[-1]
        ref=calls[first-1]['ref']
        assert any(c['tool']=='create_sketch' and c.get('ref')==ref and c['exit']==0 for c in calls[:first-1])
        assert any(c['tool']=='update_sketch' and c.get('ref')==ref and c['exit']==0 for c in calls[first:last-1])
        assert calls[last-1]['ref']==ref and calls[last-1]['page']!=calls[first-1]['page']
        assert v['replay'][str(last)]['differentFromPrevious']>0
    if 'operatorAfterVisit' in v:
        op=v['operatorAfterVisit']
        missed=calls[op['call']-1]
        assert not missed['observation']['captured'] and missed['page']==op['sha256'] and op['captured']
    print(key,v['surface'],v['brief'],len(calls),frames)
