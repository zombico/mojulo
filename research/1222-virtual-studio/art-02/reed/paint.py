import numpy as np
from PIL import Image
from scipy import ndimage as nd
rng=np.random.default_rng(73)
H,W=900,1440
y,x=np.indices((H,W),dtype='f')
t=np.fromfile('tags.bin','u1').reshape(H,W)
b=np.array(Image.open('base.png'))[:,:,:3].astype('f')
d=np.array(Image.open('depth.ppm')).astype('f'); d=(256*d[:,:,0]+d[:,:,1])/1000
def noise(a,b=None):
 return np.array(Image.fromarray(rng.normal(size=(round(H/(b or a)),round(W/a))).astype('f')).resize((W,H),Image.Resampling.BICUBIC))
def sat(a):return np.clip(a,0,1)
def mix(a,b,f):return np.array(a,dtype='f')+(np.array(b,dtype='f')-a)*f[:,:,None]
def blur(a,s):return nd.gaussian_filter(a,s)
g=noise(1);fine=noise(2);med=noise(7);coarse=noise(34);mass=noise(110)
tooth=.24*g+.3*fine+.42*med+.64*coarse+.48*mass
drip=.5*noise(1.6,28)+.6*noise(4,84)+noise(13,140)*.45
l=b.mean(2)
rock=t==15
tower=t==14
stone=(t==5)|(t==6)|(t==3)
# Broad occlusion
ao=0;rim=0
for r,w in [(3,.28),(11,.27),(33,.25),(80,.2)]:
 for j in range(8):
  phi=j*np.pi/4
  yy=np.clip(y.astype(int)+round(r*np.sin(phi)),0,H-1)
  xx=np.clip(x.astype(int)+round(r*np.cos(phi)),0,W-1)
  delta=(d[yy,xx]-d)/(d*r/1000)
  ao+=w*sat(-delta-.5)*sat(3+delta*.18)/8
  if j>=4 and r<12:rim+=sat(delta-1)/6
ao=blur(ao,1.2)
edge=sat((l-np.roll(l,1,0))/18)+rim
v=l+tooth*6+drip*3-ao*100
c=mix([16,30,39],[68,100,96],sat((v-48)/77))
c=mix(c,[150,162,123],sat((v-113)/54))
c=mix(c,mix([39,41,50],[161,129,96],sat((v-66)/80)),stone)
c=mix(c,[245,212,153],stone*sat((v-132)/48))
c=mix(c,mix([53,32,43],[164,69,37],sat((v-72)/45)),tower)
c=mix(c,[255,181,80],tower*sat((v-112)/46))
bell=tower&(x>850)&(x<np.where(y<295,889,np.minimum(906,897+(y-295)*.17)))&(y>237)&(y<363)
c=mix(c,mix([29,19,22],[201,116,30],sat((v-94)/42)),bell)
c=mix(c,mix([23,45,45],[174,173,82],sat((v-65)/87)),t==22)
c=mix(c,mix([121,43,41],[255,121,45],sat((v-109)/50)),t==13)
c=mix(c,mix([47,114,123],[214,242,209],sat((v+drip*13-130)/72)),t==16)
# Lichen and runoff
moss=sat((tooth+.56*drip+ao*2-1.12)*2.8)
c=mix(c,mix([31,57,45],[177,163,72],sat((v-60)/111)),moss*(stone|tower|rock|(t==22))*.49)
c+=((edge*sat(1+tooth+g*.45))*39)[:,:,None]
# light from upper left
u=x-.58*y+tooth*6
glow=np.exp(-((x-781)/393)**2-((y-176)/396)**2)
sun=sat((u-238)/173)*sat((868-u)/139)
sun*=.88+.1*np.sin(u*.041)+.08*coarse+.05*med
light=sat(sun+.21*(t==16)+.22*glow+.58*sat((242-x)/180)*sat((y-335)/230))
c=mix(c*[.44,.56,.69]+[1,9,14],c*[1.2,1.09,.92],light)
mist=sat((d-6)/28)
mist=sat(mist*(.79+.44*glow)+rock*glow*.19)
haze=mix([84,146,150],[255,231,167],sat(.91*glow+.26*sun+.04*mass))
c=mix(c,haze,mist**1.45*(1-.86*bell))
c+=((sun*sat((d-11)/10)*.7+glow*.4)*sat(1.25-y/880))[:,:,None]*[44,34,17]
c+=((tooth*3+drip*2+g*3))[:,:,None]
c*=1-.25*(((x-720)/825)**2+((y-390)/754)**2)[:,:,None]
iy=np.clip(np.rint(y+fine*.42+.42*med+g*.26).astype(int),0,H-1)
ix=np.clip(np.rint(x+noise(2)*.48+noise(6)*.41+g*.22).astype(int),0,W-1)
Image.fromarray(np.clip(c[iy,ix],0,255).astype('uint8')).save('art.png')
