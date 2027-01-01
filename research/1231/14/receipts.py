"""Reduce two private visit logs and a player run to portable observations."""
import json,sys
from pathlib import Path
root=Path(sys.argv[1])
def read(p):return json.loads(p.read_text())
def visit(n):
    log=root/'logs'/str(n)
    calls=read(log/'calls.json')
    assert len(calls)==6 and all(c['exit']==0 for c in calls)
    def result(i):return json.JSONDecoder().raw_decode((log/f'reply-{i}').read_text().strip())[0]
    first,last,world=map(result,(2,4,6))
    assert last['pin']==world['definition']['recipes']['Quay']
    assert first['tick']==last['tick']==world['state']['tick']==0 and world['state']['gas']==24
    assert first['revision']==last['revision']==0 and world['revision']==1
    records=[]
    for i,reply in [(2,first),(4,last)]:
        trace=read(log/f'trace-{i}.json')
        reviews=trace['runtime/world/stage-checks.mjs']['assessRoom']
        shapes=trace['core/lib/graph/era/compose-dress.js']['propFaces']
        emits=trace.get('core/lib/graph/scene/scene-three.js',{}).get('emitThreeWorld',0)
        assert (reviews,shapes,emits)==(1,3,0)
        press=reply['review']['objects'][1]
        records.append(dict(digest=reply['pin']['digest'],wallMm=press['wallMm'],reviews=reviews,
                            propFaces=shapes,emission=emits,runnerSeconds=calls[i-1]['seconds']))
    assert [r['wallMm'] for r in records]==[-225,175]
    return dict(calls=len(calls),previews=records,tick=world['state']['tick'],gas=world['state']['gas'],
                revision=world['revision'])
a,b=map(visit,sys.argv[2:4])
assert all(p['digest']==q['digest'] for p,q in zip(a['previews'],b['previews']))
offline=read(root/'play'/'offline.json')
assert offline['restored']['changed']==0 and offline['relightPoseBytes']==0
assert all(offline[k]['changed']>500 for k in ['turn','key','fill'])
player={k:offline[k] for k in ['turn','key','restored','fill','work','poseBytes','relightPoseBytes']}
print(json.dumps(dict(scripted={'cli':a,'stdio':b},player=player),indent=2))
