import json,math
from pathlib import Path
import numpy as np
import mujoco as mj
from xml.etree.ElementTree import Element,SubElement as add,tostring
r=json.loads(Path(__file__).with_name('rig.json').read_text())
a,b=r['upper'],r['fore']
w,s=r['shoulder'],r['hip']
z=r['ankle']+r['thigh']+r['shin']
h=r['chest']
rad=math.radians
def vec(*v):return ' '.join(map(str,v))
def wrist(t,lean):return b+a*math.sin(t)-h*math.sin(lean),z+h*math.cos(lean)-a*math.cos(t)
def model(kg):
    xml=Element('mujoco',model='V44')
    add(xml,'compiler',angle='radian')
    add(xml,'option',timestep='.002',integrator='implicitfast',iterations='60')
    default=add(xml,'default')
    add(default,'geom',friction='.9 .005 .0001',solref='.006 1',condim='4')
    add(default,'joint',damping='1',armature='.035')
    world=add(xml,'worldbody')
    add(world,'geom',name='floor',type='plane',size='3 3 .1')
    body=add(world,'body',name='root',pos=vec(0,0,z))
    add(body,'freejoint')
    def box(obj,pos,size,mass,name):
        add(obj,'geom',name=name,type='box',pos=vec(*pos),size=vec(*size),mass=str(mass))
    box(body,(0,0,0),(.085,s,.064),6,'pelvis')
    box(body,(0,0,h*.56),(.093,.146,h*.435),14,'chest')
    box(body,(0,0,h+r['head']*.55),(.097,.092,r['head']*.45),3,'head')
    act=add(xml,'actuator')
    def segment(parent,name,pos,length,mass,width,limits,torque):
        link=add(parent,'body',name=name,pos=vec(*pos))
        add(link,'joint',name=name,axis='0 1 0',range=vec(*map(rad,limits)))
        add(act,'motor',name=name,joint=name,ctrlrange=vec(-torque,torque))
        if length:add(link,'geom',type='capsule',fromto=vec(0,0,0,0,0,-length),size=str(width),mass=str(mass))
        return link
    eq=add(xml,'equality')
    for j,k in zip(['L','R'],[1,-1]):
        thigh=segment(body,'hip'+j,(0,k*s,0),r['thigh'],3.6,.055,(-62,62),105)
        shin=segment(thigh,'knee'+j,(0,0,-r['thigh']),r['shin'],2.4,.043,(0,150),100)
        foot=segment(shin,'ankle'+j,(0,0,-r['shin']),0,0,0,(-40,40),85)
        box(foot,(.025,0,-.035),(.125,.061,.03),1.5,'sole'+j)
        arm=segment(body,'shoulder'+j,(0,k*w,h),a,1.7,.041,(-140,20),40)
        fore=segment(arm,'elbow'+j,(0,0,-a),b,1.3,.034,(-150,0),32)
        add(fore,'site',name='grip'+j,pos=vec(0,0,-b))
        if kg:add(eq,'connect',site1='grip'+j,site2='handle'+j,solref='.005 1')
    if kg:
        obj=add(world,'body',name='load')
        add(obj,'freejoint')
        box(obj,(0,0,-.105),(.096,w-.035,.092),kg,'crate')
        for j,k in zip(['L','R'],[1,-1]):add(obj,'site',name='handle'+j,pos=vec(0,k*w,0))
    return tostring(xml,encoding='unicode')

def angles(t,lean):return [lean,0,0,lean-t,t-math.pi/2]*2
