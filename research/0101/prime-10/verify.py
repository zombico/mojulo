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
    assert before==read(Path(__file__).with_name('coast.json'))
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
    games=root/'2/art'
    src=read(Path(__file__).with_name('rain.json'))['journey']
    editions={}
    for path in games.glob('journey_*/recipe.json'):
        r=read(path)['journey']
        assert r['world']==src['world']
        assert r['checkpoint']['identity']==src['checkpoint']['identity']
        tape=src['checkpoint']['inputs']
        assert r['checkpoint']['inputs'][:len(tape)]==tape
        tail=r['checkpoint']['inputs'][len(tape):]
        state=read(path.parent/'report.json')['state']
        if not tail:
            assert state['hp']==60 and state['tick']==303 and state['position']==[6.5,0]
            assert len(state['remaining'])==2 and state['discovery']==src['world']['relic']
            if r['season']=='winter':
                assert digest(path.parent/'game.html')=='52dd6e8ee17f9d7e53aa5f4776f785565ff39b41b8b7f807bf2ff720b8d45cf7'
        editions.setdefault(','.join(tail),{})[r['season']]=state
    assert editions['']['rain']==editions['']['winter']
    pairs={k:v['rain']['tick'] for k,v in editions.items() if k and len(v)==2 and
           v['rain']==v['winter'] and v['rain']['hp']==58 and 429<=v['rain']['tick']<478}
    assert pairs
    return dict(painting=dict(changed=changed,outside=int(mask.sum()),sha256=digest(right/'painting.png')),
                checkpoint=editions['']['rain'],matchedControls=pairs)
print(json.dumps([check(Path(s)) for s in sys.argv[1:]],indent=2))
