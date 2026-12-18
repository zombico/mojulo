"""Replace the reference pelvis mass, separate roll and pitch and record matched tests."""
import sys, math, json
from pathlib import Path
from xml.etree import ElementTree as ET
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
import stride

cfg=json.loads(Path("design.json").read_text())
spec=json.loads(Path(cfg["candidate"]).read_text())
mass=json.loads(Path("out/mass.json").read_text())
H=cfg["halfTrackMm"]*.001
pitch=H-cfg["pitchInsetMm"]*.001
motor_kg=spec["massG"]*.001
module_kg=4*motor_kg+sum(o["kg"] for o in mass.values())+cfg["allowanceKg"]

def package(xml,lean):
    tree=ET.fromstring(xml)
    base=tree.find(".//body[@name='root']")
    pelvis=base.find("geom[@name='pelvis']")
    pelvis.set('mass',str(cfg['allowanceKg']))
    pelvis.set('size',stride.vec(.085,H,.064))
    def lump(body,xyz,kg,size,kind='box',axis=None):
        # CAD frame is level at the reference trunk lean. Use simplified inertia primitives.
        x,y,z=xyz
        if body is not base:y-=math.copysign(H,y)
        c,s=math.cos(lean),math.sin(lean)
        if body.get('name') in ('hipL','hipR'):c,s=1,0
        g=ET.SubElement(body,'geom',type=kind,size=stride.vec(*size),mass=str(kg),
            pos=stride.vec(c*x+s*z,y,c*z-s*x),contype='0',conaffinity='0')
        if axis:g.set('zaxis',axis)
    def plate(body,key,size):
        item=mass[key]
        lump(body,np.array(item['comMm'])*.001,item['kg'],size)
    plate(base,'carrier',(.003,H+.062,.062))
    contact=ET.SubElement(tree,'contact')
    for side,k in [('L',1),('R',-1)]:
        # The added roll stage makes the co-located thigh a grandchild. Preserve the original parent collision filter.
        ET.SubElement(contact,'exclude',body1='root',body2='hip'+side)
        hip=base.find("body[@name='hip"+side+"']")
        pos=list(base).index(hip)
        roll=hip.find("joint[@name='hipRoll"+side+"']")
        hip.remove(roll)
        base.remove(hip)
        mid=ET.Element('body',name='yoke'+side,pos=stride.vec(0,k*H,0))
        base.insert(pos,mid)
        mid.append(roll)
        hip.set('pos','0 0 0')
        mid.append(hip)
        roll_x=(cfg['rollSeatX']-spec['interfaces'][1]['z'])*.001
        lump(base,(roll_x,k*H,0),motor_kg,(.060,.028),'cylinder',roll.get('axis'))
        lump(mid,(0,k*pitch,0),motor_kg,(.060,.028),'cylinder','0 1 0')
        plate(mid,'yoke'+side,(.07,.04,.045))
        plate(hip,'tab'+side,(.02,.004,.08))
    return ET.tostring(tree,encoding="unicode"),H

def trial(mode,push,onset,dt):
    buf=[]
    def collect(m,d):
        buf.append([*d.actuator_force,*[d.joint(axis+side).qpos[0] for side in 'LR' for axis in ('hipRoll','hip')]])
    result=stride.run(kg=10,step=.15,push=push,onset=onset,dt=dt,sample=collect,
        track=.09 if mode=='m2' else .106,package=None if mode=='reference' else package)
    a=np.array(buf)
    metrics=result['metrics']
    duty={}
    for i,name in enumerate(result['axes']):
        if name.startswith('hip'):
            x=np.abs(a[:,i])
            duty[name]=dict(peakNm=round(float(max(x)),3),rmsNm=round(float(np.mean(x*x)**.5),3),
                aboveRatedS=round(float(sum(x>spec['ratedNm'])*dt),4))
    poses=np.rad2deg(a[:,-4:])
    if mode=='m2' and dt==.002 and onset==3.24:
        key='recovery' if push else 'carry'
        # These joint coordinates are relative to a torso leaning back by 0.09 rad.
        poses4=poses[9::10].copy()
        poses4[:,[1,3]]-=math.degrees(.09)
        Path('out/'+key+'.json').write_text(json.dumps(poses4.round(3).tolist()))
    return dict(model=mode,pushN=push,onsetS=onset,dt=dt,fallS=metrics['fall'],steps=metrics['steps'],
        travelM=metrics['payloadTravel'],contacts=metrics['otherContacts'],duty=duty,
        anglesDeg=[poses.min(0).round(2).tolist(),poses.max(0).round(2).tolist()])

if __name__=='__main__':
    print('Package mass kg',module_kg)
    rows=[trial(mode,p,t,dt) for dt in (.002,.001) for mode in ('reference','narrow-only','m2')
          for p,t in [(0,3.24),(125,3.24),(125,3.12)]]
    Path('out/trials.json').write_text(json.dumps(rows,indent=2)+'\n')
