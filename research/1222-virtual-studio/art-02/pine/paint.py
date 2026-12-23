from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter as blur,zoom
B=np.asarray(Image.open('base.png')).astype('f');r=B[:,:,0]
D=np.asarray(Image.open('depth.ppm')).astype('f');d=(256*D[:,:,0]+D[:,:,1])/1000
t=np.fromfile('tags.bin','u1').reshape(d.shape)
y,x=np.indices(t.shape,dtype='f')
def c(a):return np.clip(a,0,1)
def v(a):return a[:,:,None]
def g(a):return np.exp(-a*a)
def mix(A,B,u):return A+(B-A)*v(c(u))
def color(a):return np.array(list(bytes.fromhex(a)),'f')
C=np.zeros_like(B[:,:,:3])
def ramp(i,a,stops):
 m=np.isin(t,i);p,s=zip(*stops);q=np.array(list(map(color,s)))
 C[m]=np.stack([np.interp(a[m],p,b) for b in q.T],1)
rng=np.random.default_rng(97)
def noise(h,w):return zoom(rng.standard_normal((h,w)).astype('f'),(900/h,1440/w),order=1)
n=noise(29,19)*2+noise(108,88)*1.7+noise(450,330)*1.3
ramp(0,r,[(0,'fffdd7')])
ramp(15,r+n,[(47,'121934'),(62,'1d3552'),(78,'234763'),(100,'326d80'),(120,'4e95a1'),(141,'99cabe')])
ramp([3,5,6],r+n,[(100,'3a3255'),(115,'5e4868'),(128,'926273'),(144,'d48670'),(180,'ffb965'),(202,'ffdf8b'),(214,'fff6bd')])
ramp(13,r+n*2+18*np.sin(x/47-y/70),[(55,'6e1740'),(159,'cb2442'),(193,'f83e29'),(222,'ff791b'),(247,'ffcb42')])
ramp(14,r+n*0.55,[(90,'391e42'),(124,'852335'),(139,'b83022'),(145,'e34c1d'),(155,'fe841b'),(187,'ffc52f'),(200,'ffeb70')])
ramp(16,r+noise(19,580)*4,[(120,'0f95a2'),(154,'40dbd2'),(190,'acfff0'),(213,'f6fff0')])
ramp([17,20],r+n,[(70,'172c4c'),(120,'325674'),(157,'557790'),(180,'85a6a8'),(205,'d5d6b6')])
ramp(22,r+n,[(59,'102137'),(91,'12534f'),(130,'53a446'),(180,'c3dd37'),(223,'ffef61'),(245,'fffed4')])
bell=(t==14)&(x>846)&(x<906)&(y>241)&(y<367)&(d>14.8)
C=mix(C,color('ffcc33')+v((r-136)*2),bell*.93)
ao=np.zeros_like(d);rim=ao.copy()
for s in (2,6,15,34,65):
 for angle in np.arange(8)*np.pi/4:
  dy,dx=np.rint([s*np.sin(angle),s*np.cos(angle)]).astype(int)
  z=np.roll(d,(-dy,-dx),(0,1))-d
  valid=(x+dx>=0)&(x+dx<1440)&(y+dy>=0)&(y+dy<900)
  scale=(s*d*.0025)
  ao+=valid*c(-z/scale-.25)*c(1+z/(scale*5))*.055
  if dx<=0 and dy<=0:rim+=valid*c(z/scale-1)*(.22 if s<7 else .025)
C*=v(1-c(ao)*.85)
C+=v(rim*.38*c(d/7))*color('ffd580')
C=mix(C,color('95f8ed'),(1-np.exp(-np.maximum(d-12,0)*.048))*.88)
C=mix(C,color('70e5f4'),g((x-55)/261)*g((y-739)/233)*c((d-9)/10)*.65)
u=x-y*.56
shaft=.62*g((u-633)/172)+.29*g((u-549)/47)+.24*g((u-472)/11)+.31*g((u-263)/76)+.25*g((u-294)/17)+.16*g((u-142)/34)
sky=g((x-594)/539)*g(y/460)
haze=(shaft* .58+sky*.22)*c((d-4)/13)*c(1.25-y/1020)
C=mix(C,color('ffefb5'),haze*np.where(t==14,.21,1))
C+=v(shaft*sky*c((d-3)/9))*color('291b09')
C+=v(g((x-864)/187)*g((y-191)/185))*color('241504')
L=c((C[:,:,1]-193)/62)
for s,a in [(6,.13),(28,.12),(72,.10)]:
 glow=zoom(blur(L[::4,::4],s/4),4,order=1)
 C+=v(glow*a)*color('ffd990')
C+=v(noise(900,1440)*1.9)
Image.fromarray(np.clip(C,0,255).astype('uint8')).save('art.png')
