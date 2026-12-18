"""M2 bench transfer. SI units. Prescribed pitch joints, dynamic jaws and free load."""
import json,math,sys
from pathlib import Path
import numpy as np
import mujoco as mj
out=Path('out/grip')
out.mkdir(exist_ok=True,parents=True)
rig=json.loads(Path('../rig.json').read_text())
links=json.loads(Path('out/arms/links.json').read_text())
A,F,W=[rig[j] for j in ('upper','fore','shoulder')]
X,Z=-rig['chest']*math.sin(.09),rig['chest']*math.cos(.09)
start,end=.29,.415
base=.245
reach=.225
bench=base-reach-.180
def contact_xml(kg,mu,dt):
    arms=tabs=''
    for side,k in zip('LR',[1,-1]):
        fingers=''
        for i,s in enumerate([-1,1]):
            fingers+=f'''<body pos="{s*.029} 0 -{reach}">
              <joint name="{side}{i}" type="slide" axis="{-s} 0 0" range="0 .025" damping="35"/>
              <geom name="pad{side}{i}" type="box" size=".004 .015 .015" mass=".055" priority="1" friction="{mu} .001 .0001"/>
            </body>'''
        arms+=f'''<body pos="{X} {k*W} {Z}">
          <joint name="shoulder{side}" axis="0 1 0" armature="1000"/>
          <geom class="link" size=".027 .003 {A/2}" pos="0 {-k*.048} -.166" mass="{links['upper'+side]['kg']+.12}"/>
          <geom class="link" size=".06 .028 .06" pos="0 {-k*.031} {-A}" mass="1.42"/>
          <body pos="0 0 {-A}">
            <joint name="elbow{side}" axis="0 1 0" armature="1000"/>
            <geom class="link" size=".027 .003 {F/2}" pos="0 0 -.135" mass="{links['fore'+side]['kg']}"/>
            <geom class="link" size=".023 .022 .023" pos="0 {k*.028} {-F}" mass=".191"/>
            <body pos="0 0 {-F}">
              <joint name="wrist{side}" axis="0 1 0" armature="1000"/>
              <geom type="cylinder" size=".0375 .06925" pos="0 0 -.10325" mass="1"/>
              <geom class="link" size=".03 .03 .017" pos="0 0 -.017" mass=".14"/>
              {fingers}
            </body>
          </body>
        </body>'''
        tabs+=f'<geom name="tab{side}" type="box" pos="0 {k*W} .110" size=".015 .023 .04" mass="{kg*.02}"/>'
    equal="".join(f'<joint joint1="{s}0" joint2="{s}1" solref=".004 1" solimp=".999 .999 .001"/>' for s in "LR")
    xml=f'''<mujoco><compiler angle="radian"/>
      <option timestep="{dt}" integrator="implicitfast" cone="elliptic" impratio="10" iterations="80"/>
      <default><geom solref=".004 1" solimp=".96 .99 .001" friction=".65 .001 .0001"/>
        <default class="link"><geom type="box" contype="0" conaffinity="0"/></default>
      </default>
      <worldbody>
        <geom name="table" type="box" size=".23 .31 .02" pos=".35 0 {bench-.02}"/>
        {arms}
        <body name="load" pos="{start} 0 {bench+.07}">
          <freejoint/><geom name="bin" type="box" size=".09 .26 .07" mass="{kg*.96}"/>{tabs}
        </body>
      </worldbody><equality>{equal}</equality></mujoco>'''
    return xml

def model(kg,mu,dt):
    return mj.MjModel.from_xml_string(contact_xml(kg,mu,dt))
def smooth(t,b,d):
    p=min(1,max(0,(t-b)/d))
    return p**3*(10-15*p+6*p*p)
def path(t):
    x=start+(end-start)*smooth(t,2.3,1.)
    z=base+.084*(1-smooth(t,.1,.7)+smooth(t,1.6,.7)-smooth(t,3.3,.7)+smooth(t,4.85,.75))
    dx,dz=x-X,Z-z
    b=math.acos((dx*dx+dz*dz-A*A-F*F)/(2*A*F))
    a=math.atan2(dx,dz)-math.atan2(F*math.sin(b),A+F*math.cos(b))
    return np.array([-a,-b,a+b]*2),z
def trial(name,kg,mu,target,dt=.001,feedback=True):
    m=model(kg,mu,dt);d=mj.MjData(m)
    joints=[0,1,2,5,6,7];pads=[3,4,8,9]
    ids={m.geom('pad'+s+str(i)).id:j for j,(s,i) in enumerate((s,i) for s in 'LR' for i in range(2))}
    table=m.geom('table').id
    mass=np.empty((m.nv,m.nv));force=np.zeros(6);normal=np.zeros(4)
    placed=False;engaged=False;lost=False;effort=40.;frames=[];torques=[];speed=[];lift=slip=peak=0.;held=True
    for n in range(round(6/dt)):
        t=n*dt
        q,z=path(t);prev=path(t-dt)[0];nxt=path(t+dt)[0]
        d.qpos[joints]=q;d.qvel[joints]=(nxt-prev)/(2*dt)
        if .85<=t<4.12 and not lost and not placed:
            engaged=engaged or min(normal)>.3
            # Proxy current commands. Limit closing speed to about 42 mm/s per jaw.
            if feedback and np.mean(normal)>5:
                effort=np.clip(effort+.018*(target-np.mean(normal))*dt/.001,40,140)
            elif not feedback:effort=target
            d.qfrc_applied[pads]=effort if engaged else 1.4
        else:d.qfrc_applied[pads]=np.where(d.qpos[pads]>.00005,-1.4,0)
        mj.mj_step(m,d)
        normal.fill(0);support=0.
        for i,c in enumerate(d.contact):
            mj.mj_contactForce(m,d,i,force)
            for g in c.geom:
                if g in ids:normal[ids[g]]+=force[0]
                if g==table:support+=force[0]
        # Remove artificial tracking inertia from the inverse dynamics estimate.
        mj.mj_fullM(m,d,mass)
        mass[joints,joints]-=1000
        acc=d.qacc.copy();acc[joints]=(nxt-2*q+prev)/dt**2
        tau=(mass@acc+d.qfrc_bias-d.qfrc_constraint)[joints]
        torques.append(tau);speed.append((nxt-prev)/(2*dt))
        pos=d.qpos[-7:].copy()
        h=pos[2]-bench-.07
        lift=max(lift,h);peak=max(peak,max(normal))
        if t>3.3 and support>5:placed=True
        if not placed and 1.6<t<4 and z-base-h>.008:lost=True
        if 2.25<t<3.35:
            slip=max(slip,abs(h-(z-base)))
            held=held and support<1.
        if n%round(.02/dt)==0:
            frames.append(np.round([t,*q[:3],*d.qpos[pads],*pos,*normal,support,effort],6).tolist())
    success=bool(not lost and held and slip<.005 and abs(pos[0]-end)<.005 and abs(h)<.002 and support>kg*9 and max(normal)<1)
    a=np.array(torques)
    r=dict(name=name,kg=kg,mu=mu,target=target,feedback=feedback,dt=dt,success=success,liftMm=lift*1000,
           slipMm=slip*1000,travelMm=(pos[0]-start)*1000,peakN=peak,peakNm=np.max(abs(a),axis=0).tolist(),
           rmsNm=np.mean(a*a,axis=0).__pow__(.5).tolist(),frames=frames)
    print(name,dt,success,*[round(r[k],3) for k in ('liftMm','slipMm','travelMm','peakN')],np.round(r['peakNm'][:3],2),flush=True)
    if dt==.001:np.stack([a,speed],axis=1).astype('<f8').tofile(out/(name+'.bin'))
    return r
if __name__=='__main__':
    cases=[('light',3,.45,40),('dry',6,.45,80),('slick',6,.12,40),('boost',6,.12,135),('over',10,.45,100)]
    runs=[trial(*case,dt) for dt in (.001,.0005) for case in cases]
    (out/'contact.json').write_text(json.dumps(runs))
