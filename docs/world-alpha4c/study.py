"""Run in the Alpha 4B output directory after texture.mjs."""
from pathlib import Path
import json, math, os, sys, time, hashlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

src=Path(__file__).resolve().parent
root=Path('review4c')
views=['market','span','cut']
locked={'karst','lip','buttress','apron','cascade','maple'}
zero=[0]*4
tags=json.loads(Path('tags.json').read_text())

def require(ok,msg):
    if not ok: raise ValueError(msg)

def read(name):
    return json.loads((src/(name+'.json')).read_text())

def validate(plan):
    require(isinstance(plan,list) and len(plan)==3,'three moments')
    cost=0
    for moment in plan:
        require(isinstance(moment,dict),'surface map')
        for tag,row in moment.items():
            require(tag in tags and tag not in locked,tag)
            require(isinstance(row,list) and len(row)==4,'controls')
            for k,x in enumerate(row):
                require(type(x) in (float,int) and math.isfinite(x) and abs(x)<=1,'range')
                cost+=abs(x)*(.5 if k==3 else 1)
    require(cost<=8+1e-8,'cost '+str(cost))
    return round(cost,7)

def expand(parent,allowed,patch):
    validate(parent)
    validate(patch)
    require(len(allowed)==3,'mask')
    result=[]
    for prev,mask,change in zip(parent,allowed,patch):
        require(set(mask)<=set(tags)-locked and set(change)<=set(mask),'outside mask')
        result.append({**prev,**change})
    validate(result)
    return result

def build(n):
    plans={name:read(name) for name in ['draft','blind']}
    parents=dict.fromkeys(plans)
    for p in plans.values(): validate(p)
    masks={}
    for i in range(1,n+1):
        group=read('round'+str(i))
        base=group['parent']
        require(base in plans and base!='blind','parent')
        initial=plans[base]
        if base in masks:
            require(all(set(a)<=set(b) for a,b in zip(group["open"],masks[base])),"reopened lock")
        for key,changes in group['options'].items():
            require(key.isalpha() and key not in plans,'unique option')
            plans[key]=expand(initial,group['open'],changes)
            parents[key]=base
            masks[key]=group["open"]
    return plans,parents

def render(job):
    name,plan,parent=job
    start=time.monotonic()
    folder=root/name
    folder.mkdir(exist_ok=True,parents=True)
    sheet=Image.new('RGB',(1446,816),'#161a20')
    counts=[]
    digest=hashlib.sha256()
    for j,view in enumerate(views):
        base=np.fromfile(view+'.base','uint8').reshape(540,960,3).astype('f')
        owner=np.fromfile(view+'.owner','uint8').reshape(540,960)
        tex=np.fromfile(view+'.conditioned','<f').reshape(base.shape)
        smooth=gaussian_filter(base,(1.8,1.8,0))
        for i,moment in enumerate(plan):
            e,warm,sat,g=np.array([moment.get(t,zero) for t in tags],dtype='f')[owner].transpose(2,0,1)
            rgb=base+72*e[...,None]+warm[...,None]*np.array([40,0,-40],dtype='f')
            grey=(rgb@np.array([.28,.58,.14],dtype='f'))[...,None]
            rgb=grey+(rgb-grey)*(1+.65*sat[...,None])
            rgb*=1+np.maximum(g[...,None],0)*(tex-1)
            rgb+=(smooth-base)*np.maximum(-g[...,None],0)
            rgb=np.clip(np.rint(rgb),0,255).astype('uint8')
            path=folder/f'{view}-{i}.webp'
            ref=base if parent is None else np.asarray(Image.open(root/parent[0]/path.name))
            old={} if parent is None else parent[1][i]
            same=np.array([moment.get(t,zero)==old.get(t,zero) for t in tags])[owner]
            diff=(ref!=rgb).any(axis=2)
            require(not (same & diff).any(),'protected pixel changed')
            counts.append(int(diff.sum()))
            im=Image.fromarray(rgb)
            im.save(path,lossless=True,method=1)
            require(np.array_equal(rgb,np.asarray(Image.open(path))),'codec')
            digest.update(rgb.tobytes())
            sheet.paste(im.resize((480,270),Image.Resampling.LANCZOS),(482*i,272*j))
    sheet.save(folder/'sheet.png')
    return dict(name=name,pid=os.getpid(),start=start,end=time.monotonic(),cost=validate(plan),
                pixels=counts,sha256=digest.hexdigest())

def run(n,serial=False):
    plans,parents=build(n)
    names=list(plans) if n==0 else list(read('round'+str(n))['options'])
    jobs=[(name,plans[name],(parents[name],plans[parents[name]]) if parents[name] else None) for name in names]
    with ProcessPoolExecutor(max_workers=1 if serial else min(4,len(names))) as pool:
        results=list(pool.map(render,jobs))
    overlap=any(a['pid']!=b['pid'] and a['start']<b['end'] and b['start']<a['end']
                for a in results for b in results)
    path=root/f'batch{n}.json'
    if serial:
        old=json.loads(path.read_text())
        require([a['sha256'] for a in old]==[a['sha256'] for a in results],'replay mismatch')
    else:
        path.write_text(json.dumps(results,indent=2))
    print(n,'overlap',overlap,[(r['name'],r['cost'],sum(r['pixels'])) for r in results])

if __name__=='__main__':
    for n in range(int(sys.argv[1])+1):
        run(n,'--serial' in sys.argv)
