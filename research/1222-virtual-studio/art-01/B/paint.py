import numpy as np
from scipy.ndimage import gaussian_filter as blur, map_coordinates as sample, uniform_filter as box
from PIL import Image
rng=np.random.default_rng(232)
a=np.asarray(Image.open("base.png"),dtype='f')
H,W=a.shape[:2]
t=np.fromfile("tags.bin","u1").reshape(H,W)
d=np.array(Image.open('depth.ppm'),dtype='f');d=(d[:,:,0]*256+d[:,:,1])*.001
y,x=np.indices(t.shape,dtype='f')
def noise(h,w=None,s=0):
 w=w or h
 return sample(rng.standard_normal((int(H/h)+4,int((W+abs(s)*H)/w)+4),dtype='f'),[y/h,(x+s*y)/w],order=1,mode='wrap')*1.5
def spot(i,j,w,h):return np.exp(-((x-i)/w)**2-((y-j)/h)**2)
def ex(u):return u[...,None]
def clip(v):return np.clip(v,0,1)
def mix(a,b,p):return a+ex(clip(p))*(b-a)
water=t==9; falls=t==16; arch=t==4
grit=noise(1)
tooth=noise(2,3,.55)
dry=noise(9,1.6,-.28)
drag=noise(21,4,-.14)
stain=noise(53,14,-.06)*.68+drag*.45+dry*.22
cloud=noise(85)+noise(33)*.53+noise(12)*.31
rake=noise(2,20)+noise(5,46)*.63
L=a@np.array([.3,.58,.12],dtype='f')
edge=L-box(L,5)
broad=L-box(L,27)
crown=spot(650,345,349,101)
ray=spot(695,204,187,470)
wash=spot(843,126,184,260)
v= (L-112)*1.01+46+30*crown+14*ray-33*((x-695)/830)**2-32*(y/H)**4
v+=cloud*9+stain*8+tooth*3+broad*.21+edge*.27
v+=arch*(17*crown-15+stain*8)
v-=25*(t==8)+12*(t==7)
v+=22*(t==13)
v=np.where(water,33+cloud*4+rake*6+ray*32+33*spot(693,501,50,192)*clip(.4+rake*.55)-27*spot(710,459,372,59)+.24*broad,v)
v=np.where(falls,149+.89*(L-171)+dry*8+drag*7+cloud*6+43*spot(671,215,95,29),v)
def palette(u,colors):
 return np.stack([np.interp(u,[0,42,95,158,224],p) for p in zip(*colors)],-1).astype('f')
out=palette(v,[(15,15,16),(54,44,35),(113,87,57),(191,152,99),(255,232,176)])
cool=palette(v,[(9,17,20),(32,52,52),(81,104,99),(154,174,163),(241,238,211)])
out=mix(out,cool,np.where(water|falls,1,np.where((t==15)|(t==11),.84,.19+.35*clip(stain-.39))))
out+= (a-ex(L))*ex(np.where(water|falls,.04,.34))
out+=ex((t==13).astype('f'))*[38,1,-3]
fog=clip((d-14)/33)*.65+wash*.26+.1*ray+.21*spot(702,462,89,59)
out=mix(out,np.array([163,168,155])+ex(cloud)*6,fog)
out+=ex(ray*12+crown*6)*[1,.94,.69]
# Drag flecks of still-wet paint into neighbouring fields
scale=.65+.5*clip((25-d)/15)+.6*clip(cloud)
u=x+scale*np.where(water,3*rake,1.5*dry+noise(8)*1.8+.51*grit)
z=y+scale*np.where(water,.65*tooth,noise(5,9,.8)*1.33+.65*tooth+.31*grit)
def pick(Y,X):
 return np.stack([sample(ch,[Y,X],order=1,mode='nearest') for ch in out.transpose(2,0,1)],2)
f=pick(z,u)
f=mix(f,pick(z+np.where(water,1,6),u+np.where(water,15,-2)),.46*clip(dry+.27*grit-.12))
f=mix(f,out,.12+.37*crown)
flecks=clip((tooth+.45*grit+.39*dry-1.55)*1.45)
f+=ex((grit*3.7+tooth*2+dry*2+flecks*(8+clip((v-38)/90)*36+clip(edge/24)*53))*clip(.56+v/114)*(1-.86*clip((d-16)/14)))
Image.fromarray(np.clip(f,0,255).astype('uint8')).save('art.png')
