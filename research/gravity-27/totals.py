import json
from pathlib import Path
data=json.loads(Path('results.json').read_text())
for group in [data[:16],data[16:20],data[20:],[r for r in data[:16] if r['tests'][0]['grade']=='exact'],[r for r in data[:16] if r['id'] in 'adehk'],[r for r in data[:16] if r['id'] in 'jno']]:
 print(''.join(x['id'] for x in group))
 for i in range(7):
  tests=[t for r in group for j,t in enumerate(r['tests']) if j==i or i==6 and j>0]
  print(i,*[sum(t['grade']==k for t in tests) for k in ('exact','open','error')],sum(t['truth']['board']==t['answer']['board'] for t in tests))
