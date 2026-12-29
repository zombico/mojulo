import numpy as np

def route(boxes):
 a=boxes.astype('f8')
 walls=a[(a[:,3]-a[:,0]<1)&(a[:,4]-a[:,1]>40)&(a[:,2]<1.087)&(a[:,5]>1.087)]
 if len(walls)<2:return 'quartz'
 lights=a[(a[:,2]<15)&np.isin(a[:,6],[9,16])]
 if not len(lights):return 'dark'
 center=(walls[:,0]+walls[:,3])/2
 x=(lights[:,0]+lights[:,3])/2
 if np.mean((x>center.min())&(x<center.max()))<.6:return 'iris'
 return 'drift'

def pack(grid,boxes):
 method=route(boxes)
 if method=="quartz":return grid.copy()
 if method=="iris":
  import runpy
  return runpy.run_path("iris/pack.py")["pack"](grid,boxes)
 o=np.zeros(grid.size,np.uint32)
 o[:1161216]=grid[::2,::2].ravel()
 o[1161216:1751040]=grid[:768,960:1728].ravel()
 if method=="dark":return o
 a=boxes.astype(float)
 a=a[(a[:,2]<8)&(a[:,5]>1.09)]
 lights=a[np.isin(a[:,6],[9,16])]
 cx=round((lights[:,0].min()+lights[:,3].max())/2)
 cy=round((lights[:,1].min()+lights[:,4].max())/2)
 # Six planes through the lower light group plus one across its supporting geometry.
 h=round(np.median((lights[:,2]+lights[:,5])/2)*10)
 o[1751040]=int(cx+2200)+((cy+64)<<13)+(h<<25)
 tex=o[1751041:1751041+7*192*2048].reshape(7,2048,192)
 x0=cx-12;y0=cy-128
 for k in range(7):
  level=1.48 if k==0 else h*.1+(k-3.5)*.29
  z=np.zeros((2048,192),float)+100
  for b in a[(a[:,2]-.025<=level)&(a[:,5]+.025>=level)&(a[:,0]<x0+24)&(a[:,3]>x0)]:
   kind={9:2,16:3}.get(b[6],1)
   if k>0 and kind==1 and (b[5]-b[2])<.10:continue
   lo=np.maximum(0,np.floor((b[:2]-[x0,y0]-.28)*8).astype(int))
   hi=np.minimum([192,2048],np.ceil((b[3:5]-[x0,y0]+.28)*8).astype(int))
   i,j=lo;I,J=hi
   if j>=J or i>=I:continue
   x=x0+(np.arange(i,I)+.5)/8;y=y0+(np.arange(j,J)[:,None]+.5)/8
   w=np.full((J-j,I-i),int(kind)<<30,dtype='u4')
   for t in range(2):
    for ax,(base,scale) in enumerate([(x,21),(y,21),(level,8)]):
     v=np.clip(np.rint((b[3*t+ax]-base)*scale)+16,0,31).astype('u4')
     w|=v<<(15*t+ax*5)
   dist=np.maximum(0,np.maximum(b[0]-x,x-b[3]))**2+np.maximum(0,np.maximum(b[1]-y,y-b[4]))**2
   if kind!=1:dist-=.017
   old=z[j:J,i:I];put=dist<old
   old[put]=dist[put];tex[k,j:J,i:I][put]=w[put]
 return o
