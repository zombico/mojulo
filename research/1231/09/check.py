"""Check compact results or compare with the isolated run directory."""
from pathlib import Path
import json
import sys
from build import VERSION, digest

here = Path(__file__).resolve().parent
def read(path):
    return json.loads(path.read_text())

report = read(here/'results.json')
study = read(here.parent/'08/results.json')['visits']
commands = read(here/'requests.json')
assert report['install']['version']==report['routes']['version']==VERSION
assert report['workLauncher'] and len(report['worldChecks'])==4
assert len(report['adapters']['sessions'])==8 and len(report['recovery'])==21
assert report['install']['archives']=={name:sha for sha,name in
    (line.split('  ') for line in (here/'SHA256SUMS').read_text().splitlines())}
for n, rows in commands.items():
    actual = report['visits'][n]
    assert len(rows)==len(actual)
    for j,args in enumerate(rows):
        c = study[n]['calls'][3 if n=='9' else j]
        assert digest(json.dumps(args).encode())==c['requestSHA']
        assert c['tool']==actual[j]['tool']
for n in ('7','10'):
    calls = report['visits'][n]
    assert len(calls)==6 and all(c['exit']==0 for c in calls)
    assert len(set(c['ref'] for c in calls[2:]))==1
    a,b = calls[3],calls[5]
    assert all(a[k]!=b[k] for k in ('frame','page','recipe'))
    assert 0<b['over12']<=491400
    opening,revision=[v for v in report['fit'] if v['slot']==n]
    assert opening['seed']==revision['seed'] and opening['benchMm']<0
    if n=='7':
        assert revision['cast']=='authored' and revision['scale']==.45
        assert [revision[k] for k in ['wallMm','benchMm','ceilingMm']]==[25,985,1880]
    else:
        assert revision['wallMm']==-280
for n in ('9','3'):
    assert report['visits'][n][-1]['exit']==124
    assert not any('frame' in c for c in report['visits'][n])
r = report['routes']
assert r['chamber']['sameRenderer'] and r['chamber']['groups']==19 and r['chamber']['prepared']==1
assert r['workshop']['preserved'] and not r['workshop']['prepared']
assert r['player']['choices']==4 and r['player']['bodies']==1 and r['player']['shared']
assert report['offline']['errors']==[] and all(report['offline'][n]['offline'] for n in ['10','7'])
player = report['offline']['player']
assert player['actors']==['Ira','Tavi'] and player['tick']==1 and player['blueReopened']
assert player['samples']==6 and player['shared']==5
assert player['moveBytes']==10561536 and player['relightBytes']==0
if len(sys.argv)>1:
    root = Path(sys.argv[1])
    assert read(root/'audit.json')==report['install']
    assert read(root/'rooms/routes.json')==r
    assert read(root/'fit.json')==report['fit']
    assert digest((root/'rooms/player.html').read_bytes())==r['player']['sha']
    for n,calls in report['visits'].items():
        assert read(root/'trial'/f'{n}.json')==calls
        for i,c in enumerate(calls,1):
            for key,ext in [('frame','png'),('recipe','json'),('page','html')]:
                if key in c:
                    assert digest((root/'trial/logs'/n/f'{key}-{i}.{ext}').read_bytes())==c[key]
    river=root/'trial/homes/3/state/data/outcomes'/report['visits']['3'][0]['ref']/'world.html'
    assert digest(river.read_bytes())==report['riverOnDisk']['sha']
print('PASS archive versions, original requests, workshop evidence, timed limits, installed routes and prepared player')
