import {assemble} from './module.js'
import spec from '../../../rs04.json'
import rig from '../../../rig.json'
import data from '../../out/arms/results.json'
import mountL from '../../out/arms/mountL.stl'
import mountR from '../../out/arms/mountR.stl'
import upperL from '../../out/arms/upperL.stl'
import upperR from '../../out/arms/upperR.stl'
import foreL from '../../out/arms/foreL.stl'
import foreR from '../../out/arms/foreR.stl'
const $=id=>document.getElementById(id)
async function review(){
  const {R,T,scene,camera,controls,drive,part,group,brick,cylinder,teal,dark,graphite,silver,brass,rows}=await assemble()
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
  brick(crate,teal,0,0,-105,192,2*W-70,184)
  for(const k of [1,-1]){
    for(const z of [-23,-187])brick(crate,graphite,0,0,z,196,2*W-66,17)
    for(const y of [-157,-116,116,157])brick(crate,dark,k*96,y,-105,6,11,158)
    brick(crate,silver,0,k*(W-45),-16,38,20,60)
    const pin=group();crate.add(pin);pin.rotation.x=Math.PI/2
    cylinder(pin,brass,8,64,-k*(W-19))
    cylinder(pin,dark,13,5,-k*(W+12))
  }
  const test=$('test'),time=$('time'),buttons=[...document.querySelectorAll('nav button')]
  const trials=data.filter(r=>r.dt===.002&&r.oem).sort((a,b)=>a.push-b.push||a.kg-b.kg)
  for(const r of trials)test.add(new Option(r.kg+' kg   /   '+(r.push?'100 N push':r.pass?'passes screen':'review'),r.name))
  test.value='oem-10-0-2'
  $('supplier').href=spec.supplier
  let mode=0
  function pose(){
    const r=trials[test.selectedIndex],j=+time.value
    const q=r.frames[j],p=new T.Vector3()
    for(const [i,a] of arms.entries()){
      a.upper.rotation.y=mode===3?0:q[i*2]-.09
      a.fore.rotation.y=mode===3?0:q[i*2+1]
      a.shoulderDrive.moving.rotation.z=a.k*a.upper.rotation.y
      a.elbowDrive.moving.rotation.z=a.k*a.fore.rotation.y
      p.add(a.fore.localToWorld(new T.Vector3(0,a.k*W,-F)))
    }
    crate.visible=mode===0
    crate.position.copy(p.multiplyScalar(.5))
    const t=r.trace
    const idx=Math.min(t.length-1,j+1)
    const [,,a,,,w]=t[idx]
    $('num').textContent=((j+1)*.02).toFixed(2)+' s / '+a.toFixed(2)+' A / arms '+Math.round(w)+' W'
    const ctx=$('chart').getContext('2d')
    ctx.clearRect(0,0,624,140);ctx.beginPath()
    t.forEach((row,n)=>ctx.lineTo(624*n/(t.length-1),134-125*row[2]/r.nominal.peakA))
    ctx.strokeStyle='#157975';ctx.lineWidth=3;ctx.stroke()
    ctx.fillStyle='#ea7530';ctx.fillRect(621*idx/(t.length-1),0,3,140)
    R.render(scene,camera)
  }
  function select(){
    const r=trials[test.selectedIndex],ref=data.find(x=>x.name===r.name.replace('oem','ref'))
    const rms=id=>Math.max(...['L','R'].map(k=>r.duty[id+k].rms)).toFixed(2)+' Nm'
    time.max=r.frames.length-1;time.value=0
    $('mass').textContent=r.robotKg.toFixed(2)+' kg robot · '+r.kg+' kg load'
    $('bom').innerHTML=rows([['Shoulder RMS',rms('shoulder')],['Elbow RMS',rms('elbow')],['Hip pitch RMS',rms('hip')]])
    $('detail').textContent=r.push?'100 N for 100 ms at 3.24 s. Foot contacts '+r.steps+'. Check settling and extra steps.':(r.pass?'Pass':'Review')+' at 2 ms. Reference '+(ref.pass?'passed':'failed')+'. Screen uses 40 Nm RMS and 120 Nm peak per drive plus gait and bus checks.'
    const w=n=>n.toFixed(1)+' W'
    $('summary').innerHTML=rows([['Reference · old allowance',w(ref.nominal.avgW)],['Reference · matched losses',w(ref.normalized.avgW)],['OEM · average input',w(r.nominal.avgW)],['OEM · peak current',r.nominal.peakA.toFixed(2)+' A']])
    $('note').textContent='At 36 V start the bus dips to '+r.low.minV.toFixed(2)+' V. Doubling estimated torque losses gives '+w(r.hot.avgW)+' average at nominal voltage.'
    pose()
  }
  function view(i){
    mode=i
    buttons.forEach((b,j)=>b.classList.toggle('active',i===j))
    $('mode').textContent=['Loaded carry','Shoulder pitch','Elbow pitch','Link geometry'][i]
    camera.position.set(...[[1170,1180,805],[331,756,762],[393,811,366],[770,1180,525]][i])
    controls.target.set(...[[98,0,269],[X,155,Z-35],[46,194,236],[0,0,265]][i])
    controls.update();pose()
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=$('art')
    camera.aspect=w/h;camera.zoom=Math.min(1,w/h*1.04);camera.updateProjectionMatrix()
    R.setSize(w,h,false);R.render(scene,camera)
  }
  buttons.forEach((b,i)=>b.onclick=()=>view(i))
  time.oninput=pose;test.onchange=select
  R.setPixelRatio(Math.min(2,devicePixelRatio))
  controls.addEventListener('change',()=>R.render(scene,camera))
  window.addEventListener('resize',resize)
  select();view(0);resize()
}
review().catch(e=>{$('api').textContent=e.message;console.error(e)})
