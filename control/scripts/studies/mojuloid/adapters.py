"""Generate only our interface coupons. Never redistribute the vendor solid."""
import hashlib, json, math, sys
from pathlib import Path
import cadquery as cq
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib

part=json.loads(Path("rs04.json").read_text())
back,front=part["interfaces"]
out=Path("out")
out.mkdir(exist_ok=True)

def positions(face):
    for angle in face["deg"]:
        t=math.radians(angle)
        yield tuple(face["pitchMm"]*.5*f(t) for f in (math.cos,math.sin))

def plate(face, relieved=True):
    rear=face==back
    z=face["z"]-face["plateMm"] if rear else face["z"]
    def xy(offset=0):
        return cq.Workplane("XY",origin=(0,0,z+offset))
    h=face["plateMm"]
    # Output face has a raised land so the tab sweeps above the fixed case.
    start=0 if rear else 3
    def tab(y):
        return xy(start).center(0,y).rect(36,75).extrude(h-start).rotate((0,0,0),(0,0,1),part["cableDeg"]-90)
    piece=xy(start).circle(62 if rear else 30).extrude(h-start).union(tab(-72 if rear else 61))
    if rear:
        piece=piece.cut(xy().circle(48).extrude(h))
        if relieved:
            slot=xy().center(0,55).rect(22,32).extrude(h)
            piece=piece.cut(slot.rotate((0,0,0),(0,0,1),part["cableDeg"]-90))
    else:
        piece=piece.union(xy().circle(24).extrude(start))
        piece=piece.cut(xy().circle(10).extrude(h))
        piece=piece.cut(xy().pushPoints(list(positions(part["pins"]))).circle(part["pins"]["holeMm"]/2).extrude(h))
    piece=piece.cut(xy().pushPoints(list(positions(face))).circle(face["holeMm"]/2).extrude(h))
    return piece.val()

def verify(step):
    if hashlib.sha256(step.read_bytes()).hexdigest()!=part["sha256"]:
        raise ValueError("Unreviewed STEP revision")
    motor=cq.importers.importStep(str(step)).val()
    centres=set()
    for e in motor.Edges():
        if e.geomType()=="CIRCLE":
            centres.add(tuple(round(v,3) for v in e.arcCenter().toTuple())+(round(e.radius(),3),))
    for f,radius in [(back,1.65),(front,2.1),(part["pins"],3)]:
        for x,y in positions(f):
            assert any(math.dist((x,y),(a,b))<.01 and abs(r-radius)<.01 and
                abs(z-f.get("z",25.5))<.01 for a,b,z,r in centres), (x,y,radius)
    print("STEP centres match both bolt patterns and the three output pins",flush=True)
    for name,shape in [('closed',plate(back,False)),('relieved',plate(back)),('output',plate(front))]:
        # Test each vendor body separately. Bounding box rejects distant internals.
        total=0
        for s in motor.Solids():
            bounds=Bnd_Box()
            BRepBndLib.Add_s(s.wrapped,bounds,False)
            if bounds.Get()[2]>shape.BoundingBox().zmax or bounds.Get()[5]<shape.BoundingBox().zmin:
                continue
            total+=sum(abs(v.Volume()) for v in shape.intersect(s).Solids())
        print(name,round(total,4),"mm3 of summed solid interference",flush=True)
        assert total>.1 if name=='closed' else total<.001

if __name__=="__main__":
    for face in (back,front):
        solid=plate(face)
        assert solid.isValid() and len(solid.Solids())==1
        print(face["id"], round(solid.Volume()*.0027,2),"g assumed aluminium",flush=True)
        cq.exporters.export(solid,str(out/(face["id"]+".step")))
        cq.exporters.export(solid,str(out/(face["id"]+".stl")))
    if len(sys.argv)>1:
        verify(Path(sys.argv[1]))
