import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import carrier from '../../out/carrier.stl'
import yokeL from '../../out/yokeL.stl'
import yokeR from '../../out/yokeR.stl'
import thighL from '../../out/legs/thighL.stl'
import thighR from '../../out/legs/thighR.stl'
import shinL from '../../out/legs/shinL.stl'
import shinR from '../../out/legs/shinR.stl'
import bridgeL from '../../out/legs/bridgeL.stl'
import bridgeR from '../../out/legs/bridgeR.stl'
import footL from '../../out/legs/footL.stl'
import footR from '../../out/legs/footR.stl'
import soleL from '../../out/legs/soleL.stl'
import soleR from '../../out/legs/soleR.stl'
import carry from '../../out/legs/carry.json'
import push from '../../out/legs/push.json'
import results from '../../out/legs/results.json'
import cfg from '../../design.json'
import spec from '../../../rs04.json'
import rig from '../../../rig.json'
const $=id=>document.getElementById(id),pi=Math.PI
async function review(){
  const R=new T.WebGPURenderer({canvas:$('art'),antialias:true,alpha:true})
  await R.init()
  $('api').textContent=R.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
  for(const id of ['supplier','manual','doc'])$(id).href=spec[id==='doc'?'drawing':id]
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
  const ax=new T.Vector3(1,0,0),az=new T.Vector3(0,0,1)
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
  const K=-1000*rig.thigh,A=K-1000*rig.shin,F=A-108
  const root=group(),frame=part(carrier,0x2b777f)
  root.add(frame)
  const padEls=[]
  for(const pad of document.querySelectorAll('.pad')){
    for(let n=0;n<4;n++){
      const el=document.createElement('span');pad.append(el);padEls.push(el)
    }
  }
  function pivot(parent,x,y,z){
    const node=new T.Group(),offset=new T.Group()
    node.position.set(x,y,z);offset.position.set(-x,-y,-z)
    parent.add(node);node.add(offset)
    return {node,offset}
  }
  function unit(parent,isRoll,k,x,y,z,lower=false){
    const d=drive(isRoll,k,lower)
    parent.add(d.housing);d.housing.position.set(x,y,z)
    return d.moving
  }
  const legs=[1,-1].map(k=>{
    const left=k===1
    const a=pivot(root,0,k*H,0),b=pivot(a.offset,0,0,0),c=pivot(b.offset,0,0,K),
      d=pivot(c.offset,0,0,A),e=pivot(d.offset,0,k*H,A)
    const roll=unit(root,true,k,Rx,k*H,0),hip=unit(a.offset,false,k,0,k*P,0),
      knee=unit(b.offset,false,k,0,k*118,K,true),ankle=unit(c.offset,false,-k,0,k*132,A,true),
      toe=unit(d.offset,true,k,105,k*H,A,true)
    a.offset.add(part(left?yokeL:yokeR,0xe6903a))
    b.offset.add(part(left?thighL:thighR,0x9eaab1))
    c.offset.add(part(left?shinL:shinR,0x35808a))
    d.offset.add(part(left?bridgeL:bridgeR,0xe6903a))
    const tread=part(left?soleL:soleR,0x252d33),base=part(left?footL:footR,0xa1afb9)
    const cells=new T.Group(),discs=new T.Group()
    e.offset.add(base,tread,cells,discs)
    for(const x of [-53,103])for(const y of [-39,39]){
      cylinder(cells,brass,6.35,3.91,F+7.745,x,y+k*H)
      cylinder(discs,silver,8,1,F+5.29,x,y+k*H)
    }
    return (q,gap,detail)=>{
      const [r,p,l,u,v]=q
      a.node.rotation.x=roll.rotation.z=r
      b.node.rotation.y=p;hip.rotation.z=k*p
      c.node.rotation.y=l;knee.rotation.z=k*l
      d.node.rotation.y=u;ankle.rotation.z=-k*u
      e.node.rotation.x=toe.rotation.z=v
      tread.position.z=-gap;cells.position.z=-gap*.33;discs.position.z=-gap*.67
      a.node.visible=!(left&&detail)
    }
  })
  const grid=new T.GridHelper(3400,34,0x819395,0xa9baba)
  grid.rotation.x=pi/2;grid.position.z=-1;scene.add(grid)
  const floor=new T.Mesh(new T.PlaneGeometry(3500,3500),new T.MeshBasicMaterial({color:0xd6dfdd}))
  floor.position.z=-2;scene.add(floor)
  const stripe=new T.DirectionalLight(0xf6faff,1.6);stripe.position.set(-500,80,200);scene.add(stripe)
  $('mass').textContent=results[0].robotKg.toFixed(2)+' kg'
  let mode=0,playing=false,clip=carry,index=0,last=0
  const neutral={q:Array(10).fill(0),zones:Array(8).fill(0)}
  function render(){R.render(scene,camera)}
  function show(){
    const run=mode===1||mode===2,detail=mode===3
    const f=run?clip[Math.floor(index)]:neutral
    const sep=detail?+$('spread').value*.95:0
    grid.visible=floor.visible=!detail
    if(run){
      const [x,y,z,w,i,j,k]=f.base
      root.quaternion.set(i,j,k,w).normalize()
      root.rotateY(.09)
      root.position.set(x*1000,y*1000,z*1000)
    }else{root.quaternion.identity();root.position.set(0,0,-F)}
    legs.forEach((fn,i)=>fn(f.q.slice(i*5,i*5+5),sep,detail))
    $('gap').textContent=$('spread').value+'%'
    if(run){
      const t=(Math.floor(index)+1)/50
      $('clock').textContent=t.toFixed(2)+' / 10.86 s';$('time').value=index
      $('play').textContent=playing?'Pause':'Play'
      for(const [i,j] of [3,2,1,0,7,6,5,4].entries()){
        const x=f.zones[j],el=padEls[i]
        el.textContent=Math.round(x);el.style.background='rgba(237,145,40,'+Math.min(.98,.06+x/300)+')'
      }
      const left=f.zones.slice(0,4).reduce((a,b)=>a+b)
      $('fl').textContent=Math.round(left)+' N';$('fr').textContent=Math.round(f.zones.slice(4).reduce((a,b)=>a+b))+' N'
      $('status').textContent=mode===1?'Six alternating foot contacts.':t<3.24?'125 N lateral push at 3.24 s.':t<3.36?'Lateral push active':'Stayed upright with an extra right contact.'
    }
    render()
  }
  function home(){
    const detail=mode===3,run=mode===1||mode===2
    controls.target.set(detail?28:run?300:0,detail?-102:0,detail?38:450)
    const distance=detail?Math.max(685,740/camera.aspect):Math.max(2150,(run?2750:1490)/camera.aspect)
    const dir=detail?[.8,-1,-.51]:run?[.58,-1,.16]:[1,-.85,.28]
    camera.position.set(...dir).normalize().multiplyScalar(distance).add(controls.target)
    controls.update();show()
  }
  const buttons=[...document.querySelectorAll('header nav button')]
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(x=>x.classList.toggle('active',x===b))
    mode=i;playing=i===1||i===2;clip=i===2?push:carry;index=0;last=performance.now()
    $('title').textContent=['Hip to ground','Loaded walk','Lateral push','Replaceable sole'][i]
    $('motion').hidden=!playing;$('info').hidden=i!==0;$('inspect').style.display=i===3?'block':'none'
    home()
  })
  $('time').oninput=()=>{playing=false;index=+$('time').value;show()}
  $('play').onclick=()=>{if(index===clip.length-1)index=0;playing=!playing;last=performance.now();show()}
  $('spread').oninput=show;$('reset').onclick=home
  controls.addEventListener('change',render)
  new ResizeObserver(()=>{
    const w=$('art').clientWidth,h=$('art').clientHeight
    R.setPixelRatio(Math.min(1.6,devicePixelRatio));R.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix();home()
  }).observe($('art').parentNode)
  function tick(now){
    if(playing&&now>last+18){
      index=Math.min(clip.length-1,index+(now-last)/20);last=now
      if(index===clip.length-1)playing=false
      show()
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
review().catch(e=>{$('api').textContent=e.message;console.error(e)})
