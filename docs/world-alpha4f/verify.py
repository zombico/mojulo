"""Bypass reuse for all 297 frame instances, including the initial nine."""
from render import world,root,desk,original,ProcessPoolExecutor,job,json,Image,np,hashlib,initial,timeline
from tempfile import TemporaryDirectory
from pathlib import Path

def verify():
    rows=json.loads((root/'trace.json').read_text())
    state=initial.copy()
    count=0
    with TemporaryDirectory() as temp,ProcessPoolExecutor(max_workers=4) as pool:
        for t,row in enumerate(rows):
            if t:state.update(timeline[t-1][1])
            assert state==row['state']
            world(state)
            jobs=[(Path(temp),f,f,original[int(f[-1])]) for f in desk.frames]
            rebuilt=list(pool.map(job,jobs))
            assert rebuilt==row['rgb'],t
            for i,k in enumerate(row['keys']):
                with Image.open(root/(k+'.webp')) as image:
                    assert hashlib.sha256(np.asarray(image).tobytes()).hexdigest()==rebuilt[i]
                    count+=1
            print(t,count,flush=True)
if __name__=='__main__':verify()
