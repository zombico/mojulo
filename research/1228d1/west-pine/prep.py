from explore import *
import struct
from PIL import Image
with open('town.dat','wb') as f:
 for i,m in enumerate(d['meshes']):
  j=m['baseVertex'];v=verts[j:j+m['vertices']];_,ii=get(i)
  if i<118 or i in [135,136,137,138]:
   vv=[v];ix=[ii];base=len(v)
   tr=v[ii,:3].reshape(-1,3,3).mean(1)
   for dx,dy in [(0,-81.4),(89,0),(-89,0),(89,-81.4),(-89,-81.4)]:
    if i in [115,117] or (dy and i in [135,136,137,138]):continue
    chosen=tr[:,1]>53 if dy else tr[:,1]<83
    if i in [0,1,2,3,4,5,6,90,100]:
     if dy:continue
     chosen=tr[:,0]>10 if dx>0 else tr[:,0]<88
    if not chosen.any(): continue
    nv=v.copy();nv[:,0]+=dx;nv[:,1]+=dy
    if i==22:continue
    if i in [136,137]:nv[:,2]*=1.45
    vv.append(nv);ix.append(ii.reshape(-1,3)[chosen].flatten()+base);base+=len(nv)
   v=np.concatenate(vv);ii=np.concatenate(ix)
  a=d['materials'][m['material']]['tex']
  im=Image.open(a.split('/')[-1]).convert('RGBA') if a else None
  f.write(struct.pack('4I',len(v),len(ii)//3,*(im.size if a else [0,0])))
  f.write(v.tobytes());f.write(ii.tobytes())
  if a:f.write(im.tobytes())
