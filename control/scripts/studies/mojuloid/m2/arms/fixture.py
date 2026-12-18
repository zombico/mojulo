"""Carry-pose assembly with removable pin envelopes. Pins belong to the load fixture."""
from layout import *
from itertools import combinations
ass=cq.Assembly(name='M2_carry')
torso=cq.importers.importStep('out/torso/M2-Torso.step').val()
ass.add(torso,name='torso',color=cq.Color(.36,.45,.5))
X=x+A*math.sin(.30)+F
Z=z-A*math.cos(.30)
fixture=box(X,0,Z-105,192,2*W-70,184)
shapes={}
for k,label in [(1,'L'),(-1,'R')]:
    def pin(r,length,y):
        return turn(cyl(r,length,0,0,-length/2),(1,0,0),90).translate((X,k*y,Z))
    lug=box(X,k*(W-45),Z-16,38,20,60).cut(pin(8.2,24,W-45))
    fixture=fixture.fuse(lug)
    shapes['pin'+label]=pin(8,64,W-19)
    mount,upper,fore=build(k)
    proxy=cyl(60,39,0,0,-14).fuse(cyl(47,13.2,0,0,-27.2),cyl(27,.5,0,0,25))
    for name,s in [('mount',mount),('upper',upper),('fore',fore),('shoulder',put(proxy,k,0)),('elbow',put(proxy,k,1))]:
        if name=='fore':s=s.rotate((0,0,-A),(0,1,-A),math.degrees(.30)-90)
        if name in ('fore','upper','elbow'):s=turn(s,(0,1,0),-math.degrees(.30))
        shapes[name+label]=s.translate((x,0,z))
shapes['fixture']=fixture.clean()
for key,s in shapes.items():
    assert s.isValid() and len(s.Solids())==1,key
    assert overlap(s,torso.Solids())<.001,key
    color='teal' if key=='fixture' else 'orange' if key.startswith(('upper','fore')) else 'gray'
    ass.add(s,name=key,color=cq.Color(color))
for (a,s),(b,t) in combinations(shapes.items(),2):
    assert overlap(s,[t])<.001,(a,b)
ass.export(str(out/'M2-Carry.step'))
print('Nominal pin, fixture and assembled clearance checks passed')
