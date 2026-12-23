from PIL import Image
import numpy as np
from scipy.ndimage import uniform_filter,gaussian_filter,map_coordinates
h,w=900,1440
t=np.fromfile('tags.bin','u1').reshape(h,w)
d=np.array(Image.open('depth.ppm')).astype('f');d=(256*d[:,:,0]+d[:,:,1])/1000
im=np.array(Image.open('base.png'))[:,:,:3].astype('f')
v=im.mean(2)
y,x=np.indices((h,w),dtype='f')
rng=np.random.default_rng(7)
def noise(rx,ry=None):
 ry=ry or rx
 return np.array(Image.fromarray(rng.standard_normal((int(h/ry),int(w/rx)),dtype='f')).resize((w,h),Image.Resampling.BICUBIC))
def sat(x):return np.clip(x,0,1)
def rgb(s):return np.array(list(bytes.fromhex(s)),dtype='f')
def mix(a,b,f):return a+(b-a)*sat(f)[...,None]
def spot(X,Y,W,H):return np.exp(-((x-X)/W)**2-((y-Y)/H)**2)
cloud=noise(93,68)
dry=noise(6,30)
fleck=noise(2,4)
soft=noise(19,24)
grain=noise(1)
p=cloud*4+dry*2.4+fleck*1.7+soft*3
a=np.zeros_like(im)
def paint(mask,q,keys,cols):
 cs=np.array([rgb(c) for c in cols.split()])
 for j in range(3):a[:,:,j][mask]=np.interp(q[mask],keys,cs[:,j])
paint(t==15,v+p*.62,[45,68,80,100,120,155],'132335 1b3745 204752 396768 658977 95ab83')
fog=sat((d-12)/20)
a=mix(a,rgb('addcc4'),fog*.83)
a=mix(a,rgb('fff0bf'),fog**1.6*.72+spot(346,48,370,340)*fog*.59)
a=mix(a,rgb('95e1d5'),spot(236,684,415,260)*.67*sat((d-10)/9))
a=mix(a,rgb('fff1c5'),spot(666,89,305,280)*sat((d-12)/5)*.34)
a[t==0]=rgb('fffbcf')
paint(t==16,v+p+noise(2,66)*6,[130,167,192,222],'55afb1 94ded3 d6f7db fffbd9')
paint(t==13,v+p*1.5+cloud*5,[50,97,119,135,146,160],'5f2240 9e2830 d13422 f45521 ff9226 ffe077')
paint(t==22,v+p,[48,70,103,128,151,189,211],'12283a 19504c 4f8247 96a63c d4c848 ffe377 fff5b0')
paint(t==17,v+p,[65,96,138,163],'203946 376155 7e9b59 cdbd67')
paint(t==20,v+p,[78,121,149,177],'234553 577372 9f9b77 f6cd83')
paint((t==5)|(t==6)|(t==3),v+p,[74,92,115,140,164,191],'292d44 4a4550 876459 cd8756 ffc375 fff0ae')
paint(t==14,v+p*.7,[62,84,107,122,150,168],'3b2840 832f2b d94a22 f77c28 ffc451 fff59e')
# reflected skylight
a=mix(a,rgb('7bc4b9'),((t==6)|(t==5))*sat((152-v)/46)*(.36*spot(941,547,196,153)+.56*spot(664,806,221,202)))
# occlusion and light
occ=0
for r in [4,11,29,68]:
 for i,j in [(-1,0),(1,0),(0,1),(0,-1),(-1,-1),(1,1),(-1,1),(1,-1)]:
  delta=d-np.roll(d,(i*r,j*r),(0,1))
  delta[(x-j*r<0)|(x-j*r>=w)|(y-i*r<0)|(y-i*r>=h)]=0
  occ+=sat(delta*650/r/d-.18)*sat(1-delta*50/r/d)/8
a=mix(a,rgb('211935'),occ*.34)
# sunlight in broken ribbons
s=x-y*.64+soft*7+dry*2
light=sat((s-584 )/66)*sat((790-s)/54)+sat((s-514)/5)*sat((544-s)/6)
a=mix(a,rgb('ffd87a'),light*.18*spot(772,132,445,328)*sat((d-8)/7))
a=mix(a,rgb('ffed91'),spot(596,471,168,77)*.23+spot(140,812,278,130)*.35)
# plate edges
b=a.mean(axis=2)
e=b-uniform_filter(b,5)
a=mix(a,rgb('1a1b33'),sat((-e-2)/60)*.63)
a=mix(a,rgb('fff4bd'),sat((e-4)/55)*.56)
rim=sat((np.roll(d,(1,1),(0,1))-d-.24)*2)
rim[0]=0; rim[:,0]=0
a=mix(a,rgb('ffe58f'),rim*.7*sat(1.4-x/1200))
a+=((uniform_filter(b,39)-125).clip(0)*.115)[...,None]*np.array([1,.82,.52],dtype='f')
for k in range(3):
 a[:,:,k]=map_coordinates(a[:,:,k],[y+noise(3)*.16+fleck*.36,x+dry*.33+fleck*.24+(k-1)*.43],order=1,mode='nearest')
a+=((grain*4.6+noise(2)*2+noise(11,2)*1.3+noise(2,71)*1.1))[...,None]
Image.fromarray(a.clip(0,255).astype('uint8')).save('art.png')
