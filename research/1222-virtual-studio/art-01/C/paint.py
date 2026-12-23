import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
rng=np.random.default_rng(155)
W,H=1440,900
t=np.fromfile('tags.bin','uint8').reshape(H,W)
y,x=np.indices(t.shape,dtype='f')
D=np.array(Image.open('depth.ppm'),'f')
d=(256*D[:,:,0]+D[:,:,1])/1000
src=np.array(Image.open('base.png'),'f')[:,:,:3]
v=src.mean(2)
def sat(a):return np.clip(a,0,1)
def ext(a):return a[...,None]
def noise(a,b,tilt=0):
 n=np.array(Image.fromarray(rng.standard_normal((int(H/b),int(W/a))).astype('f')).resize((W,H),Image.Resampling.BICUBIC))
 if tilt:n=n[((y+x*tilt).astype(int)%H),x.astype(int)]
 return n
def glow(a,b,w,h):return np.exp(-((x-a)/w)**2-((y-b)/h)**2)
def mix(a,b,m):return a+ext(sat(m))*(b-a)
def tags(*a):return np.isin(t,a)
grain=noise(1,1)
fleck=noise(4,2,.36)
dry=noise(14,3,.47)
slab=noise(46,15,.48)
pool=noise(125,90)
tooth=grain*.6+fleck*.65+dry*.6+slab*.48
path=tags(4,7,8,1)
stone=tags(17,19,20,3)
water=t==9
fall=t==16
# Scumbled slate and umber
chroma=src-ext(v)
c=ext(v)*[.49,.56,.64]+[-29,-19,-9]+chroma*1.12
c+=ext((v-125)*.35+pool*6+slab*4)
light=ext(v)*[1.22,1.06,.83]+[16,-5,-19]+chroma*1.05
# light spilling through gaps
q=x+y*.89+pool*16+slab*8+tooth*1.9
beam=sat((q-753)/65)*sat((1365-q)/70)+.81*sat((q-1595)/21)*sat((1870-q)/47)+.68*sat((q-425)/32)*sat((554-q)/45)
sun=beam*(.17+.75*sat((v-97+tooth*4)/65))
sun*=np.where(stone,sat((v-106)/69)*.82+.12,1)
sun+=tags(10,11,12)*.2+tags(13,18)*.42
sun=np.where(t==4, (.28+.72*beam)*(.24+.76*sat((v-120)/32)),sun)
sun=np.where(t==8,(.18+.88*sat((y-x*.39-245+tooth*2)/22)*sat((548-y+x*.39)/55))*sat((v-99)/58),sun)
sun=np.where(t==7,(.25+.72*beam)*sat((v-115)/47),sun)
sun*=np.where(t==15,.31,1)
c=mix(c,light,sun)
c+=ext(tags(4,7,8)*sat((v-143)/28))*[25,13,4]
c+=ext(tags(13))*[45,-4,-8]
c+=ext(tags(15))*[-7,11,13]
# fog
fog=sat((d-15)/39)**.87
c=mix(c,np.array([201,227,212]),fog*.96)
c+=ext(glow(779,265,240,225)*sat((d-17)/10))*[44,40,25]
# jade current and pale reflected spray
rip=noise(35,3)+noise(11,1)*.54+noise(94,14)*.6
ref=np.exp(-((x-714+rip*45+pool*49)/124)**2)
openwater=sat(1-((x-645)/403)**2)
r=np.array([9,46,56])+ext(openwater*(.59+.34*beam)+pool*.09+rip*.064)*[4,93,85]
r+=ext(ref*(.43+rip*.19)*sat((870-y)/300))*[148,124,94]
r+=ext(sat((rip-1.67)*1.35)*(.12+ref*.59+.34*beam))*[210,177,91]
r=mix(r,np.array([195,226,211]),fog*.88)
c=mix(c,r,water)
silk=noise(3,32)+noise(1,10)*.7
c=mix(c,ext((v-165)*1.4+silk*8)+[130,184,177],fall)
c+=ext(glow(710,454,139,69)*sat((d-19)/5))*[55,51,44]
# directional scraped edges
l=c.mean(2)
def rim(a,k):
 return a-np.roll(a,(k,-k),(0,1))
edge=rim(l,2)*.58+rim(blur(l,2),5)*.46
c+=ext(np.clip(edge,-39,73)*sat(.53+tooth*.38)*(1-fog))*[1.32,1,.61]
c+=ext(sat((rim(v,1)-15)/34)*sat(.46+tooth*.44)*tags(4,7,8,10,3,13))*[99,68,24]
# broad broken flats and dry pigment
stroke=np.where(water,rip,np.where(fall,silk,dry+slab*.53))
c+=ext((noise(6,23)*4-stroke*4)*tags(15,19,10))
c+=ext((stroke*5+tooth*3.5+grain*3)*(1-fog*.7))
c+=ext(sat((tooth-1.74)*1.1)*(sun+.18))*[54,43,22]
c*=ext(1-.38*sat(((x-729)/830)**2+((y-404)/645)**2-.42))
c+=ext(blur(sat((l-186)/52),14))*[32,21,9]
# broken contours
iy=np.clip(np.rint(y+fleck*.47+dry*.58+grain*.25).astype(int),0,H-1)
ix=np.clip(np.rint(x+noise(3,8)*.96+grain*.44).astype(int),0,W-1)
c=c*.22+c[iy,ix]*.78
im=Image.fromarray(np.clip(c,0,255).astype('uint8'))
im.save('art.png')
im.resize((810,506)).save('view.png')
