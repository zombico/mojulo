"""Compare raw color, geometry, contact, submissions and transfer independently."""
from pathlib import Path
import sys,json,hashlib
from PIL import Image

out=Path(sys.argv[1])
def load(name):return json.loads((out/name).read_text())
def page(name):
    path=out/name/'player.html'
    payload=json.loads(path.read_text().split('id="payload">')[1].split('</script>')[0])
    stage=next(a for a in payload['bundle']['stages'].values() if 'body' in a)
    return dict(bytes=path.stat().st_size,stage=stage['body']['sha'],
                matterMs=round(stage['body']['stats']['compileMs'],2))
def compare(a,b):
    for key in ['turn','bytes']:assert a[key]==b[key]
    for key in ['actors','bytes','index']:assert a['receipt'][key]==b['receipt'][key]
    assert b['receipt']['samples']==6 and b['receipt']['shared']==5
    for r,count in [(a,11),(b,6)]:
        assert len(r['rows'])==count==r['renders']
        assert r['draws']==sum(t['draws'] for t in r['rows'])==57*count
        assert r['bytes']==sum(t['bytes'] for t in r['rows'])==r['receipt']['bytes']==10561536
    assert [r['t'] for r in a['rows'] if r['bytes']]==[r['t'] for r in b['rows']]
    return {k:[a[k],b[k]] for k in ['renders','draws','bytes']}

def captures(name):
    rows=load(name+'/trace.json')[0]
    last={}
    previous=None
    for i,r in enumerate(rows['rows']):
        image=Image.open(out/name/('draw-%02d.png'%i))
        assert image.size==(448,312) and image.mode=='RGBA'
        data=image.tobytes()
        if not r['bytes']:
            assert r['mesh']==rows['rows'][i-1]['mesh'] and data==previous
        previous=data
        last[r['t']]=(data,r['mesh'])
    assert len(last)==6
    return rows,last

base,original=captures('base')
control,repeat=captures('reference')
auto,chosen=captures('final')
assert original==repeat==chosen
assert list(original)==list(repeat)==list(chosen)
assert len(set(pixels for pixels,_ in original.values()))==6
frames=[dict(t=round(t,3),rgba=hashlib.sha256(pixels).hexdigest(),mesh=mesh)
        for t,(pixels,mesh) in original.items()]
compare(control,auto)
summary=compare(base,auto)
timed=[]
for a,b in zip(load('base/timing.json'),load('final/timing.json'),strict=True):
    pair=compare(a,b)
    pair['sceneSyncMs']=[round(sum(r['ms'] for r in side['rows']),2) for side in [a,b]]
    timed.append(pair)
assert len(timed)==3
f=load('final/browser.json')
assert f['step']['samples']==6 and f['step']['shared']==f['next']['shared']==f['four']['shared']==0
assert f['blue']['bytes']==0 and f['four']['index']==36
proof=load('final/proof.json')
assert len(proof)==2 and all(a['rigidErrorMM']<=.001 and a['anchorDriftMM']==0 for a in proof)
report=dict(order=['baseline','golden'],exports=[page('base'),page('final')],
    controlled=dict(**summary,resolution=[448,312],frames=frames,pixelsCompared=6*448*312,
                    changed=0,repeatChanged=0,additionalTurns=timed),
    frozen=dict(resolution=[840,585],unchangedReopen=load('base/cold.json'),
                afterSave=f['savedError'],followingTurn=f['nextError'],shared=f['step']['shared'],
                strictReopenPass=not(f['savedError']['changed'] or f['nextError']['changed'])),
    contacts=proof)
if (out/'live.json').exists():
    visits=load('live.json')
    assert [v[0]['path'] for v in visits]==['base','final','final','base']
    for v in visits:
        assert [r['tick'] for r in v]==[1,2,3]
        for row in v:
            assert row['bytes']==10561536 and row['ms']>0
            assert row['shared']==(5 if row['path']=='final' else 0)
            assert row['renders']+row['shared']==11 and row['draws']==row['renders']*57
    report['nativeClock']=visits
(out/'results.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS six controlled images, pose buffers, contacts and three more turns')
print('Strict frozen reopen equality:',report['frozen']['strictReopenPass'])
