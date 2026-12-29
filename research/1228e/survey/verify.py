from pathlib import Path
from itertools import product
import json
def table(f):
    root = Path(__file__).parent if f in ('matrix','crossing') else Path.cwd()
    return json.loads((root / (f+'.json')).read_text())
m=table('matrix');cross=table('crossing');ref=table('calibration');c=table('clock')
assert len(m)==24 and {(r['api'],r['width'],r['cap']) for r in m}==set(product(['WebGPU','WebGL 2'],[480,720,960],[0,6,26,72]))
assert len(set(t['checkpoint'] for t in m))==len(set(t['hud'] for t in m))==1
for t in m:
 assert t['instrument']==[960,540] and t['dimensions']==[t['width'],t['width']*9//16]
 assert t['cue'].endswith('BOOST SIDEWAYS') and t['plan']['fixed']==3
 assert t['plan']['spent']==min(14,t['cap'])
 assert t['plan']['triangles']==(30656 if t['cap']<14 else 65536)
 if t['api']=='WebGPU':assert t['stats']['software'] and not t['stats']['faults']
 assert [v['delay'] for v in t['runs']]==[28,29,57]
 for d,r in enumerate(t['runs']):
  expected=next(v for v in ref['all'] if v['x']==1 and v['delay']==r['delay'])
  assert r['journey']==m[0]['runs'][d]['journey']
  assert r['checkpoint']==m[0]['runs'][d]['checkpoint']
  assert r['steps']==57 and r['hull']==expected['hull']
  assert r['plan']['spent']<=t['cap'] and r['plan']['limit']==t['cap']
  assert abs(r['radial']-expected['radial'])<1e-9 and abs(r['boost']-expected['boost'])<1e-9
print('Archived render data, 24 configurations. 72 trajectories. Identical stored states per input and identical release HUD.')
assert [r['view']['api'] for r in cross]==['WebGPU','WebGL 2','WebGPU']
for i,v in enumerate(cross):
 assert v['generation']==i and v['view']['checkpoint']==m[0]['checkpoint'] and v['view']['hud']==m[0]['hud']
 assert len(v['runs'])==(2 if i else 0)
 for r in v['runs']:
  assert r['journey']==m[0]['runs'][r['delay']-28]['journey']
  assert [a[0] for a in r['views']]==[12,28,29,44,57]
  assert all(a[3]<=a[2] for a in r['views'])
print('Recorded offline Visit transfers. Four matching continuations with budget changes in flight.')
assert len(c['outcomes'])==456
for policy,events in [('frame',[29.5,30.5,31.5]),('timestamp',[])]:
 flips=[]
 for k in range(57):
  rows=[r for r in c['outcomes'] if r['event']==k+.5 and r['policy']==policy]
  assert {x['rate'] for x in rows}=={15,20,30,60}
  if len({x['hp'] for x in rows})>1:flips.append(k+.5)
 assert flips==events
print('456 synthetic event tests. Three divergent input times with frame sampling, zero with timestamped steps.')
