from pathlib import Path as P
import json
runs=[json.loads(P(v+'results.json').read_text()) for v in ('','numbers-','stem-','ending-')]
for r in runs:
 for k,v in r['profiles'].items():
  v['leaves']=dict(length=len(v['leaves']))
  del v['cuts']
titles={p.name:(p/'title.txt').read_text().strip() for p in P('games').iterdir()}
P('Studio-Bible-05.html').write_text(P('page').read_text().replace('/*GAME*/',P('games/02/game.js').read_text()).replace('/*DATA*/',json.dumps([runs,titles])))
