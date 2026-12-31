"""Compare indexed triangle attributes across group boundaries."""
import base64, hashlib, json, struct, sys
from pathlib import Path

def read(path):
    line=next(line for line in path.read_text().splitlines() if line.startswith('const GROUPS = '))
    triangles=[]
    for group in json.loads(line[15:-1]):
        if group['name']!='stage:trim' and not group['name'].startswith('stage:prop:'):
            continue
        for tile in group['tex']:
            streams=[(base64.b64decode(tile[key]),stride) for key,stride in [('pos',12),('uv',8),('c8',3),('lt',12)]]
            for face in struct.iter_unpack('<HHH',base64.b64decode(tile['idx'])):
                attrs=b''.join(data[i*n:(i+1)*n] for i in face for data,n in streams)
                triangles.append(tile['key'].encode()+b'\0'+attrs)
    return sorted(triangles)

native,resident=map(Path,sys.argv[1:])
a=read(native)
b=read(resident)
assert a and a==b
print(len(a),hashlib.sha256(b''.join(a)).hexdigest())
