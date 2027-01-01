"""Build one offline report from scored images and separately labelled diagnostics."""
import json,base64,sys,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
root,destination=map(Path,sys.argv[1:])
def read(p):return json.loads(p.read_text())
def png(p,digest):
    data=p.read_bytes()
    assert hashlib.sha256(data).hexdigest()==digest
    return 'data:image/png;base64,'+base64.b64encode(data).decode()
payload=read(here/'results.json')
payload['review']=read(here/'review.json')
payload['briefText']=read(here.parents[1]/'1228f/craft/briefs.json')
payload['fit']=read(here/'fit.json')
payload['audit']=read(here/'audit.json')
payload['recovery']=read(here/'recovery.json')
for n,v in payload['visits'].items():
    v['images']=[png(root/'logs'/n/f'frame-{i}.png',v['calls'][i-1]['image']) for i in v['frames']]
for k,a in payload['audit'].items():
    a['images']={i:png(root/'operator'/k/(i+'.png'),digest) for i,digest in a['frames'].items()}
html=(here/'viewer.html').read_text()
assert html.count('/*DATA*/')==1
destination.write_text(html.replace('/*DATA*/',json.dumps(payload,separators=(',',':')).replace('</','<\\/')))
print(destination,destination.stat().st_size)
