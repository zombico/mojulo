const glass=$('glass'),g=glass.getContext('2d'),map=$('map'),h=map.getContext('2d'),slider=$('slider')
const abs=Math.abs,deg=a=>a*180/Math.PI,fmt=(n,d=1)=>n.toFixed(d),cap=s=>s[0].toUpperCase()+s.slice(1)
const press=(el,yes)=>{el.classList.toggle('on',yes);el.setAttribute('aria-pressed',yes)}
let pilot=0,field=1,mode='final',view=0,speed=1,live=false,playing=false,dirty=true,acc=0,last=null
let sim,line,trail=[],pin=null
const held=new Set(),modes=['final','contrast','first','locked','calm','north']
const events={threshold:'threshold',flare:'flare height',rudder:'rudder',contact:'contact'}
const resetClock=()=>{last=null;acc=0;dirty=true}
const at=id=>line.events.find(e=>e.id===events[id])?.tick
function trace(){
 const o=sim.see()
 if(sim.tick%3===0||sim.result)trail.push([o.x,o.y])
}
function seek(frame,id=null){
 playing=live=false;pin=id;held.clear();sim=desk.open(study.fields[field]);trail=[];trace()
 for(let i=0;i<Math.min(frame,line.tick);i++){sim.step(line.inputs[i]);trace()}
 slider.disabled=false;resetClock();report()
}
const delay=$('delay')
for(let i=0;i<24;i++)delay.add(new Option('+'+i+' s',i))
delay.onchange=()=>{
 const f=study.fields[3]
 f.air.start=+delay.value
 study.pilots.forEach(({flights},i)=>{
  const run=(key,tape)=>desk.run(f,policies[i][key],tape)
  const final=run('final')
  flights[3]={final,first:run('first'),contrast:run('contrast'),
    locked:run(null,final.inputs.map(([a,b,c])=>[a,b,c,0])),
    calm:run(null,flights[0].final.inputs),north:run(null,flights[1].final.inputs)}
 })
 load()
}
function scores(){
 $('gustBox').hidden=field!==3
 $('help').hidden=field===3
 const table=$('summary');table.replaceChildren()
 for(const text of ['Pilot','Result','Offset','Sideways','Nose','Sink','Bank','Time']){
  const t=document.createElement('small');t.textContent=text;table.append(t)
 }
 $('tableMode').textContent=$('weather').children[field].textContent+(field===3?' +'+delay.value+' s':'')+'  /  '+$(mode).textContent
 study.pilots.forEach(({author,flights},i)=>{
  const r=flights[field][mode],b=document.createElement('button')
  b.className=i===pilot?'active':'';b.onclick=()=>{pilot=i;load()}
  const cols=[cap(author),r.outcome,fmt(r.y,2)+' m',fmt(r.vy,2)+' m/s',fmt(r.nose,1)+'°',fmt(r.sink,2)+' m/s',fmt(r.roll)+'°',fmt(r.seconds)+' s']
  cols.forEach((v,j)=>{
   const span=document.createElement('span');span.textContent=v
   if(j===1)span.className=r.precision?'ok':'warn'
   else if(r.missed.includes(['','','offset','drift','nose','sink','bank',''][j]))span.className='warn'
   b.append(span)
  })
  table.append(b)
 })
}
function load(tick=sim?.tick??0){
 const p=study.pilots[pilot],d=p.names[mode]||p.names.final
 line=p.flights[field][mode];slider.max=line.tick
 $('pilot').selectedIndex=pilot
 Array.from($('weather').children).forEach((b,i)=>press(b,i===field))
 modes.forEach(k=>press($(k),k===mode))
 $('title').textContent=({calm:'Calm controls',north:'North wind controls',locked:'Rudder locked'})[mode]||d.title
 $('intent').textContent=({calm:'Replay the calm approach exactly. The air moves the aircraft sideways while the pilot makes no corrections.',
  north:'Replay the original north wind controls. Change the weather to see the effect of the same corrections.',
  locked:'Repeat the revised pilot’s controls with rudder input removed. Compare the nose direction with sideways speed.'})[mode]||d.intent
 scores()
 if(pin&&at(pin)!==undefined)seek(at(pin),pin)
 else seek(tick)
}
for(const k of modes)$(k).onclick=()=>{mode=k;load()}
for(const [i,b] of Array.from($('weather').children).entries())b.onclick=()=>{field=i;load()}
$('pilot').onchange=()=>{pilot=$('pilot').selectedIndex;load()}
slider.oninput=()=>seek(+slider.value)
$('start').onclick=()=>seek(0)
for(const id of Object.keys(events))$(id).onclick=()=>seek(at(id),id)
function toggle(){
 if(sim.result){const manual=live;seek(0);if(manual)take();else playing=true}
 else playing=!playing
 pin=null;resetClock();report()
}
function take(){
 if(live){seek(sim.tick);return}
 if(sim.result)seek(Math.max(0,line.tick-180))
 held.clear();live=playing=true;pin=null;slider.disabled=true;resetClock();report()
}
function changeView(){view=(view+1)%4;dirty=true;report()}
$('take').onclick=take;$('view').onclick=changeView;$('play').onclick=toggle
$('speed').onclick=()=>{speed=speed===1?.25:speed===.25?.5:speed===.5?2:speed===2?4:1;$('speed').textContent=speed+'×';resetClock()}
document.addEventListener('click',e=>e.target.closest('button')?.blur())
addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'&&!live&&e.code!=='Space')return
 const k=e.code
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(k==='Space')toggle()
 if(k==='KeyV')changeView()
 if(!live&&(k==='ArrowLeft'||k==='ArrowRight'))seek(Math.max(0,sim.tick+(k==='ArrowRight'?1:-1)))
 held.add(k)
})
addEventListener('keyup',e=>held.delete(e.code))
addEventListener('blur',()=>{held.clear();playing=false;resetClock()})
function stick(){
 const axis=(a,b)=>+held.has(a)-held.has(b)
 return desk.pack({forward:axis('KeyW','KeyS'),lift:axis('ArrowUp','ArrowDown'),turn:axis('KeyD','KeyA'),rudder:axis('KeyE','KeyQ')})
}
function resize(){
 const w=glass.clientWidth,H=glass.clientHeight,dpr=Math.min(1.6,devicePixelRatio)
 renderer.setPixelRatio(dpr);renderer.setSize(w,H,false);camera.aspect=w/H
 for(const c of [glass,map]){
  c.width=Math.round(c.clientWidth*dpr);c.height=Math.round(c.clientHeight*dpr);c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)
 }
 dirty=true
}
function overlay(o,w,H,{x,y,a,b}){
 const s=Math.min(1,w/655)
 g.clearRect(0,0,w,H)
 g.strokeStyle='#f9fafcd9';g.lineWidth=1.6;g.strokeRect(x,y,a,b)
 g.fillStyle='#091729eb';g.fillRect(x,y+b,a,22)
 g.fillStyle='#fff';g.textAlign='center';g.font='600 '+(w<600?9:11)+'px monospace'
 const v=Math.hypot(o.windX,o.windY)
 g.fillText(v<.01?'CALM':(o.windY<0?'→  ':'←  ')+fmt(v)+' m/s',x+a/2,y+b+15)
 if(view===1){
  g.strokeStyle='#fff';g.shadowBlur=4;g.shadowColor='#111';g.lineWidth=2
  g.beginPath();g.moveTo(w/2-24,H/2);g.lineTo(w/2-6,H/2);g.lineTo(w/2,H/2+5);g.lineTo(w/2+6,H/2);g.lineTo(w/2+24,H/2);g.stroke()
  g.shadowBlur=0
 }
 const grad=g.createLinearGradient(0,H-105*s,0,H)
 grad.addColorStop(0,'rgba(4,13,22,0)');grad.addColorStop(1,'rgba(4,13,22,.94)')
 g.fillStyle=grad;g.fillRect(0,H-105*s,w,105*s)
 const stats=[['AIR',fmt(o.speed)+' m/s'],['HEIGHT',fmt(o.z)+' m'],['SIDEWAYS',fmt(o.vy,2)+' m/s'],['SINK',fmt(-o.vz,2)+' m/s'],['NOSE',fmt(deg(o.heading))+'°'],['BANK',fmt(deg(o.bank))+'°']]
 stats.forEach(([name,v],i)=>{
  const xx=(i+.5)*w/stats.length
  g.fillStyle='#d2eaf1';g.font='bold '+Math.max(8,11*s)+'px monospace';g.fillText(name,xx,H-38*s)
  g.fillStyle='#fff';g.font='bold '+Math.max(9,17*s)+'px monospace';g.fillText(v,xx,H-15*s,w/stats.length-4)
 })
}
function plot(o){
 const W=map.clientWidth,H=map.clientHeight
 h.clearRect(0,0,W,H)
 const range=Math.max(8,...trail.map(p=>abs(p[1])*1.1),abs(o.y)*1.1)
 const X=x=>7+(W-17)*(x+1050)/1400,Y=y=>H/2-y*(H/2-7)/range
 h.fillStyle='#24313c';h.fillRect(X(0),Y(22.5),W-X(0),Y(-22.5)-Y(22.5))
 h.fillStyle='#26453f';h.fillRect(X(100),Y(5),W-X(100),Y(-5)-Y(5))
 h.strokeStyle='#a0b5bd';h.setLineDash([3,3]);h.beginPath();h.moveTo(0,Y(0));h.lineTo(W,Y(0));h.stroke();h.setLineDash([])
 h.fillStyle='#b2bdc9';h.font='10px monospace';h.fillText('+'+Math.ceil(range)+' m',5,12);h.fillText('−'+Math.ceil(range)+' m',5,H-6)
 h.strokeStyle='#65e6d0';h.lineWidth=1.7;h.beginPath()
 for(const [x,y] of trail)h.lineTo(X(x),Y(y))
 h.lineTo(X(o.x),Y(o.y));h.stroke()
 h.fillStyle='#ffca62';h.beginPath();h.arc(Math.min(W-5,X(o.x)),Y(o.y),4,0,Math.PI*2);h.fill()
}
function report(){
 const o=sim.see(),r=live?sim.result:line
 $('read').textContent=(live?'LIVE':playing?'REPLAY':sim.result?'CONTACT':'REVIEW')+'  /  '+(o.x<0?Math.round(-o.x)+' m to strip':Math.round(o.x)+' m along')+(sim.e.stalled?' · STALL':'')
 $('play').textContent=sim.result?'Restart':playing?'Pause':live?'Resume':'Play'
 $('take').textContent=live?'Exit live':'Take control';press($('take'),live)
 $('view').textContent='View · '+['Chase','Pilot','Wing','Overhead'][view]
 for(const id of Object.keys(events))$(id).disabled=live||at(id)===undefined
 $('focus').textContent=fmt(o.y,2)+' m';slider.value=sim.tick
 $('time').textContent=fmt(o.t,2)+' / '+fmt(live?65:line.seconds,2)+' s'
 $('caption').textContent=live?'Your flight':'Touchdown'
 $('result').textContent=r?r.outcome:'Flying'
 $('result').style.color=!r||r.precision?'var(--cyan)':'var(--gold)'
 $('stats').textContent=r?fmt(r.seconds,2)+' s · '+fmt(r.x,1)+' m along · '+fmt(r.y,2)+' m offset'+(r.missed.length?' · Check '+r.missed.join(', '):''):
 'Lever '+Math.round(o.lever*100)+'% · '+fmt(Math.hypot(o.vx,o.vy))+' m/s over ground'
 $('windnote').textContent='Ground '+fmt(Math.hypot(o.vx,o.vy))+' m/s  ·  Throttle '+Math.round(o.lever*100)+'%  ·  '+(o.windY===0?'Calm':o.windY<0?'Wind right':'Wind left')
}
function frame(){
 const w=glass.clientWidth,H=glass.clientHeight,o=sim.see()
 const box=render(sim,view,w,H)
 overlay(o,w,H,box);plot(o);report()
}
function update(ms){
 if(last===null)last=ms
 if(playing){
  acc+=Math.min(.18,(ms-last)/1000)*speed*30
  while(acc>=1&&playing){
   sim.step(live?stick():line.inputs[sim.tick]);trace();acc--;dirty=true
   if(sim.result){playing=false;pin='contact'}
  }
 }
 last=ms
 if(dirty){frame();dirty=false}
 requestAnimationFrame(update)
}
window.airReview={get sim(){return sim},get recording(){return line},get live(){return live},get wind(){return wind.value.toArray()},get drift(){return travel.value.toArray()}}
new ResizeObserver(resize).observe($('screen'))
load(660);resize();requestAnimationFrame(update)
