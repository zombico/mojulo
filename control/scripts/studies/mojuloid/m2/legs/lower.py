"""Run from m2/. All solids in pelvis coordinates, mm. +X forward, +Y left."""
import sys, json, hashlib, math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from pelvis import (cq,box,cyl,holes,front,rear,relief,spec,H,P,R,place,overlap,carrier,yoke)

out=Path('out/legs')
out.mkdir(exist_ok=True)
rig=json.loads(Path('../rig.json').read_text())
K=-1000*rig['thigh']
A=K-1000*rig['shin']
height=108
F=A-height
toe=105
def turn(s,axis,d):
    return s.rotate((0,0,0),axis,d)
def put(s,j,k):
    if j=='hip':return place(s,'pitch',k)
    # Rotate cable exits away from the long web of each link.
    s=turn(s,(0,0,1),-spec['cableDeg'])
    s=turn(s,(1,0,0),90)
    if j=='toe':return turn(s,(0,0,1),90).translate((toe,k*H,A))
    sign=k if j=='knee' else -k
    if sign>0:s=turn(s,(0,0,1),180)
    return s.translate((0,k*(118 if j=='knee' else 132),K if j=='knee' else A))

def seat(s,j,k):
    land=cyl(24,3,0,0,25.5).fuse(cyl(30,5,0,0,28.5))
    voids=[*holes(front,24,12),*holes(spec['pins'],24,12),cyl(9,12,0,0,24)]
    return s.fuse(put(land,j,k)).cut(*(put(x,j,k) for x in voids))
def ring(s,j,k):
    return s.fuse(put(cyl(62,6,0,0,-20),j,k)).cut(*(put(x,j,k) for x in relief()))
def beam(k,upper):
    top,bottom,y,j1,j2=(0,K,101,'hip','knee') if upper else (K,A,149,'knee','ankle')
    # 5 mm face plate and 6 mm rear plate share a common outer datum.
    web=box(0,k*y,(top+bottom)/2,54,5,top-bottom)
    web=web.fuse(box(0,k*y,bottom+55,54,6,110))
    for pos in [top-(top-bottom)*t for t in (.29,.5,.71)]:
        cut=cq.Workplane('XZ').center(0,pos).slot2D(60,25,90).extrude(12,both=True).val()
        web=web.cut(cut.translate((0,k*y,0)))
    return ring(seat(web,j1,k),j2,k).clean()

def bridge(k):
    # The web passes above the rear cap of the foot-roll actuator.
    web=box(0,k*101,A+38,44,5,76).fuse(box(42,k*101,A+72,84,5,22))
    web=web.fuse(box(88,k*H,A+58,6,52,50),box(84.5,k*101,A+72,3,5,22))
    return ring(seat(web,'ankle',k),'toe',k).clean()

def sensors(k):
    for x in (-53,103):
        for sign in (-1,1):
            yield x,k*H+sign*39,sign

def foot(k):
    base=box(25,k*H,F+9,250,122,6)
    stem=box(toe+31,k*H,A-50,5,46,100)
    plate=seat(stem,'toe',k).fuse(base)
    tread=box(25,k*H,F+3,250,122,6)
    for x in [-86,25,136]:
        for y in [-49,49]:
            bore=cyl(2.25,16,x,k*H+y,F-1)
            plate=plate.cut(bore)
            tread=tread.cut(bore,cyl(4.5,4.5,x,k*H+y,F))
    # FSH03928 envelope, opening from below. A separate load disc seats in the replaceable tread.
    for x,y,sign in sensors(k):
        plate=plate.cut(cyl(6.7,3.7,x,y,F+6),box(x,y+12*sign,F+7.85,4,24,3.7))
        tread=tread.cut(cyl(8.3,1.21,x,y,F+4.79))
    return plate.clean(),tread.clean()

def parts():
    for k,label in [(1,'L'),(-1,'R')]:
        plate,tread=foot(k)
        for name,solid in [('thigh',beam(k,True)),('shin',beam(k,False)),('bridge',bridge(k)),('foot',plate),('sole',tread)]:
            yield name+label,solid

if __name__=='__main__':
    summary={}
    for name,v in parts():
        assert len(v.Solids())==1 and v.isValid(),name
        density=1100 if name.startswith('sole') else 2700
        summary[name]=dict(kg=round(density*v.Volume()*1e-9,6),comMm=[round(x,4) for x in v.Center().toTuple()])
        print(name,summary[name],flush=True)
        cq.exporters.export(v,str(out/(name+'.step')))
        cq.exporters.export(v,str(out/(name+'.stl')))
    (out/'links.json').write_text(json.dumps(summary,indent=2)+'\n')
