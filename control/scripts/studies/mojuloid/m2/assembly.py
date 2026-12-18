"""Combined STEP for review, with local drive envelopes and no supplier geometry."""
from pelvis import cq,place,cyl,H,P,R,out

a=cq.Assembly(name="Mojuloid_M2")
for k,color in [('carrier','teal'),('yokeL','orange'),('yokeR','orange'),('tabL','gray'),('tabR','gray')]:
    v=cq.importers.importStep(str(out/(k+'.step'))).val()
    a.add(v,name=k,color=cq.Color(color))
envelope=cyl(60,39,0,0,-14).fuse(cyl(47,13.2,0,0,-27.2),cyl(27,.5,0,0,25))
for side,name in [(1,'L'),(-1,'R')]:
    for axis in ('roll','pitch'):
        a.add(place(envelope,axis,side),name=axis+name+'_proxy',color=cq.Color(.14,.19,.22))
a.export(str(out/'Mojuloid-M2.step'))
assert len(cq.importers.importStep(str(out/'Mojuloid-M2.step')).val().Solids())==9
