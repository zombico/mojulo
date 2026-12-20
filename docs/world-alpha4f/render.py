"""Run in the 4E render directory after worlds.py."""
import os,sys,json,hashlib
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
src=Path(__file__).resolve().parent
sys.path.insert(0,str(src.parent/'world-alpha4e'))
from audit import desk,original,fingerprint,base
root=base/'wake'
timeline=json.loads((src/'timeline.json').read_text())
initial=dict(geo='base',water=0,cloth=0,weave=1,stair=0,bridge=0,intent='relief',wind=0)
def world(state):
    d=root/'live'
    d.mkdir(exist_ok=True)
    (d/'tags.json').write_bytes((base/'tags.json').read_bytes())
    folder=base if state['geo']=='base' else base/'changes'/state['geo']
    for v in desk.views:
        def read(ext,dtype):
            return np.fromfile(folder/(v+'.'+ext),dtype).reshape(540,960,-1)
        rgb=read('base','uint8')
        owner=read('owner','uint8')[:,:,0]
        tex=read('conditioned','<f')
        def mask(name): return owner==desk.tags.index(name)
        if state['cloth']:
            m=mask('middle')
            rgb[m]=np.clip(rgb[m]*[.32,.82,1.55]+[0,0,45],0,255)
        if state['weave']!=1:
            m=mask('middle')|mask('south')|mask('north')
            tex[m]=np.clip(1+state['weave']*(tex[m]-1),.1,3)
        for field,tag in [('water','river'),('stair','water stair'),('bridge','bridge')]:
            m=mask(tag)
            if field=='stair':
                rgb[m]=np.clip(rgb[m].astype(int)+np.array([state[field],0,-state[field]]),0,255)
            else:
                rgb[m]=np.clip(rgb[m].astype(int)+state[field],0,255)
        for ext,a in [('base',rgb),('owner',owner),('conditioned',tex)]:
            a.tofile(d/(v+'.'+ext))
    return d

def job(args):
    os.chdir(root/'live')
    try: return desk.render(args)[-1]
    finally: os.chdir(base)

def run():
    root.mkdir(exist_ok=True)
    state=initial.copy()
    rows=[]
    cache={}
    with ProcessPoolExecutor(max_workers=4) as pool:
        for t,(label,edit) in enumerate([('Original',{})]+timeline):
            state.update(edit)
            folder=world(state)
            keys=[fingerprint(folder,f,original[int(f[-1])]) for f in desk.frames]
            missing=[(root,k,f,original[int(f[-1])]) for k,f in zip(keys,desk.frames) if k not in cache]
            for arg,digest in zip(missing,pool.map(job,missing)):
                cache[arg[1]]=digest
            assert keys==[fingerprint(folder,f,original[int(f[-1])]) for f in desk.frames]
            row=dict(t=t,label=label,state=state.copy(),keys=keys,rgb=[cache[k] for k in keys],new=len(missing))
            rows.append(row)
            print(t,len(missing),flush=True)
    (root/'trace.json').write_text(json.dumps(rows))
    # Review one representative per visual state. Intent is assessed separately.
    seen={}
    for row in rows:
        key=tuple(row['rgb'])
        if key in seen: continue
        seen[key]=row['t']
        sheet=Image.new('RGB',(1086,615),'#111827')
        for j,k in enumerate(row['keys']):
            im=Image.open(root/(k+'.webp'))
            sheet.paste(im.resize((360,203),Image.Resampling.LANCZOS),(362*(j%3),205*(j//3)))
        sheet.save(root/('%02d.jpg'%row['t']),quality=94)
if __name__=='__main__':run()
