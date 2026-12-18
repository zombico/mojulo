"""The tray is independent. Only the two pairs of rack slides are coupled."""
import json
from contact import out,model
m=model(6,.45,.001)
assert m.neq==2 and m.nv==16
assert all(m.eq_obj1id[i] in (3,8) and m.eq_obj2id[i] in (4,9) for i in range(2))
runs=json.loads((out/'contact.json').read_text())
report=json.loads((out/'results.json').read_text())
assert len(runs)==10 and len(report['trials'])==5
for r in runs:
    f=r['frames']
    assert len(f)==300 and abs(f[0][19]-r['kg']*9.81)<2
    assert max(f[-1][15:19])<1 and f[-1][19]>r['kg']*9
    if r['name']=='slick':
        assert not r['success'] and r['travelMm']<2
    else:
        assert r['success'] and r['slipMm']<1 and 124<r['travelMm']<126
        assert all(min(frame[15:19])>25 and frame[19]<1 for frame in f[115:165])
        assert abs(sum(f[125][15:19])/4-r['target'])<2
for r in report['trials']:
    assert r['converged'] and r['review']==(r['name'] in ['over','slick'])
    assert not r['power']['flags'] and r['power']['sourceWh']>0
assert 3.7<report['peak']['sourceA']<4.2
print('10 contact trials, loss and release, power and overload checks passed')
