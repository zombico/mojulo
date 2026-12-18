"""Check matched runs and export compact evidence including failed cases."""
import csv,json
from pathlib import Path
out=Path('out/arms')
fits=json.loads((out/'fit.json').read_text())
assert len(fits)==18 and max(fits.values())<.001,'Run layout with the supplier STEP'
results=json.loads((out/'results.json').read_text())
assert len(results)==36
cases={(r['oem'],r['kg'],r['push'],r['dt']):r for r in results}
assert len(cases)==36
for dt in (.001,.002):
    for oem in [False,True]:
        for kg in [10,16,17,18,19,20]:
            r=cases[oem,kg,0,dt]
            assert r['pass']==(kg<=18+int(oem))
        assert cases[True,20,0,dt]['duty']['hipL']['rms']>40
        assert cases[True,19,0,dt]['duty']['hipL']['rms']<40
        assert cases[False,19,0,dt]['clippedSeconds']>0
        assert cases[oem,10,100,dt]['fall'] is None
    assert cases[True,10,100,dt]['steps']=='RLRLRLL'
    before,after=[cases[o,10,0,dt] for o in [False,True]]
    assert 1.7<after['robotKg']-before['robotKg']<1.8
    assert 192<before['nominal']['avgW']<195 and 208<after['nominal']['avgW']<212
    assert abs(before['normalized']['avgW']-after['nominal']['avgW'])<1
with (out/'sweep.csv').open('w',newline='') as f:
    writer=csv.writer(f)
    writer.writerow('case kg pushN dt_s robotKg steps fall_s clipped_s pass shoulderRmsNm elbowRmsNm hipRmsNm sourceW matchedW armW peakA minV hotW lowMinV'.split())
    for r in results:
        p=r['nominal']
        assert p['residualJ']<1e-6 and p['seconds']>0
        assert 'bus:below pack floor' in r['low']['flags']
        rms=[max(r['duty'][j+k]['rms'] for k in 'LR') for j in ('shoulder','elbow','hip')]
        writer.writerow([r['name'],r['kg'],r['push'],r['dt'],r['robotKg'],r['steps'],r['fall'],
            r['clippedSeconds'],r['pass'],*rms,p['avgW'],r['normalized']['avgW'],p['armW'],
            p['peakA'],p['minV'],r['hot']['avgW'],r['low']['minV']])
print('Matched carry, disturbance, power and vendor checks passed')
