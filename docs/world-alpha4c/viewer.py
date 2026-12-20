"""Assemble the review locally. Identical lossless frames share one payload."""
import base64, hashlib, json
from pathlib import Path
from study import build,read,root,views,validate
plans,parents=build(2)
final=read('choice')['selected']
assert final in plans and final!='blind'
pool={}
sequence={}
for key in plans:
    sequence[key]=[]
    for view in views:
        for i in range(3):
            data=(root/key/f'{view}-{i}.webp').read_bytes()
            digest=hashlib.sha256(data).hexdigest()
            if digest not in pool:
                pool[digest]='data:image/webp;base64,'+base64.b64encode(data).decode()
            sequence[key].append(digest)
config=dict(pool=pool,seq=sequence,final=final,parents=parents,costs={k:validate(v) for k,v in plans.items()})
template=Path(__file__).with_name('viewer.html').read_text()
Path('Bellwater-Afterlight.html').write_text(template.replace('/*DATA*/',json.dumps(config)))
