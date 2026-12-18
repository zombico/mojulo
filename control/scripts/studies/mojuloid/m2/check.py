"""Verify exported M2 geometry mass book, bolt quantities, and the reference study."""
import json, csv
from pathlib import Path
from math import isclose

def read(name):
    return json.loads(Path(name).read_text())

cfg=read("design.json")
spec=read(cfg['candidate'])
mass=read("out/mass.json")
with open("bom.csv") as fp:
    rows={r['id']:r for r in csv.DictReader(fp)}
assert len(mass)==5
for k,v in mass.items():
    assert isclose(float(rows[k]['eachG'])/1000,v['kg'])
    assert Path('out',k+'.step').exists()
for face,k in zip(spec["interfaces"],["rear","face"]):
    assert int(rows[k]['quantity'])==4*len(face['deg'])
    assert 0<face['lengthMm']-face['plateMm']<face['depthMm']
kg=sum(v['kg'] for v in mass.values())+4*spec['massG']/1000+cfg['allowanceKg']
assert round(kg,2)==7.24
trials=read("out/trials.json")
assert len(trials)==18
for dt in [.001,.002]:
    def trial(mode,push=0,t=3.24):
        return next(r for r in trials if (r['dt'],r['model'],r['pushN'],r['onsetS'])==(dt,mode,push,t))
    def roll(r):
        return max(r['duty']['hipRoll'+s]['rmsNm'] for s in 'LR')
    assert roll(trial('m2'))<roll(trial('reference'))
    for r in [trial('m2'),trial('m2',125)]:
        assert r['steps']=='RLRLRL' and r['fallS'] is None and r['contacts']==0
        assert r['travelM']>.65
    assert trial('narrow-only',125)['fallS'] is not None
    assert trial('m2',125,3.12)['fallS'] is not None
for name in ['carry','recovery']:
    assert len(read('out/'+name+'.json'))==543
print('M2 geometry, BOM and load regressions passed')
