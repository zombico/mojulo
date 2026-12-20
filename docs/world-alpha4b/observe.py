import numpy as np, json
from scipy.ndimage import gaussian_filter
from PIL import Image
tags=json.load(open('tags.json'))
report={}
for view in ['cut','market','span']:
    a=np.load(view+'.npz')
    base=np.clip(a['base']*[.51,.57,.72]+[5,6,13],0,255).astype('uint8')
    owner=a['tag']
    lum=base@np.array([.28,.58,.14])
    detail=np.abs(lum-gaussian_filter(lum,2))
    report[view]={}
    for i,name in enumerate(tags):
        y,x=np.where(owner==i)
        if len(x)==0:continue
        report[view][name]=dict(n=len(x),rgb=base[y,x].mean(axis=0).round(2).tolist(),
          detail=round(float(detail[y,x].mean()),2),xy=[round(float(x.mean()/1920),3),round(float(y.mean()/1080),3)])
    for key,img in [('base',base),('owner',owner.astype('uint8'))]:
        res=Image.Resampling.LANCZOS if key=='base' else Image.Resampling.NEAREST
        np.array(Image.fromarray(img).resize((960,540),res)).tofile(view+'.'+key)
    np.linalg.norm(a['point']-np.array(json.load(open(view+'.json'))['eye']),axis=2)[::2,::2].astype('<f').tofile(view+'.dist')
json.dump(report,open('observations.json','w'),indent=1)
