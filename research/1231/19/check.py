"""Check committed evidence, or an independently regenerated receipt passed as argv[1]."""
import json,sys,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
r=json.loads((Path(sys.argv[1]) if len(sys.argv)>1 else here/'results.json').read_text())
v,b,runs=r['inventory'],r['build'],r['runs']
old=json.loads((here/'../18/results.json').read_text())
assert set(v)==set(old['files'])
for slot,item in v.items():
    assert item['bytes']==sum(item['playback'].values())
    assert set(item['playback']).isdisjoint(item['other'])
    assert set(item['playback'])|set(item['other'])=={x.split('/',1)[1] for x in old['files'][slot]}
assert v['science']['replays'][0]==v['science']['replays'][1]
for slot in ['architecture','science']:
    assert not v[slot]['external'] and not v[slot]['errors']
    assert all(x['changed']>500 and len(set(x['rgb']))==2 for x in v[slot]['replays'])
assert v['animation']['frames']==v['animation']['unique']==old['uniqueFrames']
assert v['device']['control'] and v['device']['intersections']==0
c,g,l=[b[k] for k in ('control','gated','lean')]
assert c['policy'] is None and g['policy']==l['policy']=={'item':'apple','minimum':3}
assert c['parent']==c['revision']==g['parent']==l['parent']
assert len(set(k['revision'] for k in (c,g,l)))==3
assert l['bytes']<g['bytes'] and g['expanded']-l['expanded']==l['cut']['bytes']
assert {'RulesFly','RulesDrive','CombatHit'}<=set(l['cut']['removed'])
assert l['cut']['kept']==['Core','Gait','RulesBasic']
assert r['observed']['lean']['sourceBytes']>0
assert len(runs)==13
for name,x in runs.items():
    case=name.removeprefix('lean-')
    assert not x['external'] and not x['errors']
    assert x['build']==('lean' if name!=case else 'control' if case in ('optional','harvest') else 'gated')
    expected={'optional':0,'harvest':4,'full':4,'empty':None}.get(case,3)
    assert x['awarded']==expected and bool(x['receipt'])==(expected is not None)
    assert x['reloaded']==(case in ('boundary','repeat','visible','empty'))
    if case=='visible':assert x['restart']==dict(bag=3,picked=0)
    if case in ('boundary','repeat','visible','empty'):
        apples=0 if case=='empty' else 2
        assert x['held']==[dict(bag=apples,picked=apples,ended=False)]
    if case in ('repeat','visible'):case='boundary'
    for field in ('receipt','trace','steps','targets'):
        assert x[field]==runs[case][field],(name,field)
assert runs['optional']['steps']==runs['empty']['steps']
assert runs['full']['receipt']==runs['harvest']['receipt']
assert runs['boundary']['receipt']==runs['exact']['receipt']
assert runs['boundary']['targets']==[0,1,4,2,4]
assert hashlib.sha256(json.dumps(r['example'],sort_keys=True).encode()).hexdigest()==runs['boundary']['trace']
for key,x in r['frames'].items():
    assert (x['changed']==0)==(x['rgb'][0]==x['rgb'][1])
    if key in ['1','45','90']:assert x['changed']==0
assert len({r['frames'][k]['rgb'][0] for k in ['1','45','90']})==3
for view in r['freeze']['views'].values():
    assert view['after']==0 and view['later']>0
    assert view['rgb'][0]==view['rgb'][1]!=view['rgb'][2]
print('Five exports, 13 routes, three fixed ticks and both room views checked.')
