"""Audit all four actual runs, then pack a self-contained playback of the dense reference."""
import json, base64
from pathlib import Path
from PIL import Image, ImageChops

here = Path(__file__).resolve().parent
modes = ['show','draft']
def read(key):
    return json.loads(Path(key+'.json').read_text())
dense = read('run')
summary = {}
shots = {}
frames = dense['views']
assert len(frames)==50 and not dense['report']['holes']
for key in ['frames','selected','edges','paired']:
    run = dense if key=='frames' else read(key)
    assert run['ledger']==dense['ledger'] and run['report']==dense['report']
    summary[key] = {}
    shots[key] = {}
    for mode in modes:
        count = size = calls = triangles = 0
        selected = {}
        for i,(v,ref) in enumerate(zip(run['views'],frames,strict=True)):
            assert all(v[k]==ref[k] for k in ['eye','at','visible','heading','beat','s'])
            reasons=v.get('reasons',{})
            reason = 'Reference' if key=='frames' else reasons[mode]
            if not reason and key=='paired' and any(reasons.values()):
                reason = 'Paired comparison'
            assert (mode in v)==bool(reason)
            if not reason:
                continue
            selected[i]=reason
            file = f'{mode}{i}.jpg'
            data=(Path(key)/file).read_bytes()
            assert data==(Path('frames')/file).read_bytes() and v[mode]==ref[mode]
            count+=1
            size+=len(data)
            calls+=v[mode]['calls']
            triangles+=v[mode]['triangles']
        shots[key][mode]=selected
        summary[key][mode]=dict(count=count,bytes=size,calls=calls,triangles=triangles)
        assert {frames[i]['beat'] for i in selected}==set(range(5))
    assert shots[key]['show'].keys()==shots[key]['draft'].keys() or key not in ('paired','frames')
diff=[]
for i in range(len(frames)):
    a,b=[Image.open(f'frames/{m}{i}.jpg').convert('RGB') for m in modes]
    channels=ImageChops.difference(a,b).split()
    diff.append(sum(ImageChops.lighter(ImageChops.lighter(*channels[:2]),channels[2]).histogram()[33:]))
peak=diff.index(max(diff))
assert peak in shots['paired']['show']
print(summary,peak)
out=dict(summary=summary,shots=shots,diff=diff,peak=peak,report=dense['report'])
Path('results.json').write_text(json.dumps(out,indent=1)+'\n')
images={m:['data:image/jpeg;base64,'+base64.b64encode(Path(f'frames/{m}{i}.jpg').read_bytes()).decode() for i in range(len(frames))] for m in modes}
payload=dict(out,views=frames,images=images,ledger=dense['ledger'])
page=here/'viewer.html'
if page.exists():
    Path('Observer.html').write_text(page.read_text().replace('/*DATA*/',json.dumps(payload,separators=(',',':')).replace('<','\\u003c')))
