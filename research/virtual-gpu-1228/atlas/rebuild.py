from pathlib import Path as P
import sqlite3,json,base64
d=sqlite3.connect(':memory:')
d.executescript(P('nodes.sql').read_text())
assert not list(d.execute('pragma foreign_key_check'))
rows=list(d.execute("select * from nodes order by rowid"))
files={p.stem:base64.b64encode(p.read_bytes()).decode() for p in sorted(P('.').glob('*.webp'))+sorted(P('baked').glob('*.webp'))}
assert all(str(i) in files for i in (82,380,2250,14800)), 'Bake terrain.cpp before packing'
stage=P('viewer').read_text().replace('@world',json.dumps(rows,separators=(',',':')))
P('../Atlas-Descent-01.html').write_text(stage.replace('@assets',json.dumps(files)))
