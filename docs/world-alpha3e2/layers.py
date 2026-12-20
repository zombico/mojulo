import json
import numpy as np
from scipy.ndimage import gaussian_filter as blur, maximum_filter, minimum_filter
from PIL import Image

tags=json.load(open('tags.json'))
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

    smooth=blur(base,(3,3,0))
    np.savez(view+'.layers.npz',base=base,tag=tag,contour=contour,pigment=pigment.astype('f'),smooth=smooth)
for v in ['cut','market','span']:
    run(v)
