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
import {assemble} from './module.js'
import {manipulators} from './tools.js'
import rig from '../../../rig.json'
import cfg from '../../design.json'

const $=id=>document.getElementById(id),pi=Math.PI
export async function review(data,feedback=null){
  const studio=await assemble(false)
  const {R,T,scene,camera,controls,brick,graphite,brass,teal,silver,drive,group,part,cylinder,rows}=studio
  camera.far=10000;camera.updateProjectionMatrix()
  const {arms,crate}=manipulators(studio)
  if(feedback)feedback.mount(arms,studio)
  const root=group()
  for(const o of [...scene.children])if(o!==root&&o!==crate&&!o.isLight)root.add(o)
  const H=cfg.halfTrackMm,P=H-cfg.pitchInsetMm,Rx=cfg.rollSeatX-25.5
  const K=-1000*rig.thigh,A=K-1000*rig.shin,F=A-108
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

  const grid=new T.GridHelper(3100,31,0x7b8e94,0xb8c5c5)
  grid.rotation.x=pi/2;grid.position.set(500,0,-1);scene.add(grid)
  for(const [i,x] of [335,1085].entries())for(const y of [-236,236]){
    brick(scene,graphite,x,y,305,136,44,610)
    brick(scene,i?teal:brass,x,y,593,137,45,34)
    for(const side of [-1,1]){
      brick(scene,silver,x+side*55,y,297,5,45,548)
      brick(scene,i?teal:brass,x+side*30,y,443,15,45,60)
    }
    brick(scene,graphite,x,y,9,170,56,18)
  }
  const test=$('test'),time=$('time'),play=$('play')
  const buttons=[...document.querySelectorAll('nav button')]
  const names=feedback?.names??['3 kg · baseline','6 kg · standard','6 kg · low friction','6 kg · higher force']
  data.trials.forEach((r,i)=>test.add(new Option(names[i],i)))
  test.selectedIndex=1
  $('supplier').href='https://www.dh-robotics.com/wp-content/uploads/2022/01/PGC-Series.pdf'
  if(feedback)$('supplier').href='https://industry.panasonic.com/global/en/products/fasys/sensor/photoelectric/number/hg-c1050'
  let slow=false
  let r,playing=false,startTime=0
  let mode=0,lastX=0
  function pose(){
    const j=+time.value,f=r.frames[j],t=f[0]
    root.position.set(f[1]*1000,f[2]*1000,f[3]*1000)
    root.quaternion.set(f[5],f[6],f[7],f[4]).normalize()
    root.rotateY(.09)
    for(const [i,a] of arms.entries()){
      const n=8+i*10,q=f.slice(n,n+5)
      q[1]-=.09;legs[i](q,0,false)
      a.upper.rotation.y=f[n+5]-.09;a.fore.rotation.y=f[n+6];a.tool.rotation.y=f[n+7]
      a.shoulderDrive.moving.rotation.z=a.k*a.upper.rotation.y
      a.elbowDrive.moving.rotation.z=a.k*a.fore.rotation.y
      a.fingers.forEach((finger,b)=>finger.position.x=(2*b-1)*(29-1000*f[n+8+b]))
    }
    crate.position.set(...f.slice(28,31).map(x=>1000*x))
    crate.quaternion.set(f[32],f[33],f[34],f[31]).normalize()
    if(mode){
      const x=mode===2?crate.position.x:root.position.x
      camera.position.x+=x-lastX;controls.target.x+=x-lastX;lastX=x
    }
    const phase=t<1.05?'Approach':t<1.6?'Close':t<3.2?'Lift':t<10.4?'Walk':t<12?'Settle':t<12.8?'Lower':t<13.75?'Release':'Retract'
    $('mode').textContent=r.reason&&j===r.frames.length-1?'Grip lost':phase
    const [amps,volts]=r.nominal.trace[j]
    $('num').textContent=t.toFixed(2)+' s · '+amps.toFixed(2)+' A'
    $('bom').innerHTML=rows([['Tray travel',Math.round(f[28]*1000-335)+' mm'],['Left / right foot',Math.round(f[35])+' / '+Math.round(f[36])+' N'],['Weakest pad',Math.min(...f.slice(37,41)).toFixed(1)+' N'],['A / B support',Math.round(f[41]+f[42])+' / '+Math.round(f[43]+f[44])+' N']])
    const ctx=$('chart').getContext('2d')
    ctx.clearRect(0,0,624,140);ctx.beginPath()
    r.nominal.trace.forEach((p,n)=>ctx.lineTo(624*n/(r.frames.length-1),135-125*p[0]/r.nominal.peakA))
    ctx.strokeStyle='#157975';ctx.lineWidth=3;ctx.stroke()
    ctx.fillStyle='#ea7530';ctx.fillRect(621*j/(r.frames.length-1),0,3,140)
    $('summary').innerHTML=rows([['Bus now',volts.toFixed(2)+' V'],['Peak / mean',r.nominal.peakA.toFixed(2)+' A / '+Math.round(r.nominal.avgW)+' W'],['Trial energy',r.nominal.wh.toFixed(3)+' Wh']])
    if(feedback)feedback.draw(r,j,rows)
    R.render(scene,camera)
  }
  function pause(){playing=false;play.textContent=feedback?'Play':'Play cycle'}
  function tick(now){
    if(!playing)return
    time.value=Math.max(0,Math.round((now-startTime)/(slow?200:20)));pose()
    if(+time.value>=+time.max || (slow&&+time.value>=120))pause()
    else requestAnimationFrame(tick)
  }
  if(feedback)$('slow').onclick=()=>{
    if(playing)pause()
    slow=true;time.value=75;startTime=performance.now()-15000
    playing=true;play.textContent='Pause';requestAnimationFrame(tick)
  }
  play.onclick=()=>{
    if(playing){pause();play.textContent='Resume';return}
    slow=false
    if(+time.value>=+time.max||play.textContent!=='Resume')time.value=0
    startTime=performance.now()-20*time.value;playing=true;play.textContent='Pause';requestAnimationFrame(tick)
  }
  function select(){
    pause();r=data.trials[test.selectedIndex]
    time.max=r.frames.length-1;time.value=feedback?Math.min(88,+time.max):r.success?343:time.max
    $('mass').textContent=r.kg+' kg · '+r.target+' N per jaw'
    $('detail').textContent='Friction μ = '+r.mu+'. '+(r.success?'Six steps. Minimum walking clearance '+r.clearanceMm.toFixed(1)+' mm. Released at station B.':'Stopped before walking. Tray lift lag exceeded 8 mm.')
    $('note').textContent=r.success?'36 V start drops below the pack floor. '+(r.kg===6?'Equal load sharing leaves no gripper reserve.':'Test with measured hardware losses.'):'Partial cycle only. Opposed pads must contact the tray to count as a grasp.'
    pose()
  }
  function view(i){
    mode=i
    buttons.forEach((b,j)=>b.classList.toggle('active',i===j))
    camera.position.set(...[[1890,2710,1750],[2150,2140,1280],[560,1160,1170],[710,1420,581]][i])
    controls.target.set(...[[475,0,713],[80,0,758],[0,120,891],[15,0,340]][i])
    lastX=0;controls.update();pose()
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=$('art')
    camera.aspect=w/h;camera.zoom=Math.min(1,w/h*1.04);camera.updateProjectionMatrix()
    R.setSize(w,h,false);R.render(scene,camera)
  }
  buttons.forEach((b,i)=>b.onclick=()=>view(i))
  time.oninput=()=>{pause();pose()};test.onchange=select
  R.setPixelRatio(Math.min(2,devicePixelRatio))
  controls.addEventListener('change',()=>R.render(scene,camera))
  window.addEventListener('resize',resize)
  select();view(feedback?2:0);resize()
}
