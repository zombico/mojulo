from carry import *
import xml.etree.ElementTree as ET
from math import cos,sin,acos,atan2,hypot,pi
B=.01
def build(kg,lean,dt):
    root=ET.fromstring(model(kg));root.find('option').set('timestep',str(dt))
    act=root.find('actuator')
    for side in 'LR':
        for key,axis,cap in [('hip',vec(cos(lean),0,-sin(lean)),95),('ankle','1 0 0',68)]:
            link=root.find(".//body[@name='"+key+side+"']")
            name=key+'Roll'+side
            link.insert(0 if key=='hip' else 1,ET.Element('joint',name=name,axis=axis,range='-.65 .65'))
            add(act,'motor',joint=name,name=name,ctrlrange=vec(-cap,cap))
    return tostring(root,encoding='unicode')

def smooth(u):
    u=min(1,max(0,u))
    return u**3*(10-15*u+6*u*u)
def support_path(n,T,step,track,ds,ankle_height):
    # Mid-stance pressure transfers, followed by a level-foot swing.
    N=round((4.4+n*T+ds*T)/B)+1
    ts=np.arange(N)*B
    feet=np.zeros((N,2,3));feet[:,:,1]=[track,-track];feet[:,:,2]=ankle_height
    weight=np.zeros(N)
    for i,t in enumerate(ts):
        u=(t-.65)/T;j=int(np.floor(u));p=u-j
        if j<0:weight[i]=.5;continue
        if j>=n:
            feet[i,:,0]=(n-1)*step
            weight[i]=(j%2)+(0.5-j%2)*smooth((u-n)/ds);continue
        new=1-j%2;prev=j%2 if j else .5
        weight[i]=prev+(new-prev)*smooth(p/ds)
        swing=1-j%2
        foot=(p-ds)/(1-ds);f=smooth(foot)
        feet[i,1-swing,0]=j*step
        feet[i,swing,0]=(max(0,j-1)*(1-f)+min(n-1,j+1)*f)*step
        feet[i,swing,2]+=.046*(sin(pi*max(0,foot))**2)
    W=np.stack((weight,1-weight),axis=1)
    zmp=(feet[:,:,:2]*W[:,:,None]).sum(1)+[.025,0]
    # Symmetric preview kernel of the linear inverted pendulum.
    def preview(pressure):
        v=np.arange(-250,251)*B;K=np.exp(-abs(v)*math.sqrt(9.81/.85));K/=K.sum()
        return np.stack([np.convolve(np.pad(c,250,mode='edge'),K,'valid') for c in pressure.T],axis=1)
    return ts,W,feet,zmp,preview

def plan(m,kg,lean,n=6,T=1.,step=.115,track=.106,ds=.46,hip_spacing=s,ankle_height=r['ankle']):
    ts,W,feet,zmp,preview=support_path(n,T,step,track,ds,ankle_height)
    N=len(ts)
    ref=mj.MjData(m)
    l1,l2=r['thigh'],r['shin']
    height=.791+(ankle_height-r['ankle'])
    ang=.30
    def ik(xy,ft):
        ref.qpos[:7]=[*xy,height,cos(lean/2),0,-sin(lean/2),0]
        for i,sign in enumerate([1,-1]):
            dx,dy,dz=ft[i]-[xy[0],xy[1]+sign*hip_spacing,height]
            roll=atan2(dy,-dz);v=hypot(dy,dz)
            knee=acos((dx*dx+v*v-l1*l1-l2*l2)/(2*l1*l2))
            pitch=-atan2(dx,v)-atan2(l2*sin(knee),l1+l2*cos(knee))
            ref.qpos[7+7*i:14+7*i]=[roll,pitch+lean,knee,-pitch-knee,-roll,lean-ang,ang-pi/2]
        if kg:
            X,Z=wrist(ang,lean)
            ref.qpos[21:]=[xy[0]+X,xy[1],height+Z-z,1,0,0,0]
        mj.mj_kinematics(m,ref);mj.mj_comPos(m,ref)
        return ref.subtree_com[0,:2]
    def solve(com):
        q=[]
        for i,xy in enumerate(com):
            pt=xy.copy()
            for _ in range(4):pt+=1.17*(xy-ik(pt,feet[i]))
            ik(pt,feet[i]);q.append(ref.qpos.copy())
        q=np.array(q);vel=np.zeros((N,m.nv))
        for i in range(1,N-1):mj.mj_differentiatePos(m,vel[i],2*B,q[i-1],q[i+1])
        vel[0]=vel[1];vel[-1]=vel[-2]
        acc=np.gradient(vel,B,axis=0)
        ff=[];cop=[];J=np.empty((3,m.nv))
        for i in range(N):
            ref.qpos[:]=q[i];ref.qvel[:]=vel[i];mj.mj_forward(m,ref);ref.qacc[:]=acc[i]
            f=np.empty(m.nv);mj.mj_rne(m,ref,1,f)
            if kg:
                for side in 'LR':
                    mj.mj_jacSite(m,ref,J,None,m.site('grip'+side).id)
                    f+=J.T@f[-6:-3]/2
            F=f[:3];M=ref.xmat[1].reshape(3,3)@f[3:6]+np.cross(q[i,:3],F)
            xy=np.array([-M[1],M[0]])/F[2];cop.append(xy)
            for j,side in enumerate('LR'):
                pos=np.r_[feet[i,j,:2]+[.025,0]+xy-zmp[i],0.]
                mj.mj_jac(m,ref,J,None,pos,m.body('ankle'+side).id)
                f-=J.T@(F*W[i,j])
            ff.append(f[6:20]-ref.qfrc_passive[6:20])
        return q,vel,np.array(ff),np.array(cop)
    com=preview(zmp)
    for _ in range(2):
        q,v,ff,cop=solve(com)
        com+=preview(zmp-cop)
    return ts,q,v,ff,W,feet
plans={}
def run(kg=5,control=True,adaptive=True,dt=.002,push=0,onset=3.24,gain=.35,decay=.18,sample=None,package=None,**options):
    lean=.09
    xml=build(kg,lean,dt)
    if package is not None:
        xml,options["hip_spacing"]=package(xml,lean)
    m=mj.MjModel.from_xml_string(xml);d=mj.MjData(m)
    supported_kg=sum(m.body_mass) if package is not None else 44+kg
    key=(kg,lean,dt,tuple(sorted(options.items())))
    if package is None:
        if key not in plans:plans[key]=plan(m,kg,lean,**options)
        ts,q,v,ff,W,feet=plans[key]
    else:
        ts,q,v,ff,W,feet=plan(m,kg,lean,**options)
    d.qpos[:]=q[0];mj.mj_forward(m,d)
    ankle_height=options.get('ankle_height',r['ankle'])
    idx=m.actuator_trnid[:,0]-1
    kp=np.array([1900,1800,1700,2200,1750,380,290]*2)
    kd=np.array([65,70,56,30,23,17,12]*2)
    forces=np.zeros(2);support=W[0].copy()
    frames=[];peak=0;down=None;sole=[m.geom('sole'+k).id for k in 'LR']
    initial=d.xpos.copy()
    work=0;limits=np.zeros(14);unexpected=0;gap=0;slide=0;contactTime=0
    J=np.zeros((3,m.nv))
    delta=np.zeros(2);big=0;cp=0
    for tick in range(round(ts[-1]/dt)):
        u=tick*dt/B;i=int(u);p=u-i
        interp=lambda a:a[i]*(1-p)+a[i+1]*p
        goal=interp(q);speed=interp(v)
        # Lateral capture error relative to the planned weight transfer.
        cp+=dt/.025*((d.qpos[1]-goal[1])+.28*(d.qvel[1]-speed[1])-cp)
        if adaptive:
            for leg in range(2):
                flying=feet[i,leg,2]>ankle_height+.003 and forces[leg]<5
                target=0.
                if flying:
                    target=max(-.025,min(.025,gain*math.copysign(max(0,abs(cp)-.012),cp)))
                rate=max(-.48,min(.48,(target-delta[leg])/(.065 if flying else decay)))
                delta[leg]+=dt*rate
                big=max(big,abs(delta[leg]))
                for k,sign in [(0,1),(4,-1)]:
                    goal[7+7*leg+k]+=sign*delta[leg]/.72
                    speed[6+7*leg+k]+=sign*rate/.72
        tau=interp(ff)+kp*(goal[7:21]-d.qpos[7:21])+kd*(speed[6:20]-d.qvel[6:20])
        if control:
            err=d.qpos[:2]-goal[:2];de=d.qvel[:2]-speed[:2]
            shift=np.clip(1.9*err+.49*de,[-.072,-.043],[.072,.043])
            for j in range(2):
                F=supported_kg*9.81*support[j]
                tau[7*j+3]+=F*shift[0]
                tau[7*j+4]-=F*shift[1]
        d.xfrc_applied[1,1]=push if round(onset/dt)<=tick<round((onset+.1)/dt) else 0
        d.ctrl[:]=tau[idx]
        mj.mj_step(m,d)
        if sample is not None: sample(m,d)
        work+=dt*np.maximum(0,d.actuator_force*d.actuator_velocity).sum()
        limits+=dt*(abs(d.ctrl)>m.actuator_ctrlrange[:,1])
        forces[:]=0
        for k,c in enumerate(d.contact):
            if 0 in c.geom and max(c.geom) in sole:
                f=np.zeros(6);mj.mj_contactForce(m,d,k,f);forces[sole.index(max(c.geom))]+=f[0]
                if f[0]>5:
                    mj.mj_jac(m,d,J,None,c.pos,m.geom_bodyid[max(c.geom)])
                    slide+=np.linalg.norm((J@d.qvel)[:2]);contactTime+=1
            else:unexpected+=1
        support+=(forces/max(sum(forces),1)-support)*dt/.024
        peak=max(peak,abs(d.qpos[1]-goal[1]))
        if tick%round(.02/dt)==round(.02/dt)-1:
            mj.mj_forward(m,d)
            if kg:
                for side in 'LR':
                    gap=max(gap,np.linalg.norm(d.site('grip'+side).xpos-d.site('handle'+side).xpos))
            frames.append(dict(p=np.round(np.c_[d.xpos[1:],d.xquat[1:]],6).tolist(),com=d.subtree_com[0].round(5).tolist(),
                offset=(delta*1000).round(2).tolist(),foot=forces.round(2).tolist(),tau=round(float(max(abs(d.actuator_force[[3,8]]))),2),
                error=round(float(d.qpos[1]-goal[1])*1000,2),target=goal[:3].round(5).tolist()))
        if d.qpos[2]<.60 or d.xmat[1,8]<.7:
            down=round((tick+1)*dt,3);break
    planted=np.array([fr['foot'] for fr in frames])
    names=[m.body(i).name for i in range(1,m.nbody)]
    # A step must leave the floor then return to a loaded state.
    steps=[]
    for leg in range(2):
        index=names.index('ankle'+'LR'[leg])
        lifted=False
        for k,fr in enumerate(frames):
            if planted[k,leg]<5 and fr['p'][index][2]>ankle_height+.020:lifted=True
            if lifted and planted[k,leg]>60:
                steps.append((k,'LR'[leg]));lifted=False
    steps.sort()
    feetTravel=[round(float(d.body('ankle'+side).xpos[0]),4) for side in 'LR']
    metrics=dict(worstAxis=m.actuator(int(np.argmax(limits))).name if max(limits)>0 else '',kg=kg,adaptive=adaptive,onset=onset,correctionMm=round(float(big*1000),2),push=push,dt=dt,duration=len(frames)*.02,fall=down,
        steps=''.join(side for k,side in steps),feet=feetTravel,
        payloadTravel=round(float(d.xpos[-1,0]-initial[-1,0]),4) if kg else None,
        pelvisTravel=round(float(d.qpos[0]-initial[1,0]),4),
        peakYmm=round(float(peak*1000),2),gripErrorMm=round(float(gap*1000),3),
        slipMmSec=round(float(slide*1000/max(1,contactTime)),2),otherContacts=unexpected,
        clippedSeconds=round(float(max(limits)),4),positiveWorkJ=round(float(work),1),
        finalForce=round(float(planted[-10:].sum(1).mean()),1),
        finalSpeed=round(float(np.linalg.norm(d.qvel[:3])),4))
    print(kg,push,onset,adaptive,big,down,metrics['steps'],feetTravel,metrics['peakYmm'],metrics['otherContacts'],metrics['clippedSeconds'],flush=True)
    return dict(metrics=metrics,frames=frames,names=names,axes=[m.actuator(i).name for i in range(m.nu)])
