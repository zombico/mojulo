from direct import *
import random
from tempfile import TemporaryDirectory

runs=json.loads(Path(__file__).with_name('decisions.json').read_text())
tags=json.loads(Path('tags.json').read_text())
order=random.Random(3202).sample(list('jqmthx'),6)
def expand(plan):
    with TemporaryDirectory() as temp:
        p=Path(temp)/'plan.json'
        p.write_text(json.dumps(plan,separators=(',',':')))
        return parse(p,tags)

plans={}
for key,r in runs.items():
    draft=expand(r['draft'])
    final=expand(r['final'])
    plans[key]=final
    print(key,'groups changed',np.any(final!=draft,axis=1).sum())
# Permute whole six-channel settings over the combined-feedback plan.
plans['x']=plans['t'][random.Random(3019).sample(range(len(tags)),len(tags))]
assert sorted(map(tuple,plans['x']))==sorted(map(tuple,plans['t']))
for view in views:
    with np.load(view+'.layers.npz') as layer:
        data=dict(layer)
    proofs=set()
    for letter,key in zip('ABCDEF',order):
        rgb=paint(data,plans[key])
        assert rgb.shape==(1080,1920,3)
        Image.fromarray(rgb).save(view+letter+'.webp',quality=92)
        proofs.add(rgb.tobytes())
    assert len(proofs)==6
    print(view,'six distinct renders')
    for letter,key in zip('ABCDEF',order):
        if key=='x': continue
        draft=paint(data,expand(runs[key]['draft']))
        Image.fromarray(draft).resize((1280,720),Image.Resampling.LANCZOS).save(view+letter+'0.webp',quality=88)
