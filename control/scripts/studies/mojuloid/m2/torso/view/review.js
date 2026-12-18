import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import yokeL from '../../out/yokeL.stl'
import yokeR from '../../out/yokeR.stl'
import cfg from '../../design.json'
import spec from '../../../rs04.json'
const $=id=>document.getElementById(id),pi=Math.PI
async function review(){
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
  for(const k of [1,-1]){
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
  const selected=results.filter(r=>r.layout==='high'&&r.dt===.002)
  $('mass').textContent=selected[0].torsoKg.toFixed(2)+' kg torso'
  $('bom').innerHTML=rows([['pack','LiTech 13S2P','10 Ah'],['compute','Seeed J4012','Orin NX'],['supply','RSD-100C-24','24 V'],['fanL','2 × NF-A4x10','PWM']].map(([k,a,b])=>['<a target="_blank" rel="noopener" href="'+parts[k].url+'">'+a+' ↗</a>',b]))
  const notes=[
    'Concept frame and OEM envelopes. The raised pack moves torso mass up 15.6 mm. Connector details and cable routes are illustrative.',
    'Rear pack, central frame and front electronics. The proposed distribution board still needs isolation, protection, precharge and a braking path.',
    '100 N for 0.1 s at 3.12 s · Low pack fell, raised pack recovered. At 3.24 s both recovered. Both fell at 125 N. Results repeated at 1 and 2 ms.',
    'Amber pack feed → distribution → leg buses and 24 V converter. Teal CAN paths split left and right. The 54.6 V full pack exceeds the J4012 input limit.'
  ]
  const buttons=[...document.querySelectorAll('nav button')]
  function mode(i){
    buttons.forEach((b,j)=>b.classList.toggle('active',i===j))
    $('mode').textContent=['Torso module','Exploded view','Rear withdrawal','Power distribution'][i]
    $('detail').textContent=notes[i]
    for(const [k,u] of Object.entries(units)){
      u.position.set(...parts[k].xyz)
      if(i===1)u.position.x+=k==='pack'?-212:k.startsWith('fan')?0:k==='compute'?205:k==='supply'?157:106
      if(i===1&&k.startsWith('fan'))u.position.z+=68
    }
    if(i===2)pack.position.x-=215
    harness.visible=i===0||i===3
    camera.position.set(...[[885,940,625],[570,1500,639],[-890,1050,630],[1140,480,425]][i])
    controls.target.set(i===2?-114:-22,0,210);controls.update()
  }
  buttons.forEach((b,i)=>b.onclick=()=>mode(i))
  const time=$('time'),test=$('test')
  function plot(){
    const push=[0,100,125][test.selectedIndex]
    const r=selected.find(v=>v.push===push&&v.onset===3.24)
    const c=power.cases.find(v=>v.push===push&&v.trace),t=c.trace
    time.max=t.length-1
    const j=+time.value,[s,v,a]=t[j]
    $('num').textContent=s.toFixed(2)+' s   /   '+v.toFixed(2)+' V   /   '+a.toFixed(2)+' A'
    const ctx=$('chart').getContext('2d')
    ctx.clearRect(0,0,624,140);ctx.beginPath()
    t.forEach((row,n)=>ctx.lineTo(624*n/(t.length-1),134-125*row[2]/c.peakA))
    ctx.strokeStyle='#157975';ctx.lineWidth=3;ctx.stroke()
    ctx.fillStyle='#ea7530';ctx.fillRect(621*j/(t.length-1),0,3,140)
    $('summary').innerHTML=rows([['Peak current',c.peakA.toFixed(2)+' A'],['Minimum bus',c.minV.toFixed(2)+' V'],['Source energy',c.sourceWh.toFixed(3)+' Wh'],['Outcome',r.fall?'Fall at '+r.fall+' s':r.payloadTravel.toFixed(3)+' m']])
    $('note').textContent='36 V start falls below the 35.1 V floor. Braking energy ('+c.brakeJ.toFixed(1)+' J mechanical) needs a verified sink. Drive losses are estimates.'
  }
  time.oninput=plot;test.onchange=()=>{time.value=0;plot()}
  mode(0);plot()
  function resize(){
    const {clientWidth:w,clientHeight:h}=$('art')
    camera.aspect=w/h;camera.zoom=Math.min(1,w/h*1.12);camera.updateProjectionMatrix()
    R.setSize(w,h,false);R.render(scene,camera)
  }
  R.setPixelRatio(Math.min(2,devicePixelRatio))
  controls.addEventListener('change',()=>R.render(scene,camera))
  buttons.forEach(b=>b.addEventListener('click',resize))
  window.addEventListener('resize',resize);resize()
}
import adapter from '../../out/torso/adapter.stl'
import frame from '../../out/torso/frame.stl'
import riser from '../../out/torso/riser.stl'
import parts from '../../out/torso/parts.json'
import results from '../../out/torso/results.json'
import power from '../../out/torso/power.json'
review().catch(e=>{$('api').textContent=e.message;console.error(e)})
