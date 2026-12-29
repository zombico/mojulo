"""Compile the maximum required detail across a declared set of shot distances."""
import json,struct,sys
from math import sin,cos,pi,tan,acos,ceil,radians
import numpy as np
from pathlib import Path
cfg=json.loads(Path('rules.json').read_text())
X,Y,Z=np.eye(3)
U=np.random.default_rng(1281).uniform
def unit(a):return a/max(1e-9,np.linalg.norm(a))
def ppm(p):
 return max(cfg['reference_height']/(2*tan(radians(c[3])/2)*np.linalg.norm(p-c[:3])) for c in cfg['cameras'])
def ring_count(radius_px):
 if radius_px<=cfg['curve_error_px']:return 6
 return min(cfg['ring_max_sides'],max(6,ceil(pi/acos(1-cfg['curve_error_px']/radius_px))))
def sheet(a,col,wrap=False):
 global count
 a=np.asarray(a);m,n=a.shape[:2];P=a.reshape(-1,3)
 w=np.zeros((len(P),7),'f4');w[:,:3]=P;w.view('u1')[:,16:19]=np.clip(col,0,255);w.view('u1')[:,19]=255
 r=np.arange(m*n,dtype='u4').reshape(m,n)+count
 if wrap:r=np.c_[r,r[:,0]]
 k=r[:-1,:-1].ravel();j=r[:-1,1:].ravel()
 faces.extend([np.stack([k,j,j+n],1),np.stack([k,j+n,k+n],1)])
 points.append(w);count+=len(P)
def circle(o,x,y,r,n):
 t=np.arange(n)[:,None]*(2*pi/n)
 return o+r*(np.cos(t)*x+np.sin(t)*y)
def tube(path,r,col,n=6):
 d=unit(path[-1]-path[0]);x=unit(np.cross(d,Z if abs(d[2])<.94 else Y));y=np.cross(d,x)
 sheet([circle(o,x,y,r,n) for o in path],col,True)
def pots():
 # The importer identifies a thrown vessel by its clay body, rim, throat and foot trim.
 runs=np.r_[0,np.where((colors[1:]!=colors[:-1]).any(1))[0]+1,len(v)]
 for a,b,c,d,e in zip(runs,runs[1:],runs[2:],runs[3:],runs[4:]):
  if b-a not in [84,132,144] or c-b!=36 or d-c!=36 or e-d not in (24,36):continue
  if bytes(colors[b]).hex()!='c6924b' or bytes(colors[c]).hex()!='18292b':continue
  P=v[a:b,:3].astype(float);o=(P.max(0)+P.min(0))/2
  if abs(o[1]-27.24)>.02:continue
  radius=np.ptp(P[:,0])*.5;S=ppm(o);n=ring_count(radius*S)
  if n<=12:continue
  base=P[:,2].min();height=P[:,2].max()-base;origin=o.copy();origin[2]=base
  # Preserve the original height, body envelope, neck, foot, position and colour.
  z=np.unique(np.round((P[:,2]-base)/height,3));z=z[np.r_[True,np.diff(z)>.01]]
  if len(z)<3:continue
  z[-1]=1
  rad=np.array([np.max(np.linalg.norm((P-o)[abs((P[:,2]-base)/height-x)<.005,:2],axis=1)) for x in z])
  m=np.gradient(rad,z);m[1:-1][np.diff(rad)[:-1]*np.diff(rad)[1:]<=0]=0
  m[0]=.25*(rad[1]-rad[0])/(z[1]-z[0]);m[-1]=0
  def evalr(t):
   k=max(0,min(len(z)-2,np.searchsorted(z,t)-1));h=z[k+1]-z[k];s=(t-z[k])/h
   return min(radius,(1-s)**2*((1+2*s)*rad[k]+s*h*m[k])+s*s*((3-2*s)*rad[k+1]+(s-1)*h*m[k+1]))
  def ring(t,delta=0):return circle(origin+Z*(t*height),X,Y,evalr(t)+delta,n)
  def split(lo,hi,depth=0):
   mid=(lo+hi)*.5
   if depth<5 and max(abs(evalr(lo+(hi-lo)*s)-((1-s)*evalr(lo)+s*evalr(hi))) for s in (.25,.5,.75))*S>cfg['curve_error_px']:
    return split(lo,mid,depth+1) +split(mid,hi,depth+1)
   return [lo]
  ts=sum([split(lo,hi) for lo,hi in zip(z,z[1:])],[])+[1.]
  remove[(f.min(1)>=a)&(f.max(1)<e)]=True
  sheet([ring(t) for t in ts],colors[a],True)
  R=rad[-1];rim=origin+Z*height
  sheet([circle(rim+Z*h,X,Y,R+dr,n) for h,dr in [(0,0),(.002,.002),(.005,.001),(.006,-.002),(.004,-.004)]],colors[b],True)
  sheet([circle(rim+Z*h,X,Y,r,n) for h,r in [(.004,R-.004),(-.021,R-.005),(-.024,.0001)]],colors[c],True)
  sheet([ring(t,.0008) for t in [.09,.097,.107,.118]],colors[d],True)
  record['vessels']+=1
def garden():
 # Existing planting positions remain the authority for contact and colour.
 for k in np.flatnonzero((colors[f[:,0]]==[255,195,74]).all(1))[::2]:
  root=p[f[k-46,0]].astype(float);tip=p[f[k-10,0]].astype(float)
  size=ppm(tip)*.106
  if size<cfg['plant_min_width_px']:continue
  record['plants']+=1;remove[k-46:k+2]=True
  direction=unit(.6*Z+U(-.64,.64)*X-U(.22,.86)*Y)
  side=unit(np.cross(direction,X));other=np.cross(direction,side)
  bend=U(-.055,.055)*X+U(-.032,.032)*Y
  def stem(t):return root+(tip-root)*t+4*bend*t*(1-t)
  tube([stem(t) for t in np.linspace(0,1,7)],.0029,[62,99,41])
  level=2 if size>=23 else 1
  for j in range(11 if level==2 else 7):
   az=j*2.4+U(-.3,.3);ray=X*cos(az)+Y*sin(az);lateral=np.cross(Z,ray)
   h=U(.125,.355);w=U(.012,.035);length=U(.11,.26);base=stem(U(0,.07) if j>2 else U(.26,.62))
   curl=U(-.08,.1);sag=U(.04,.19)
   rows=[]
   for t in np.linspace(0,1,level*2+3):
    mid=base+Z*(h*t+sag*sin(pi*t)*.61)+ray*length*t**1.4+lateral*curl*t*t
    r=w*(sin(pi*t)**.78+.018);across=unit(lateral+Z*(t-.55)*.9)
    rows.append([mid-r*across,mid+Z*r*.36,mid+r*across])
   sheet(rows,np.array([66,110,38])*U(.53,1.22))
  # Cupped, overlapping petals bend along their length and across their width.
  radius=U(.04,.072);basecol=colors[f[k-10,0]].astype(float)
  for layer in range(level):
   N=9-3*layer;offset=U(0,6)
   for j in range(N):
    ang=2*pi*j/N+offset+U(-.12,.12);ray=side*cos(ang)+other*sin(ang);across=np.cross(direction,ray)
    length=radius*U(.89,1.12)*(1-.28*layer);lift=U(-.35,.28)+.54*layer
    rows=[]
    for t in np.linspace(0,1,3+level):
     row=[]
     for s in np.linspace(-1,1,3 if level==1 else 5):
      w=.42*(.17+.83*sin(t*2.48)**.68)
      row.append(tip+length*(ray*(.09+t*(1-.14*s*s))+across*(s*w+.12*t*t)+direction*(lift*t+.33*sin(2.34*t)+w*.31*s*s+.08*layer)))
     rows.append(row)
    sheet(rows,basecol*U(.79,1.06))
  axis=tip+direction*.01
  sheet([circle(axis+direction*h,side,other,r,10) for h,r in [(-.011,.004),(.001,.013),(.008,.009),(.011,.0003)]],[242,160,41],True)
  if level==2:
   for j in range(14):
    a=j*2.4;off=(side*cos(a)+other*sin(a))*.011*(j/14)**.5
    tube([axis+off,axis+off+direction*U(.01,.015)],.0016,[255,202,77],4)
def canopy():
 # Front edge follows the seams of the original twenty-four stripes.
 for t in range(0,len(f),2):
  a,b,c=p[f[t]]
  if a[0]>28:continue
  remove[t:t+2]=True
  col=colors[f[t,0]]
  roof=[];edge=[];hem=[]
  for s in np.linspace(0,1,10):
   o=a*(1-s)+b*s
   k=o[0];fold=.003*sin(17*k)+.0016*sin(42*k)
   roof.append([o+(c-b)*u+Z*(fold*(1-u)-.029*sin(pi*u)) for u in np.linspace(0,1,6)])
   q=o+Z*fold;end=q-Z*(cfg['hem_drop_mm']*.001+.044*sin(pi*s)**.72)+Y*fold
   edge.append([q,end]);hem.append(end)
  sheet(roof,col);sheet(edge,col)
  tube(hem,cfg['cloth_edge_mm']*.0005,[213,177,125],5)
  record['fabric panels']+=1
def construction():
 lo=p[f].min(1);hi=p[f].max(1)
 remove[:]|=(lo[:,1]>25.43)&(hi[:,1]<25.51)&(lo[:,2]>2.14)&(hi[:,2]<2.31)&(lo[:,0]<28)
 # Thin piping at the top of the original valance, plus sloping ribs.
 for a,b in [(18.75,27.348),(34.58,42.71),(52.18,54.83),(64.12,70.4)]:
  if a>28:continue
  tube([np.array([a,25.48,2.279]),np.array([b,25.48,2.279])],.009,[36,43,39])
  for x in np.linspace(a,b,ceil((b-a)/2.4)+1):
   tube([np.array([x,25.49,2.274]),np.array([x,26.26,2.451])],.009,[41,48,44])
def mouldings():
 # Require six complete, axis-aligned faces before replacing any imported timber.
 for start in range(0,len(f)-11,12):
  q=p[f[start:start+12]]
  a=q.min((0,1));b=q.max((0,1));span=b-a;center=(a+b)*.5
  if span.min()<.012 or span.max()<.18 or a[1]>27.15:continue
  if not np.all(np.minimum(abs(q-a),abs(q-b))<.00005):continue
  if not all(np.sum(np.ptp(q,axis=1)[:,axis]<1e-5)==4 for axis in range(3)):continue
  k=span.argmax();u=(k+1)%3;v=(k+2)%3
  r=min(.005, .16*min(span[u],span[v]))
  if r*ppm(center)<.65:continue
  # A milled strip has a long radiused edge and a flat saw-cut end.
  remove[start:start+12]=True;record['milled strips']+=1
  rows=[]
  for e0 in (a[k],b[k]):
   rim=[]
   for angle in range(4):
    sx,sy=[(1,1),(-1,1),(-1,-1),(1,-1)][angle]
    for phi in (0,pi/4,pi/2):
     d=angle*pi/2+phi;o=center.copy();o[k]=e0
     o[u]+=sx*(span[u]/2-r)+r*cos(d);o[v]+=sy*(span[v]/2-r)+r*sin(d)
     rim.append(o)
   rows.append(rim)
  col=colors[f[start,0]]
  sheet(rows,col,True)
  for rim in rows:
   mid=np.mean(rim,0);sheet([rim,[mid]*len(rim)],col,True)

def compile(level):
 global v,p,colors,f,remove,points,faces,count,record,U
 U=np.random.default_rng(1281).uniform
 record={'milled strips':0,'vessels':0,'plants':0,'fabric panels':0}
 out='shape' if level==1 else 'fine'
 with open('town.dat','rb') as src,open(out+'.dat','wb') as dst:
  for i in range(139):
   nv,nf,w,h=struct.unpack('4I',src.read(16))
   v=np.frombuffer(src.read(nv*28),'f4').reshape(-1,7);f=np.frombuffer(src.read(nf*12),'u4').reshape(-1,3)
   if i in (122,123,134,135):
    p=v[:,:3];colors=v.view('u1')[:,16:19];remove=np.zeros(nf,bool);points=[v];faces=[];count=nv
    if i==122 and level==2:mouldings()
    if i==123:pots()
    if i==135:
     garden()
     if level==2:construction()
    if i==134 and level==2:canopy()
    v=np.concatenate(points);added=np.concatenate(faces).astype("u4") if faces else np.empty((0,3),dtype="u4")
    q=v[added,:3];valid=(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])!=0).any(1)
    f=np.concatenate([f[~remove],added[valid]])
    record[str(i)]={'before':int(nf),'after':len(f),'removed':int(remove.sum())}
   dst.write(struct.pack('4I',len(v),len(f),w,h));dst.write(v.tobytes());dst.write(f.tobytes());dst.write(src.read(4*w*h))
 print(out,record);Path(out+'.json').write_text(json.dumps(record,indent=2))
for i in [1,2]:compile(i)
