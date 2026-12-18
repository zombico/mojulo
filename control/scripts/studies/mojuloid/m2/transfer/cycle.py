"""Free-base M2 transfer, from m2/. SI, X forward, Y left, Z up."""
import json,sys,math
from pathlib import Path
from xml.etree import ElementTree as ET
import numpy as np
import mujoco as mj
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root/'arms'),str(root/'grip')]
import sweep,contact
from sweep import study
stride=study.stride
vec=stride.vec
out=Path('out/transfer')
out.mkdir(exist_ok=True,parents=True)
lean=.09
B=stride.B
height=.834
deck=.61
reach=.335
gap=.080
walk_start=3.2
drop=12.0
end=15.
L=0.75
# Outboard rails leave a clear lane between the two supports.
def model(kg,mu,dt,instrumented=False):
    xml,H=study.package_torso(stride.build(0,lean,dt),lean,sweep.apply)
    tree=ET.fromstring(xml)
    source=ET.fromstring(contact.contact_xml(kg,mu,dt))
    world=tree.find('worldbody')
    tree.find('option').attrib.update(cone='elliptic',impratio='10',iterations='80')
    tree.find('default').append(source.find('default/default'))
    tree.find('default/default/geom').set('type','box')
    tree.remove(tree.find('equality'));tree.append(source.find('equality'))
    for side,arm in zip('LR',source.findall('worldbody/body')[:2]):
        ref=tree.find(".//body[@name='shoulder"+side+"']")
        fore=ref.find('body')
        fore.remove(fore.findall('geom')[-1]) # replace captive pin mass
        donor=arm.find('body')
        fore.append(donor.findall('geom')[-1])
        wrist=donor.find('body')
        if instrumented:
            # Reserve optical head, cable, bridge buttons and brackets per hand.
            ET.SubElement(wrist,'geom',type='box',mass='.125',size='.014 .012 .02',
                          pos='.058 0 -.195',contype='0',conaffinity='0')
        fore.append(wrist)
        j=wrist.find('joint');j.attrib.update(armature='.006',damping='.1')
        ET.SubElement(tree.find('actuator'),'motor',name=j.get('name'),joint=j.get('name'),ctrlrange='-5.5 5.5')
        ET.SubElement(wrist,'site',name='hold'+side,pos='0 0 -.225')
        for slide in wrist.findall('body/joint'):slide.set('armature','0')
    world.append(source.find("worldbody/body[@name='load']"))
    for g in tree.findall('.//geom'):
        if g.get('name','').startswith(('pad','tab','bin')):
            g.attrib.update(solref='.004 1',solimp='.96 .99 .001')
    for name,x in [('pickup',reach),('place',reach+L)]:
        for k in [-1,1]:
            ET.SubElement(world,'geom',name=name+str(k),type='box',pos=vec(x,k*.236,deck/2),size=vec(.068,.022,deck/2))
    return mj.MjModel.from_xml_string(ET.tostring(tree,encoding='unicode')),H

def schedule(t):
    s=lambda start,d:stride.smooth((t-start)/d)
    beta=s(1.45,.32)-s(drop+.64,.32)
    dz=gap*(1-s(.25,.75)+s(1.60,.85)-s(drop,.8)+s(drop+1.75,.85))
    x=reach+L*s(walk_start,7)
    return beta,dz,x

def plan(m,H,kg,pickupOffset=0.,stance=0.):
    ts,W,feet,zmp,preview=stride.support_path(6,1.,.15,.09,.46,.108)
    N=round(end/B)+1
    ix=np.clip(np.arange(N)-round(walk_start/B),0,len(ts)-1)
    W,feet,zmp=W[ix],feet[ix],zmp[ix]
    zmp[:,0]+=stance
    ref=mj.MjData(m);a,b=contact.A,contact.F
    l1,l2=contact.rig['thigh'],contact.rig['shin']
    J=np.zeros((3,m.nv))
    schedules=[schedule(i*B) for i in range(N)]
    def solve(com):
        q=[]
        for i,xy in enumerate(com):
            beta,dz,x=schedules[i]
            pt=xy.copy()
            for _ in range(5):
                ref.qpos[:7]=[*pt,height,math.cos(lean/2),0,-math.sin(lean/2),0]
                t=i*B
                # Keep wrist reach fixed during gait. Blend onto stationary rack coordinates at each end.
                blend=stride.smooth((t-2.2)/.9)-stride.smooth((t-10.9)/.9)
                wx=(x+(pickupOffset if t<6 else 0))*(1-blend)+(pt[0]+.36)*blend
                dx=wx-pt[0]-contact.X
                down=height+contact.Z-(deck+.18+.225+dz)
                elbow=math.acos((dx*dx+down*down-a*a-b*b)/(2*a*b))
                shoulder=math.atan2(dx,down)-math.atan2(b*math.sin(elbow),a+b*math.cos(elbow))
                for j,sign in enumerate([1,-1]):
                    fx,y,z=feet[i,j]-[pt[0],pt[1]+sign*H,height]
                    roll=math.atan2(y,-z);v=math.hypot(y,z)
                    knee=math.acos((fx*fx+v*v-l1*l1-l2*l2)/(2*l1*l2))
                    pitch=-math.atan2(fx,v)-math.atan2(l2*math.sin(knee),l1+l2*math.cos(knee))
                    ref.qpos[7+j*10:17+j*10]=[roll,pitch+lean,knee,-pitch-knee,-roll,lean-shoulder,-elbow,shoulder+elbow,.01,.01]
                ref.qpos[-7:]=[wx,pt[1],deck+.07+dz,1,0,0,0]
                mj.mj_kinematics(m,ref);mj.mj_comPos(m,ref)
                center=(ref.subtree_com[1,:2]*m.body_subtreemass[1]+kg*beta*ref.subtree_com[-1,:2])/(m.body_subtreemass[1]+kg*beta)
                pt+=1.1*(xy-center)
            q.append(ref.qpos.copy())
        q=np.array(q);vel=np.zeros((N,m.nv))
        for i in range(1,N-1):mj.mj_differentiatePos(m,vel[i],2*B,q[i-1],q[i+1])
        acc=np.gradient(vel,B,axis=0)
        ff=[];cop=[]
        for i in range(N):
            ref.qpos[:]=q[i];ref.qvel[:]=vel[i];mj.mj_forward(m,ref);ref.qacc[:]=acc[i]
            f=np.empty(m.nv);mj.mj_rne(m,ref,1,f)
            for side in 'LR':
                mj.mj_jacSite(m,ref,J,None,m.site('hold'+side).id)
                f+=J.T@f[-6:-3]*(schedules[i][0]/2)
            F=f[:3];M=ref.xmat[1].reshape(3,3)@f[3:6]+np.cross(q[i,:3],F)
            xy=np.array([-M[1],M[0]])/F[2];cop.append(xy)
            for j,side in enumerate('LR'):
                pos=np.r_[feet[i,j,:2]+[.025+stance,0]+xy-zmp[i],0.]
                mj.mj_jac(m,ref,J,None,pos,m.body('ankle'+side).id)
                f-=J.T@(F*W[i,j])
            ff.append(f[6:26]-ref.qfrc_passive[6:26])
        return q,vel,np.array(ff),np.array(cop)
    com=preview(zmp)
    for _ in range(2):
        q,v,ff,cop=solve(com);com+=preview(zmp-cop)
    return q,v,ff,feet

def run(name,kg,mu,target,dt,sensors=None,out=out):
    m,H=model(kg,mu,dt,sensors is not None)
    if sensors:
        policy=sensors.policy
        if policy.reason:raise ValueError(policy.reason)
        estimate=policy.mass
        planner,_=model(estimate,.3,dt,True)
        q,v,ff,feet=plan(planner,H,estimate,policy.offset/1000,.007)
    else:
        estimate=kg
        q,v,ff,feet=plan(m,H,kg)
    d=mj.MjData(m);d.qpos[:]=q[0];d.qpos[-7:]=[reach,0,deck+.07,1,0,0,0]
    if sensors:d.qpos[-7]+=sensors.trueOffset
    slides=[14,15,24,25];d.qpos[np.array(slides)+1]=0
    mj.mj_forward(m,d)
    idx=m.actuator_trnid[:,0]-1
    kp=np.array([1900,1800,1700,2200,1750,900,660,140,0,0]*2)
    kd=np.array([65,70,56,30,23,36,24,3,0,0]*2)
    sense=['soleL','soleR','padL0','padL1','padR0','padR1','pickup-1','pickup1','place-1','place1']
    ids={m.geom(key).id:i for i,key in enumerate(sense)}
    forces=np.zeros(10);support=np.ones(2)*.5
    f=np.empty(6);effort=40.;engaged=False;placed=False
    frames=[];data=[];delta=np.zeros(2);cp=0
    axes=[m.actuator(i).name for i in range(m.nu)]
    clipped=np.zeros(m.nu);unexpected=set();minGrip=1e6;minHeight=1e6
    land=[];off=np.zeros(2);reason=''
    for tick in range(round(end/dt)):
        t=tick*dt;u=t/B;i=int(u);p=u-i
        interp=lambda a:a[i]*(1-p)+a[i+1]*p
        goal=interp(q);speed=interp(v)
        cp+=dt/.025*((d.qpos[1]-goal[1])+.28*(d.qvel[1]-speed[1])-cp)
        for leg in range(2):
            flying=feet[i,leg,2]>.111 and forces[leg]<5
            offset=np.clip(.35*math.copysign(max(0,abs(cp)-.012),cp),-.025,.025) if flying else 0.
            rate=np.clip((offset-delta[leg])/(.065 if flying else .18),-.48,.48)
            delta[leg]+=dt*rate
            for k,sign in [(0,1),(4,-1)]:
                goal[7+10*leg+k]+=sign*delta[leg]/.72
                speed[6+10*leg+k]+=sign*rate/.72
        tau=interp(ff)+kp*(goal[7:27]-d.qpos[7:27])+kd*(speed[6:26]-d.qvel[6:26])
        shift=np.clip(1.9*(d.qpos[:2]-goal[:2])+.49*(d.qvel[:2]-speed[:2]),[-.072,-.043],[.072,.043])
        for j in range(2):
            F=(m.body_subtreemass[1]+estimate*schedule(t)[0])*9.81*support[j]
            tau[10*j+3]+=F*shift[0]
            tau[10*j+4]-=F*shift[1]
        d.ctrl[:]=tau[idx]
        if sensors:
            if tick%round(.005/dt)==0:
                sensors.read(t,m,d,forces)
                if policy.reason:
                    reason=policy.reason
                    break
            normal=sensors.packet.pads
            engaged,placed=policy.engaged,policy.placed
        else:
            normal=forces[2:6]
            if t>drop and sum(forces[8:])>kg*7:placed=True
        if 1.05<t<drop+1.2 and not placed:
            if sensors:
                if engaged and tick%round(.005/dt)==0:
                    effort=np.clip(effort+np.clip(.65*(policy.target-effort)+.08*(policy.target-np.mean(normal)),-14,14),40,138)
            else:
                engaged=engaged or min(normal)>.3
                if engaged:effort=np.clip(effort+.018*(target-np.mean(normal))*dt/.001,40,140)
            d.qfrc_applied[slides]=effort if engaged else 1.4
        else:d.qfrc_applied[slides]=np.where(d.qpos[np.array(slides)+1]>.00005,-1.4,0)
        mj.mj_step(m,d)
        forces.fill(0)
        for j,c in enumerate(d.contact):
            pair=sorted(m.geom(g).name for g in c.geom)
            if not ((pair[0]=='floor' and pair[1].startswith('sole')) or
                    (pair[0].startswith('pad') and pair[1].startswith('tab')) or
                    (pair[0]=='bin' and pair[1].startswith(('pickup','place')))):
                unexpected.add(tuple(pair))
            if pair[0].startswith('pad') and not pair[1].startswith('tab'):continue
            mj.mj_contactForce(m,d,j,f)
            for g in c.geom:
                if g in ids:forces[ids[g]]+=f[0]
        support+=(forces[:2]/max(1,sum(forces[:2]))-support)*dt/.024
        clipped+=dt*(np.abs(d.ctrl)>m.actuator_ctrlrange[:,1])
        for j in range(2):
            if forces[j]<5:off[j]+=dt
            elif forces[j]>25:
                if off[j]>.08:land.append('LR'[j])
                off[j]=0
        if 2.6<t<drop:
            minGrip=min(minGrip,min(forces[2:6]))
            minHeight=min(minHeight,d.qpos[-5]-deck-.07)
        data.append([d.actuator_force.copy(),d.actuator_velocity.copy()])
        if tick%round(.02/dt)==0:
            frames.append([t,*d.qpos,*forces])
        if d.qpos[2]<.6 or d.qpos[-5]<.4:reason='fall'
        elif not sensors and 1.6<t<2.5 and deck+.07+schedule(t)[1]-d.qpos[-5]>.008:reason='lost grip'
        elif not sensors and t>=2.5 and t<drop and (d.qpos[-5]<deck+.115 or sum(normal)<10):reason='lost grip'
        elif t>=drop+1.15 and not placed:reason='no destination support'
        if reason:break
    a=np.array(data)
    a.astype('<f8').tofile(out/(name+'.bin'))
    summary=dict(name=name,kg=kg,mu=mu,target=target,dt=dt,axes=axes,robotKg=float(m.body_subtreemass[1]),
        steps=''.join(land),reason=reason,placed=placed,unexpected=sorted(unexpected),clipped=clipped.round(5).tolist(),
        peakNm=np.max(abs(a[:,0]),axis=0).round(4).tolist(),rmsNm=np.sqrt(np.mean(a[:,0]**2,axis=0)).round(4).tolist(),
        minGripN=float(minGrip) if minGrip<1e6 else None,clearanceMm=float(minHeight*1000) if minHeight<1e6 else None,
        travelMm=float((d.qpos[-7]-reach)*1000),finalSpeed=float(np.linalg.norm(d.qvel[:3])),
        finalSupportN=float(sum(forces[8:])),finalGripN=float(sum(normal)))
    if sensors:
        summary.update(massEstimate=estimate,offsetEstimate=policy.offset,offsetMm=1000*sensors.trueOffset,
                       events=policy.events,adaptive=policy.adaptive,finalTarget=policy.target)
    print(summary,flush=True)
    if sensors:summary['observations']=sensors.history
    summary['frames']=np.round(frames,6).tolist()
    (out/(name+'.json')).write_text(json.dumps(summary))

cases=[('base',3,.45,60),('shared',6,.45,80),('slick',6,.12,40),('boost',6,.12,135)]
if __name__=='__main__':
    import multiprocessing
    jobs=[(name+suffix,kg,mu,target,dt) for suffix,dt in [('',.001),('-fine',.0005)] for name,kg,mu,target in cases]
    with multiprocessing.Pool(4) as pool:pool.starmap(run,jobs,chunksize=1)
