import json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur

def read(name):
    return json.load(open(name+'.json'))

def unit(a):
    return a / np.maximum(1e-8,np.linalg.norm(a,axis=-1,keepdims=True))

def save(name,a):
    Image.fromarray(np.clip(a,0,255).astype('uint8')).save(name,quality=95,subsampling=0)

def rgb(h):
    return np.array(list(bytes.fromhex(h)),np.float32)

def sat(x):
    return np.clip(x,0,1)

tri=np.fromfile('geometry.bin','f').reshape(-1,3,3)
norm=unit(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]))
info=np.fromfile('faces.bin','f').reshape(-1,2)
tags=read('tags')
sun=read('sun')
shadow=np.fromfile('sun.depth','f').reshape(sun['h'],sun['w'])
palette=dict(zip(tags,'''ceae87 b99b72 eac794 e6c69b e8bf90 e6c398 b49872 947054 439c9d
95492f 345469 b77538 de5124 f1c681 819795 c5f9ed 859382 597571 62826f 77948a e59231 f6ab3b d96d22'''.split()))
def render(name):
    cam=read(name)
    h,w=cam['h'],cam['w']
    face=np.fromfile(name+'.face','i').reshape(h,w)
    depth=np.fromfile(name+'.depth','f').reshape(h,w)
    j,i=np.indices((h,w),dtype='f')
    point=np.array(cam['eye'],'f')+depth[...,None]*(np.array(cam['d'],'f')+
        ((i-w/2)/cam['f'])[...,None]*np.array(cam['u'],'f')+((j-h/2)/cam['f'])[...,None]*np.array(cam['v'],'f'))
    # Intersect the large river plane directly where it spans the near plane.
    ray=(point-np.array(cam["eye"],"f"))/depth[...,None]
    t=(-4.93-cam["eye"][1])/np.where(ray[...,1]<0,ray[...,1],-1e-6)
    hit=np.array(cam["eye"],"f")+ray*t[...,None]
    water=(t<depth)&(abs(hit[...,0])<26)&(abs(hit[...,2]+2)<57)
    depth[water]=t[water]
    point[water]=hit[water]
    face[water]=np.flatnonzero(info[:,0]==tags.index("river"))[0]
    x,y,z=point.transpose(2,0,1)
    n=norm[face]
    n[water]=[0,1,0]
    n[(n@np.array(cam['d'],'f'))>0]*=-1
    tag=info[face,0].astype(int)
    matches=lambda s: tag==tags.index(s)
    col=np.array([rgb(palette[k]) for k in tags])[tag]
    col[matches('bank')&(abs(y)<.05)]=rgb('daba92')
    col[matches('maple')&(y<3.12)]=rgb('773d2b')
    col[matches('belfry')&(y>10.44)]=rgb('376075')
    col[matches('river')&(y>-4.91)]=rgb('567873')
    col[matches('arcade')&(y>2.28)&(y<2.72)&(x>-10)]=rgb('ffbd43')
    col[matches('buttress')&(x>-11)&(y>4)]=rgb('89a346')
    col*=info[face,1,None]
    q=point-np.array(sun['eye'],'f')
    proj=lambda k:q@np.array(sun[k],'f')
    u,v=[np.int32(np.round(proj(k)*sun['f']+sun['w']/2)) for k in ['u','v']]
    d=proj('d')
    light=np.maximum(0,n@-np.array(sun['d'],'f'))
    vis=0
    for a in [-1,0,1]:
        for b in [-1,0,1]:
            vis=vis+(d<shadow[(v+b)%sun['h'],(u+a)%sun['w']]+.042+.065*(1-light))/9
    vis=blur(vis.astype('f'),1.2)
    ao=0
    for length in (4,12,30,65):
        for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:
            delta=(depth-np.roll(depth,(length*dx,length*dy),(0,1)))/depth*cam['f']/length
            ao=ao+sat(delta-.25)*sat(2-delta/5)/16
    hemi=(.5+.5*n[...,1])
    lit=(.36+.37*hemi-.53*blur(ao,2))[...,None]*np.array([.81,.94,1.12],'f')+((.2+.8*light)*vis)[...,None]*np.array([.57,.45,.29],'f')
    base=col*lit+rgb('101627')
    base[water]=rgb("236a78")+(vis[water]*.65+.25*np.sin(z[water]*12+np.sin(x[water]*3))*np.cos(x[water]*4))[:,None]*rgb("3e6451")
    fog=(1-np.exp(-np.maximum(depth-7,0)**1.55*.0038))[...,None]
    base=base*(1-fog)+fog*rgb('ffecd0')
    base[face<0]=rgb('ffefd2')
    save(name+'.jpg',base)
    np.savez(name,base=base.astype('f'),tag=tag.astype('i'),point=point)
for name in ['cut','market','span']:
    render(name)
