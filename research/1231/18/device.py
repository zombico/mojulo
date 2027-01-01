"""Independently read both end faces of the binary STL. No CAD or recipe input."""
import sys,json,os
from collections import Counter,defaultdict
from pathlib import Path
import numpy as np
root=Path(sys.argv[1])
s=next(root.glob('device/**/model.stl')).read_bytes()
count=int.from_bytes(s[80:84],'little')
assert len(s)==84+50*count
v=np.ndarray((count,3,3),'<f4',s,96,(50,12,4)).astype(float)
z=np.unique(v[:,:,2])
assert len(z)==2 and z[1]-z[0]==6
def contours(level):
    cap=v[(v[:,:,2]==level).all(1),:,:2]
    edges=Counter(tuple(sorted((tuple(t[i]),tuple(t[i-1])))) for t in cap for i in range(3))
    links=defaultdict(list)
    for (a,b),k in edges.items():
        if k==1:
            links[a].append(b)
            links[b].append(a)
        else:assert k==2
    out=[]
    while links:
        start=point=min(links)
        loop=[]
        while True:
            a,b=links.pop(point)
            nxt=a if not loop or a!=loop[-1] else b
            loop.append(point)
            point=nxt
            if point==start:break
        out.append(np.array(loop))
    return sorted(out,key=lambda x:x[:,0].mean())
a,b=map(contours,z)
assert len(a)==len(b)==4
for u,w in zip(a,b):assert set(map(tuple,u))==set(map(tuple,w))
result=[]
outer=[]
for i in range(2):
    bore,rim=sorted(a[2*i:2*i+2],key=lambda x:len(x))
    centre=bore.mean(0)
    br=np.linalg.norm(bore-centre,axis=1)
    assert np.ptp(br)<.001
    radius=np.linalg.norm(rim-centre,axis=1)
    above=radius>(min(radius)+max(radius))/2
    teeth=int(np.count_nonzero(above & ~np.roll(above,1)))
    # The nominal diameter is across flats of the faceted hole.
    across=np.linalg.norm((bore+np.roll(bore,1,axis=0))/2-centre,axis=1)
    result.append(dict(acrossFlats=round(2*min(across),4),centre=centre.round(4).tolist(),acrossCorners=round(2*br.mean(),4),teeth=teeth,
         tipDiameter=round(2*max(radius),4),moduleFromTips=round(2*max(radius)/(teeth+2),5)))
    outer.append(rim)
print(result,flush=True)
# Sweep the actual external contours in half-degree increments. Look for edge
# crossings, restricting the pairs to the overlapping x interval for speed.
def spin(v,x,angle):
    c,s=np.cos(angle),np.sin(angle)
    return (v-[x,0])@np.array([[c,s],[-s,c]])+[x,0]
def orient(u,v,w):
    d=v-u
    r=w-u
    return d[...,0]*r[...,1]-d[...,1]*r[...,0]
def crosses(x,y):
    u=np.roll(x,1,axis=0)
    w=np.roll(y,1,axis=0)
    left=np.maximum(x[:,0],u[:,0])>=min(y[:,0])
    right=np.minimum(y[:,0],w[:,0])<=max(x[:,0])
    x,u,y,w=x[left,None],u[left,None],y[right],w[right]
    return bool(np.any((orient(x,u,y)*orient(x,u,w)<0)&(orient(y,w,x)*orient(y,w,u)<0)))
spacing=result[1]['centre'][0]-result[0]['centre'][0]
hits=[k for k in range(1441) if crosses(spin(outer[0],0,k*np.pi/360),spin(outer[1],spacing,-k*np.pi/720))]
# A mis-phased control should collide.
control=crosses(outer[0],spin(outer[1],spacing,np.pi/36))
print('crossings',len(hits),'control',control,flush=True)
assert control and not hits
(root/'device.json').write_text(json.dumps(dict(gears=result,spacing=spacing,samples=1441,intersections=len(hits),control=control),indent=2))
(root/'loops.json').write_text(json.dumps([v.round(5).tolist() for v in a]))
