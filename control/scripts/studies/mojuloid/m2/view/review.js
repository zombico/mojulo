import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import carrier from '../out/carrier.stl'
import yokeL from '../out/yokeL.stl'
import yokeR from '../out/yokeR.stl'
import tabL from '../out/tabL.stl'
import tabR from '../out/tabR.stl'
import carry from '../out/carry.json'
import recovery from '../out/recovery.json'
import trials from '../out/trials.json'
import cfg from '../design.json'
import spec from '../../rs04.json'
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
  camera.up.copy(az)
  function drive(isRoll,side){
    const housing=group(),motor=new T.Group(),bolts=[new T.Group(),new T.Group()],moving=new T.Group()
    housing.add(motor,bolts[0],moving);moving.add(bolts[1])
    housing.rotateZ(isRoll?pi/2:side>0?pi:0).rotateX(pi/2).rotateZ(pi/12)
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
  const frame=part(carrier,0x247a80)
  const legs=[1,-1].map(side=>{
    const roll=drive(true,side),pitch=drive(false,side)
    const yoke=part(side>0?yokeL:yokeR,0xe78a37),tab=part(side>0?tabL:tabR,0x8698a8)
    const a=group(),b=group()
    a.position.y=side*H;a.add(yoke,pitch.housing,b)
    b.add(tab);tab.position.y=-side*H
    return (spread,r,p)=>{
      a.rotation.x=r;b.rotation.y=p
      roll.moving.rotation.z=r;pitch.moving.rotation.z=p*side
      roll.housing.position.set(Rx-55*spread,side*H,0)
      pitch.housing.position.set(55*spread,side*(P-H+50*spread),0)
      yoke.position.set(0,-side*H,0);b.position.set(55*spread,side*115*spread,0)
      for(const unit of [roll,pitch]){
        unit.bolts[0].position.z=unit===roll?-55*spread:-50*spread
        unit.bolts[1].position.z=unit===roll?55*spread:65*spread
      }
    }
  })
  const rms=model=>{
    const {duty}=trials.find(x=>x.model===model&&!x.pushN&&x.dt===.002)
    return Math.max(duty.hipRollL.rmsNm,duty.hipRollR.rmsNm).toFixed(1)
  }
  $('rms').textContent=rms('reference')+' → '+rms('m2')+' N·m'
  const slider=$('spread')
  let mode=0,playing=false,clip=carry,progress=0,last=0
  function render(){R.render(scene,camera)}
  function update(){
    const motion=mode===2,sep=motion?0:+slider.value/1000
    const time=progress*clip.length*.02
    const angles=motion?clip[Math.min(clip.length-1,Math.floor(clip.length*progress))]:[0,0,0,0]
    frame.position.x=-110*sep
    legs.forEach((move,i)=>move(sep,angles[2*i]*pi/180,angles[2*i+1]*pi/180))
    document.querySelector('output').value=motion?time.toFixed(2)+' s':Math.round(sep*100)+'%'
    $('play').textContent=playing?'Pause':'Play'
    $('event').textContent=motion&&clip===recovery&&time>=3.24&&time<3.34?'125 N lateral pulse':
       'Recovered at 3.24 s push onset. Fell at 3.12 s onset. Replay shows local hip angles for completed runs.'
    render()
  }
  function home(){
    const distance=Math.max(640+240*(mode===1), (mode===1?1250:860)/camera.aspect)
    controls.target.set(mode===1?-85:-46,0,-25)
    camera.position.set(1,-.66,.44).normalize().multiplyScalar(distance).add(controls.target)
    controls.update();update()
  }
  function play(c){
    clip=c;playing=true;progress=0;last=performance.now();slider.value=0
    $('normal').classList.toggle('active',clip===carry);$('push').classList.toggle('active',clip===recovery)
    update()
  }
  const buttons=[...document.querySelectorAll('header nav button')]
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(x=>x.classList.toggle('active',b===x))
    mode=i;playing=false;slider.value=i===1?850:0
    $('motion').hidden=i!==2
    $('label').textContent=i===2?'Simulation time':'Separation'
    if(i===2)play(carry)
    home()
  })
  $('reset').onclick=home
  $('play').onclick=()=>{if(progress===1)progress=0;playing=!playing;last=performance.now();update()}
  $('normal').onclick=()=>play(carry);$('push').onclick=()=>play(recovery)
  slider.oninput=()=>{playing=false;progress=+slider.value/1000;update()}
  controls.addEventListener('change',render)
  new ResizeObserver(()=>{
    const w=$('art').clientWidth,h=$('art').clientHeight
    R.setPixelRatio(Math.min(2,devicePixelRatio));R.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix();home()
  }).observe($('art').parentNode)
  function tick(now){
    if(playing){
      progress=Math.min(1,progress+Math.max(0,now-last)/(clip.length*20));last=now
      if(progress===1)playing=false
      slider.value=progress*1000;update()
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
review().catch(e=>{$('api').textContent=e.message;console.error(e)})
