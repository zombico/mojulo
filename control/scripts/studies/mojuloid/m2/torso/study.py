"""Matched carry tests. Preserve the gait's contact proxy, replace chest inertia."""
import json,sys,math
from pathlib import Path
from xml.etree import ElementTree as ET
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'legs'))
from sim import stride,package,height
out=Path('out/torso')
parts=json.loads((out/'parts.json').read_text())

def package_torso(xml,lean,modify=None):
    xml,H=package(xml,lean)
    tree=ET.fromstring(xml)
    base=tree.find(".//body[@name='root']")
    base.find("geom[@name='chest']").set('mass','0')
    c,s=math.cos(lean),math.sin(lean)
    for row in parts.values():
        x,y,z=np.array(row['xyz'])/1000
        ET.SubElement(base,'geom',type='box',mass=str(row['kg']),
            pos=stride.vec(c*x+s*z,y,c*z-s*x),size=stride.vec(*(np.array(row['mm'])/2000)),
            quat=stride.vec(math.cos(lean/2),0,math.sin(lean/2),0),contype='0',conaffinity='0')
    if modify:modify(tree,lean)
    return ET.tostring(tree,encoding='unicode'),H

def trial(layout,push,onset,dt,gain=.35,*,kg=10,modify=None,observe=None):
    def apply(xml,lean):
        return package_torso(xml,lean,modify)
    data=[]
    def sample(m,d):
        if not data:mass.append(float(sum(m.body_mass))-kg)
        if observe:observe(m,d)
        data.append([d.actuator_force.tolist(),d.actuator_velocity.tolist()])
    mass=[]
    result=stride.run(kg=kg,adaptive=True,step=.15,dt=dt,push=push,onset=onset,track=.09,
                      gain=gain,package=apply,ankle_height=height,sample=sample)
    if observe is None and gain==.35 and dt==.002 and onset==3.24:
        (out/f'{layout}-{push}.json').write_text(json.dumps(dict(axes=result['axes'],dt=dt,data=data)))
    weights=[v['kg'] for v in parts.values()]
    com=np.average([v['xyz'] for v in parts.values()],weights=weights,axis=0)
    return dict(result["metrics"],gain=gain,layout=layout,pushN=push,onsetS=onset,dt=dt,robotKg=mass[0],
                torsoKg=sum(weights),comMm=com.round(3).tolist())

if __name__=='__main__':
    rows=[]
    for dt in (.002,.001):
        for layout,z in [('low',261.5),('high',321.5)]:
            parts['pack']['xyz'][2]=z
            for push,t in [(0,3.24),(100,3.24),(100,3.12),(125,3.24),(125,3.12)]:
                rows.append(trial(layout,push,t,dt))
                (out/'results.json').write_text(json.dumps(rows,indent=2))
