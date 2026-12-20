"""Replay the frozen director from the 4F working directory."""
import sys,hashlib,json,random,statistics
from pathlib import Path
import numpy as np
from PIL import Image
import watch
src=Path(__file__).resolve().parent
prev=src.parent/'world-alpha4f'
sys.path.insert(0,str(prev))
from score import score
from policy import publish
from render import base,root,desk

def scene(r):
    folder=base if r['state']['geo']=='base' else base/'changes'/r['state']['geo']
    images,owner={},{}
    for j,v in enumerate(desk.views):
        values=[]
        for i in range(3):
            k=3*j+i
            with Image.open(root/(r['keys'][k]+'.webp')) as im:
                a=np.asarray(im)
                assert hashlib.sha256(a.tobytes()).hexdigest()==r['rgb'][k]
                values.append(a)
        images[v]=np.stack(values)
        owner[v]=np.fromfile(folder/(v+'.owner'),'uint8').reshape(540,960)
        images[v].flags.writeable=owner[v].flags.writeable=False
    return dict(images=images,owner=owner,tags=list(desk.tags),intent=r['state']['intent'])

def replay(rows):
    memory=watch.start(scene(rows[0]))
    log=[]
    for i,current in enumerate(rows[1:],1):
        staged=rows[i-1] if current['t'] in (17,30) else current
        verified=publish(staged,current,current)
        assert verified is not None
        memory,wake,reasons=watch.step(memory,scene(verified))
        assert isinstance(wake,(bool,np.bool_)) and isinstance(reasons,list)
        assert all(isinstance(s,str) for s in reasons)
        log.append(dict(t=current['t'],wake=bool(wake),reasons=reasons))
    return log

def read(p):return json.loads(p.read_text())
def run():
    rows=read(root/'trace.json')
    digest=hashlib.sha256((src/'watch.py').read_bytes()).hexdigest()
    assert digest==(src/'frozen.txt').read_text().strip()
    log=replay(rows)
    reverse=[rows[0]]+list(reversed(rows[1:]))
    backwards=replay(reverse)
    ref=read(prev/'review.json')
    truth=[sorted(ref[str(r['t'])]) for r in rows]
    baseline=read(prev/'results.json')['totals']
    authored=score(truth,[x['wake'] for x in log])
    union=score(truth,[x['wake'] or x['t'] in baseline['relations']['calls'] for x in log])
    rev=score([sorted(ref[str(r['t'])]) for r in reverse],[x['wake'] for x in backwards])
    samples=[]
    for seed in range(1000):
        ticks=set(random.Random(seed).sample(range(1,len(rows)),len(authored['calls'])))
        samples.append(score(truth,[t in ticks for t in range(1,len(rows))]))
    mean={k:statistics.mean(len(x[k]) for x in samples) for k in authored}
    results=dict(digest=digest,authored=authored,union=union,reverse=rev,randomMean=mean,log=log)
    Path('trial.json').write_text(json.dumps(results,indent=1)+'\n')
    for k in ['authored','union','reverse']:print(k,results[k])
    print(mean)
if __name__=='__main__': run()
