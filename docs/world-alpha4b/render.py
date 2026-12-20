import json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
tags=json.load(open('tags.json'))
runs=json.load(open('outcomes.json'))
locked=['karst','lip','buttress','apron','cascade','maple']
h,w=540,960
def load(path,dtype='uint8'):
    return np.fromfile(path,dtype).reshape(h,w,3)
def luma(a):
    return a@np.array([.28,.58,.14],dtype='f')
report={}
for view in ['cut','market','span']:
    base=load(view+'.base').astype('f')
    owner=np.fromfile(view+'.owner','uint8').reshape(h,w)
    lock=np.isin(owner,[tags.index(n) for n in locked])
    smooth=gaussian_filter(base,(1.8,1.8,0))
    linked=load(view+'.conditioned','<f')
    loose=load(view+'.unlinked','<f')
    for version,run,stage,tex in [('first',0,'first',linked),('final',0,'final',linked),
            ('flat',0,'final',np.ones_like(linked)),('free',0,'final',loose),
            ('tight',1,'final',linked)]:
        for i,plan in enumerate(runs[run]['result'][stage]):
            key=f'{version}-{view}-{i}'
            controls=np.array([plan.get(n,[0]*4) for n in tags],dtype='f')
            e,warm,sat,g=controls[owner].transpose(2,0,1)
            rgb=base+72*e[...,None]+warm[...,None]*np.array([40,0,-40],dtype='f')
            grey=luma(rgb)[...,None]
            rgb=grey+(rgb-grey)*(1+.65*sat[...,None])
            rgb*=1+np.maximum(g[...,None],0)*(tex-1)
            rgb+=(smooth-base)*np.maximum(-g[...,None],0)
            rgb=np.clip(np.rint(rgb),0,255).astype('uint8')
            assert np.array_equal(rgb[lock],base[lock])
            Image.fromarray(rgb).save(key+'.webp',lossless=True,method=2)
            assert np.array_equal(rgb,np.asarray(Image.open(key+'.webp')))
            report[key]={n:round(float((luma(rgb)-luma(base))[owner==k].mean()),2)
                for k,n in enumerate(tags) if np.any(owner==k)}
json.dump(report,open('readings.json','w'))
