"""M2 transverse hip package. mm, X forward, Y left, Z up. Run inside m2/."""
import math, json, hashlib, sys
from pathlib import Path
import cadquery as cq
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib

cfg=json.loads(Path("design.json").read_text())
spec=json.loads(Path(cfg["candidate"]).read_text())
rear,front=spec["interfaces"]
H,I,X=cfg["halfTrackMm"],cfg["pitchInsetMm"],cfg["rollSeatX"]
R=X-front["z"]
B=R+rear["z"]
P=H-I
out=Path("out")
out.mkdir(exist_ok=True)
def box(x,y,z,a,b,c):
    return cq.Workplane().box(a,b,c).translate((x,y,z)).val()
def cyl(r,h,x,y,z):
    return cq.Solid.makeCylinder(r,h,(x,y,z))
def clock(s):
    return s.rotate((0,0,0),(0,0,1),90-spec["cableDeg"])
def place(s,axis,side):
    s=clock(s).rotate((0,0,0),(1,0,0),90)
    if axis=="roll":
        return s.rotate((0,0,0),(0,0,1),90).translate((R,side*H,0))
    if side==1:
        s=s.rotate((0,0,0),(0,0,1),180)
    return s.translate((0,side*P,0))
def holes(f,z,h):
    a=f["pitchMm"]/2
    return [cyl(f["holeMm"]/2,h,a*math.cos(math.radians(d)),a*math.sin(math.radians(d)),z) for d in f["deg"]]
def relief():
    slot=box(0,66,-17,22,54,12).rotate((0,0,0),(0,0,1),-15)
    return [cyl(48,12,0,0,-23),slot,*holes(rear,-23,12)]
def carrier():
    s=box(B-3,0,0,6,2*H,124)
    for side in (1,-1):
        s=s.fuse(place(cyl(62,6,0,0,-20),"roll",side))
        s=s.cut(*(place(t,"roll",side) for t in relief()))
    # Flat interface for later torso attachment, no assumed spine bolt pattern.
    return s.clean()
def yoke(side):
    # Orthogonal seats on a single machined concept. Ring lies behind the pitch housing.
    s=place(cyl(62,6,0,0,-20),"pitch",side)
    s=s.fuse(box((X+3-40)/2,side*(P-17),0, -40-X-3,6,56))
    s=s.fuse(box(X+5.5,side*(H-11),0,5,82,56))
    s=s.fuse(place(cyl(24,3,0,0,25.5),"roll",side))
    s=s.cut(*(place(t,"pitch",side) for t in relief()))
    s=s.cut(*(place(t,"roll",side) for t in [*holes(front,24,12),*holes(spec['pins'],24,12),cyl(9,12,0,0,24)]))
    return s.clean()
def lever(side):
    # Short test tab, no knee assumed.
    s=cyl(30,5,0,0,28.5).fuse(cyl(24,3,0,0,25.5),box(0,-73,31,40,126,5).rotate((0,0,0),(0,0,1),-15))
    s=s.cut(*holes(front,24,12),*holes(spec["pins"],24,12),cyl(10,12,0,0,24))
    return place(s,"pitch",side)
def overlap(part,bodies):
    total=0
    p=part.BoundingBox()
    for s in bodies:
        bounds=Bnd_Box()
        BRepBndLib.Add_s(s.wrapped,bounds,False)
        a,b,c,d,e,f=bounds.Get()
        if d<p.xmin or a>p.xmax or e<p.ymin or b>p.ymax or f<p.zmin or c>p.zmax:continue
        total+=sum(abs(v.Volume()) for v in part.intersect(s).Solids())
    return total
def main():
    parts={"carrier":carrier()}
    for side,name in [(1,'L'),(-1,'R')]:
        parts['yoke'+name]=yoke(side)
        parts['tab'+name]=lever(side)
    summary={}
    for k,v in parts.items():
        assert v.isValid() and len(v.Solids())==1,k
        summary[k]=dict(kg=round(v.Volume()*cfg["densityKgM3"]*1e-9,6),comMm=[round(x,3) for x in v.Center().toTuple()])
        print(k,summary[k],flush=True)
        cq.exporters.export(v,str(out/(k+".step")))
        cq.exporters.export(v,str(out/(k+".stl")))
    (out/'mass.json').write_text(json.dumps(summary,indent=2)+'\n')
    if len(sys.argv)<2:return
    path=Path(sys.argv[1])
    if hashlib.sha256(path.read_bytes()).hexdigest()!=spec["sha256"]:raise ValueError("Check vendor revision")
    motor=cq.importers.importStep(str(path)).val()
    for side,name in [(1,'L'),(-1,'R')]:
        for axis in ("roll","pitch"):
            bodies=place(motor,axis,side).Solids()
            for k,v in parts.items():
                value=overlap(v,bodies)
                print(axis+name,k,round(value,5),flush=True)
                assert value<.001
if __name__=="__main__":main()
