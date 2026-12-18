"""Offline M40 study. Run with the pick model and plan in this directory."""
import json,xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np
import mujoco as mj
# A different drive needs corresponding actuator parameters and a new pickup model.
plan=json.load(open('plan.json'))
if plan['version']!=1 or plan['units']!='mm' or any(plan['drive'][k]!=v for k,v in dict(teeth=40,module=1,travel=25).items()):
    raise ValueError('Expected the M40 drive and millimetre plan')
tree=ET.parse('pick.xml')
world=tree.find('worldbody')
world.remove(world.find("body[@name='object']"))
def vec(a,scale):return ' '.join(str(v*scale) for v in a)
for w in plan['walls']:
    ET.SubElement(world,'geom',type='box',size=vec(w['size'],.0005),pos=vec(w['at'],.001))
jobs=plan['cycles']
for i,c in enumerate(jobs):
    body=ET.SubElement(world,'body',name=f'load{i}',pos=vec([-350,150*i,c['size'][2]/2],.001))
    ET.SubElement(body,'freejoint')
    ET.SubElement(body,'geom',type='box',size=vec(c['size'],.0005),mass=str(c['grams']/1000),friction='0.7 0.005 0.0001')
tree.write('sort.xml')
m=mj.MjModel.from_xml_path('sort.xml')
d=mj.MjData(m)
d.qpos[:4]=[plan['home']/1000,-.075,.025,.025]
frames=[];checks=[]
def state(i):
    b=d.body(f'load{i}')
    return [*np.round(1000*b.xpos,4),*np.round(b.xquat,7)]
def inspect(i):
    c=jobs[i];b=d.body(f'load{i}')
    radius=abs(b.xmat.reshape(3,3))@(np.array(c['size'])/2)
    x,y,h=b.xpos*1000
    inside=abs(x-c['target'])+radius[0]<27 and abs(y)+radius[1]<27 and abs(h-radius[2])<1 and b.xmat[8]>.99
    return bool(inside and np.linalg.norm(d.qvel[4+6*i:10+6*i])<.01)
for i,c in enumerate(jobs):
    # External replenishment once per cycle. No pose writes after feeding.
    d.qpos[4+i*7:11+i*7]=[plan['pickup']/1000,0,c['size'][2]/2000,1,0,0,0]
    d.qvel[4+i*6:10+i*6]=0
    mj.mj_forward(m,d)
    start=len(frames);clearance=1000;held=False
    for phase,X,Z in c['route']:
        x=X/1000;z=Z/1000-.25
        loaded=phase in ['close','lift','transfer','lower']
        for j in range(200):
            for _ in range(20):
                q=d.qpos;v=d.qvel
                d.ctrl[:]=[1400*(x-q[0])-8*v[0],2300*(z-q[1])+9.81*(.662+(c['grams']/1000 if loaded else 0)), -.045 if loaded else .075]
                mj.mj_step(m,d)
                if phase=='transfer':
                    b=d.body(f'load{i}')
                    clearance=min(clearance,1000*b.xpos[2]-abs(b.xmat[6:9])@np.array(c['size'])/2-16)
            mj.mj_forward(m,d)
            frames.append([i,phase,*np.round([q[0]*1000,250+q[1]*1000,q[2]*1000,q[3]*1000],4),*[state(k) for k in range(i+1)]])
            if phase=='close':
                if j>=31 and abs(v[2])<.002:break
            elif phase=='release':
                if j>=32 and q[2]>.024:break
            elif j>=9 and max(abs(q[0]-x),abs(q[1]-z))<.001 and max(abs(v[0]),abs(v[1]))<.004:break
        else:raise RuntimeError((phase,q[:4]))
        if phase=='lower':
            # Check contact with both pads immediately before release.
            body=m.body(f'load{i}').id
            touched=set()
            for contact in d.contact:
                a,b=contact.geom
                if m.geom_bodyid[b]==body:a,b=b,a
                if m.geom_bodyid[a]==body and contact.dist<=0:touched.add(m.geom(b).name)
            held={'left_pad','right_pad'}<=touched
    record=dict(held_before_release=held,item=c['id'],bin=c['bin'],start=start,end=len(frames)-1,
                final_mm=state(i)[:3],min_transfer_clearance_mm=round(float(clearance),3),
                settled=[inspect(k) for k in range(i+1)],home_error_mm=round(float(max(abs(q[0]*1000-plan['home']),abs(q[1]*1000+75))),3))
    print(record);checks.append(record)
if not all(c['held_before_release'] and all(c['settled']) and c['min_transfer_clearance_mm']>0 and c['home_error_mm']<1 for c in checks):
    raise RuntimeError('Failed delivery, clearance or return')
Path('run.json').write_text(json.dumps(dict(engine=mj.__version__,dt=.02,checks=checks,frames=frames),separators=(',',':')))
