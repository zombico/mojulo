let paused=true,state='idle',last=0,clock=0,acc=0
function fit(){
 const aspect=innerWidth/innerHeight
 const portrait=aspect<.94
 const span=portrait?max(25,60*aspect):max(58,35*aspect)
 renderer.setPixelRatio(min(1.65,devicePixelRatio,1700/innerWidth))
 renderer.setSize(innerWidth,innerHeight,false)
 if(portrait)composeView(cam,vec(-26.1,43,0),vec(3.9,0,0),{span,aspect})
 else composeView(cam,vec(0,43,27.9),vec(0,0,-2.1),{span,aspect})
}
function labels(){
 const s=boat.state
 $('tide').value=s.tide;$('level').textContent=s.tide.toFixed(2)+' m'
 $('go').textContent=boat.done?'Sail again':s.course?(paused?'Resume':'Hold'):state==='idle'?'Set course':'To the pier'
 $('status').textContent=boat.done?'Post delivered':paused&&s.course?'On hold':state==='shoal'?'Shallow water':s.course?'Under way':'At rest'
 $('advice').textContent=boat.done?'The keeper has the mail.':state==='shoal'?'Raise the tide or steer around the bank.':
  s.course?'Tap the water to change course.':'Set course or tap the water to steer.'
}
function go(){
 if(boat.done)return restart()
 if(!boat.state.course){boat.steer(boat.finish);paused=false}
 else paused=!paused
 if(!paused)state='sailing'
 labels()
}
function restart(){boat.reset();paused=true;state='idle';acc=clock=0;labels()}
function toggle(){morning=!morning;sunlight();render(clock,0)}
$('reset').onclick=restart;$('sun').onclick=toggle;$('go').onclick=go
$('tide').oninput=e=>{boat.setTide(+e.target.value);labels()}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
 if(e.code==='KeyL')toggle()
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();go()}
})
const ray=new T.Raycaster()
canvas.onpointerdown=e=>{
 if(boat.done||e.button!==0)return
 ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},cam)
 const hit=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),-boat.state.tide),vec())
 if(!hit)return
 const p=[max(-23,min(23,hit.x)),max(-12,min(12,hit.z))]
 boat.steer(Math.hypot(p[0]-15,p[1]+5)<1.45?boat.finish:p);paused=false;state='sailing';labels()
}
function pause(){paused=true;acc=0;labels()}
function tick(){
 if(!paused){
  const prev=state
  state=boat.step()
  if(state==='delivered'||state==='idle')paused=true
  if(state!==prev)labels()
 }
}
function loop(ms){
 const dt=last?min((ms-last)/1000,.15):0;last=ms;clock+=dt
 if(!paused){acc+=60*dt;while(acc>=1){tick();acc--}}else acc=0
 render(clock,!paused&&state==='sailing'?1:0)
 requestAnimationFrame(loop)
}
MojuloVisit.register({id:'wick-sound',version:1,pause,capture:boat.capture,
 restore(v){boat.restore(v);state=boat.done?'delivered':boat.state.course?'sailing':'idle';pause()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('resize',()=>{fit();render(clock,0)})
fit();sunlight();labels();render(0,0);$('loading').hidden=true;$('loading').style.display='none'
if(location.search.includes('verify'))window.check={
 step(n){for(let k=0;k<n;k++)tick();render(0,0);return state},
 spend(n){const used=detail(n);render(0,0);return used},
 bakes:()=>bakes,paused:()=>paused
}
window.ready=true;requestAnimationFrame(loop)
