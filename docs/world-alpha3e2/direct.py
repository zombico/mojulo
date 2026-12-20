from pathlib import Path
import json, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

views=['cut','market','span']
def parse(path,tags):
    def distinct(pairs):
        assert len(dict(pairs))==len(pairs)
        return dict(pairs)
    assert path.stat().st_size<=1500
    plan=json.loads(path.read_text(),object_pairs_hook=distinct)
    assert isinstance(plan,dict) and len(plan)<=16
    values={}
    for key,row in plan.items():
        assert len(row)==6 and all(type(x) in (int,float) and lo<=x<=hi
            for x,lo,hi in zip(row,[-45,-40,0,.25,0,0],[45,40,2,2,1,1]))
        assert key.split()
        for name in key.split():
            name=name.replace('_',' ')
            assert name in tags+['*'] and name not in values
            values[name]=row
    return np.array([values.get(t,values.get('*',[0,0,1,1,0,0])) for t in tags],'f')

def paint(layer,controls):
    base,tag=layer['base'],layer['tag']
    gain,warm,sat,contrast,ink,pattern=controls[tag].transpose(2,0,1)
    smooth=layer['smooth']
    rgb=smooth+(base-smooth)*contrast[...,None]
    rgb+=layer['contour'][...,None]*ink[...,None]+layer['pigment']*pattern[...,None]
    grey=rgb@np.array([.28,.58,.14],'f')
    rgb=grey[...,None]+(rgb-grey[...,None])*sat[...,None]+gain[...,None]
    rgb[:,:,0]+=warm
    rgb[:,:,2]-=warm
    return np.clip(rgb,0,255).astype('uint8')

def stats(rgb,tag,tags):
    y=rgb@np.array([.28,.58,.14],'f')
    hf=abs(y-gaussian_filter(y,3))
    chroma=np.ptp(rgb,axis=2)
    rows=[]
    for k,name in enumerate(tags):
        m=tag==k
        if m.mean()<.001: continue
        j,i=np.where(m)
        rows.append('%s %.1f %d,%d %d %d %.1f'%(name,m.mean()*100,
            i.mean()*100/tag.shape[1],j.mean()*100/tag.shape[0],y[m].mean(),chroma[m].mean(),hf[m].mean()))
    return '\n'.join(rows)

def render(root,mode,stem):
    tags=json.loads((root/'tags.json').read_text())
    controls=parse(Path(stem+'.json'),tags)
    sheet=Image.new('RGB',(640,1080))
    report=['group area% centroidX,Y% (from top left) meanLuma meanRGBRange meanAbsHighPass']
    for i,v in enumerate(views):
        with np.load(root/(v+'.layers.npz')) as layer:
            rgb=paint(layer,controls)
            if mode in ['visual','both']:
                sheet.paste(Image.fromarray(rgb).resize((640,360),Image.Resampling.LANCZOS),(0,i*360))
            if mode in ['numbers','both']:
                report.extend([v,stats(rgb,layer['tag'],tags)])
            if mode=='final':
                Image.fromarray(rgb).save(v+stem+'.webp',quality=92)
    if mode in ['visual','both']: sheet.save(stem+'.jpg',quality=94)
    if mode in ['numbers','both']: Path(stem+'.txt').write_text('\n'.join(report))
if __name__=='__main__':
    render(Path(sys.argv[1]),sys.argv[2],sys.argv[3])
