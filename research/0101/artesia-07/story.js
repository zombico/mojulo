// Story time is local. The world that earned a shot stays at the triggering tick.
function direct9(){
 const panel=el('scene9'),line=el('speech9'),who=el('speaker9'),next=el('beat9')
 const scenes={
  portrait:[
   [4.3,'Storm Reef','',''],
   [4.7,'The Tideborn','',''],
   [5.1,'Three moorings','','']],
  signal:[
   [2.8,'Crown light','', ''],
   [3.3,'South headland','Artesia','Three flashes. Someone’s trapped.'],
   [3.3,'Lagoona','Artesia','Hold on. I’ll answer from the Crown.']],
  answer:[
   [2.7,'Crown light','Artesia','I see you.'],
   [3.6,'Crown light','Artesia','There it is again. Under Storm Reef.']],
  salt:[
   [3.6,'The Salt Stair','Ramba','Listen, Commander. Count the strikes.'],
   [3.5,'Under Storm Reef','Artesia','Three. The drake’s been calling for help.'],
   [3.4,'The Salt Stair','Ramba','Raise your ward on the sun plate. We’ll send the lightning back.']],
  freed:[
   [2.5,'Eye of the Storm','Artesia','Easy. The last chain’s off.'],
   [3.2,'Eye of the Storm','Artesia','Go on. I’ll keep the light for you.']]
 }
 let shot=null,finish=null,lastTime=null,paused=false
 const sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
 function pulse(t){return [0,.85,1.7].reduce((a,x)=>a+Math.sin(Math.PI*sat((t-x-.11)/.58))**2,0)}
 function show(t){
  const a=shot,track=scenes[a.id]
  a.t=t
  let n=0
  while(n<track.length-1&&t>=track[n][0])t-=track[n++][0]
  const [duration,where,speaker,words]=track[n]
  // Each flash and its matching impact share a clock. Seeking past a shot
  // should never queue the preceding impacts on top of each other.
  const call=a.id==='signal'&&n===0||a.id==='salt'&&n===1||a.id==='answer'&&n===0
  if(call){
   const i=Math.floor((t-.14)/.85)
   if(i>=0&&i<3&&a.cue!==i){a.cue=i;effect(a.id==='salt'?'gate':'metal')}
  }
  a.n=n;a.local=t;a.u=smooth(t/duration);a.pulse=pulse(t)
  const write=(b,v)=>{if(b.textContent!==v)b.textContent=v}
  write(el('setting9'),where);write(who,speaker);write(line,words)
  write(next,n===track.length-1?'Continue':'Next')
  el('subtitle9').hidden=!words
  el('veil9').style.opacity=String(.83*(1-smooth(t/.21)))
  a.shotLength=duration
  return a
 }
 function start(id,paint,done){
  if(!scenes[id]||shot)return
  shot={id,total:scenes[id].reduce((n,b)=>n+b[0],0),paint}
  finish=done;lastTime=null;panel.hidden=false;document.body.classList.add('direct9')
  keys={};useKey=false;pause(false);show(0)
 }
 function stop(){
  if(!shot)return
  const callback=finish
  shot=finish=null;lastTime=null;panel.hidden=true;document.body.classList.remove('direct9')
  last=acc=0;keys={};useKey=false;callback?.()
 }
 function pause(v){paused=v;lastTime=null;el('rest9').textContent=v?'Resume':'Pause'}
 function advance(t){
  if(!shot)return
  if(t>=shot.total-1e-6){stop();return}
  show(t);shot.paint()
 }
 function frame(ts){
  const dt=lastTime==null?0:Math.min(.18,Math.max(0,(ts-lastTime)/1000))
  lastTime=ts
  if(shot&&!paused)advance(shot.t+dt)
 }
 function move(){if(shot)advance(shot.t-shot.local+shot.shotLength+.00001)}
 function bind(id,fn){el(id).onclick=e=>{e.currentTarget.blur();fn()}}
 bind('beat9',move);bind('skip9',stop);bind('rest9',()=>pause(!paused))
 function relight(){
  const on=lighting9.enabled.value^=1
  for(const id of ['light9','compare9']){
   el(id).textContent=(on?'Afterlight':'Original')+(id==='light9'?' · L':'')
   el(id).setAttribute('aria-pressed',String(!!on))
  }
  if(shot)shot.paint()
  else if(shore.active)shore.paint()
  else window.review.paint()
 }
 bind('light9',relight);bind('compare9',relight)
 window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='l'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
   e.stopImmediatePropagation();e.preventDefault()
   if(!e.repeat)relight()
   return
  }
  if(!shot||e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab')return
  e.stopImmediatePropagation()
  if(panel.contains(e.target)&&[' ','Enter'].includes(e.key))return
  e.preventDefault();if(e.repeat)return
  const k=e.key.toLowerCase()
  if(k==='escape')stop()
  if(k==='p')pause(!paused)
  if([' ','enter','e'].includes(k))move()
 },true)
 window.addEventListener('blur',()=>{if(shot)pause(true)})
 return {get shot(){return shot},get paused(){return paused},start,frame,stop,advance,pulse}
}
const story9=direct9()
