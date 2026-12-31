"""Compare emitted buffers, then follow the indices to the actual triangle corners."""
from pathlib import Path
import base64, json, struct, sys

def groups(path):
    line=next(x for x in path.read_text().splitlines() if x.startswith('const GROUPS = '))
    return json.loads(line.split(' = ',1)[1][:-1])
def corners(mesh):
    if not mesh.get('idx'):
        return mesh.get('pos'), mesh.get('uv'), mesh.get('lt')
    decode=lambda key:base64.b64decode(mesh[key],validate=True)
    ids=[i for i, in struct.iter_unpack('<I' if mesh.get('wide') else '<H',decode('idx'))]
    assert len(ids)%3==0
    def expand(key,width):
        src=decode(key)
        assert len(src)%width==0 and max(ids)<len(src)//width
        return b''.join(src[i*width:(i+1)*width] for i in ids)
    return expand('pos',12),expand('uv',8),expand('lt',12) if mesh.get('lt') else None

out=Path(sys.argv[1])
before,after=[groups(out/f'ref{i}.html') for i in (0,1)]
assert len(before)==len(after)==19
report={'groups':19,'unchanged':[],'packedPositionsChanged':[],'trianglesOrUVChanged':[],
        'bakedLightChanged':[],'movedCentres':[]}
for a,b in zip(before,after):
    name=a['name']
    assert name==b['name']
    if a==b:report['unchanged'].append(name)
    if a['center']!=b['center']:report['movedCentres'].append(name)
    left=[a,*a.get('tex',[])]
    right=[b,*b.get('tex',[])]
    assert [x.get('key') for x in left]==[x.get('key') for x in right]
    if any(x.get('pos')!=y.get('pos') for x,y in zip(left,right)):
        report['packedPositionsChanged'].append(name)
    pairs=[(corners(x),corners(y)) for x,y in zip(left,right)]
    if any(x[:2]!=y[:2] for x,y in pairs):report['trianglesOrUVChanged'].append(name)
    if any(x[2]!=y[2] for x,y in pairs):report['bakedLightChanged'].append(name)
print(json.dumps(report,indent=2))
