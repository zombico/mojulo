"""Replay recorded inputs against an untouched installation. No new creator scores."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import time
from PIL import Image, ImageChops

here = Path(__file__).resolve().parent
inputs = json.loads((here/'requests.json').read_text())
study = json.loads((here.parent/'08/results.json').read_text())
kit, root = map(lambda s:Path(s).resolve(),sys.argv[1:3])
assert (kit/'studio/node_modules/.bin/mojulo').exists()
adapter = here.parents[1]/'1228f/loop/visit.py'
assert hashlib.sha256(adapter.read_bytes()).hexdigest() == study['adapter']
root.mkdir(exist_ok=True)
if not (root/'kit').exists():
    (root/'kit').symlink_to(kit,target_is_directory=True)
assert (root/'kit').resolve()==kit
shutil.copyfile(adapter, root/'visit.py')


def run(n, args):
    start = time.monotonic()
    proc = subprocess.run([sys.executable, root/'visit.py', n, *args], cwd=root, capture_output=True, text=True)
    assert proc.returncode==0, proc.stderr[-500:]
    return round(time.monotonic()-start,2)


def replay(n):
    previous = study['visits'][n]
    folder = root/'logs'/n
    assert not folder.exists()
    run(n,[])
    assert hashlib.sha256((folder/'intro').read_bytes()).hexdigest()==previous['orientation']
    records = []
    ref = None
    for i, row in enumerate(inputs[n],1):
        saved = previous['calls'][3 if n=='9' else i-1]
        assert saved['requestSHA']==hashlib.sha256(json.dumps(row).encode()).hexdigest()
        if ref:
            row = [a.replace(saved['ref'],ref) if saved.get('ref') else a for a in row]
        # Second control only. Keep the opening scene and use the existing
        # scale and cast settings on the originally planned fifth call.
        if n=='7' and i==5:
            edit = json.loads(row[-1])
            for patch in edit['patch']:
                if patch['path']=='/props':
                    next(p for p in patch['value'] if p['kind']=='press')['scale']=0.45
                if patch['path']=='/lights':
                    patch['value'][0]['cast']='authored'
            row[-1] = json.dumps(edit)
        seconds = run(n,row)
        call = json.loads((folder/'calls.json').read_text())[-1]
        result = dict(tool=saved['tool'],seconds=seconds,exit=call['exit'])
        reply = (folder/f'reply-{i}').read_text()
        try:
            obj = json.JSONDecoder().raw_decode(reply.lstrip())[0]
        except ValueError:
            obj = {}
        if isinstance(obj,dict) and obj.get('ref'):
            ref = ref or obj['ref']
            assert ref == obj['ref']
            result['ref'] = ref
        for prefix,ext in [('frame','png'),('page','html'),('recipe','json')]:
            path = folder/f'{prefix}-{i}.{ext}'
            if path.exists():
                result[prefix] = hashlib.sha256(path.read_bytes()).hexdigest()
        if result.get('frame'):
            assert call['png']==result['frame'] and obj['observation']['captured']
            assert obj['observation']['sha256']==result['page']
        print(n,i,result['tool'],seconds,call['exit'],'image' if result.get('frame') else '',flush=True)
        records.append(result)
        (root/f'{n}.json').write_text(json.dumps(records,indent=2)+'\n')
        if not ref and saved['tool']=='create_sketch':
            raise ValueError(reply[:250])
    if n in ('10','7'):
        assert all(c['exit']==0 for c in records)
        first,edit,last = records[3:]
        assert first['ref']==edit['ref']==last['ref']
        assert all(first[k]!=last[k] for k in ('frame','page','recipe'))
        a,b = [Image.open(folder/f'frame-{i}.png').convert('RGB') for i in (4,6)]
        r,g,b = ImageChops.difference(a,b).split()
        last['over12']=sum(ImageChops.lighter(ImageChops.lighter(r,g),b).histogram()[13:])
        assert last['over12']>0
        (root/f'{n}.json').write_text(json.dumps(records,indent=2)+'\n')


for slot in sys.argv[3:] or inputs:
    replay(slot)
