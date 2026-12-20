"""Build an offline blind comparison from replay4d and the 4C selection."""
import base64,hashlib
from desk import key,frames,Path,json,require
from study import build,validate
src=Path(__file__).resolve().parent
record=json.loads((src/'session.json').read_text())
plans=record['plans']
pool={}
def add(path):
    data=path.read_bytes()
    digest=hashlib.sha256(data).hexdigest()
    pool[digest]='data:image/webp;base64,'+base64.b64encode(data).decode()
    return digest

seq={'prior':[add(Path('review4c/d')/(f[:-1]+'-'+f[-1]+'.webp')) for f in frames]}
for name,p in plans.items():
    seq[name]=[]
    for f in frames:
        code=key(f,p['plan'])
        seq[name].append(add(Path('replay4d')/(code+'.webp')) if code in record['cache'] else None)
first=next(iter(plans))
final=record['selected']
require(all(seq[first]) and all(seq[final]),'need full comparison sheets')
info={'prior':'4C · Selected after two scheduled rounds of three alternatives each.'}
for i,b in enumerate(record['log'],1):
    for spec in b['request']['items']:
        info.setdefault(spec['id'],f"Batch {i} · {b['charged']} new frames · {b['remaining']} left. "+b['request']['why'])
config=dict(pool=pool,seq=seq,first=first,final=final,info=info,log=record['log'],
            parents={k:p['parent'] for k,p in plans.items()},
            costs={'prior':validate(build(2)[0]['d']),**{k:p['cost'] for k,p in plans.items()}})
template=(src/'viewer.html').read_text()
Path('Bellwater-Lanterns.html').write_text(template.replace('/*DATA*/',json.dumps(config).replace('</','<\\/')))
