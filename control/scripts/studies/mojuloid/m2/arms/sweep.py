"""Matched carry tests from the raised-pack M2. Run in m2/."""
import sys,json,math
from pathlib import Path
import numpy as np
from xml.etree import ElementTree as ET
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'torso'))
import study
out=Path('out/arms')
spec=json.loads(Path('../rs04.json').read_text())
rig=study.stride.r

def run(case):
    oem,kg,dt,push=case
    data=[];frames=[];axes=[]
    def sample(m,d):
        if not axes:axes.extend(m.actuator(i).name for i in range(m.nu))
        data.append([d.actuator_force.tolist(),d.actuator_velocity.tolist()])
        if len(data)%round(.02/dt)==0:
            frames.append([round(float(d.joint(j+s).qpos[0]),5) for s in 'LR' for j in ('shoulder','elbow')])
    r=study.trial('high',push,3.24,dt,kg=kg,modify=apply if oem else None,observe=sample)
    a=np.array(data)
    duty={name:dict(peak=float(max(abs(f))),rms=float(np.mean(f*f)**.5),
                    rpm=float(max(abs(v))*30/math.pi)) for name,f,v in zip(axes,a[:,0].T,a[:,1].T)}
    stable=r['fall'] is None and r['steps']=='RLRLRL' and r['payloadTravel']>.65 and r['finalSpeed']<.03 and r['gripErrorMm']<1 and not r['otherContacts'] and not r['clippedSeconds']
    rated=all(v['rms']<=spec['ratedNm'] and v['peak']<=spec['peakNm'] and v['rpm']<=spec['ratedRpm'] for k,v in duty.items() if oem or not k.startswith(('shoulder','elbow')))
    name=f'{"oem" if oem else "ref"}-{kg}-{push}-{round(dt*1000)}'
    a.astype('<f8').tofile(out/(name+'.bin'))
    (out/(name+'.json')).write_text(json.dumps(dict(r,oem=oem,axes=axes,duty=duty,stable=stable,rated=rated,name=name,frames=frames)))
    return name

def apply(tree,lean):
    links=json.loads((out/'links.json').read_text())
    root=tree.find(".//body[@name='root']")
    vec=study.stride.vec
    w=rig['shoulder'];a=rig['upper'];h=rig['chest']
    motor=spec['massG']/1000
    for side,k in [('L',1),('R',-1)]:
        upper=root.find("body[@name='shoulder"+side+"']")
        fore=upper.find("body[@name='elbow"+side+"']")
        for body in (upper,fore):
            body.find('geom').set('mass','0')
            limit=spec['peakNm']
            tree.find("actuator/motor[@name='"+body.get('name')+"']").set('ctrlrange',vec(-limit,limit))
        def lump(body,p,kg,size=None):
            x,y,z=p
            if body is root:
                c,s=math.cos(lean),math.sin(lean)
                x,z=c*x+s*z,h+c*z-s*x
            else:
                y-=k*w
                if body is fore:z+=a
            common=dict(pos=vec(x,y,z),mass=str(kg),contype='0',conaffinity='0')
            if size:ET.SubElement(body,'geom',type='box',size=vec(*size),**common)
            else:ET.SubElement(body,'geom',type='cylinder',size='.060 .028',zaxis='0 1 0',**common)
        lump(root,[0,k*(w-.079),0],motor)
        lump(upper,[0,k*(w-.031),-a],motor)
        for name,body,size in [('mount',root,(.06,.01,.10)),('upper',upper,(.03,.003,a/2)),('fore',fore,(.027,.003,rig['fore']/2))]:
            row=links[name+side]
            lump(body,np.array(row['com'])/1000,row['kg'],size)
        lump(upper,[0,k*(w-.048),-a/2],.12,(.02,.01,.1))
        lump(fore,[0,k*w,-a-rig['fore']],.20,(.025,.02,.025))

if __name__=='__main__':
    import multiprocessing
    cases=[(o,k,.002,0) for o in [False,True] for k in [6,10,14,16,17,18,19,20,22,24]]
    cases.extend((o,k,.001,0) for o in [False,True] for k in [10,16,17,18,19,20])
    cases.extend((o,10,dt,100) for o in [False,True] for dt in [.002,.001])
    if '--resume' in sys.argv:
        cases=[c for c in cases if not (out/f'{"oem" if c[0] else "ref"}-{c[1]}-{c[3]}-{round(c[2]*1000)}.json').exists()]
    with multiprocessing.Pool(4) as pool:pool.map(run,cases,chunksize=1)
