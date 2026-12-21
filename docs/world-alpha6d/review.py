"""Follow-up lookers for open questions. Never authorize changes from a proxy."""
from observe import features,patch
import numpy as np,json
from PIL import Image
from pathlib import Path
read=lambda name:json.loads(Path(name+'.json').read_text())
def frame(k,i=0):
 return np.asarray(Image.open('reference.png' if k=='R' else k+str(i)+'.png').convert('RGB'),np.float32)
frames={k:frame(k) for k in 'RABCDEFG'}
ledger=read('ledger')
vote={}
for row in ledger['results']:
 views={k:patch(a,row['box']) for k,a in frames.items()}
 err={k:round(float(abs(v-views['R']).mean()),4) for k,v in views.items()}
 for c in row['checks']:
  if 'gains' not in c:continue
  if c['verdict']=='candidate':
   alt=c['best']
   state='agrees' if err[alt]<err['F'] else 'conflict'
   c.update(before=err['F'],alternative=err[alt])
  else:
   # Check whether any of the available edits even affected this area.
   coverage=max(float((abs(views[k]-views['F']).max(2)>8).mean()) for k in 'ABCDE')
   c['reach']=round(100*coverage,3)
   state='little reach' if coverage<.01 else 'no strong gain'
  c['review']=state
  vote[state]=vote.get(state,0)+1
 if row['id']=='openings':
  assert any(c['key']=='relief' and 'gains' in c for c in row['checks'])
  wall={k:dict(error=err[k],**features(views[k],['rhythm','relief'])) for k in 'RFCG'}
checks=read('G')
assert all(w['failures']==0 and not w['holes'] and not w['steps'] for w in checks['walks'])
assert sum(w['rays'] for w in checks['walks'])==2230
assert np.array_equal(frame('F',4),frame('G',4))
ledger.update(review=vote,wall=wall,whole={k:round(float(abs(frames[k]-frames['R']).mean()),5) for k in 'FG'})
print(vote,wall,ledger['whole'])
Path('review.json').write_text(json.dumps(ledger,indent=1))
