"""Offline articulated M40 study. Run with the pick model and plan in this directory."""
import sys,json,xml.etree.ElementTree as ET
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
arm=plan['arm']
a,b=arm['links'];offset=arm['tool']
balance='--balanced' in sys.argv
old=world.find("body[@name='carriage_x']")
tool=old.find("body[@name='carriage_z']")
world.remove(old)
sub=ET.SubElement
sx,sz=arm['origin']
sub(world,'geom',type='box',pos=vec([sx,146,sz/2],.001),size=vec([25,19,sz/2],.001),name='stand')
act=tree.find('actuator')
jaw=act[-1]
act.clear()
def pivot(parent,name,xyz,index):
    root=sub(parent,'body',name=name,pos=vec(xyz,.001))
    sub(root,'joint',name=name,type='hinge',axis='0 -1 0',range=vec(arm['limits'][index],1),limited='true',armature=str([.018,.009,.004][index]),damping='.08')
    sub(act,'motor',joint=name,name=name,ctrlrange='-12 12',ctrllimited='true')
    return root
def link(root,length,mass):
    sub(root,'geom',type='capsule',fromto=vec([0,0,0,length,0,0],.001),size='.018',mass=str(mass))
upper=pivot(world,'shoulder',[sx,100,sz],0)
link(upper,a,.24)
sub(upper,'geom',type='cylinder',pos=vec([a,0,0],.001),size='.026 .021',euler='1.570796 0 0',mass='.32')
if balance:
    link(upper,-85,.05)
    sub(upper,'geom',type='box',size='.023 .02 .022',pos='-.085 0 0',mass='.55')
fore=pivot(upper,'elbow',[a,-46,0],1)
link(fore,b,.19)
sub(fore,'geom',type='sphere',size='.02',pos=vec([b,0,0],.001),mass='.16')
wrist=pivot(fore,'wrist',[b,0,0],2)
act.append(jaw)
sub(wrist,'geom',type='capsule',fromto=vec([0,0,0,0,-54,0],.001),size='.012',mass='.08')
tool.remove(tool.find('joint'))
tool.set('pos',vec([0,-54,-offset],.001))
wrist.append(tool)
for w in plan['walls']:
    ET.SubElement(world,'geom',type='box',size=vec(w['size'],.0005),pos=vec(w['at'],.001))
jobs=plan['cycles']
for i,c in enumerate(jobs):
    body=ET.SubElement(world,'body',name=f'load{i}',pos=vec([-350,150*i,c['size'][2]/2],.001))
    ET.SubElement(body,'freejoint')
    ET.SubElement(body,'geom',type='box',size=vec(c['size'],.0005),mass=str(c['grams']/1000),friction='0.7 0.005 0.0001')
tree.write('arm.xml')
m=mj.MjModel.from_xml_path('arm.xml')
d=mj.MjData(m)
d.qpos[:5]=[*plan['initial'],.025,.025]
peak=np.zeros(3);speed=np.zeros(3);hits=set()
robot={m.body(name).id for name in ('shoulder','elbow','wrist','carriage_z','left','right')}
kp=np.array([380,240,65]);kd=np.array([14,6,1.4])
frames=[];checks=[]
def state(i):
    b=d.body(f'load{i}')
    return [*np.round(1000*b.xpos,4),*np.round(b.xquat,7)]
def inspect(i):
    c=jobs[i];b=d.body(f'load{i}')
    radius=abs(b.xmat.reshape(3,3))@(np.array(c['size'])/2)
    x,y,h=b.xpos*1000
    inside=abs(x-c['target'])+radius[0]<27 and abs(y)+radius[1]<27 and abs(h-radius[2])<1 and b.xmat[8]>.99
    return bool(inside and np.linalg.norm(d.qvel[5+6*i:11+6*i])<.01)
for i,c in enumerate(jobs):
    # External replenishment once per cycle. No pose writes after feeding.
    d.qpos[5+i*7:12+i*7]=[plan['pickup']/1000,0,c['size'][2]/2000,1,0,0,0]
    d.qvel[5+i*6:11+i*6]=0
    mj.mj_forward(m,d)
    start=len(frames);clearance=1000;held=False
    for motion in c['motion']:
        phase=motion['phase']
        targets=np.array(motion['samples'])
        loaded=phase in ['close','lift','transfer','lower']
        for lo,hi in zip(targets,targets[1:]):
            vel=(hi-lo)/plan['sampleSeconds']
            for step in range(20):
                q=d.qpos;v=d.qvel
                target=lo+(hi-lo)*step/20
                torque=kp*(target-q[:3])+kd*(vel-v[:3])+d.qfrc_bias[:3]
                d.ctrl[:3]=torque
                d.ctrl[3]=-.045 if loaded else .075
                peak=np.maximum(peak,abs(torque));speed=np.maximum(speed,abs(v[:3]))
                mj.mj_step(m,d)
                for con in d.contact:
                    g1,g2=con.geom
                    u,w=m.geom_bodyid[[g1,g2]]
                    if (u in robot and w in robot) or (u in robot and not w) or (w in robot and not u):
                        hits.add((m.body(u).name,m.body(w).name))
                if phase=='transfer':
                    b=d.body(f'load{i}')
                    clearance=min(clearance,1000*b.xpos[2]-abs(b.xmat[6:9])@np.array(c['size'])/2-16)
            mj.mj_forward(m,d)
            x,_,z=d.body('carriage_z').xpos*1000
            frames.append([i,phase,*np.round([x,z,q[3]*1000,q[4]*1000],4),*[state(k) for k in range(i+1)],list(np.round(q[:3],7)),list(np.round(torque,4))])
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
                settled=[inspect(k) for k in range(i+1)],home_error_mm=round(float(max(abs(x-plan['home']),abs(z-175))),3))
    print(record);checks.append(record)
print(peak,speed,hits)
if hits or max(peak)>=12 or not all(c['held_before_release'] and all(c['settled']) and c['min_transfer_clearance_mm']>0 and c['home_error_mm']<1 for c in checks):
    raise RuntimeError('Failed delivery, clearance or return')
Path('balanced.json' if balance else 'run.json').write_text(json.dumps(dict(peakNm=list(peak),maxRadSec=list(speed),balanced=balance,engine=mj.__version__,dt=.02,checks=checks,frames=frames),separators=(',',':')))
