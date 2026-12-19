import rig from '../../../rig.json'
import carrier from '../../out/grip/carrier.stl'
import mountL from '../../out/arms/mountL.stl'
import mountR from '../../out/arms/mountR.stl'
import upperL from '../../out/arms/upperL.stl'
import upperR from '../../out/arms/upperR.stl'
import foreL from '../../out/arms/foreL.stl'
import foreR from '../../out/arms/foreR.stl'
export function manipulators({drive,part,group,brick,cylinder,teal,dark,graphite,silver,brass}){
  const A=1000*rig.upper,F=1000*rig.fore,W=1000*rig.shoulder
  const X=-1000*rig.chest*Math.sin(.09),Z=1000*rig.chest*Math.cos(.09)
  const arms=[1,-1].map(k=>{
    const base=group(),upper=group(),elbow=group(),fore=group()
    base.position.set(X,0,Z)
    base.add(upper,part(k>0?mountL:mountR,0x23848a))
    const unit=(parent,y)=>{
      const d=drive(false,k,true)
      parent.add(d.housing);d.housing.position.y=k*y
      return d
    }
    const shoulderDrive=unit(base,W-79)
    upper.add(part(k>0?upperL:upperR,0xe88939),elbow)
    elbow.position.z=-A
    const elbowDrive=unit(elbow,W-31)
    elbow.add(fore)
    const link=part(k>0?foreL:foreR,0xc0cdd2)
    link.position.z=A;fore.add(link)
    return {base,upper,elbow,fore,shoulderDrive,elbowDrive,k}
  })
  const crate=group()
  for(const a of arms){
    const w=group();a.fore.add(w);w.position.set(0,a.k*W,-F)
    const joint=group();w.add(joint);joint.rotation.x=-a.k*Math.PI/2
    cylinder(joint,silver,21,1,5.5)
    cylinder(joint,graphite,23,44,28)
    for(const z of [8,13,43,48])cylinder(joint,dark,23.3,1,z)
    const tool=group();w.add(tool);a.tool=tool
    const plate=part(carrier,0xf09743);tool.add(plate);plate.scale.y=a.k
    cylinder(tool,dark,37.5,138.5,-103.25)
    for(const z of [-39,-50,-147,-164])cylinder(tool,silver,37.8,3,z)
    cylinder(tool,graphite,38,75,-100)
    brick(tool,teal,0,37*a.k,-99,21,3,45)
    for(let j=0;j<5;j++)brick(tool,silver,0,39*a.k,-87-j*5,15,1,1)
    a.fingers=[-1,1].map(s=>{
      const finger=group();tool.add(finger)
      brick(finger,silver,0,0,-191.25,8,22,37.5)
      brick(finger,graphite,0,0,-225,8,30,30)
      brick(finger,brass,s*2,0,-213,4,30.3,3)
      return finger
    })
  }
  brick(crate,teal,0,0,0,180,520,140)
  for(const k of [1,-1]){
    brick(crate,graphite,0,0,k*62,183,523,13)
    brick(crate,silver,0,k*W,110,30,46,80)
    brick(crate,brass,0,k*W,144,30.3,46.5,5)
    for(let j=-3;j<=3;j++)brick(crate,dark,k*90,j*61,0,3,7,110)
  }
  return {arms,crate}
}
