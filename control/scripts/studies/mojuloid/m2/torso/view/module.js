import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import yokeL from '../../out/yokeL.stl'
import yokeR from '../../out/yokeR.stl'
import cfg from '../../design.json'
import spec from '../../../rs04.json'
const $=id=>document.getElementById(id),pi=Math.PI
export async function assemble(withHips=true){
  const R=new T.WebGPURenderer({canvas:$('art'),antialias:true,alpha:true})
  await R.init()
  $('api').textContent=R.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,1,3000),controls=new OrbitControls(camera,$('art'))
  R.setClearColor(0,0);R.toneMapping=T.ACESFilmicToneMapping
  scene.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture
  scene.environmentIntensity=.84
  const light=new T.DirectionalLight(0xfff5df,2.25)
  light.position.set(80,170,150);scene.add(light)
  const group=()=>{const o=new T.Group();scene.add(o);return o}
  const mat=(color,metalness=.6)=>new T.MeshStandardMaterial({color,metalness,roughness:.35})
  const graphite=mat(0x25323a),dark=mat(0x101b1f),silver=mat(0xbcc8cd,.82),brass=mat(0xf69540),red=mat(0xdb4835,.15)
  function mesh(parent,g,m,x=0,y=0,z=0){
    const obj=new T.Mesh(g,m);parent.add(obj);obj.position.set(x,y,z);return obj
  }
  function cylinder(p,m,r,h,z,x=0,y=0,n=80){
    const c=mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
    c.rotation.x=pi/2
  }
  const H=cfg.halfTrackMm,P=H-cfg.pitchInsetMm,Rx=cfg.rollSeatX-25.5
  const az=new T.Vector3(0,0,1)
  camera.up.copy(az);controls.update()
  function drive(isRoll,side,lower=false){
    const housing=group(),motor=new T.Group(),bolts=[new T.Group(),new T.Group()],moving=new T.Group()
    housing.add(motor,bolts[0],moving);moving.add(bolts[1])
    housing.rotateZ(isRoll?pi/2:side>0?pi:0).rotateX(pi/2).rotateZ(lower?-75*pi/180:pi/12)
    cylinder(motor,graphite,60,39,5.5);cylinder(motor,dark,47,13.2,-20.6)
    cylinder(motor,silver,44,1,-27);cylinder(motor,graphite,40,1,-27.6)
    cylinder(motor,silver,27,.5,25.25)
    for(const z of [-12,-9,20,23])cylinder(motor,dark,60.2,.8,z)
    for(const r of [30,35,46,58])mesh(motor,new T.TorusGeometry(r,.48,8,88),silver,0,0,25)
    for(let i=0;i<12;i++){
      const a=(i*30+15)*pi/180
      cylinder(motor,dark,2.6,.8,25.25,36*Math.cos(a),36*Math.sin(a),6)
    }
    const cable=mesh(motor,new T.BoxGeometry(11,24,11),red,13,47,-20)
    cable.rotation.z=-pi/12
    for(const face of [...spec.interfaces,spec.pins]){
      const i=spec.interfaces.indexOf(face),sign=i===0?-1:1
      for(const d of face.deg){
        const x=face.pitchMm/2*Math.cos(d*pi/180),y=face.pitchMm/2*Math.sin(d*pi/180)
        if(i<0){cylinder(moving,brass,3,3,27,x,y);continue}
        const z=face.z+sign*face.plateMm,h=i?5:4
        cylinder(motor,dark,i?2.5:2,.3,face.z,x,y)
        cylinder(bolts[i],silver,h/2,face.lengthMm,z-sign*face.lengthMm/2,x,y,18)
        cylinder(bolts[i],silver,face.headMm/2,h,z+sign*h/2,x,y,24)
        cylinder(bolts[i],dark,h*.415,.25,z+sign*h,x,y,6)
      }
    }
    return {housing,moving,bolts}
  }
  function part(bytes,color){
    return mesh(scene,new STLLoader().parse(bytes.slice().buffer),mat(color,.46))
  }
  part(adapter,0x2c6770);part(frame,0x92a5ae);part(riser,0x506877)
  if(withHips)for(const k of [1,-1]){
    drive(true,k).housing.position.set(Rx,k*H,0)
    drive(false,k).housing.position.set(0,k*P,0)
    part(k>0?yokeL:yokeR,0xdd813c)
  }
  const brick=(p,m,x,y,z,...d)=>mesh(p,new T.BoxGeometry(...d),m,x,y,z)
  const teal=mat(0x18747a,.4),orange=mat(0xf37627,.25),pcb=mat(0x083e40,.18)
  const units={},harness=group()
  for(const [id,color] of Object.entries({compute:graphite,supply:silver,pdu:pcb,pack:orange,fanL:dark,fanR:dark})){
    const u=units[id]=group(),v=parts[id]
    u.position.set(...v.xyz)
    if(id.startsWith('fan')){
      cylinder(u,graphite,20,10,0)
      for(let i=0;i<7;i++){
        const a=i*2*pi/7
        brick(u,silver,10*Math.cos(a),10*Math.sin(a),5,15,5,1).rotation.z=a+.45
      }
      cylinder(u,dark,6,2,6)
    }else brick(u,color,0,0,0,...v.mm)
  }
  const {compute,supply,pdu,pack}=units
  for(const z of [-136,-80,80,136])brick(pack,graphite,0,0,z,68,84,13)
  for(const y of [-1,1]){
    brick(pack,dark,0,y*40.2,0,44,1,94)
    for(let i=0;i<10;i++)brick(pack,silver,0,y*41,30-i*5,31,1,i%3?1:3)
    for(const z of [-53,53])brick(compute,silver,33,y*59,z,3,6,6)
    for(const z of [-34,34])brick(pdu,silver,28,y*84,z,4,5,5)
  }
  for(let i=-12;i<=12;i++)brick(compute,graphite,35,i*4.4,12,6,2.1,89)
  for(let i=0;i<7;i++){
    const y=i*16-48
    brick(compute,silver,35,y,-47,6,12,11)
    brick(compute,i<2?teal:dark,39,y,-47,3,10,8)
  }
  for(let i=-10;i<=10;i++)for(let j=-2;j<=2;j++)brick(supply,dark,18.1,i*6,j*10,1,3,7)
  for(let i=-3;i<=3;i++){
    const y=i*23
    brick(pdu,graphite,31,y,8,9,18,30)
    brick(pdu,i===0?red:brass,36,y,16,3,14,9)
    brick(pdu,silver,37,y,-1,3,7,6)
    brick(pdu,dark,33,y,-23,12,14,12)
  }
  function wire(m,...pts){
    mesh(harness,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),40,2.2,8,false),m)
  }
  for(const k of [-1,1]){
    wire(k===1?red:dark,[87,69*k,137],[102,91*k,126],[83,120*k,92],[0,124*k,65],[-95,140*k,27])
    wire(teal,[93,48*k,337],[101,88*k,312],[98,126*k,192],[79,129*k,99],[28,92*k,29])
    wire(k===1?red:dark,[57,68*k,259],[74,85*k,283],[95,82*k,315],[91,32*k,337])
  }
  wire(orange,[-60,40,184],[-53,67,159],[4,116,158],[60,119,158],[86,69,159])
  wire(red,[84,0,137],[105,0,181],[94,67,217],[59,68,245])
  const rows=(a)=>a.map(([k,v])=>'<div class="row"><span>'+k+'</span><b>'+v+'</b></div>').join('')
  return {T,R,scene,camera,controls,drive,part,group,brick,cylinder,mesh,teal,orange,graphite,dark,silver,brass,rows,units,harness,parts}
}
import adapter from '../../out/torso/adapter.stl'
import frame from '../../out/torso/frame.stl'
import riser from '../../out/torso/riser.stl'
import parts from '../../out/torso/parts.json'
