"""Pack unique WebP frames and the review record in an offline viewer."""
from audit import root,src,json,desk,cases
import base64,hashlib
records=json.loads((root/'results.json').read_text())
proposals=json.loads((src/'proposals.json').read_text())
config={'pool':{},'sequence':{},'cases':{}}
def pack(case,stage):
    seq=[]
    for f in desk.frames:
        raw=(root/case/stage/'full'/(f+'.webp')).read_bytes()
        key=hashlib.sha256(raw).hexdigest()
        config['pool'][key]='data:image/webp;base64,'+base64.b64encode(raw).decode()
        seq.append(key)
    return seq
config['sequence']['original']=pack('original','before')
for name in cases:
    r=records[name]
    config['cases'][name]=dict(status=proposals[name]['status'],why=proposals[name]['why'],
        stale=r['stale4d'],fresh=r['new'],review=r['review']['new'])
    for stage in ['before','after']:
        config['sequence'][name+stage]=pack(name,stage)
from pathlib import Path
Path('Bellwater-Changes.html').write_text((src/'viewer.html').read_text().replace('/*DATA*/',json.dumps(config).replace('</','<\\/')))
