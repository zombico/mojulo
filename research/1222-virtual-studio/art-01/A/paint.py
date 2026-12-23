import numpy as np
from PIL import Image,ImageFilter,ImageDraw
R=np.random.default_rng(723)
H,W=900,1440
y,x=np.indices((H,W),dtype='f')
t=np.fromfile('tags.bin','uint8').reshape(H,W)
a=np.asarray(Image.open('base.png'),dtype='f')[:,:,:3]
d=np.asarray(Image.open('depth.ppm'),dtype='f');d=d[:,:,0]*256+d[:,:,1]
def n(w,h=None):
 return np.asarray(Image.fromarray(R.normal(size=(round(H/(h or w)),round(W/w))).astype('f')).resize((W,H),Image.Resampling.BICUBIC))
def c(z):return np.clip(z,0,1)
def v(z):return z[...,None]
def g(X,Y,w,h):return np.exp(-((x-X)/w)**2-((y-Y)/h)**2)
def im(z):return Image.fromarray(z.clip(0,255).astype('uint8'))
def blur(z,r):return np.asarray(im(z).filter(ImageFilter.GaussianBlur(r)),dtype='f')
def mix(b,q):
 global p
 p+=v(c(q))*(b-p)
l=a@np.array([.27,.61,.12],'f')
p=np.empty_like(a)
for i,stops in enumerate([[24,24,38,120,59,31,255,205,115],[16,27,37,80,48,39,255,212,133],[16,30,39,76,80,59,239,208,138],[22,30,38,100,37,20,255,147,66],[18,30,46,62,88,91,245,220,168]]):
 m=np.isin(t,[[1,4,7,8,19,20],[10,11,12],[17,3,6],[13,18],[9,15,16]][i])
 for j in range(3):p[:,:,j][m]=np.interp(l[m],[50,120,207],stops[j::3])
p+=(a-v(l))*.61
mist=c((d-15000)/22000)
mix([255,222,176],mist*.47+g(858,87,240,350)*.28)
mix([247,243,211],(t==16)*.62)
pool=g(476,375,420,130)+g(995,402,165,100)*.56+g(1370,165,135,149)
mottle=n(72)+.52*n(29)+.24*n(14)
light=c(.22+pool+.20*mottle+.26*g(645,690,300,220))
p*=v(.62+.45*light)
p+=v(pool)*[44,25,6]
river=t==9
r=n(24,2)+.6*n(9,1)+.75*n(68,5)
u=x+r*21+n(53,15)*25
water=np.zeros_like(p)+[22,52,55]
water+=v(g(651,696,344,272))*[18,76,73]
water+=v(c((y-720)/210))*[66,34,10]
water+=v(r)*[5,7,6]
water+=v(np.exp(-((u-716)/54)**2)*c((760-y)/272))*[125,112,86]
water+=v(np.exp(-((u-591)/123)**2)*c((y-497)/156)*c(r-.5))*[128,93,45]
water+=v(c((364-y)/75))*[132,126,104]
mix(water,river)
mix([201,176,137],river*c((385-y)/89)*.87)
mix([25,23,38],(t==4)*c((y-392)/57)*.45)
p+=v(g(706,453,162,33)*(t==4))*[1,29,27]
# contact and catching edges
for rad,w in [(3,.35),(14,.22),(48,.13)]:
 diff=l-blur(l,rad)
 p+=v(diff*w)
 occ=c((d-blur(d/256,rad)*256-300)/2200)
 p*=v(1-.16*occ*(d<30000))
p+=v((l-np.roll(l,2,0)).clip(0,90)*light)*[.78,.59,.26]
p+=v(g(496,363,410,121))*[14,8,6]
p+=v(n(59)*6+n(17)*5+n(7)*3+mottle*4)*[1,.81,.65]
p+=v(n(2,32)*(t==16)*12+n(18,2)*river*5)
p*=v(1-.22*((x-720)/745)**2-.14*((y-430)/470)**2)
# successive broken paint strokes
pic=im(p)
for size,count,alpha in [(14,26500,98),(6,96000,125),(3,155000,122)]:
 brush=ImageDraw.Draw(pic,'RGBA')
 X=R.integers(0,W,count);Y=R.integers(0,H,count)
 T=t[Y,X]
 angle=np.choose(np.select([T==9,T==16,np.isin(T,[10,15,19]),T==4],[1,2,3,4],0),[-.5,0,1.48,1.13,.06])+R.normal(0,.19,count)
 length=R.uniform(.35,1.22,count)*size
 dx=(length*np.cos(angle)).astype(int);dy=(length*np.sin(angle)).astype(int)
 colors=np.column_stack((p[Y,X]+R.normal(0,9,(count,1))+R.normal(0,3,(count,3)),R.uniform(.43,1,count)*alpha)).clip(0,255).astype('uint8').tolist()
 for i,j,k,h,col in zip(X.tolist(),Y.tolist(),dx.tolist(),dy.tolist(),colors):
  brush.line((i-k,j-h,i+k,j+h),tuple(col),max(1,size//2))
p=np.array(pic,dtype='f')
p+=v(n(1)*3.1+n(2,1)*3+n(5,2)*2)
p+=blur((p-155).clip(0,255),20)*.39
im(p).save('art.png')
im(p).resize((900,562)).save('thumb.png')
