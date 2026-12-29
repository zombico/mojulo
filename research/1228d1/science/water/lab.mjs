import * as T from 'three'
import {experiment,trials} from './binding.mjs'
import {hydro,fromWidget} from '../hydro.mjs'
import {station} from './scene.mjs'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
let id='spillway',row=trials.Flood,base=trials.Flood,day=1,high=true,paused=false,speed=1
let yaw=0,pitch=0,zoom=1,rig,t=0,view
const clock={value:0}
function render(){
  rig.frame(canvas.width/canvas.height,yaw,pitch,zoom)
  rig.tick(t)
  renderer.render(rig.scene,rig.camera)
}
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,high?1.65:1))
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  render()
}
function build(){
  view=experiment(row)[id]
  rig?.dispose()
  rig=station(view,day,high,zoom,clock)
  renderer.shadowMap.autoUpdate=!!view.runner.flow&&['turbine','generator'].includes(id)
  renderer.shadowMap.needsUpdate=true
  report()
  resize()
}
const names={dam:'Dam',penstock:'Penstock',turbine:'Turbine',generator:'Generator',plant:'Plant',spillway:'Spillway'}
const fmt=(v,d=0)=>v.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d})
const signed=(v,d=0)=>(v>0?'+':'')+fmt(v,d)
const label=r=>Object.keys(trials).find(k=>String(trials[k])===String(r))||'Custom'
let back=null
function text(id,value){$(id).textContent=value}
function report(){
  const {input:x,result:y,runner:r,reading:[key,value,unit]}=view
  const ref=experiment(base)[id]
  const descriptions={
    spillway:x.spill?'The seven gates share '+x.spill+' m³/s. Try Divert 20, then Draw down. Watch the falls and compare the generator readings.':'The gates are closed. Surface waves remain, while the falling sheets, impact ripples and spray disappear.',
    dam:'Head sets the pressure at the base. The reservoir starts at 6,000 m³. After one minute it holds '+fmt(y.end_m3)+' m³. The landscape stays fixed to isolate the change.',
    plant:'Follow both exits. The spillway releases '+x.spill+' m³/s directly. The powerhouse on the right returns '+x.turbine+' m³/s after extracting energy.',
    penstock:x.turbine?'Head determines nozzle speed. More turbine flow at the same head requires a wider jet. The open section shows the water inside the pipe.':'The nozzle is shut. The penstock can still hold water under pressure.',
    turbine:x.turbine?'The jet turns the buckets at '+fmt(r.rpm,1)+' rpm, shown slowed. The shaft delivers '+fmt(r.mechanical,3)+' MW. Diverting water reduces torque at the same head.':'No jet reaches the buckets. The shaft has stopped and transmits no mechanical power.',
    generator:x.turbine?'The shaft supplies '+fmt(r.mechanical,3)+' MW. With 95% generator efficiency, '+fmt(y.MW,3)+' MW reaches the electrical stage. The green segments fill up to the Flood output.':'The rotor has stopped. Spill can continue with zero electrical output.'
  }
  text('badge',(back?'Reference':'Trial')+'  /  '+label(row))
  text('measure',key)
  text('number',fmt(value,id==='generator'?3:id==='plant'?0:2)+' '+unit)
  text('explain',descriptions[id])
  for(const k in x)text(k,fmt(x[k])+(k==='head'?' m':' m³/s'))
  text('mw',fmt(y.MW,3))
  const change=y.MW-ref.result.MW
  text('delta',back?'Pinned reading':change===0?'Same power as reference':signed(change,3)+' MW vs reference')
  text('end',fmt(y.end_m3)+' m³')
  text('balance',signed(y.delta_m3)+' m³ from start · '+fmt(y.residual_m3)+' m³ unaccounted')
  const span=Math.max(6000,y.end_m3)
  $('waterline').style.width=100*y.end_m3/span+'%'
  $('starting').style.left=100*6000/span+'%'
  $('storage').title='Start 6,000 m³. Net rate '+signed(x.inflow-x.spill-x.turbine)+' m³/s over 60 s.'
  text('equation','6,000 + 60 × ('+x.inflow+' − '+x.turbine+' − '+x.spill+') = '+fmt(y.end_m3)+' m³')
  text('refname',label(base)+' · '+fmt(ref.result.MW,3)+' MW')
  text('swap',back?'Return to trial':'View reference')
  $('pin').disabled=!!back
  text('detail',high?'Detail · High':'Detail · Low')
  text('pause',paused?'Play':'Pause')
  text('light',day?'Night':'Day')
  text('speed',speed+'×')
  const sum=x.spill+x.turbine||1
  $('use').style.width=x.turbine/sum*100+'%'
  $('bypass').style.width=x.spill/sum*100+'%'
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.dataset.key===id)
  for(const b of $('presets').children)b.setAttribute('aria-pressed',b.textContent===label(row))
  const outdoor=['spillway','dam','plant'].includes(id)
  text('cost','Virtual GPU allocated '+rig.plan.spent+' detail pages and '+fmt(rig.plan.triangles)+' triangles to '+(outdoor?'water grids, including any dry bays held in reserve.':'one instance of each selected curved profile.')+' This excludes the rest of the scene.')
}
function button(parent,k,title,fn){
  const b=document.createElement('button')
  b.dataset.key=k
  b.innerHTML=title
  b.onclick=fn
  parent.appendChild(b)
}
function reset(){yaw=pitch=0;zoom=1}
function trial(next){back=null;row=next;build()}
Object.keys(names).forEach((name,i)=>button(document.querySelector('nav'),name,'<small>0'+(i+1)+'</small>'+names[name],()=>{
  id=name;reset();build()
}))
for(const [name,values] of Object.entries(trials))button($('presets'),name,name,()=>trial(values))
$('pin').onclick=()=>{base=row;report()}
$('swap').onclick=()=>{
  if(back){row=back;back=null}else{back=row;row=base}
  build()
}
$('reset').onclick=()=>{reset();build()}
$('light').onclick=()=>{day=1-day;build()}
$('detail').onclick=()=>{high=!high;build()}
$('speed').onclick=()=>{speed=speed===1?.25:speed===.25?.5:1;report()}
$('pause').onclick=()=>{paused=!paused;report()}
$('about').onclick=()=>$('info').showModal()
$('close').onclick=()=>$('info').close()
$('edit').onclick=()=>{
  document.querySelectorAll('input').forEach((el,i)=>el.value=row[i])
  text('error','')
  $('editor').showModal()
}
$('cancel').onclick=()=>$('editor').close()
$('form').onsubmit=e=>{
  e.preventDefault()
  const next=Array.from(document.querySelectorAll('input'),el=>el.valueAsNumber)
  try{experiment(next)}catch{
    text('error','That release would exhaust the 6,000 m³ store before the minute ends.')
    return
  }
  $('editor').close()
  trial(next)
}
$('save').onclick=()=>{
  const pair=fromWidget({version:hydro.revision,base,trial:back||row})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(pair,null,2)],{type:'application/json'}))
  a.download='Hydro-comparison.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
let drag=null
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{
  if(!drag)return
  yaw=T.MathUtils.clamp(yaw-(e.clientX-drag[0])*.004,-.66,.66)
  pitch=T.MathUtils.clamp(pitch+(e.clientY-drag[1])*.004,-.25,.72)
  drag=[e.clientX,e.clientY]
  render()
}
canvas.onwheel=e=>{
  e.preventDefault()
  zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.84,1.75)
  render()
}
let debounce
canvas.addEventListener('wheel',()=>{clearTimeout(debounce);debounce=setTimeout(build,180)})
window.addEventListener('resize',resize)
let last=performance.now()
function loop(now){
  if(!paused&&(view.runner.flow||['dam','plant','spillway'].includes(id))){
    t+=Math.max(0,Math.min((now-last)*.001,.12))*speed
    render()
  }
  last=now
  requestAnimationFrame(loop)
}
if(location.hash==='#capture'){
  paused=true
  window.shot=(name,trial='Flood',light=1,hq=true,time=1.2)=>{
    reset();back=null;paused=true;id=name;row=trials[trial];day=light;high=hq;t=time;build()
    return view.result
  }
  window.sample=(time,angle=0,mag=1)=>{
    t=time;yaw=angle;zoom=mag;render()
    return view.result
  }
}
paused=paused||matchMedia('(prefers-reduced-motion: reduce)').matches
build()
requestAnimationFrame(loop)
