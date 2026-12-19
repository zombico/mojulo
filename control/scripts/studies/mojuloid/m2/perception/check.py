"""Validate matched tests, observation replay, low friction and sensor dropout."""
import csv,json
from pathlib import Path
from policy import Grip,Packet
out=Path('out/perception')
result=json.loads((out/'results.json').read_text())
assert 3.9<result['peak']['sourceA']<4.2
runs={r['name']:r for r in result['trials']}
assert set(runs)=={'standard','corrected','fixed','marginal','limit','dropout'}
with (out/'M2-Perception.csv').open('w',newline='') as f:
    w=csv.writer(f)
    w.writerow('case dt_s kg estimateKg offsetMm estimateMm mu correction_s triggerMm targetN outcome steps errorMm avgW peakA'.split())
    for name,main in runs.items():
        # Reconstruct every decision from the recorded sensor packets alone.
        grip=Grip([(main['massEstimate']*9.81,50+main['offsetEstimate'])],main['adaptive'])
        for t,target,lag,*values in main['observations']:
            grip.update(t,Packet(tuple(values[:4]),tuple(values[4:6]),values[6]))
            assert target==grip.target
        assert grip.reason==main['reason'] and len(grip.events)==len(main['events'])
        for r in (main,main['fine']):
            assert not r['unexpected'] and max(r['clipped'])==0
            assert r['success']==(name in ('standard','corrected','marginal'))
            if r['success']:
                assert abs(r['destinationErrorMm'])<5 and r['finalSupportN']>9*r['kg']
                assert 'bus below pack floor' in r['low']['flags']
            else:
                assert not r['steps'] and r['reason']==('range unavailable' if name=='dropout' else 'grip lost')
            assert r['finalTarget']==(135 if name in ('corrected','marginal','limit') else 45)
            trigger=r['events'][0][:2] if r['events'] else ['','']
            w.writerow([r['name'],r['dt'],r['kg'],r['massEstimate'],r['offsetMm'],r['offsetEstimate'],r['mu'],
                        *trigger,r['finalTarget'],r['reason'] or 'placed',r['steps'],r['destinationErrorMm'] if r['success'] else '',
                        r['nominal']['avgW'],r['nominal']['peakA']])
fixed,corrected=runs['fixed'],runs['corrected']
assert fixed['observations'][:330]==corrected['observations'][:330]
assert Grip([(90,50)]).reason and Grip([(30,64)]).reason
print('12 trials and sensor-only decision replays checked')
