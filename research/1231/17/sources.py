"""Extract two independently created 16 sources without changing either creator's home."""
from pathlib import Path
import sqlite3, json, hashlib, sys
here=Path(__file__).resolve().parent
root,out=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
v=json.loads((here.parent/'16/results.json').read_text())['visits']
def sha(b):return hashlib.sha256(b).hexdigest()
a=v['2']['saved'][0]
db=(root/'homes/2/state/data/mojulo-lite.db').resolve()
with sqlite3.connect(db.as_uri()+'?mode=ro',uri=True) as c:
    raw=c.execute('select manifest_json from sketches where ref=?',(a['ref'],)).fetchone()[0].encode()
assert sha(raw)==a['manifest']
(out/'hero.json').write_bytes(raw)
b=v['1']['calls'][4]
room=(root/'logs/1/recipe-5.json').read_bytes()
assert sha(room)==b['recipe']
(out/'room.json').write_bytes(room)
(out/'sources.json').write_text(json.dumps(dict(hero=a['ref'],manifest=a['manifest'],room=b['ref'],recipe=b['recipe']),indent=2)+'\n')
