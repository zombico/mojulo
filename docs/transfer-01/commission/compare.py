import numpy as np
from PIL import Image
from pathlib import Path
def img(tag,key):
 return np.asarray(Image.open(Path('captures')/tag/(key+'.png')).convert('RGB'),dtype=float)
for name in ['branch','control']:
 for rev in ['1','2']:
  tag=name+rev
  base=img(tag,'wide0')
  print(tag)
  for i in [25,50,75,100]:
   delta=img(tag,'wide'+str(i))-base
   ys,xs=np.where(delta[600:650].mean(2)>12)
   print(i,len(xs),round(xs.mean(),1) if len(xs) else '-')
  print('repeat', np.array_equal(img(tag,'repeat'),img(tag,'wide100')))
 for view in ['wide','close']:
  for i in [0,100]:
   a,b=[img(name+r,view+str(i)) for r in ['1','2']]
   print(name,view,i,'changed px',np.any(a!=b,axis=2).sum())
