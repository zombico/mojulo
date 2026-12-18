"""Neutral wrist packaging, left side. Origin at wrist. +Y outboard, mm."""
import sys,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from pelvis import cq,cyl,box,overlap
out=Path('out/grip')
out.mkdir(exist_ok=True,parents=True)
def along_y(radius,length,start):
    return cq.Solid.makeCylinder(radius,length,(0,start,0),(0,1,0))
def flange():
    # Candidate tool-side interface only. Motor fasteners are unresolved.
    s=cyl(37.5,6,0,0,-34).fuse(
        box(0,40,-31,24,28,6),box(0,53,-15,24,6,34),along_y(18,6,50))
    for i in range(4):
        a=math.pi/4+i*math.pi/2
        s=s.cut(cyl(3.25,10,25*math.cos(a),25*math.sin(a),-36))
    return s.clean()
def main():
    carrier=flange()
    parts={'wrist':along_y(23,44,6),'seat':along_y(21,1,5),'carrier':carrier,
           'gripper':cyl(37.5,138.5,0,0,-172.5)}
    for k,s in enumerate([-1,1]):
        parts['finger'+str(k)]=box(19*s,0,-191.25,8,22,37.5)
        parts['pad'+str(k)]=box(19*s,0,-225,8,30,30)
    parts['tab']=box(0,0,-225,30,46,80)
    ass=cq.Assembly(name='M2_wrist')
    prior=[]
    for name,shape in parts.items():
        assert shape.isValid() and len(shape.Solids())==1,name
        assert overlap(shape,prior)<.001,name
        prior.append(shape)
        ass.add(shape,name=name,color=cq.Color('orange' if name=='carrier' else 'teal' if name=='tab' else 'gray'))
    ass.export(str(out/'M2-Wrist.step'))
    cq.exporters.export(carrier,str(out/'carrier.stl'))
    print('Carrier kg at 2700 kg/m3',carrier.Volume()*2.7e-6)
if __name__=='__main__':main()
