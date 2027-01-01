"""Check archived evidence without an installation. With a trial, verify each output hash."""
from pathlib import Path
import sys,json,hashlib
here=Path(__file__).resolve().parent
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
v=json.loads((here/'results.json').read_text())
assert v['briefs']==sha(here/'briefs.json')
assert set(v['calls'])==set(json.loads((here/'briefs.json').read_text()))
assert [len(v['calls'][k]) for k in ['game','science','architecture','device','animation']]==[5,3,5,6,3]
assert all(c['exit']==0 for log in v['calls'].values() for c in log)
for key,n in [('play',4),('skip',0)]:
    run=v[key]
    r=run['receipt']
    assert not run['errors'] and r['result']=='success' and 'CLEARED' in run['text']
    assert r['events']==[dict(type='grant',slice='bag',item='apple',count=1)]*n
    assert all(t['distance']<.45 for t in run['trace'])
assert v['play']['receipt']['levelRef']==v['skip']['receipt']['levelRef']
assert [t['length'] for t in v['science']]==[1,1.6]
assert all(t['smallError']>.05 and t['fullError']<1e-6 for t in v['science'])
assert v['science'][1]['measured']>v['science'][0]['measured']
assert v['room']['3']['ref']==v['room']['5']['ref']==v['calls']['architecture'][3]['input']['ref']
assert len(set(v['captures'][f] for f in ['opening','revision','walk','turn']))==4
m=v['motion']
assert m['joints']['wheel']['ratio']['constant']==-.5 and m['collisions']['pairs'][0]['clear']
g=v['device']
assert g['spacing']==54 and g['control'] and not g['intersections'] and g['samples']==1441
for gear,n,b in zip(g['gears'],[18,36],[6,8],strict=True):
    assert gear['teeth']==n and abs(gear['acrossFlats']-b)<.001 and abs(gear['moduleFromTips']-2)<.001
assert len(v['video'])==1 and float(v['video'][0]['duration'])>=3 and v['uniqueFrames']>=50
if len(sys.argv)>1:
    root=Path(sys.argv[1])
    for key,files in v['files'].items():
        for path,digest in files.items():assert sha(root/key/'state/data/outcomes'/path)==digest
        for n,c in enumerate(v['calls'][key],1):assert sha(root/key/f'reply{n}')==c['sha256']
    for f,digest in v['captures'].items():assert sha(root/(f+'.png'))==digest
print('PASS 22 calls, two game routes, pendulum accuracy and failed threshold, room continuity, STL and video')
