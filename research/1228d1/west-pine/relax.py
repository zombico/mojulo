import numpy as np,struct,json
def reduce_mesh(v,faces,cell):
 a=v[:,:3].astype(float)
 eligible=(a[:,1]>49)|(a[:,0]>55)
 xyz=a[eligible]
 if not len(xyz):return v,faces
 _,labels=np.unique(np.floor(xyz/cell).astype('i4'),axis=0,return_inverse=True)
 counts=np.bincount(labels)
 p=np.stack([np.bincount(labels,weights=axis)/counts for axis in xyz.T],1)
 pos=v.copy()
 pos[eligible,:3]=p[labels]
 t=pos[faces,:3]
 n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
 rest=faces[(n!=0).any(1)]
 index,new=np.unique(rest.ravel(),return_inverse=True)
 return pos[index],new.astype('u4').reshape(-1,3)
def simplify(src,dst,cells):
 record={}
 total=after=0
 with open(src,'rb') as f,open(dst,'wb') as out:
  for i in range(139):
   nv,nf,w,h=struct.unpack('4I',f.read(16));v=np.frombuffer(f.read(nv*28),'f4').reshape(-1,7);ix=np.frombuffer(f.read(nf*12),'u4').reshape(-1,3)
   if i in cells:
    v,ix=reduce_mesh(v,ix,cells[i]);record[i]=[nf,len(ix)]
   if i not in [115,120]:total+=nf;after+=len(ix)
   out.write(struct.pack('4I',len(v),len(ix),w,h));out.write(v.tobytes());out.write(ix.tobytes());out.write(f.read(4*w*h))
 print('Source',total,'compact',after,'saved',total-after,record)
 return [total,after,record]
if __name__=='__main__':
 import sys
 n=float(sys.argv[1]) if len(sys.argv)>1 else .28
 stats=simplify('fine.dat','budget.dat',{117:.20*n,118:.068*n,119:.065*n,136:.12*n})
 open('budget.json','w').write(json.dumps(stats,indent=2))
