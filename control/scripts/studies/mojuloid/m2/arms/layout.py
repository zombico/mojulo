"""Local design frame at shoulder height, arms hanging along -Z. Millimetres."""
import json,sys,hashlib,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'legs'))
from lower import cq,box,cyl,holes,relief,front,spec,turn,rig,overlap
out=Path('out/arms')
out.mkdir(exist_ok=True,parents=True)
A=1000*rig['upper']
F=1000*rig['fore']
W=1000*rig['shoulder']
S=W-79
E=W-31
x=-1000*rig['chest']*math.sin(.09)
z=1000*rig['chest']*math.cos(.09)

def put(shape,k,j):
    s=turn(turn(shape,(0,0,1),-spec['cableDeg']),(1,0,0),90)
    if k==1:s=turn(s,(0,0,1),180)
    return s.translate((0,k*(S if j==0 else E),-A*j))

def rear(s,k,j):
    return s.fuse(put(cyl(62,6,0,0,-20),k,j)).cut(*(put(q,k,j) for q in relief()))
def face(s,k,j):
    land=cyl(24,3,0,0,25.5).fuse(cyl(30,5,0,0,28.5))
    return s.fuse(put(land,k,j)).cut(*(put(q,k,j) for q in
        [*holes(front,24,12),*holes(spec['pins'],24,12),cyl(9,12,0,0,24)]))
def build(k):
    y=S-17
    # Return flange touches the 6 mm torso deck edge over 60 mm.
    bracket=box(0,k*y,-67,54,6,134).fuse(box(34,k*y,-110,90,6,60),
        box(18-x,k*(105+y-3)/2,-110,16,y-3-105,60))
    bracket=rear(bracket,k,0)
    links=[]
    for j,length in enumerate([A,F]):
        y=W-48*(1-j)
        web=box(0,k*y,-A*j-length/2,54,5,length)
        for d in [.30,.53,.76]:
            slot=cq.Workplane('XZ').center(0,-A*j-d*length).slot2D(46,23,90).extrude(10,both=True).val()
            web=web.cut(slot.translate((0,k*y,0)))
        if not j:web=rear(web.fuse(box(0,k*y,-A+50,54,6,100)),k,1)
        else:
            # Passive eye for a captive cross pin. The simulated connection is ideal.
            eye=turn(cyl(22,10,0,0,-5),(1,0,0),90).translate((0,k*y,-A-F))
            bore=turn(cyl(8.2,16,0,0,-8),(1,0,0),90).translate((0,k*y,-A-F))
            web=web.fuse(eye).cut(bore)
        links.append(face(web,k,j).clean())
    return [bracket.clean(),*links]

def main():
    rows={};checks={};ass=cq.Assembly(name='M2_arms')
    motor=None
    if len(sys.argv)>1:
        path=Path(sys.argv[1])
        assert hashlib.sha256(path.read_bytes()).hexdigest()==spec['sha256']
        motor=cq.importers.importStep(str(path)).val()
    torso=cq.importers.importStep('out/torso/M2-Torso.step').val().Solids()
    proxy=cyl(60,39,0,0,-14).fuse(cyl(47,13.2,0,0,-27.2),cyl(27,.5,0,0,25))
    for k,label in [(1,'L'),(-1,'R')]:
        parts=build(k)
        for name,s in zip(['mount','upper','fore'],parts):
            assert s.isValid() and len(s.Solids())==1,name
            key=name+label
            rows[key]=dict(kg=s.Volume()*2.7e-6,com=s.Center().toTuple())
            cq.exporters.export(s,str(out/(key+'.stl')))
            ass.add(s.translate((x,0,z)),name=key,color=cq.Color('teal' if name=='mount' else 'orange'))
        for j in range(2):
            drive=put(proxy,k,j)
            ass.add(drive.translate((x,0,z)),name='proxy'+str(j)+label,color=cq.Color(.15,.21,.24))
        # Nominal carry posture, including the torso. Check both links and drives.
        def pose(s,i):
            if i==2:s=s.rotate((0,0,-A),(0,1,-A),math.degrees(.30)-90)
            return turn(s,(0,1,0),-math.degrees(.30)) if i else s
        for i,s in enumerate(parts+[put(proxy,k,0),put(proxy,k,1)]):
            moved=pose(s,[0,1,2,0,1][i]).translate((x,0,z))
            checks[label+'-torso-'+str(i)]=overlap(moved,torso)
        if motor:
            for j in range(2):
                bodies=put(motor,k,j).Solids()
                for i in [j,j+1]:checks[label+'-vendor-'+str(j)+'-'+str(i)]=overlap(parts[i],bodies)
        print(rows,checks,flush=True)
        (out/'links.json').write_text(json.dumps(rows,indent=2))
    ass.export(str(out/'M2-Arms.step'))
    (out/'fit.json').write_text(json.dumps(checks,indent=2))
    assert max(checks.values())<.001
if __name__=='__main__':main()
