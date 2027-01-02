document.title=story.title+' · '+season;
$('title').textContent=story.title;
$('place').textContent=story.village+'   /   '+({rain:'After rain',winter:'Winter',clear:'Clear sky'})[season];
const held=new Set();
let paused=false,last=0,acc=0,heading=0,moving=false,rescue=opening,noticeUntil=0,t=0;
const announce=(s,dt=2.8)=>{$('status').textContent=s;noticeUntil=t+dt};
function pause(value){
 paused=value;held.clear();moving=false;acc=0;
 $('pause').textContent=value?'Resume':'Pause';announce(value?'Paused':'',value?Infinity:0);
}
function reset(save){
 const next=make();if(save)next.restore(save);
 run=next;rescue=next.checkpoint();heading=0;pause(false);
}
$('reset').onclick=()=>reset();
$('retry').onclick=()=>reset(rescue);
$('pause').onclick=()=>pause(!paused);
$('save').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(run.checkpoint())],{type:'application/json'}));
 const link=document.createElement('a');link.download=story.id+'-journey.json';link.href=url;link.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('load').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>160000)throw Error('File too large');
  const checkpoint=JSON.parse(await f.text());
  const test=make();test.restore(checkpoint);
  if(test.read().mode==='lost')throw Error('Defeated');
  reset(checkpoint);announce('Journey restored');
 }catch{announce('Choose a playable recording from this world.')}
};
const controls={ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'};
addEventListener('keydown',e=>{
 const key=controls[e.code]||e.key.toUpperCase();
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'&&!e.repeat)pause(!paused);
 if(['W','A','S','D','F','R'].includes(key)){e.preventDefault();if(!e.repeat)held.add(key)}
});
addEventListener('keyup',e=>held.delete(controls[e.code]||e.key.toUpperCase()));
addEventListener('blur',()=>{held.clear();if(run.duel())pause(true)});
for(const el of document.querySelectorAll('[data-key]')){
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);held.add(el.dataset.key)};
 el.onlostpointercapture=el.onpointerup=el.onpointercancel=()=>held.delete(el.dataset.key);
}
function step(){
 const before=run.read();
 const key=run.duel()?(held.has('R')?'R':held.has('F')?'F':'.'):[...held].reverse().find(k=>'WASD'.includes(k));
 held.delete('R');moving=false;
 if(!key||!run.step(key))return;
 const after=run.read();
 moving=String(before.position)!==String(after.position);
 if(moving)heading={W:0,A:pi/2,D:-pi/2,S:pi}[key];
 if(before.mode==='walk'&&after.mode==='fight'){
  const inputs=run.checkpoint().inputs,chunk=inputs.pop(),n=Number(chunk.slice(1))-1;
  if(n)inputs.push(chunk[0]+n);
  rescue={identity:opening.identity,inputs};heading=0;
 }
 if(!before.discovery&&after.discovery)announce(story.relic+'  ·  '+(story.power==='ward'?'Incoming blows reduced':'Enemy vitality halved'));
 if(after.cleared.length>before.cleared.length)announce(before.remaining[0]+'  ·  Defeated',1.15);
}
const body=(x,y,heading,moving=false)=>({transform:{pos:[x,-y,0],heading},moving,body:{hp:1}});
function placed(e,x,y){
 return {...e,transform:{...e.transform,pos:[x+e.transform.pos[0],-y+e.transform.pos[1],e.transform.pos[2]]}};
}
function draw(dt){
 const state=run.read(),[x,y]=state.position,i=state.cleared.length;
 const duel=run.duel(),active=duel?.world.byId;
 const subject=active?placed(active.hero,x,y):body(x,y,heading,moving);
 ronin.pose(subject,t,dt);
 enemies.forEach((model,j)=>{
  model.root.visible=j>=i;
  if(j>=i)model.pose(j===i&&active?placed(active.foe,x,y):body(route.stations[j].x,0,pi),t,dt);
 });
 treasure.visible=!state.discovery;sash.visible=!!state.discovery;
 const back=active?4.6:5.32;
 const lateral=active?y+1.8:y*.78+1.16;
 camera.position.set(lateral,active?2.6:2.35,back-x);
 camera.lookAt(y*.82,active?1:1.24,-x-(active?.72:3.9));
 weather(t,dt);
 $('bar').style.width=Math.max(0,state.hp/story.health*100)+'%';
 $('bag').textContent=Math.max(0,state.hp)+' / '+story.health+' HP  ·  '+(state.discovery||'No relic');
 $('stage').textContent=story.bridge+'   /   '+i+' of '+story.guards.length+' defeated';
 $('retry').hidden=state.mode!=='lost';
 $('goal').textContent=state.mode==='lost'?'Defeat  ·  Retry the crossing':state.mode==='won'?'Arrived in '+story.village:
 active?state.remaining[0]+'  ·  '+state.duel.enemy+' HP  ·  Strike or roll':
 i===story.guards.length?'Walk through the gate to '+story.village:
 !state.discovery&&x<5?'Seek the shrine on your '+story.side+' or cross unprotected':
 Math.abs(y)>route.rail?'Return to the centre path':'Approach '+state.remaining[0]+' on the bridge';
 if(state.tick>=run.limit&&state.mode!=='won')$('goal').textContent='Recording full · New run';
 if(t>=noticeUntil)$('status').textContent='';
 renderer.render(scene,camera);
}
function size(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight,false);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
addEventListener('resize',size);size();
function animate(now){
 const dt=last?Math.min(.12,(now-last)/1000):0;last=now;
 if(!paused){acc+=dt;t+=dt;while(acc>=1/60){step();acc-=1/60}}
 draw(paused?0:dt);requestAnimationFrame(animate);
}
if(opening.inputs.length)announce('Journey resumed · '+run.read().tick+' ticks');
if(run.duel())pause(true);
window.mojuloJourney={read:()=>run.read(),recording:()=>run.checkpoint(),events:()=>structuredClone(run.events)};
requestAnimationFrame(animate);
