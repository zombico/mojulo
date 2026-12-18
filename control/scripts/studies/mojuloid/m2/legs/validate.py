"""Check the regenerated leg package. Run in m2 after CAD, motion and dynamics."""
import csv,json,math
from pathlib import Path
out=Path("out/legs")
def read(name):
    return json.loads((out/(name+'.json')).read_text())
book=read("links")
assert len(book)==10 and all(x['kg']>0 for x in book.values())
with open('legs/bom.csv') as fp:
    bom={x['item']:x for x in csv.DictReader(fp)}
for name,data in book.items():
    assert math.isclose(data['kg']*1000,float(bom[name]['eachG']),abs_tol=.01)
assert sum(int(bom[k]['qty']) for k in ['knee','ankle','roll'])==6
base=json.loads(Path("out/mass.json").read_text())
# Replace 6 kg pelvis and 15 kg legs. Count the M2 carrier and yokes only.
kg=44-6-15+sum(x['kg'] for k,x in base.items() if not k.startswith('tab'))+sum(x['kg'] for x in book.values())
kg+=10*1.42+.65+2*.32
static=read('static')
assert len(static)==22 and max(static.values())<.001
assert read('motion')=={'samples':220,'hits':[]}
runs=read('results')
assert len(runs)==6
for dt in [.001,.002]:
    normal,recovery,early=[r for r in runs if r['dt']==dt]
    for r in (normal,recovery,early):
        assert abs(r['robotKg']-kg)<.0001
        assert len(r['duty'])==10 and len(r['zoneMaxN'])==8
    assert normal['fall'] is None and normal['steps']=='RLRLRL' and .72<normal['payloadTravel']<.76
    assert recovery['fall'] is None and recovery['steps']=='RLRLRRL'
    assert 445<max(recovery['zoneMaxN'])<1112
    assert 5<early['fall']<5.3
for key in ('carry','push'):
    frames=read(key)
    assert len(frames)==543
    for f in frames:
        assert len(f['q'])==10 and len(f['zones'])==8 and min(f['zones'])>=0
        assert math.isclose(sum(x*x for x in f['base'][3:]),1,abs_tol=.00001)
print('Leg mass book, CAD, motion, contact channels and matched gait checks passed')
