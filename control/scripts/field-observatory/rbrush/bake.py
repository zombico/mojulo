"""Run with the previous Reference-Research archive extracted at argv[1]."""
import json,sys,base64,gzip,subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import binary_erosion,label
here=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(root/'source'))
from infer import pixels,project,read_mask,TRAIN,TEST,N,W
def encode(v):
    return base64.b64encode(gzip.compress(np.packbits(v).tobytes(),mtime=0)).decode()
def fit(folder):
    v=np.load(folder/'fit18.npy')
    masks=[read_mask(folder/f'{i:02}.png') for i in range(24)]
    pts=np.argwhere(v&~binary_erosion(v))
    raw=subprocess.check_output(['node',here/'samples.mjs'],input=pts.astype('u1').tobytes())
    candidates=pts[np.frombuffer(raw,dtype='u1')>0]
    free=v.copy()
    free[tuple(candidates.T)]=False
    # Reserve a witness for each training ray, preferring untouched cells.
    keep=free.copy()
    for angle,mask in zip(TRAIN,masks):
        hit=project(keep,angle)
        need=np.flatnonzero(mask&~hit)
        idx=pixels(candidates,angle)
        first=np.full(W*W,len(idx))
        np.minimum.at(first,idx,np.arange(len(idx)))
        keep[tuple(candidates[first[need]].T)]=True
    # Delete a candidate only when its remaining face-neighbours still
    # connect locally. This preserves every component of the input hull.
    safe=v.copy()
    budget=int(v.sum()*.04)
    for z,y,x in np.random.default_rng(27).permutation(np.argwhere(v&~keep)):
        if budget==0:break
        patch=safe[z-1:z+2,y-1:y+2,x-1:x+2]
        if patch.shape!=(3,3,3):continue
        patch[1,1,1]=False
        if not (patch[1,1,:].any() or patch[1,:,1].any() or patch[:,1,1].any()) or label(patch)[1]!=1:patch[1,1,1]=True
        else:budget-=1
    keep=safe
    # Match the actual editing budget in both arms of the comparison.
    free=v.copy()
    free[tuple(np.random.default_rng(27).permutation(candidates)[:int(v.sum()-safe.sum())].T)]=False
    assert label(keep)[1]==label(v)[1]
    assert all(np.array_equal(project(keep,a),m) for a,m in zip(TRAIN,masks))
    truth=np.load(folder/'truth.npy')
    result=[]
    for model in [v,free,keep]:
        def iou(a,b):return 100*(a&b).sum()/(a|b).sum()
        views=[iou(project(model,a),m) for a,m in zip(TRAIN+TEST,masks)]
        result.append(dict(bits=encode(model),removed=int(v.sum()-model.sum()),components=int(label(model)[1]),
            train=round(float(np.mean(views[:18])),3),test=round(float(np.mean(views[18:])),3),
            volume=round(float(iou(model,truth)),3)))
    return result
data=[fit(root/'fixtures'/str(i)) for i in range(5)]
stats=[[{k:v for k,v in item.items() if k!='bits'} for item in row] for row in data]
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
(out/'RBrush-results.json').write_text(json.dumps(dict(zip(['chair','teapot','arch','gears','sculpture'],stats)),indent=2))
for row in stats:print([(s['removed'],s['test'],s['components']) for s in row])
(out/'masks.json').write_text(json.dumps(data))
