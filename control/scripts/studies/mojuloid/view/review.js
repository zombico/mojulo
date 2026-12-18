import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import rear from '../out/housing.stl'
import front from '../out/output.stl'
import spec from '../rs04.json'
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
  const motor=group(),plates=[group(),group()],bolts=[group(),group()]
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
    if(i>=0)mesh(plates[i],new STLLoader().parse((i?front:rear).slice().buffer),i?mat(0xe58235):mat(0x337e82))
    for(const d of face.deg){
      const x=face.pitchMm/2*Math.cos(d*pi/180),y=face.pitchMm/2*Math.sin(d*pi/180)
      if(i<0){cylinder(motor,brass,3,3,27,x,y);continue}
      const z=face.z+sign*face.plateMm,h=i?5:4
      cylinder(motor,dark,i?2.5:2,.3,face.z,x,y)
      cylinder(bolts[i],silver,h/2,face.lengthMm,z-sign*face.lengthMm/2,x,y,18)
      cylinder(bolts[i],silver,face.headMm/2,h,z+sign*h/2,x,y,24)
      cylinder(bolts[i],dark,h*.415,.25,z+sign*h,x,y,6)
    }
  }
  const slider=$('spread')
  let mode=0
  function render(){R.render(scene,camera)}
  function update(){
    const f=+slider.value/100
    plates[0].position.z=-66*f;plates[1].position.z=66*f
    bolts[0].position.z=-106*f;bolts[1].position.z=106*f
    document.querySelector('output').value=slider.value+'%'
    render()
  }
  function home(){
    const v=mode===2?[.42,.35,-1]:mode===1?[.7,.3,1]:[1,.33,.66]
    camera.position.set(...v).normalize().multiplyScalar(Math.max(mode===0?495:425,650/camera.aspect))
    controls.target.set(0,0,0);controls.update();update()
  }
  const buttons=[...document.querySelectorAll('nav button')]
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(x=>x.classList.toggle('active',b===x))
    mode=i;slider.value=[80,0,32][i];home()
  })
  $('reset').onclick=home;slider.oninput=update
  controls.addEventListener('change',render)
  new ResizeObserver(()=>{
    const w=$('art').clientWidth,h=$('art').clientHeight
    R.setPixelRatio(Math.min(2,devicePixelRatio));R.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix();home()
  }).observe($('art').parentNode)
}
review().catch(e=>{$('api').textContent=e.message})
