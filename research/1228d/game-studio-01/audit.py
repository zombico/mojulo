"""Compare selected modules across the two checkouts, optionally checking Vitest JSON."""
from pathlib import Path
import sys,json
here=Path(__file__).resolve().parent
new=here.parents[2]
old=Path(sys.argv[1])
paths=['wcd/wcd','qow/qow','geocity/design']+['gameworld/'+s for s in
 'stealth-routes warlords-campaign course first-level level-plan main-quest-lay metroidvania/castle playthrough course-view roll-course goalposts game-flow chapters feel/reach'.split()]
print('file\t3.3 bytes\t1228d bytes\tcomparison')
for key in sorted(paths):
 p=Path('control/lib/graph')/(key+'.js')
 a,b=[(root/p).read_bytes() for root in [old,new]]
 print(p,len(a),len(b),'same' if a==b else 'changed',sep='\t')
if len(sys.argv)>2:
 results={}
 for report in sys.argv[2:]:
  j=json.loads(Path(report).read_text())
  assert j['success'] and j['numPassedTests']==j['numTotalTests']>0
  for group in j['testResults']:
   assertions=group['assertionResults']
   assert assertions and all(a['status']=='passed' for a in assertions)
   results[group['name'].split('/graph/')[-1]]=len(assertions)
 for name,n in sorted(results.items()): print(name,n,sep='\t',file=sys.stderr)
 print('total',sum(results.values()),sep='\t',file=sys.stderr)
