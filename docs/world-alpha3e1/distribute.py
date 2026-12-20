import json
import numpy as np
from scipy.ndimage import gaussian_filter as blur, maximum_filter, minimum_filter
from PIL import Image

tags=json.load(open('tags.json'))
order=['flow','uniform','restrained','rhythm','focus']
def gaussian(a,s):
    return blur(a,(s,s,0)) if a.ndim==3 else blur(a,s)

def allocate(weights,budget):
    # Saturate independent edge and material channels under the same mean cap.
    lo,hi=0,1000
    for _ in range(24):
        mid=(lo+hi)/2
        if np.minimum(weights*mid,1).mean()>budget: hi=mid
        else: lo=mid
    result=np.minimum(weights*lo,1)
    assert abs(result.mean()-budget)<.0001
    return result

def run(view):
    data=np.load(view+'.npz')
    base,tag=data['base'],data['tag']
    x,y,z=data['point'].transpose(2,0,1)
    def isgroup(*names):
        return np.isin(tag,[tags.index(k) for k in names])
    awning=isgroup('south','middle','north')
    tree=isgroup('maple')
    bell=isgroup('belfry')
    bridge=isgroup('bridge')
    falls=isgroup('cascade')
    water=isgroup('river')&(y< -4.91)
    stone=isgroup('lip','apron','karst','bank','buttress')
    rng=np.random.default_rng(192)
    grain=rng.normal(size=x.shape).astype('f')
    # Broken contour, material seams, woven canvas borders and ripples.
    lum=base@np.array([.28,.58,.14],'f')
    edge=np.minimum(1,(maximum_filter(lum,4)-minimum_filter(lum,4))/60)
    edge*=np.clip(1+blur(grain,(1,4))*2,0,1)
    contour=(lum-blur(lum,2))*.57-30*edge
    def line(a,w):
        return np.clip(1-abs(a-np.rint(a))/w,0,1)
    vertical=y+.06*np.sin(2*x+z)
    surface=x+z*.69
    mortar=line(vertical*2.1,.045)+line(surface*.92+np.floor(vertical*2.1)*.5,.025)
    texture=5*grain+31*blur(grain,(.9,3))+8*np.sin(8*surface+3*y)
    texture+=np.where(stone,9*np.sin(16*vertical+surface)-22*mortar,0)
    texture+=np.where(bridge|bell|isgroup('terrace','ascent'),-42*mortar,0)
    texture+=np.where(water,78*line(z*2.9+.32*np.sin(x*3+z),.085),0)
    texture+=np.where(falls,50*line(x*4+.3*np.sin(y),.14),0)
    texture+=np.where(tree,9*np.sin(x*31+z*10),0)
    pigment=np.repeat(texture[...,None],3,axis=-1)
    center=np.where(isgroup('south'),6.15,np.where(isgroup('middle'),3.25,.35))
    cloth=z-center
    band=(np.cos(13*cloth)>.25)
    trim=line(cloth*2.07+.5,.065)+line((x+9.28)*1.75,.05)
    pigment[awning]=(np.where(band[awning,None],[-80,-97,-51],[28,25,22])
        +trim[awning,None]*[44,78,91])
    pigment[tree]+=np.array([27,7,-6])
    pigment[bell]+=np.array([38,19,-10])
    # Camera-specific directions are authored. Geometry stays fixed.
    if view=='market':
        focus=isgroup('middle')
        path=focus*1.2+awning*.45+falls*.5+bridge*.36+isgroup('arcade')*.24
        beat=(z+.1)/2.9
    elif view=='span':
        focus=tree
        path=tree*1.1+bell*.9+bridge*.6+isgroup('ascent')*.3
        beat=x/1.65
    else:
        focus=tree
        path=awning*1.3+bridge*.95+falls*.58+tree+bell*.7+water*.22
        beat=(x+.4*z)/3.4
    def soft(mask,s):
        return blur(mask.astype('f'),s)
    focal=soft(focus,25)
    rhythm=(np.sin(beat*np.pi)>0).astype('f')
    flow=soft(path,6)
    weights={'uniform':np.ones_like(x),'rhythm':.04+soft(rhythm,2),
      'focus':.009+focal**2+.10*soft(focus,110),
      'flow':.025+flow+.12*soft(path,65),
      'restrained':.001+flow**2}
    low=gaussian(base,2.6)
    for letter,mode in zip('ABCDE',order):
        cap=.145 if mode=='restrained' else .425
        w=weights[mode]
        detail=allocate(w,cap)
        ink=allocate(soft(w,3),cap)
        # Restore high frequencies selectively and apply the two mark layers.
        paint=low+(base-low)*(.28+1.32*ink[...,None])
        paint+=contour[...,None]*ink[...,None]+pigment*detail[...,None]
        paint+=grain[...,None]*1.65
        print(view,letter,round(float(detail.mean()),4),round(float(ink.mean()),4))
        im=Image.fromarray(np.clip(paint,0,255).astype('uint8'))
        im.save(view+letter+'.webp',quality=91,method=4)
for view in ['cut','market','span']:
    run(view)
