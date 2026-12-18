"""Regression checks on the reference run, including observed failures."""
import json
from pathlib import Path
out=Path('out/torso')
rows=json.loads((out/'results.json').read_text())
power=json.loads((out/'power.json').read_text())
assert len(rows)==20
for dt in [.001,.002]:
    for layout in ['low','high']:
        trials={(r['push'],r['onset']):r for r in rows if r['dt']==dt and r['layout']==layout}
        assert set(trials)=={(0,3.24),(100,3.12),(100,3.24),(125,3.12),(125,3.24)}
        for (push,t),r in trials.items():
            assert 37<r['robotKg']<38
            expected=push==125 or (layout=='low' and push==100 and t==3.12)
            assert (r['fall'] is not None)==expected
            if not expected:
                assert r['steps']=='RLRLRL' and r['payloadTravel']>.65 and not r['otherContacts']
assert len(power['cases'])==15
assert 23<power['rail']['readings'][0]['volts']<24
for c in power['cases']:
    assert c['residualJ']<1e-6 and c['brakeJ']>0
    if c['openV']==36:assert 'bus:below pack floor' in c['flags']
    if c.get('trace') and not c['push']:
        assert 6<c['peakA']<8 and 47<c['minV']<48 and not c['flags']
print('20 carry trials and 15 supply cases checked')
