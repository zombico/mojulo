"""Recompute the baseline, separating archival checks, control runs and creator visits."""
import json, sys, subprocess, base64, io
from pathlib import Path
from archive import restore, sha, visits, f, checks, here

for name in ['loop','craft']:
    subprocess.run([sys.executable, str(f/name/'check.py')], check=True, stdout=sys.stderr)
records = [v for key,v in visits.items() if int(key)<=10]
seen = [[c for c in v['calls'] if 'image' in c] for v in records]
baseline = dict(briefsSHA256=sha((f/'craft/briefs.json').read_bytes()),
                visits=len(records), callsPerVisit=6, first=sum(map(bool,seen)),
                observedRevisions=sum(len(s)>1 for s in seen),
                operatorReopens=len(checks['reopens']))
assert (baseline['first'],baseline['observedRevisions']) == (2,0)
if len(sys.argv)==1:
    frozen = json.loads((here/'baseline.json').read_text())
    assert frozen['historical'] == baseline
    assert frozen['archivedTriples']==7
    assert [r['call'] for r in frozen['pinned']['exports']]==[2,4,6]
    assert frozen['simpleCLIandMCP']['frame-3.png']!=frozen['simpleCLIandMCP']['frame-5.png']
    stats=json.loads((here/'clock.json').read_text())
    assert stats['repeat']['max']==0 and stats['repeat']['over12']==0
    assert stats['edit']['over12']==10654 and stats['oneSecondLater']['over12']==10472
    for row in frozen['pinned']['exports']:
        assert row['page'] == visits['21']['calls'][row['call']-1]['page']
    print('Recorded baseline verified. Supply the comparison and study folder for live verification.')
    sys.exit()
from PIL import Image, ImageChops
original = restore(sys.argv[1])
cases = json.JSONDecoder().raw_decode(Path(sys.argv[1]).read_text().split('const cases=',1)[1])[0]
frames = cases[2]['stages']+[cases[3]['stages'][1]]
root = Path(sys.argv[2])/'logs'
def digest(slot,name):
    return sha((root/str(slot)/name).read_bytes())
def reply(slot,n):
    return json.JSONDecoder().raw_decode((root/str(slot)/f'reply-{n}').read_text().lstrip())[0]
def validate(slot,count):
    calls = json.loads((root/str(slot)/'calls.json').read_text())
    assert len(calls)==count and all(c['exit']==0 for c in calls)
    assert digest(slot,'intro')==visits['7' if slot%2 else '8']['instructions']
for slot in (25,26):
    validate(slot,2)
    assert [reply(slot,n)['card']['id'] for n in (1,2)] == ['stage','greybox']
for slot in (27,28):
    validate(slot,6)
    assert reply(slot,1)['ref']==reply(slot,5)['ref']
    for n,m in [(3,2),(5,5)]:
        assert reply(slot,n)['observation']['sha256']==digest(slot,f'page-{m}.html')
smoke = {}
for name in ('page-2.html','page-5.html','frame-3.png','frame-5.png'):
    smoke[name]=digest(27,name)
    assert digest(28,name)==smoke[name]
assert smoke['frame-3.png']!=smoke['frame-5.png']
def lamp(slot):
    validate(slot,6)
    report = json.loads((root/str(slot)/'report.json').read_text())
    before,after = [json.loads((root/str(slot)/f'recipe-{n}.json').read_text()) for n in [2,4]]
    seed = before['geocube']['palette']['seed']
    assert before['lights'][0]['color']=='#ff9342'
    before['lights'][0]['color']='#469bff'
    assert before==after
    rows=[]
    for n,stage in zip((2,4,6),frames,strict=True):
        folder=root/str(slot)
        page=(folder/f'page-{n}.html').read_bytes()
        result=reply(slot,n)
        assert result['ref']==report['ref'] and result['observation']['captured']
        assert sha(page)==result['observation']['sha256']
        light=json.JSONDecoder().raw_decode(page.decode().split('"lights":[',1)[1])[0] if n<6 else None
        row=dict(call=n,page=sha(page),normalMaps=page.count(b'"normal":"data:image'),key=light and light['key'])
        if slot==23:
            prior=visits['21']['calls'][n-1]
            assert row['page']==prior['page'] and digest(slot,f'recipe-{n}.json')==prior['recipe']
            ref=Image.open(io.BytesIO(base64.b64decode(stage['still'].split(',')[1]))).convert('RGB')
            now=Image.open(folder/f'frame-{n}.png').convert('RGB')
            assert now.size==ref.size
            d=ImageChops.difference(ref,now)
            r,g,b=d.split()
            peak=ImageChops.lighter(ImageChops.lighter(r,g),b)
            row['screenshotPixelsOver12']=sum(peak.histogram()[13:])
        rows.append(row)
    assert rows[0]['key']==rows[1]['key'] and len(set(rows[0]['key']))==1
    assert [r['normalMaps'] for r in rows]==[17,17,0]
    return dict(seed=seed,exports=rows,colourEdit=report['hue'])
print(json.dumps(dict(historical=baseline,archivedTriples=len(original),simpleCLIandMCP=smoke,
                      fresh=lamp(21),pinned=lamp(23)),indent=2))
