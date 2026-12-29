"""Recheck the frozen decisions and costs without a render."""
import json, math
from pathlib import Path
from controls import run
def read(name): return json.loads(Path(name+'.json').read_text())
before=read('results')
sub=read('submissions')
for a in ('M','N','P'):
 for v in range(2):
  r=run(a,v)
  for k in ('digest','schedule','gas'): assert r[k]==sub[a][v][k], (a,v,k)
  assert r['schedule']==before[v]['M']['masks']
from flat import trials
assert trials()==read('counter')
from score import results
for v in range(2):
 for key,row in results[v].items():
  assert row['masks']==before[v][key]['masks']
  assert math.isclose(row['score'],before[v][key]['score'],abs_tol=1e-10)
 assert results[v]['bound']['admissible']
print('Verified six schedules, control policies, scores and hindsight solutions.')
