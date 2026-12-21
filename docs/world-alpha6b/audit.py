"""Pixel audit at native resolution. Use --prepare before selecting changes."""
from pathlib import Path
import json, hashlib, sys
import numpy as np
from PIL import Image
ref=Path("reference.png")
assert hashlib.sha256(ref.read_bytes()).hexdigest()=="9e27d470c0d5f30a41cc72347d4a4153ae033b81ed842aa619c967b28cff194e"
def read(path):
    frame=Image.open(path)
    assert frame.size==(1536,1024)
    return np.asarray(frame.convert("RGB"),dtype=np.int16)
target=read(ref)
base=read('pass2-0.png')
def grid(z):
    return z.reshape(16,64,24,64).mean((1,3))
if '--prepare' in sys.argv:
    z=np.abs(base-target).mean(2)
    Image.fromarray(np.clip(z*3,0,255).astype('uint8')).save('error.png')
    np.savetxt('mae.txt',grid(z),fmt='%.1f')
    sys.exit()
# Half-open rectangles from selection.md. Count overlaps only once in the union.
bounds={'Fir skyline':[384,130,625,335], 'Wooded bank':[450,466,775,615],
        'Leaves and loft':[60,0,805,285], 'Bench and window':[75,320,545,850]}
regions={}
for name,(l,t,r,b) in bounds.items():
    mask=np.zeros(target.shape[:2],bool)
    mask[t:b,l:r]=1
    regions[name]=mask
union=np.logical_or.reduce(list(regions.values()))
regions.update({'Selected':union,'Outside':~union})
def compare(frame):
    delta=np.abs(frame-target)
    e=delta.mean(2)
    return dict(mae=round(float(e.mean()),2),within16=round(100*float((delta.max(2)<=16).mean()),2),
        exact=int((delta.max(2)==0).sum()),tiles=grid(e).round(2).tolist(),
        regions={k:round(float(e[m].mean()),2) for k,m in regions.items()})
after=read('pass3-0.png')
before,final=map(compare,[base,after])
gain=np.abs(base-target).mean(2)-np.abs(after-target).mean(2)
print(json.dumps(dict(before=before,final=final,bounds=bounds,coverage=round(100*float(union.mean()),2),
   contribution=round(100*float(gain[union].sum()/gain.sum()),2) if gain.sum() else None,
   improved=int((grid(gain)>.01).sum()),worse=int((grid(gain)<-.01).sum())),indent=1))
