"""Run from the 4B render directory. One request file per decision."""
import sys,json,hashlib,os,time,fcntl
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'world-alpha4c'))
from study import validate,require,zero,views,tags,locked

frames=[v+str(i) for v in views for i in range(3)]
limit=72
def key(frame,plan):
    rows=plan[int(frame[-1])]
    controls=np.array([rows.get(t,zero) for t in tags],dtype='<f')
    controls[controls==0]=0
    return hashlib.sha256(frame.encode()+controls.tobytes()).hexdigest()

def render(job):
    folder,code,frame,rows=job
    start=time.monotonic()
    view=frame[:-1]
    base=np.fromfile(view+'.base','uint8').reshape(540,960,3).astype('f')
    owner=np.fromfile(view+'.owner','uint8').reshape(540,960)
    tex=np.fromfile(view+'.conditioned','<f').reshape(base.shape)
    smooth=gaussian_filter(base,(1.8,1.8,0))
    e,warm,sat,g=np.array([rows.get(t,zero) for t in tags],dtype='f')[owner].transpose(2,0,1)
    rgb=base+72*e[...,None]+warm[...,None]*np.array([40,0,-40],dtype='f')
    grey=(rgb@np.array([.28,.58,.14],dtype='f'))[...,None]
    rgb=grey+(rgb-grey)*(1+.65*sat[...,None])
    rgb*=1+np.maximum(g[...,None],0)*(tex-1)
    rgb+=(smooth-base)*np.maximum(-g[...,None],0)
    rgb=np.clip(np.rint(rgb),0,255).astype('uint8')
    mask=np.array([rows.get(t,zero)==zero for t in tags])[owner]
    require(np.array_equal(rgb[mask],base[mask]),'protected pixels')
    dest=folder/(code+'.webp')
    Image.fromarray(rgb).save(dest,lossless=True,method=1)
    require(np.array_equal(rgb,np.asarray(Image.open(dest))),'decode')
    return [os.getpid(),start,time.monotonic(),hashlib.sha256(rgb.tobytes()).hexdigest()]

def apply(state,r,folder,workers=4):
    require(not state.get('selected'),'closed')
    require(r['why'].strip(),'missing purpose')
    prior=state['plans']
    new={}
    jobs={}
    requests={}
    for spec in r['items']:
        name=spec['id']
        require(name.isalnum() and name not in new,'unique name')
        if name in prior:
            require(set(spec)=={'id','see'},'immutable plan')
            entry=prior[name]
        else:
            parent=spec.get('parent')
            prev=prior[parent] if parent else dict(plan=[{},{},{}],locks=[])
            patch=spec['patch']
            validate(patch)
            plan=[{**x,**y} for x,y in zip(prev['plan'],patch)]
            cost=validate(plan)
            locks=set(prev['locks'])
            release=set(spec.get('reopen',[]))
            require(release<=locks and (not release or spec.get('reason','').strip()),'explain reopening')
            locks-=release
            for k in locks:
                i,t=int(k[0]),k[2:]
                require(plan[i].get(t,zero)==prev['plan'][i].get(t,zero),'locked '+k)
            locks.update(spec.get('lock',[]))
            require(locks<={str(i)+'/'+t for i in range(3) for t in tags if t not in locked},'lock syntax')
            entry=dict(plan=plan,locks=sorted(locks),cost=cost,parent=parent)
        new[name]=entry
        requested=spec['see']
        requested=frames if requested=='all' else requested
        require(isinstance(requested,list) and set(requested)<=set(frames),'bad frame')
        requests[name]=requested
        for f in requested:
            code=key(f,entry['plan'])
            if code not in state['cache']:
                jobs[code]=(folder,code,f,entry['plan'][int(f[-1])])
    remaining=limit-len(state['cache'])-len(jobs)
    require(remaining>=0,'over by '+str(-remaining))
    plans={**prior,**new}
    if 'stop' in r:
        chosen=plans[r['stop']]
        require(not jobs and all(key(f,chosen['plan']) in state['cache'] for f in frames),'render all before stopping')
    folder.mkdir(parents=True,exist_ok=True)
    with ProcessPoolExecutor(max_workers=workers) as pool:
        results=list(pool.map(render,jobs.values()))
    overlap=any(x[0]!=y[0] and x[1]<y[2] and y[1]<x[2] for x in results for y in results)
    state['cache'].update({k:v[3] for k,v in zip(jobs,results)})
    state['plans']=plans
    for name,entry in new.items():
        sheet=Image.new('RGB',(1446,816),'#111824')
        for j,f in enumerate(frames):
            code=key(f,entry['plan'])
            if code in state['cache']:
                im=Image.open(folder/(code+'.webp'))
                sheet.paste(im.resize((480,270),Image.Resampling.LANCZOS),(482*(j%3),272*(j//3)))
                im.save(folder/f'{name}-{f}.png')
        sheet.save(folder/(name+'.png'))
    state['log'].append(dict(request=r,charged=len(jobs),remaining=remaining,overlap=overlap))
    if 'stop' in r: state['selected']=r['stop']
    print('costs',{k:v['cost'] for k,v in new.items()},'new frames',len(jobs),'left',remaining,'overlap',overlap)

def empty():
    return dict(cache={},plans={},log=[])

if __name__=='__main__':
    folder=Path(sys.argv[1]).resolve()
    folder.mkdir(exist_ok=True,parents=True)
    with (folder/'lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        path=folder/'ledger.json'
        state=json.loads(path.read_text()) if path.exists() else empty()
        for request in sys.argv[2:]:
            apply(state,json.loads(Path(request).read_text()),folder)
            tmp=path.with_suffix('.tmp')
            tmp.write_text(json.dumps(state,indent=1))
            tmp.replace(path)
