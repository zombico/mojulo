const names=['lark','flint','vale'],cap=s=>s[0].toUpperCase()+s.slice(1),keys=new Set()
let agent='lark',draft=false,view=0,seat=0,dirty=true,playing=false,live=false,rate=.5,mark=3,command='',power='even'
let sim,paths,reference,prev=null,acc=0
const slider=$('slider'),cards=$('cards'),seats=$('seats'),cache=new Map()
function config(name){
 const idx=$('entry').selectedIndex
 return {craft,blue:name+(draft?'Draft':''),red:$('red').value,spacing:parseInt($('spacing').value),
  offset:[65,-197,120,65,65,65][idx],shape:idx===2?'line':'wedge',wings:$('wings').value,reach:idx===3||idx===4?1800:255,floor:idx===3||idx===5?0:.42}
}
function evaluate(name){
 const spec=config(name),key=JSON.stringify({...spec,craft:null})
 if(cache.has(key))return cache.get(key)
 const s=desk.open(spec,pilots)
 let turn=null
 while(!s.end){
  s.step()
  if(turn==null&&s.snapshot().some(e=>e.id<3&&e.hp&&e.f[0]<-.2))turn=s.tick
 }
 const r={...s.grade(),start:0,endTick:s.tick,hit:s.events[0]?.tick,kill:s.events.find(e=>e.kind==='kill')?.tick,turn}
 cache.set(key,r);return r
}
function trace(){
 for(const [i,s] of sim.sims.entries()){
  const path=paths[i];path.push(s.e.transform.pos.slice());if(path.length>66)path.shift()
 }
}
function seek(t){
 slider.max=reference.endTick;playing=live=false;prev=null;acc=0;keys.clear();slider.disabled=false;command='';power='even'
 sim=desk.open(config(agent),pilots);paths=craft.map(()=>[]);trace()
 while(!sim.end&&sim.tick<t){sim.step();trace()}
 if(sim.sims[seat].e.gone)seat=sim.snapshot().find(e=>e.id<3&&e.hp)?.id??0
 dirty=true;report()
}
function load(t=sim?.tick??190){
 const ref=names.map(evaluate)
 reference=ref[names.indexOf(agent)]
 for(const [i,r] of ref.entries()){
  const b=cards.children[i]
  b.innerHTML='<b class="'+(r.end==='win'?'blue':r.end==='loss'?'red':'gold')+'">'+r.end.toUpperCase()+' · '+r.seconds+' s</b><strong>'+cap(names[i])+'</strong><span>'+r.blue+' vs '+r.red+' left · '+r.wingKills+' wing kills · '+r.assists+' assists</span>'
  for(const el of [b,$('names').children[i]])el.classList.toggle('active',names[i]===agent)
 }
 $('version').textContent=draft?'First draft':'Revised'
 slider.max=reference.endTick
 for(const id of ['hit','kill','turn'])$(id).disabled=reference[id]==null
 seek(t)
}
for(const [i,name] of names.entries()){
 for(const el of [$('names'),cards]){
  const b=document.createElement('button');b.textContent=cap(name)
  b.onclick=()=>{agent=name;load()};el.append(b)
 }
 const b=document.createElement('button')
 b.onclick=()=>{seat=i;mark=sim.orders[i]?.target??3;if(live)keys.clear();dirty=true;report()};seats.append(b)
}
function report(){
 $('view').textContent='View · '+['Chase','Target','Overhead','Cockpit','Squad'][view]
 $('play').textContent=sim.end?'Restart':playing?'Pause':'Play'
 $('take').textContent=live?'Exit live':'Take control';$('take').classList.toggle('on',live)
 $('time').textContent=(sim.tick/30).toFixed(2)+' / '+(+slider.max/30).toFixed(1)+' s'
 slider.value=sim.tick
 $('status').textContent=live?'Wing order · '+(command||$('wings').value):sim.end?'Result · '+sim.end:
  sim.events.length?'Hull hits · '+sim.events.filter(e=>e.kind!=='shield').length:'Closing'
 for(const [i,b] of Array.from(seats.children).entries()){
  const {e}=sim.sims[i],r=sim.tracks[i],o=sim.orders[i]
  b.classList.toggle('active',seat===i);b.classList.toggle('dead',!!e.gone);b.disabled=!!e.gone
  const act=e.gone?(!i||$('wings').value!=='solo'?'Down':'Absent'):live&&seat===i?'Manual':o?.intent||'Inbound'
  b.innerHTML='<b>'+tag(i)+'</b><span>'+act+(e.gone||!o?'':' › '+tag(live&&seat===i?mark:o.target))+'<i style="width:'+100*e.body.hp/craft[i].body.hp+'%"></i></span><em>'+r.hits+' hits</em>'
 }
}
for(const id of ['red','entry','spacing','wings'])$(id).onchange=()=>load()
for(const id of ['start','hit','kill','turn','end'])$(id).onclick=()=>seek(id==='end'?reference.endTick:reference[id])
$('version').onclick=()=>{draft=!draft;load()}
$('view').onclick=()=>{view=(view+1)%5;dirty=true}
$('rate').onclick=()=>{rate=rate===.5?1:rate===1?2:rate===2?.25:.5;$('rate').textContent=rate+'×'}
slider.oninput=()=>seek(+slider.value)
function play(){if(sim.end)seek(0);playing=!playing;prev=null;report()}
$('play').onclick=play
function target(){
 const alive=sim.snapshot().filter(e=>e.id>=3&&e.hp).map(e=>e.id)
 mark=alive[(alive.indexOf(mark)+1)%alive.length]
}
$('take').onclick=()=>{
 if(live){slider.max=reference.endTick;seek(Math.min(sim.tick,reference.endTick));return}
 if(sim.end||sim.sims[seat].e.gone)seek(0)
 live=playing=true;view=0;acc=0;mark=sim.orders[seat]?.target??3;if(sim.sims[mark]?.e.gone)target();prev=null;slider.disabled=true;slider.max=1080;dirty=true
}
function input(){
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 return {forward:axis('KeyW','KeyS'),yaw:axis('KeyD','KeyA'),pitch:axis('ArrowUp','ArrowDown'),roll:axis('KeyE','KeyQ'),fire:keys.has('KeyF'),power:sim.tick%3===0?power:null}
}
addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'&&!live)return
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 keys.add(e.code)
 if(e.code==='Space')play()
 if(e.code==="KeyB"){view=view===4?0:4;dirty=true}
 if(e.code==="KeyV")$('view').click()
 if(live){
  if(e.code==='KeyT')target()
  if(e.code==='KeyG')command=command==='assist'?'free':command==='free'?'':'assist'
  if(e.code==='KeyP')power=({even:'shields',shields:'lasers',lasers:'engines',engines:'even'})[power]
  dirty=true
 }else if(['ArrowLeft','ArrowRight'].includes(e.code))seek(sim.tick+(e.code==='ArrowLeft'?-1:1))
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();playing=false;prev=null;report()})
document.addEventListener('click',e=>e.target.closest('button')?.blur())
function loop(ms){
 if(playing){
  acc+=Math.min(.18,(ms-(prev??ms))/1000)*30*rate
  while(acc>=1&&playing){
   if(live&&sim.sims[mark]?.e.gone)target()
   sim.step(live?{handoff:{seat,input:input(),mark,command}}:{})
   acc--;trace();dirty=true
   if(live&&!sim.end&&sim.sims[mark]?.e.gone)target()
   if(sim.sims[seat].e.gone){
    const next=sim.snapshot().find(e=>e.hp&&e.id<3)
    if(next){seat=next.id;if(live)playing=false}
   }
   if(sim.end)playing=false
  }
 }
 prev=ms
 if(dirty){draw();dirty=false}
 requestAnimationFrame(loop)
}
new ResizeObserver(resize).observe($('screen'))
window.review={get sim(){return sim},get live(){return live},get reference(){return reference},seek}
load();resize();requestAnimationFrame(loop)
