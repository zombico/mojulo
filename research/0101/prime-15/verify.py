"""Independent checks on the stored artifacts from the fresh visits."""
from pathlib import Path
import hashlib,json,sys
from PIL import Image
import numpy as np
def read(p):return json.loads(p.read_text())
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check(root):
    art=root/'1/art'
    left=art/'painting_5ee9c2eacefa1b7db057da17'
    right=art/'painting_709735a6f18f6032ed6dfce6'
    before=read(left/'recipe.json')
    assert before==read(Path(__file__).resolve().parent.parent/'prime-10'/'coast.json')
    light,=[row for row in before['rehearse']['painting']['layers'] if row['id']=='light']
    light['offset']=[380,0]
    assert before==read(right/'recipe.json')
    image=lambda d:np.asarray(Image.open(d/'painting.png').convert('RGB'))
    mask=(image(left)!=image(right)).any(axis=-1)
    changed=int(mask.sum())
    assert changed==3900
    for x,d in [(301,left),(681,right)]:
        part,=[p for p in read(d/'placement.json')['parts'] if p['id']=='light']
        assert part['at']==[x,221] and part['mw']==part['mh']==50
        crop=mask[221:271,x:x+50]
        assert crop.any()
        crop[:]=False
    assert not mask.any()
    assert digest(right/'painting.png')=='ea59e99523fb575ad89f245003d78c170c28dd6b8391eddd7c5f1326a244d476'
    pages=[read(root/'1'/f'reply{i}.txt') for i in (5,6)]
    assert pages[0]['offset']==0 and pages[1]['next'] is None
    assert json.loads(''.join(p['json'] for p in pages))==before
    return dict(changed=changed,outside=int(mask.sum()),recipeExact=True,sha256=digest(right/'painting.png'))

def verify(folder,slot):
    home=folder/str(slot)
    ref=read(home/'seed-reply1.txt')['from']
    records={}
    for path in (home/'work-v1').glob('*/*'):
        assert path.name=='work_'+digest(path)
        row=records[path.name]=read(path)
        if row['sums']:
            assert [digest(Path(p)) for p in row['result']['files'].values()]==row['sums']
    assert ref in records
    base=records.pop(ref)['result']
    info=dict(folder=folder.name,seat=slot,originalVerified=True,revisions=len(records))
    if slot==1:
        assert base['recipe']==read(Path(__file__).resolve().parent.parent/'prime-10/coast.json')
        if folder.name!='oak':
            assert not records
            return info
        info.update(check(folder))
    else:
        assert base['recipe']==read(Path(__file__).resolve().parent.parent/'prime-14/press.json')['start']
    new,=records
    row=records[new]
    assert row['evidence']['parent']==ref
    assert read(home/'reply4.txt')['from']==new
    if slot==2:
        after=row['result']
        source=json.loads(json.dumps(base['recipe']))
        source['model']['initial']['batch']=8
        assert source==after['recipe']
        def trace(batch):
            # Each stage reads the previous step. Recompute all 21 states.
            return [(7*batch*max(t-4,0)//2,10*t) for t in range(21)]
        beforeValues,afterValues=trace(6),trace(8)
        for data,expected in [(base,beforeValues),(after,afterValues)]:
            rows=data['measured']['trace']
            assert [v['step'] for v in rows]==list(range(0,21,5))
            assert [(v['state']['revenue'],v['state']['rent']) for v in rows]==expected[::5]
        first=next(i for i,pair in enumerate(zip(beforeValues,afterValues)) if pair[0]!=pair[1])
        evidence=row['evidence']
        assert evidence['checkedSteps']==21
        assert evidence['effects']['rent']['first'] is None
        event=dict(step=first,before=beforeValues[first][0],after=afterValues[first][0])
        assert evidence['effects']['revenue']['first']==event
        assert all(a[1]==b[1] for a,b in zip(beforeValues,afterValues))
        recovered=read(home/'reply6.txt')
        assert (recovered['result'] if 'result' in recovered else json.loads(recovered['json']))==after['measured']
        info.update(first=event,final=[beforeValues[-1],afterValues[-1]],traceExact=True)
    return info
base=Path(sys.argv[1])
print(json.dumps([verify(base/name,i) for name in ['elm','oak','ash'] for i in ([1] if name=='ash' else [1,2])],indent=2))
