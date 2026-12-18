"""Screen selected non-mating pairs at 100 ms intervals of two replay clips."""
import json, math
from pathlib import Path
import numpy as np
import trimesh as tm
from trimesh.transformations import rotation_matrix as rot
out=Path('out/legs')
cfg=json.loads(Path("design.json").read_text())
rig=json.loads(Path('../rig.json').read_text())
H=cfg['halfTrackMm']
K=-1000*rig['thigh']
A=K-1000*rig['shin']
def screen():
    m=tm.collision.CollisionManager()
    X=[1,0,0];Y=[0,1,0]
    for k,s in [(1,'L'),(-1,'R')]:
        for name in ['thigh','shin','bridge','foot','sole']:
            m.add_object(name+s,tm.load_mesh(out/(name+s+'.stl')))
        for name,p,axis in [('roll',(cfg['rollSeatX']-25.5,k*H,0),X),
                            ('pitch',(0,k*(H-cfg['pitchInsetMm']),0),Y),
                            ('knee',(0,k*118,K),Y),('ankle',(0,k*132,A),Y),('toe',(105,k*H,A),X)]:
            part=tm.creation.cylinder(radius=60,height=56,sections=48)
            part.apply_transform(rot(math.pi/2,Y if axis==X else X))
            part.apply_translation(p)
            m.add_object(name+s,part)
    # Overlapping bounding cylinders at a mating face aren't physical intersections.
    omit={frozenset(x.split()) for x in ['pitch thigh','knee thigh','knee shin','ankle shin',
           'ankle bridge','toe bridge','toe foot','foot sole']}
    checks=[]
    for clip in ['carry','push']:
        poses=json.loads((out/(clip+'.json')).read_text())
        for i in sorted(set(range(0,len(poses),5))|{len(poses)-1}):
            for j,(k,s) in enumerate([(1,'L'),(-1,'R')]):
                r,p,d,a,b=poses[i]['q'][j*5:j*5+5]
                hip=rot(r,X,(0,k*H,0))
                thigh=hip@rot(p,Y);shin=thigh@rot(d,Y,(0,0,K))
                bridge=shin@rot(a,Y,(0,0,A))
                foot=bridge@rot(b,X,(0,k*H,A))
                for name,t in [('pitch',hip),('thigh',thigh),('knee',thigh),('shin',shin),
                               ('ankle',shin),('bridge',bridge),('toe',bridge),('foot',foot),('sole',foot)]:
                    m.set_transform(name+s,t)
            _,hits=m.in_collision_internal(return_names=True)
            conflicts=[list(pair) for pair in sorted(hits) if pair[0][-1]!=pair[1][-1]
                       or frozenset(n[:-1] for n in pair) not in omit]
            checks.append([clip,i,conflicts])
            if conflicts and i%50==0:print(clip,i,conflicts,flush=True)
    return dict(samples=len(checks),hits=[row for row in checks if row[2]])
if __name__=='__main__':
    report=screen()
    print(report['samples'],len(report['hits']))
    (out/'motion.json').write_text(json.dumps(report,indent=2)+'\n')
