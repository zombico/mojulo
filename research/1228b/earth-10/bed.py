"""A constrained reach model. Indices increase east and south."""
import numpy as np,json
from scipy.ndimage import gaussian_filter as blur,gaussian_filter1d as smooth,label
a=np.fromfile('survey.bin','f').reshape(769,769,5)
base,old,oldwater,bare,cover=a.transpose(2,0,1)
n=len(base);j,x=np.indices(base.shape);rows=np.arange(n)
rng=np.random.default_rng(1555)
def field(s):
 v=blur(rng.normal(size=base.shape),s)
 return v/v.std()
rock=np.clip(.44+.17*field(21)+.065*field(4)+bare*.2,.05,.98)
# Local runoff follows the steepest descent on a smoothed elevation field.
e=blur(base,4)
to=np.arange(n*n).reshape(n,n);drop=np.zeros_like(e)
for dy,dx in [(i,k) for i in [-1,0,1] for k in [-1,0,1] if i or k]:
 y1,x1=np.clip(j+dy,0,n-1),np.clip(x+dx,0,n-1)
 slope=(e-e[y1,x1])/np.hypot(dx,dy)
 m=slope>drop;to[m]=y1[m]*n+x1[m];drop[m]=slope[m]
area=np.ones(n*n);to=to.ravel()
for i in np.argsort(-e.ravel()):
 if to[i]!=i:area[to[i]]+=area[i]
area=area.reshape(n,n)
# Dynamic programming permits up to 2 m east or west per metre south.
def route(hardness):
 cost=(e-e.min(1)[:,None])**1.3+.22*hardness-.13*np.log1p(blur(area,3))
 cost[:,:48]=cost[:,-48:]=1e6
 prev=cost[0].copy();back=np.zeros_like(e,dtype=int)
 for y in range(1,n):
  options=[]
  for d in range(-2,3):
   z=np.roll(e[y-1],d)
   options.append(np.roll(prev,d)+.19*d*d+25*np.maximum(0,e[y]-z))
  d=np.argmin(options,axis=0)
  prev=cost[y]+np.min(options,axis=0);back[y]=rows-d+2
 path=np.zeros(n,int);path[-1]=prev.argmin()
 for y in range(n-2,-1,-1):path[y]=back[y+1,path[y+1]]
 return smooth(path.astype(float),12)
path=route(rock);center=np.rint(path).astype(int)
d=(x-path[:,None])/np.hypot(1,np.gradient(path)[:,None])
# Sum a constant upstream supply and local lateral catchment inputs once per row.
enter=np.abs(d)<6
reaches=enter.ravel().copy()
for i in np.argsort(e.ravel()):
 if not reaches[i]:reaches[i]=reaches[to[i]]
lat=np.zeros_like(area);lat.ravel()[reaches]=1
for i in np.argsort(-e.ravel()):
 if to[i]!=i and not enter.ravel()[i]:lat.ravel()[to[i]]+=lat.ravel()[i]
input_area=(lat*enter).sum(1)
assert input_area.sum()==reaches.sum()
q=1+np.cumsum(input_area)/320000
# Downcut the thalweg until it has a positive downstream grade, with a minimum cut.
hard=smooth(rock[rows,center],8)
h=smooth(e[rows,center],15)
grade=np.maximum(.0008,-np.gradient(h)/np.hypot(1,np.gradient(path)))
power=smooth(np.sqrt(q)*np.sqrt(grade/.012),9)
incision=1.4+1.25*power*(1-.65*hard)
bed=np.minimum.accumulate(h-incision+.001*rows)-.001*rows
level=np.minimum.accumulate(np.minimum(bed+1.73*q**.32,h-.20)+.00065*rows)-.00065*rows
width=30*q**.38*(1.2-.47*hard)
u=np.abs(d)/width[:,None]
# Advect a proxy sediment load and drop it when carrying capacity decreases.
capacity=q*power;load=.18;dep=np.zeros(n)
for y in rows:
 load+=.0025*incision[y]*(1-hard[y])
 dep[y]=.15*max(0,load-capacity[y]*.48)
 load-=dep[y]
bar=smooth(dep,9);bar=bar/(bar.max()+1e-8)
def carve(strength,sed):
 profile=np.exp(-u**(2.2+strength))
 cut=np.maximum(0,base-bed[:,None])*profile
 shelves=sed[:,None]*np.exp(-((u-.91)/.36)**2)*(.6+.55*np.sin(j*.019+np.sign(d)*1.5))
 return np.where(abs(d)<1.0,bed[:,None],base-cut+shelves*.86)
new=carve(rock,bar)
def flooded(z,stage):
 ids,_=label(z<stage[:,None],structure=np.ones((3,3)))
 keep=np.unique(ids[rows,center]);assert 0 not in keep
 return np.isin(ids,keep)
wet=flooded(new,level);high=flooded(new,level+1.15)
water=np.where(wet,level[:,None],-999.)
assert (np.diff(level)<0).all() and (np.diff(new[rows,center])<0).all()
assert label(wet,np.ones((3,3)))[1]==1
from scipy.ndimage import distance_transform_edt as edt
def emit(tag,ground,surface,silt):
 mask=surface>-998
 dist=edt(~mask)-edt(mask)
 moisture=np.clip(np.exp(-np.maximum(0,dist)/13)+.28*silt,0,1)
 plants=np.clip(.39+.42*cover+.44*moisture-.46*rock+.19*field0,0,1)*np.clip((dist-.55-1.3*field0)/5,0,1)
 extension=surface[tuple(edt(~mask,return_distances=False,return_indices=True))]; extension=np.where(dist<3,extension,-999.)
 np.stack([ground,surface,dist,rock,silt,plants,extension],axis=-1).astype('f').tofile(tag+'.bin')
field0=field(6)
silt=np.clip(.35*(high&~wet)+bar[:,None]*np.exp(-((u-1)/.5)**2),0,1)
emit('old',old,oldwater,np.zeros_like(base));emit('new',new,water,silt)
west=np.where(wet[384])[0].min()
def info():
 return dict(seed='earth09',station=json.load(open('station.json'))['bank'],size_m=768,old_ground=float(old[384,384]),new_ground=float(new[384,384]),station_wet=bool(wet[384,384]),old_center_x=float(np.where(oldwater[384]>0)[0].mean()-384),new_center_x=float(path[384]-384),west_x=int(west-384),surface_at_reach=float(level[384]),inlet=float(level[0]),outlet=float(level[-1]),uphill_bed_steps=int((np.diff(new[rows,center])>0).sum()),wet_components=int(label(wet,np.ones((3,3)))[1]),local_area_m2=int(input_area.sum()),wet_cells=int(wet.sum()),additional_high_stage_cells=int((high&~wet).sum()),added_sediment_max_m=float((new-carve(rock,np.zeros(n))).max()),hardness_route_shift_m=float(np.abs(path-route(rock*0)).max()),max_bed_rise=float(np.diff(new[rows,center]).max()),bank_max_step_m=float(np.abs(np.diff(new[384,west-4:west+4])).max()))
report=info();print(report);json.dump(report,open('audit.json','w'),indent=2)
np.savetxt('course.csv',np.stack([rows-384,path-384,new[rows,center],level,q,bar],axis=1),delimiter=',',header='south,east,bed,stage,relative_flow,relative_bar')
np.savetxt('section.csv',np.stack([rows-384,old[384],oldwater[384],new[384],water[384]],axis=1),delimiter=',',header='east,old_bed,old_stage,new_bed,new_stage')
