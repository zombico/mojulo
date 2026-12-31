"""Compare the shipped C17 player with the repository, separately from its bundled core."""
from pathlib import Path
import json,base64,gzip,hashlib,sys,zipfile
work=Path(sys.argv[1])
d=json.loads((work/'inventory.json').read_text())
def blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()
byHash={}
byName={}
for e in d['entries']:
    byHash.setdefault(e['blob'],[]).append(e['path'])
    byName[e['path']]=e['blob']
archive=Path(sys.argv[2])
digest=hashlib.sha256(archive.read_bytes()).hexdigest()
assert digest=='f29e2ab005a79ae3b571442126a44fdbd47e1e7a049bbd85d272e17ba03ce653'
with zipfile.ZipFile(archive) as z:
    original=z.read('Groundfall-Hinges.html')
    assert original==(work/'c17/Groundfall-Hinges.html').read_bytes()
    player=json.loads(gzip.decompress(base64.b64decode(original.split(b'id=input>')[1].split(b'<')[0])))
    mods={p:byHash.get(blob(z.read(p)),[]) for p in player['modules']}
    core='shrine/S01/core40/lib/'
    missing=[]
    changed=[]
    same=0
    for path in z.namelist():
        if not path.startswith(core) or path.endswith('/'): continue
        check='control/lib/'+path[len(core):]
        if check not in byName:missing.append(check)
        elif byName[check]!=blob(z.read(path)):changed.append(check)
        else:same+=1
    result=dict(archive=digest,player=hashlib.sha256(original).hexdigest(),actors=len(player['views']),
        moduleSources=mods,matched=sum(bool(paths) for paths in mods.values()),
        core=dict(same=same,missing=missing,changed=changed),
        handTests=json.loads((work/'hands.json').read_text()))
    assert same==2344 and len(missing)==6 and len(changed)==1 and len(mods)==43
    print(len(mods),result['matched'],result['actors'],[key for key in mods if 'groundfall.js' in key])
    (work/'cast.json').write_text(json.dumps(result,indent=2)+'\n')
