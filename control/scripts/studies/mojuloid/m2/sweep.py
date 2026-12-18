"""Non-mating clearances on exported meshes. No contact or strength inference."""
from pathlib import Path
import json
import numpy as np
import trimesh as tm
from trimesh.transformations import rotation_matrix

cfg=json.loads(Path("design.json").read_text())
H=cfg["halfTrackMm"]
P=H-cfg["pitchInsetMm"]
R=cfg["rollSeatX"]-25.5
out=Path("out")
carrier=tm.load_mesh(out/"carrier.stl")
results=[]
for side,k in [('L',1),('R',-1)]:
    fixed=tm.collision.CollisionManager()
    fixed.add_object("carrier",carrier)
    roll=tm.creation.cylinder(radius=60,height=56,sections=72)
    roll.apply_transform(rotation_matrix(np.pi/2,[0,1,0]))
    roll.apply_translation([R,k*H,0])
    fixed.add_object('roll',roll)
    yoke=tm.load_mesh(out/('yoke'+side+'.stl'))
    tab=tm.load_mesh(out/('tab'+side+'.stl'))
    motor=tm.creation.cylinder(radius=60,height=56,sections=72)
    motor.apply_transform(rotation_matrix(np.pi/2,[1,0,0]))
    motor.apply_translation([0,k*P,0])
    ring=tm.collision.CollisionManager()
    ring.add_object("yoke",yoke)
    only_carrier=tm.collision.CollisionManager()
    only_carrier.add_object("carrier",carrier)
    def gap(obj,t):
        return (tm.transform_points(obj.vertices,t)[:,1]*k).min()
    for a in range(-20,21,5):
        rot=rotation_matrix(np.deg2rad(a),[1,0,0],[0,k*H,0])
        clearance=min(only_carrier.min_distance_single(yoke,rot),fixed.min_distance_single(motor,rot))
        centre=min(gap(yoke,rot),gap(motor,rot))
        for b in range(-50,51,5):
            turn=rotation_matrix(np.deg2rad(b),[0,1,0])
            t=rot@turn
            results.append((side,a,b,min(centre,gap(tab,t)),min(clearance,
                ring.min_distance_single(tab,turn),fixed.min_distance_single(tab,t))))
for i in [3,4]:
    print('minimum',i,min(results,key=lambda x:x[i]))
print('samples',len(results))
assert all(min(row[3:])>0 for row in results)
