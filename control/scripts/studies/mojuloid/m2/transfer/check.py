"""Check the free tray, support handoff and loss case at both resolutions."""
from cycle import out,model
import csv,json
m,_=model(3,.45,.001)
assert m.nq==34 and m.nu==16 and m.neq==2 and m.body('load').parentid[0]==0
for i,side in enumerate('LR'):
    assert [m.joint(j).name for j in (m.eq_obj1id[i],m.eq_obj2id[i])]==[side+'0',side+'1']
report=json.loads((out/'results.json').read_text())
assert len(report['trials'])==4 and report['peak']['sourceA']<4.2
with (out/'M2-Transfer.csv').open('w',newline='') as f:
    w=csv.writer(f)
    w.writerow('trial kg mu jawN dt_s outcome steps travelMm minClearanceMm weakestPadN peakA meanW Wh minV highLossPeakA lowMinV'.split())
    for main in report['trials']:
        assert abs(main['travelMm']-main['fine']['travelMm'])<1
        assert abs(main['nominal']['avgW']-main['fine']['nominal']['avgW'])<1
        frames=main['frames']
        assert sum(frames[10][41:43])>9*main['kg']
        for r in [main,main['fine']]:
            p=r['nominal']
            assert not r['unexpected'] and not p['flags']
            if main['name']=='slick':
                assert not r['success'] and r['reason']=='lost grip' and not r['steps'] and abs(r['travelMm'])<2
            else:
                assert r['success'] and 'bus below pack floor' in r['low']['flags']
                assert r['clearanceMm']>70 and r['minGripN']>r['target']-3
                assert all(sum(frame[41:45])<1 and min(frame[37:41])>5 for frame in frames[160:550])
                assert sum(frames[-1][43:45])>9*r['kg'] and max(frames[-1][37:41])<1
            w.writerow([r['name'],r['kg'],r['mu'],r['target'],r['dt'],r['reason'] or 'placed',r['steps'],
                r['travelMm'],r['clearanceMm'],r['minGripN'],p['peakA'],p['avgW'],p['wh'],p['minV'],
                r['highLoss']['peakA'],r['low']['minV']])
print('Eight transfer trials checked')
