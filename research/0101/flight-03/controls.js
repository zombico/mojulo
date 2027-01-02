const fmt=(x,n=1)=>Number(x).toFixed(n), names=['Trainer','Transport','Jet']
const views=[$('main'),$('second'),$('third')],slider=$('slider'),delay=$('delay')
const weatherKeys=['calm','north','south','gust'],held=new Set()
const ruleText={
 fit:'Keep steering. Fit power and descent to the aircraft.',
 tape:'Replay the trainer’s exact inputs in each aircraft.',
 raw:'Let the original trainer pilot react to each aircraft.',
 power:'Change the throttle and brake commands only.',
 descent:'Change the pitch command only. Keep the pilot’s throttle.',
 low:'Use the alternative wing-low steering with adapted descent.',
 calm:'Replay each aircraft’s own calm approach in this weather.'
}
let focus=1,view=0,skyKey='north',mode='fit',pilot=2,at=0,end=0,lines,sims,field,order
let playing=false,live=false,dirty=true,acc=0,previous=null,speed=1,bookmark=null
const together=()=>$('sync').value==='clock'
const reset=()=>{dirty=true;previous=null;acc=0}
const indexAt=(i,t)=>clamp(t+(together()?0:lines[i].tick-end),0,lines[i].tick)
let lastRun,lastKey
function rebuild(){
 field=fields[skyKey]
 if(skyKey==='gust')for(const f of field)f.air.start=+delay.value
 const key=[skyKey,delay.value,pilot].join('/')
 if(lastKey!==key){lastRun=compare(field,policies[pilot],fields.calm);lastKey=key}
 lines=lastRun.map(r=>r[mode])
 $('rule').textContent=ruleText[mode]
 delay.parentElement.hidden=skyKey!=='gust'
 Array.from($('weather').children).forEach((b,i)=>{
  b.classList.toggle('on',skyKey===weatherKeys[i])
  b.setAttribute('aria-pressed',skyKey===weatherKeys[i])
 })
}
function jumpToGust(k,start){
 skyKey='gust';mode=k;$('mode').value=k;delay.value=start;bookmark='contact'
 load();$('wall').scrollIntoView({block:'nearest'})
}
$('reverse').onclick=()=>{
 focus=2;pilot=0;$('pilot').selectedIndex=0;view=2;$('sync').value='contact'
 jumpToGust('descent',0)
}
function timing(){
 $('pairTitle').textContent=$('pilot').value+' / '+names[focus]+' · 24 gust starts'
 for(const k of ['descent','fit']){
  const row=$(k),list=scores[[pilot,focus,k].join('/')]
  row.replaceChildren()
  const b=document.createElement('b')
  b.textContent=(k==='fit'?'Adapted':'Descent only')+' · '+list.filter(x=>x==='Precision').length
  row.append(b)
  list.forEach((outcome,g)=>{
   const cell=document.createElement('button')
   cell.classList.toggle('hit',outcome==='Precision')
   cell.classList.toggle('chosen',!live&&skyKey==='gust'&&+delay.value===g&&mode===k)
   cell.textContent=g;cell.title='+'+g+' s · '+outcome
   cell.setAttribute('aria-label',b.textContent.split(' · ')[0]+', '+cell.title)
   cell.onclick=()=>jumpToGust(k,g)
   row.append(cell)
  })
 }
}
function table(){
 timing()
 const root=$('results')
 root.replaceChildren()
 const title=document.createElement('div')
 title.className='record'
 for(const label of ['Aircraft','Result','Sink','Drift','Offset','Nose','Speed','Along','Time']){
  const s=document.createElement('small');s.textContent=label;title.append(s)
 }
 root.append(title)
 lines.forEach((r,i)=>{
  const manual=live&&i===focus
  if(manual)r=sims[i].result
  const b=document.createElement('button')
  b.className='record'+(i===focus?' active':'')
  b.onclick=()=>select(i)
  const row=r?[names[i],r.outcome,fmt(r.sink,2),fmt(r.vy,2),fmt(r.y,2)+' m',fmt(r.nose)+'°',fmt(r.speed)+' m/s',fmt(r.x)+' m',fmt(r.seconds)+' s']:[names[i],'Live',...Array(7).fill('–')]
  row.forEach((v,j)=>{
   const s=document.createElement(j?'span':'b')
   s.textContent=v+(r&&(j===2||j===3)?' m/s':'')
   if(j===1&&r)s.className=r.precision?'good':'bad'
   if(r?.missed.includes(['','','sink','drift','offset','nose','speed','zone'][j]))s.className='bad'
   b.append(s)
  })
  root.append(b)
 })
}
function advance(t){
 at=clamp(t,0,end)
 for(let i=0;i<3;i++){
  const target=indexAt(i,at)
  if(!sims[i]||target<sims[i].tick)sims[i]=desk.open(field[i])
  while(sims[i].tick<target&&!sims[i].result)sims[i].step(lines[i].inputs[sims[i].tick])
 }
 dirty=true
}
function seek(t,pin=null){
 playing=live=false;held.clear();bookmark=pin
 sims=[];advance(t);reset();table();report()
}
function locate(key){
 if(key==='start')return 0
 const r=lines[focus]
 const tick=r.events.find(e=>e.id===key)?.tick??r.tick
 return tick+(together()?0:end-r.tick)
}
function load(){
 const position=together()?at:at-end
 rebuild()
 // End-aligned playback starts when the shortest recording begins.
 end=together()?Math.max(...lines.map(l=>l.tick)):Math.min(...lines.map(l=>l.tick))
 slider.min=0;slider.max=end
 const t=bookmark?locate(bookmark):position+(together()?0:end)
 seek(t,bookmark)
}
function select(i){
 if(i===focus)return
 focus=i
 if(live||bookmark)seek(bookmark?locate(bookmark):at,bookmark)
 else{dirty=true;table();report()}
}
function report(){
 order=[focus,...[0,1,2].filter(i=>i!==focus)]
 const sim=sims[focus]
 const t=live?sim.tick:together()?at:at-end
 $('time').textContent=fmt(t/30,2)+' s'
 $('camera').textContent=['Chase','Pilot','Wing','Overhead'][view]+' · V'
 $('play').textContent=playing?'Pause':(live?sim.result:at===end)?'Restart':'Play'
 $('rate').textContent=speed+'×'
 slider.value=at;slider.disabled=live
 $('take').textContent=live?'Exit live':'Take control'
 $('hint').textContent=live?'Flying '+names[focus]+' · other flights held':together()?'Elapsed time · each aircraft stops at contact':'Seconds to contact · the wind clock differs across views'
 $('flare').disabled=!lines[focus].events.some(e=>e.id==='flare height')
 $('threshold').disabled=!lines[focus].events.some(e=>e.id==='threshold')
}
function frame(){
 report()
 const bounds=$('wall').getBoundingClientRect()
 const w=Math.round(bounds.width),h=Math.round(bounds.height)
 if(renderer.domElement.style.width!==w+'px'||renderer.domElement.style.height!==h+'px'){renderer.setSize(w,h,false);renderer.domElement.style.width=w+'px';renderer.domElement.style.height=h+'px'}
 views.forEach((el,n)=>{
  const i=order[n],sim=sims[i],o=sim.see()
  const rect=el.getBoundingClientRect()
  const W=Math.round(rect.width),H=Math.round(rect.height)
  const box=render(sim,view,W,H,{index:i,left:Math.round(rect.left-bounds.left),bottom:Math.round(bounds.bottom-rect.bottom),inset:n===0})
  const t=fmt(o.t,2)+' s'
  const airSpeed=Math.hypot(o.windX,o.windY)
  if(!n){
   $('name').textContent=names[i]+'  /  '+(live?'LIVE  /  ':'')+t
   $('sock').style.width=box.a+'px';$('sock').style.height=box.b+'px'
   $('wind').textContent=airSpeed<.01?'Calm':(o.windY<0?'→ ':'← ')+fmt(airSpeed)+' m/s'
  }else{
   el.querySelector('button').textContent=names[i]+'  +'
   el.querySelector('.tag').textContent=t+'  /  '+(airSpeed<.01?'Calm':fmt(airSpeed)+' m/s')
  }
  const stats=[['Air',fmt(o.speed)+' m/s'],['Height',fmt(o.z)+' m'],['Offset',fmt(o.y,2)+' m'],['Sink',fmt(-o.vz,2)+' m/s'],['Drift',fmt(o.vy,2)+' m/s']]
  if(!n)stats.push(['Bank',fmt(o.bank*180/Math.PI)+'°'])
  const statsEl=el.querySelector('.metrics')
  if(statsEl.childElementCount!==stats.length)statsEl.innerHTML=stats.map(([k])=>'<div><small>'+k+'</small><span></span></div>').join('')
  stats.forEach(([,v],j)=>statsEl.children[j].lastChild.textContent=v)
 })
 dirty=false
}
function stepLive(){
 const axis=(p,m)=>Number(held.has(p))-Number(held.has(m))
 const s=sims[focus]
 s.step(desk.pack({turn:axis('KeyD','KeyA'),lift:axis('ArrowUp','ArrowDown'),rudder:axis('KeyE','KeyQ'),forward:axis('KeyW','KeyS')}))
 if(s.result){playing=false;table()}
 dirty=true
}
function take(){
 if(live){seek(at);return}
 if(sims[focus].result)seek(locate('contact')-180)
 live=playing=true;bookmark=null;held.clear();reset();table();report()
}
function toggle(){
 if(live&&sims[focus].result){seek(at);take();return}
 if(!live&&at===end)seek(0)
 playing=!playing;bookmark=null;reset();report()
}
function loop(ms){
 if(playing){
  acc+=Math.min(.2,(ms-(previous??ms))/1000)*30*speed
  while(acc>=1&&playing){
   acc--
   if(live)stepLive()
   else{advance(at+1);if(at===end){playing=false;bookmark='contact'}}
  }
 }
 previous=ms
 if(dirty)frame()
 requestAnimationFrame(loop)
}
for(let i=0;i<24;i++)delay.add(new Option('+'+i+' s',i))
delay.onchange=load
$('pilot').onchange=()=>{pilot=$('pilot').selectedIndex;load()}
$('mode').onchange=()=>{mode=$('mode').value;load()}
$('sync').onchange=()=>{const tick=sims[focus].tick;at=together()?tick:tick-lines[focus].tick+end;load()}
Array.from($('weather').children).forEach((b,i)=>b.onclick=()=>{skyKey=weatherKeys[i];load()})
for(const [id,key] of Object.entries({start:'start',threshold:'threshold',flare:'flare height',contact:'contact'}))
 $(id).onclick=()=>seek(locate(key),key)
$('camera').onclick=()=>{view=(view+1)%4;dirty=true}
$('play').onclick=toggle;$('take').onclick=take
$('rate').onclick=()=>{speed=speed===1?.25:speed===.25?.5:speed===.5?2:1;reset()}
slider.oninput=()=>seek(+slider.value)
views.slice(1).forEach((el,i)=>el.onclick=()=>select(order[i+1]))
addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'&&!live)return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 if(e.code==='Space')toggle()
 if(e.code==='KeyV')$('camera').click()
 if(!live&&['ArrowLeft','ArrowRight'].includes(e.code))seek(at+(e.code==='ArrowLeft'?-1:1))
 held.add(e.code)
})
document.addEventListener('click',e=>e.target.closest('button')?.blur())
addEventListener('keyup',e=>held.delete(e.code))
addEventListener('blur',()=>{playing=false;held.clear();reset()})
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
new ResizeObserver(()=>dirty=true).observe($('wall'))
window.fleetReview={get sims(){return sims},get lines(){return lines},get live(){return live},get focus(){return focus},get time(){return at}}
at=-240;load();requestAnimationFrame(loop)
