const modes=['echo','point','follow','pace','yield'],modesText=['Copy inputs','Hold position','Follow turn','Ease off','Make room']
const strategies=[
 'Both wings use the lead’s stick inputs in their own craft.',
 'Correct the distance to the assigned position using the lead’s current velocity.',
 'Account for the inside and outside wings travelling different distances in a turn.',
 'The leader reduces speed when either wing falls behind its assigned position.',
 'The leader eases off. Wing 2 also moves lower if it predicts a close pass with Wing 1.'
]
let realm=location.hash==='#orbit'?'space':'earth',shape='wedge',mode='yield',loss='left',spacing=48,seat=0,view=0,speed=1
let live=false,playing=false,stress=false,dirty=true,previous=null,acc=0,spec,sim,nearest=0,events={},history=[]
const held=new Set(),slider=$('slider'),seats=$('seats'),summary=$('summary')
const buttonState=(button,on)=>{button.classList.toggle('on',on);button.setAttribute('aria-pressed',on)}
const reset=()=>{previous=null;acc=0;dirty=true}
const select=(id,fn)=>$(id).onchange=()=>{fn($(id).value);load()}
for(const [i,name] of labels.entries()){
 const b=document.createElement('button')
 b.innerHTML='<b style="color:'+palette[i]+'">0'+(i+1)+'</b><span></span><span></span>'
 b.onclick=()=>{seat=i;if(live)held.clear();dirty=true;report()}
 seats.append(b)
}
function state(){
 if(sim.end==='ground')return 'Ground contact'
 if(sim.end)return sim.grade().complete?'Clean finish':'Check flight'
 if(sim.clearance<0)return 'Buffer overlap'
 if(sim.yielding)return 'Wing 2 making room'
 if(loss!=='none'&&sim.tick>=events.cut&&sim.tick<events.restore)return 'Wing '+(loss==='left'?1:2)+' · throttle cut'
 if(sim.pace>.5)return 'Lead easing off'
 return Math.max(...sim.getErrors())>8?'Regrouping':'In position'
}
function table(){
 summary.replaceChildren()
 const first=document.createElement('div');first.className='head'
 for(const text of ['Response','Finish','Min gap','Rejoin','Peak error','Off station','Forward']){
  const t=document.createElement('small');t.textContent=text;first.append(t)
 }
 summary.append(first)
 const records=stress?modes.map(m=>({mode:m,...desk.run({...spec,mode:m}).result})):
   results.filter(r=>r.realm===realm&&r.shape===shape&&r.spacing===spacing&&r.loss===loss)
 for(const r of records){
  const b=document.createElement('button')
  b.classList.toggle('active',mode===r.mode)
  b.onclick=()=>{mode=r.mode;load()}
  const status=r.closest<0?'Overlap':r.onStation===true||r.onStation==='true'?'Clean':'Outside'
  const cells=[modesText[modes.indexOf(r.mode)],status,fmt(r.closest,2)+' m',r.rejoinSeconds==null?'–':fmt(r.rejoinSeconds)+' s',
    fmt(r.peakError)+' m',fmt(r.offStationSeconds)+' s',fmt(r.progress,0)+' m']
  cells.forEach((text,j)=>{
   const t=document.createElement(j?'span':'b')
   t.textContent=text
   if(j===1)t.className=status==='Clean'?'good':'warn'
   if(j===2&&r.closest<0)t.className='warn'
   b.append(t)
  })
  summary.append(b)
 }
}
function trace(){
 if(sim.tick%3===0){history.push(sim.pos());if(history.length>38)history.shift()}
}
function advance(t){
 if(!sim||t<sim.tick){sim=desk.open(spec);history=[];trace()}
 while(!sim.end&&sim.tick<t){sim.step();trace()}
}
function seek(t){
 live=playing=false;held.clear();slider.disabled=false
 sim=desk.open(spec);history=[];trace();advance(Math.round(Math.max(0,Math.min(1200,t))))
 reset();report()
}
function load(t=sim?.tick??157){
 const space=realm==='space'
 if(stress){shape='column';loss='left';spacing=space?32:56}
 spec=structuredClone(study[realm])
 Object.assign(spec,{mode,shape,loss,spacing,start:stress?(space?13:22):7})
 if(stress&&!space)for(const c of spec.craft)c.rule.air={from:180,speed:9,dir:[0,1]}
 for(const [id,value] of Object.entries({mode,shape,loss,spacing})){
  const el=$(id)
  if(id==='spacing'){
   if(el.options.length>3)el.remove(3)
   if(stress)el.add(new Option(spacing+' m',spacing))
  }
  el.value=value
 }
 for(const id of ['earth','space'])buttonState($(id),realm===id)
 buttonState($('stress'),stress);$('stress').textContent=stress?'Exit test':'Test limits'
 prepareScene(spec)
 const studyRun=desk.open(spec)
 let best=Infinity
 while(!studyRun.end){
  studyRun.step()
  if(studyRun.clearance<best){best=studyRun.clearance;nearest=studyRun.tick}
 }
 events={start:0,end:studyRun.length,near:nearest}
 for(const {id,tick} of studyRun.events)events[({loss:'cut',rejoin:'join'})[id]||id]=tick
 for(const b of $('events').querySelectorAll('button'))b.disabled=events[b.id]==null
 $('headline').textContent=modesText[modes.indexOf(mode)]
 $('intent').textContent=strategies[modes.indexOf(mode)]
 $('caption').textContent=(space?'Orbit':stress?'Coast · S 9 m/s':'Coast · N 6 m/s')+'  /  '+shape+' · '+spacing+' m  /  '+(loss==='none'?'no cut':'cut at '+spec.start+' s')
 table();seek(t==='near'?nearest:t)
}
function report(){
 $('badge').textContent=(live?'Live · ':'')+state()
 $('clock').textContent=live?labels[seat]:spec.space?'Space':'Earth'
 $('camera').textContent='View · '+['Formation','Above','Chase','Side'][view]
 $('play').textContent=sim.end?'Restart':playing?'Pause':'Play'
 $('take').textContent=live?'Exit live':'Take control';buttonState($('take'),live)
 $('time').textContent=fmt(sim.world.time,2)+' / 40 s';slider.value=sim.tick
 $('rate').textContent=speed+'×'
 const errors=sim.getErrors()
 for(const [i,b] of Array.from(seats.children).entries()){
  const o=sim.sims[i].see()
  b.classList.toggle('active',i===seat);b.setAttribute('aria-pressed',seat===i)
  b.children[1].innerHTML=spec.craft[i].name+'<small>'+labels[i]+' · '+fmt(o.speed)+' m/s</small>'
  b.children[2].innerHTML=(i?fmt(errors[i])+' m':'Anchor')+'<small>'+fmt(o.lever*100,0)+'% throttle</small>'
  b.children[2].className=errors[i]>8?'warn':'good'
 }
 const r=sim.grade()
 $('detail').textContent=sim.end?'Min gap '+fmt(r.closest,2)+' m · off station '+fmt(r.offStationSeconds)+' s · '+fmt(r.progress,0)+' m forward':
  sim.yielding?'Wing 2 aims below Wing 1. The lower lane changes the flight path through pitch control.':
  sim.pace>.5?'The leader has reduced its target speed by '+fmt(sim.pace)+' m/s to help the group rejoin.':
  'Dashed circles mark the wings’ assigned positions. Choose a pilot to take control.'
}
function toggle(){
 if(sim.end)seek(0)
 playing=!playing;reset();report()
}
function handoff(){
 if(live){seek(sim.tick);return}
 if(sim.end)seek(sim.tick-240)
 held.clear();live=playing=true;slider.disabled=true;reset();report()
}
function manual(){
 const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
 const right=axis('KeyD','KeyA'),up=axis('ArrowUp','ArrowDown')
 return {forward:axis('KeyW','KeyS'),turn:right,lift:up,pitch:up,yaw:right,roll:axis('KeyE','KeyQ')}
}
function loop(ms){
 if(playing){
  acc+=Math.min(.2,(ms-(previous??ms))/1000)*30*speed
  while(playing&&acc>=1){
   sim.step(live?{manual:manual(),seat}:{});trace();dirty=true;acc--
   if(sim.end)playing=false
  }
 }
 previous=ms
 if(dirty){draw();dirty=false}
 requestAnimationFrame(loop)
}
for(const id of ['earth','space'])$(id).onclick=()=>{realm=id;load(stress?'near':undefined)}
select('mode',v=>mode=v);select('shape',v=>{shape=v;if(stress)spacing=48;stress=false})
select('loss',v=>{loss=v;if(stress)spacing=48;stress=false});select('spacing',v=>{spacing=+v;stress=false})
$('case').onclick=()=>{stress=false;shape='column';mode='pace';loss='left';spacing=48;view=3;load('near')}
$('stress').onclick=()=>{stress=!stress;spacing=48;mode='yield';view=3;load('near')}
$('rate').onclick=()=>{speed=speed===1?.25:speed===.25?.5:speed===.5?2:1;reset();report()}
$('camera').onclick=()=>{view=(view+1)%4;dirty=true}
$('play').onclick=toggle;$('take').onclick=handoff
slider.oninput=()=>seek(+slider.value)
for(const b of $('events').querySelectorAll('button'))b.onclick=()=>seek(events[b.id])
addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'&&!live)return
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 if(e.code==='Space')toggle()
 if(e.code==='KeyV')$('camera').click()
 if(!live&&['ArrowLeft','ArrowRight'].includes(e.code))seek(sim.tick+(e.code==='ArrowLeft'?-1:1))
 held.add(e.code)
})
document.addEventListener('click',e=>e.target.closest('button')?.blur())
addEventListener('keyup',e=>held.delete(e.code))
addEventListener('blur',()=>{held.clear();playing=false;reset()})
new ResizeObserver(resize).observe($('screen'))
window.formationReview={get sim(){return sim},get spec(){return spec},get live(){return live},get nearest(){return nearest}}
load();resize();requestAnimationFrame(loop)
