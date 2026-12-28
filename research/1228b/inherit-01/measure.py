import numpy as np, json,hashlib
from pathlib import Path
result={}
for run,source in [('main','../earth-10/new.bin'),('second','transfer/new.bin'),('passes','../earth-10/new.bin')]:
 log=Path(run+'.log')
 s=np.loadtxt(log,skiprows=1)
 assert len(s)==(160 if run=='passes' else 600)
 assert np.all(s[:,0]==np.arange(len(s)))
 setup=float(log.read_text().splitlines()[0].split()[1])+float(Path('wind.cost').read_text())
 totals=s[:,2:4].sum(0)+[0,setup]
 ratio=totals[1]/totals[0]
 print(run,'seconds',totals,'setup',setup,'share',ratio)
 table=[]
 for n in range(4):
  group=s[s[:,1]==n]
  t=group[:,2:4].mean(0)*1000
  print(n,'avg ms',t,'ratio',t[1]/t[0])
  table.append(t.tolist())
 if run=='passes':
  print('stages')
  for n in range(1,9):print(n,s[s[:,9]==n,3].mean()*1000)
 result[run]=dict(seconds=totals.tolist(),setup=setup,fraction=ratio,views_ms=table,frame_wins=int(sum(s[:,3]<=s[:,2])),samples=int(len(s)),terrain_sha256=hashlib.sha256(Path(source).read_bytes()).hexdigest())
print(result)
Path('timings.json').write_text(json.dumps(result,indent=2))
