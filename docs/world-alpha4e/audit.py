"""Run from the same output directory as worlds.py."""
from pathlib import Path
import os,json,sys,hashlib,shutil,tempfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
src=Path(__file__).resolve().parent
sys.path.insert(0,str(src.parent/'world-alpha4d'))
import desk
base=Path.cwd()
root=base/'changes'
cases=['cloth','tower','water','cliff','dread','provider']
session=json.loads((src.parent/'world-alpha4d/session.json').read_text())
original=session['plans']['J']['plan']
def directory(case):
    return base if case=='original' else root/case

def shot(args):
    case,f,rows,out=args
    os.chdir(directory(case))
    try:
        return desk.render((out,f,f,rows))[-1]
    finally:
        os.chdir(base)

def fingerprint(folder,f,rows):
    # All base pixels participate, including the smoothing neighborhood.
    h=hashlib.sha256(b'bellwater-4d-v1')
    h.update(Path(desk.__file__).read_bytes())
    h.update((folder/'tags.json').read_bytes())
    name=f[:-1]
    def data(ext): return (folder/(name+'.'+ext)).read_bytes()
    h.update(data('base'))
    owners=data('owner')
    h.update(owners)
    ids=np.frombuffer(owners,'uint8')
    controls=np.array([rows.get(t,desk.zero) for t in desk.tags],'<f')
    h.update(controls[np.unique(ids)].tobytes())
    positive=controls[:,3]>0
    if positive.any():
        tex=np.frombuffer(data('conditioned'),'<f').reshape(-1,3)
        h.update(tex[positive[ids]].tobytes())
    return h.hexdigest()

def sheet(files,path):
    image=Image.new('RGB',(1446,816),'#101620')
    for j,f in enumerate(desk.frames):
        with Image.open(files[f]) as im:
            image.paste(im.resize((480,270),Image.Resampling.LANCZOS),(482*(j%3),272*(j//3)))
    image.save(path)

def evaluate(case,plan,prior,stage,pool):
    folder=directory(case)
    out=root/case/stage
    out.mkdir(exist_ok=True,parents=True)
    keys={f:fingerprint(folder,f,plan[int(f[-1])]) for f in desk.frames}
    dirty=[f for f in keys if f not in prior or prior[f][0]!=keys[f]]
    def jobs(frames,dest):
        return [(case,f,plan[int(f[-1])],dest) for f in frames]
    # Independent full execution bypasses the reuse decision.
    ref=out/'full'
    ref.mkdir(exist_ok=True)
    expected=dict(zip(desk.frames,pool.map(shot,jobs(desk.frames,ref))))
    actual=dict(zip(dirty,pool.map(shot,jobs(dirty,out))))
    cache={}
    for f,k in keys.items():
        cache[f]=(k,actual[f],out/(f+'.webp')) if f in actual else prior[f]
        desk.require(cache[f][1]==expected[f],case+' mismatch '+f)
        desk.require(k==fingerprint(folder,f,plan[int(f[-1])]),'inputs changed while checking')
    if case=='original':
        for f in desk.frames:
            desk.require(expected[f]==session['cache'][desk.key(f,original)],'4D drift')
    sheet({f:x[2] for f,x in cache.items()},root/(case+'-'+stage+'.png'))
    changed=[f for f in prior if prior[f][1]!=expected[f]]
    return cache,dict(new=dirty,changed=changed,hashes=expected)

def legacy(case,seed,row):
    # Give an unmodified desk a warm J ledger, then ask for J in the new world.
    state=desk.empty()
    state['plans']['J']=session['plans']['J']
    with tempfile.TemporaryDirectory() as temp:
        folder=Path(temp)
        for f,(_,digest,file) in seed.items():
            code=desk.key(f,original)
            state['cache'][code]=digest
            shutil.copyfile(file,folder/(code+'.webp'))
        os.chdir(directory(case))
        try:
            desk.apply(state,dict(why='repeat after change',items=[dict(id='J',see='all')]),folder)
        finally:
            os.chdir(base)
        row['legacyNew']=state['log'][-1]['charged']
        row['stale4d']=[]
        for f in desk.frames:
            rgb=np.asarray(Image.open(folder/('J-'+f+'.png')))
            if hashlib.sha256(rgb.tobytes()).hexdigest()!=row['hashes'][f]:
                row['stale4d'].append(f)

def verify(folder,plan,cache):
    for f,(signature,digest,path) in cache.items():
        desk.require(signature==fingerprint(folder,f,plan[int(f[-1])]),'inputs changed before acceptance')
        pixels=np.asarray(Image.open(path))
        desk.require(hashlib.sha256(pixels.tobytes()).hexdigest()==digest,'cached output changed')

def run(proposals=None):
    records={}
    with ProcessPoolExecutor(max_workers=4) as pool:
        seed,_=evaluate('original',original,{},'before',pool)
        for case in cases:
            current,row=evaluate(case,original,seed,'before',pool)
            legacy(case,seed,row)
            verify(directory(case),original,current)
            if proposals:
                item=proposals[case]
                patch=item['patch']
                desk.validate(patch)
                plan=[{**p,**q} for p,q in zip(original,patch)]
                row['cost']=desk.validate(plan)
                desk.require(item['status'] in ('open','keep','revise'),'bad status')
                if item['status']=='keep': desk.require(plan==original,'altered keep')
                review,row['review']=evaluate(case,plan,current,'after',pool)
                verify(directory(case),plan,review)
            records[case]=row
            print(case,len(row['new']),len(row['changed']),len(row.get('review',{}).get('new',[])),flush=True)
    (root/'results.json').write_text(json.dumps(records,indent=1)+'\n')

if __name__=='__main__':
    run(json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv)>1 else None)
