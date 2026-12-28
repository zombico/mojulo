import numpy as np,json
from scipy.ndimage import label
def verify_bed(name):
 a=np.fromfile(name+'.bin','f').reshape(769,769,7)
 h=a[:,:,0];wet=a[:,:,1]>0
 hit=wet[0].copy(); reached=[int(hit.sum())]
 for y in range(1,len(h)):
  prev=hit.copy();hit[:]=False
  for x in np.flatnonzero(prev):
   l=max(0,x-1);r=min(len(h),x+2)
   hit[l:r]|=wet[y,l:r]&(h[y,l:r]<h[y-1,x])
  todo=list(np.flatnonzero(hit))
  while todo:
   i=todo.pop()
   for k in [i-1,i+1]:
    if 0<=k<len(h) and not hit[k] and wet[y,k] and h[y,k]<h[y,i]:
     hit[k]=True;todo.append(k)
  reached.append(int(hit.sum()))
 return dict(strict_south_rows=sum(r>0 for r in reached),wet_components=int(label(wet,np.ones((3,3)))[1]),outlets=int(hit.sum()))
print([verify_bed(f) for f in ['old','new']])
