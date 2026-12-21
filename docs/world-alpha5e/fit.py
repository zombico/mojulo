"""Native Sky A. Manual correspondences read on a 960 x 640 preview, scaled to source."""
import numpy as np, json
from scipy.optimize import least_squares
# S19 east, up, south. Last group never enters the fit.
points=[
 ('West bridge foot',[-5.9375,0,0],[317,342]),
 ('East bridge foot',[5.9375,0,0],[604,343]),
 ('Maple planter',[12.6875,0,1.03125],[720,338]),
 ('Near market post',[-9.41,0,7.6],[117,396]),
 ('Far market post',[-9.41,0,-9.8],[370,282]),
 ('Tower roof tip',[19.7,12.59,-12.83],[853,18]),
 ('Stair foot',[20.906,0,-1.831],[854,317]),
 ('Bridge crown',[0,.42,0],[462,324]),
 ('Market eave',[-8.62,3.27,8.41],[124,285]),
 ('Bell centre',[19.7,8.19,-12.83],[843,89]),
 ('Stair turn',[20.906,2.88,-7.06],[901,206]),
 ('East gate cap',[5.9375,1.01,.86],[604,332])]
n=7
xyz=np.array([p[1] for p in points])
target=np.array([p[2] for p in points])*1.6
start=[2.4,6.7,31.5,2.35,1.2,49]
def project(q):
 x,y,z,a,b,fov=q
 unit=lambda v:v/np.linalg.norm(v)
 forward=unit(np.array([a-x,b-y,-1-z]))
 right=unit(np.cross(forward,[0,1,0]))
 down=np.cross(forward,right)
 v=xyz-[x,y,z]
 return (v@np.array([right,down]).T)/(v@forward)[:,None]*512/np.tan(np.radians(fov/2))+[768,512]
# Lock S19 lens. A weak pose prior restrains oblique rotations.
fit=np.r_[least_squares(lambda q:np.r_[(project([*q,49])[:n]-target[:n]).ravel(),
                       (q[1]-6)*10,q[0]*8],start[:5],loss='soft_l1',f_scale=25).x,49]
def camera(q):
 x,y,z,a,b,fov=q
 return dict(pos=[x,-z,y],look=[a,1,b],vfov=fov)
data=dict(start=camera(start),fit=camera(fit),n=n,points=[dict(name=p[0],xyz=p[1],target=t.tolist()) for p,t in zip(points,target)])
for label,q in [('start',start),('fit',fit)]:
 xy=project(q)
 for p,uv in zip(data['points'],xy):p[label]=uv.tolist()
 err=np.linalg.norm(xy-target,axis=1)
 print(label,camera(q),err.round(1),err[:n].mean(),err[n:].mean())
open('calibration.json','w').write(json.dumps(data,indent=1)+'\n')
