"""Apply the leg mass book to the M2 gait. Run from m2, after pelvis.py and lower.py."""
import json,sys,math
from pathlib import Path
from xml.etree import ElementTree as ET
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import walk
from walk import stride
out=Path("out/legs")
book=json.loads((out/"links.json").read_text())
height=.108
K=-stride.r['thigh']
A=K-stride.r['shin']
allowance=.32  # fasteners, cable and sensor allowance per side

def package(xml,lean):
    xml,H=walk.package(xml,lean)
    tree=ET.fromstring(xml)
    for side,k in [('L',1),('R',-1)]:
        thigh=tree.find(".//body[@name='hip"+side+"']")
        shin=thigh.find("body[@name='knee"+side+"']")
        foot=shin.find("body[@name='ankle"+side+"']")
        # Keep the reference limb collision proxies, replacing their assigned inertia.
        for body in [thigh,shin]:
            for g in body.findall('geom'):
                if g.get('type')=='capsule':g.set('mass','0')
                else:body.remove(g)
        bridge=ET.Element('body',name='bridge'+side,pos=foot.get('pos'))
        joint=foot.find("joint[@name='ankle"+side+"']")
        foot.remove(joint)
        bridge.append(joint)
        shin.remove(foot)
        foot.set('pos','0 0 0')
        bridge.append(foot)
        shin.append(bridge)
        ET.SubElement(tree.find('contact'),'exclude',body1='knee'+side,body2='ankle'+side)
        def inertia(body,xyz,kg,size,axis=None):
            x,y,z=xyz
            origin=0 if body is thigh else K if body is shin else A
            g=ET.SubElement(body,'geom',type='cylinder' if axis else 'box',
                pos=stride.vec(x,y-k*H,z-origin),size=stride.vec(*size),mass=str(kg),contype='0',conaffinity='0')
            if axis:g.set('zaxis',axis)
        for name,body,size in [('thigh',thigh,(.027,.003,.19)),('shin',shin,(.027,.003,.204)),
                              ('bridge',bridge,(.06,.035,.057)),('foot',foot,(.125,.061,.01))]:
            row=book[name+side]
            inertia(body,np.array(row['comMm'])/1000,row['kg']+allowance/4,size)
        for body,p,axis in [(thigh,(0,k*.118,K),'0 1 0'),(shin,(0,k*.132,A),'0 1 0'),
                            (bridge,(.105,k*H,A),'1 0 0')]:
            inertia(body,p,walk.motor_kg,(.060,.028),axis)
        sole=foot.find("geom[@name='sole"+side+"']")
        sole.set('mass',str(book['sole'+side]['kg']))
        sole.set('pos',stride.vec(.025,0,.006-height))
        sole.set('size','.125 .061 .006')
    return ET.tostring(tree,encoding='unicode'),H

def trial(push=0,onset=3.24,dt=.002,record=False,track=.09,**options):
    forces=[]; loads=[]; replay=[]; ids={}
    def collect(m,d):
        if not ids:
            ids.update({m.geom('sole'+s).id:i for i,s in enumerate('LR')})
            ids['mass']=round(float(sum(m.body_mass))-10,5)
        zones=np.zeros(8)
        for j,c in enumerate(d.contact):
            g=max(c.geom)
            if min(c.geom)!=0 or g not in ids:continue
            f=np.zeros(6);stride.mj.mj_contactForce(m,d,j,f)
            x,y,_=d.geom_xmat[g].reshape(3,3).T@(c.pos-d.geom_xpos[g])
            zones[4*ids[g]+2*int(x>0)+int(y>0)]+=f[0]
        loads.append(zones)
        forces.append(d.actuator_force.copy())
        if record and len(forces)%round(.02/dt)==0:
            angles=[d.joint(a+s).qpos[0] for s in 'LR' for a in ['hipRoll','hip','knee','ankle','ankleRoll']]
            angles[1]-=.09;angles[6]-=.09
            replay.append(dict(q=np.round(angles,5).tolist(),zones=zones.round(1).tolist(),
                               base=d.qpos[:7].round(6).tolist()))
    result=stride.run(kg=10,adaptive=True,step=.15,dt=dt,push=push,onset=onset,track=track,
                      package=package,ankle_height=height,sample=collect,**options)
    duty={}
    for axis,values in zip(result['axes'],np.abs(forces).T):
        if axis.startswith(('hip','knee','ankle')):
            duty[axis]=[round(float(max(values)),3),round(float(np.mean(values**2)**.5),3),
                        round(float(sum(values>walk.spec['ratedNm'])*dt),4)]
    if record:
        (out/('carry.json' if not push else 'push.json')).write_text(json.dumps(replay,separators=(',',':')))
    return dict(result['metrics'],track=track,robotKg=ids['mass'],duty=duty,zoneMaxN=np.amax(loads,axis=0).round(2).tolist())

if __name__=='__main__':
    rows=[trial(p,t,dt,dt==.002 and t==3.24) for dt in [.002,.001] for p,t in [(0,3.24),(125,3.24),(125,3.12)]]
    (out/'results.json').write_text(json.dumps(rows,indent=2)+'\n')
