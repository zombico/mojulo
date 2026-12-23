import numpy as np
from PIL import Image,ImageDraw
import scipy.ndimage as nd
np.random.seed(375)
w,h=1440,900
y,x=np.indices((h,w),dtype='f')
a=np.array(Image.open("base.png"),'f')[:,:,:3];t=np.fromfile("tags.bin",'u1').reshape(h,w)
d=np.array(Image.open("depth.ppm"),'f');d=(d[:,:,0]*256+d[:,:,1])/1000
def noise(s,r=None):
 return np.array(Image.fromarray(np.random.randn(int(h/(r or s)),int(w/s)).astype('f')).resize((w,h),Image.Resampling.BICUBIC))
def brush(l,b,sl):
 im=Image.new("F",(w,h));p=ImageDraw.Draw(im)
 for i,j,c in zip(np.random.randint(-l,w,w*h*3//l//b),np.random.randint(-b,h+b,w*h*3//l//b),np.random.randn(w*h*3//l//b)):
  e=int(l*np.random.uniform(.4,1.6));f=int(e*(sl+np.random.randn()*.09))
  p.polygon([(i,j),(i+e,j+f),(i+e-b,j+f+b),(i+2,j+b)],float(c))
 return np.array(im)
def sat(z):return np.clip(z,0,1)
def col(s):return np.array(list(bytes.fromhex(s)),dtype='f')
def blend(a,b,z):return a+(b-a)*z[...,None]
def palette(v,s):
 q=np.array([col(i) for i in s.split()]);v=sat(v)*(len(q)-1.001);k=v.astype(int)
 return blend(q[k],q[k+1],v-k).astype('f')
rock=t==15;bell=(t==14)&(x>842)&(x<900)&(y>235)&(y<368)
steps=(t==5)|(t==3)|(t==6);water=t==16
l=a.mean(2);broad=noise(87,66);mid=noise(27,18);grit=noise(1);scratch=noise(7,1)
drag=brush(38,9,-.21);flake=brush(11,3,-.32);streak=noise(3,45);wash=noise(13,75)
vertical=water|(t==22)|((t==14)&(y>210))
far=sat((d-15)/22)
texture=grit*.44+noise(2)*.5+noise(5,2)*.4+scratch*.31
rim=np.maximum(0,l-np.roll(l,2,0)-6)
shade=np.minimum(0,l-nd.gaussian_filter(l,5))
def blob(i,j,u,v):return np.exp(-((x-i)/u)**2-((y-j)/v)**2)
focus=blob(870,330,210,250)+blob(793,622,197,180)
for n in range(3):
 def pick(*s):return s[n]
 s=x*.55+y+mid*4+drag*2+flake
 shafts=sat((s-922)/9)*sat((1045-s)/8)+sat((s-1143)/8)*sat((1223-s)/8)+sat((s-669)/8)*sat((800-s)/9)
 marks=np.where(vertical,streak*.67+wash*.44,drag*.56+flake*.49)
 body=mid*.042+broad*.077+marks*.054+texture*.027
 if n==2:body+=streak*.045+wash*.049
 v=(l-45)/120+body+pick(-.15+.09*shafts,.01,-.19)+far*.19
 def paint(m,v,s1,s2,s3):
  v=v[m];v=.57*v+.43*np.round(v*12)/12
  out[m]=palette(v,pick(s1,s2,s3))
 out=a.copy()
 paint(rock,v,'0e1d24 193134 345558 699092 a6cac8 fcedc7','243439 415957 728983 a8b4a7 d6d7c7 fff1da','101111 252523 3a4242 687574 919793 d5d1bd')
 v=(l-58)/152+body*.78+pick(.29*shafts-.135,.015,-.19-.27*sat((y-650)/230))
 paint(steps,v,'191821 382626 704330 b8763d e7a953 ffd581 fff6be','232934 534039 936044 ca8753 e6ac69 ffd998 fff8d9','090c10 1b1817 393229 575143 80765d b5a888 e3d4ad')
 paint((t==17)|(t==20),v-.08,'112126 24413e 5a5a47 94845a d3b475','183d3e 416457 917851 c38c5e f3cd91','100f10 252523 414a44 605744 938b76')
 v=(l-65)/135+body+bell*pick(.22,.23,.36)+pick(shafts*.16-.07,.04,-.17)
 paint(t==14,v,'1a1620 392329 78402b ba692e edab47 ffe69a','342126 632c24 9d442b d57643 ffab61 ffe0a3','141212 2d2422 4e4030 756849 a99565 e4ce8d')
 paint(t==22,(l-60)/165+body+pick(.08*shafts,0,-.15),'122025 254442 61633d b29143 ffe296','143332 356759 888047 cda85b fff0b7','0a1011 182826 34473f 615d45 ada076')
 paint(t==13,(l-64)/122+body+flake*.083,'261d24 682f20 b44424 ea7a34','5d2521 af3421 ec5f2b ffad52','171616 362421 563127 875237')
 paint(water,(l-126)/108+streak*.088+noise(1,21)*.066+wash*.07,'285261 669d9e a3d8d8 e7ffff','628c84 b3c6b2 e9e4cb fffcec','314042 65777c 9ba7a8 e3e5df')
 if n==2:out=blend(out,col('397267'),sat((wash+streak*.65+mid*.45-.56)*.41)*((t==14)|steps|(t==22)))
 haze=far*pick(.44,.78,.76)+blob(204,432,270,246)*pick(.18,.37,.19)*(d>16)
 out=blend(out,col(pick('b0dde6','fff0d7','b4b7b2')),sat(haze))
 edge=sat((rim-12)/54)*sat(texture+marks+.65)*(steps|(t==14)|(t==22))
 out=blend(out,col(pick('fff3aa','fff2bd','e7cc86')),edge*pick(.85,.76,.4))
 out+=shade[...,None]*.46
 out+=((marks*4+texture*7+np.maximum(0,texture+marks*.54-1)*24)*(1-.5*far))[...,None]
 out+=((focus*.8+broad*.18)[...,None]*col(pick('161005','1a0c04','050707')))
 u=noise(3)*.85+noise(1)*.38+noise(10)*.74
 v=noise(3)*.7+noise(1)*.35+noise(10)*.56
 out=np.stack([nd.map_coordinates(out[:,:,i],[y+v,x+u],order=1,mode='nearest') for i in range(3)],2)
 soft=sat((1-focus)*.62+.35*far)*rock;out=blend(out,nd.gaussian_filter(out,(1.65,1.65,0)),soft)
 out+=grit[...,None]*3
 im=Image.fromarray(np.clip(out,0,255).astype('uint8'));im.save(f'art{n+1}.png');im.resize((650,406)).save(f's{n}.png')
