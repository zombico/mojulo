from snap import *
import json
with sync_playwright() as a:
 b=launch(a);p=load(b,352,198)
 for i in range(4):
  print(i,flush=True)
  v=p.evaluate(Path('audit.js').read_text(),i)
  Path(f'bay{i}.json').write_text(json.dumps(v,indent=1))
  print('selective',[(r['label'],r['tiles'],sum(x['diff'] for x in r['parts']))for r in v['rows'] if r['mode']==2],flush=True)
  print(v['tests']['2']['lampShut'][:5],flush=True)
 b.close()
