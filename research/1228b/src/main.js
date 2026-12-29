if(!capture){
const $=id=>document.getElementById(id)
const heroIntro=recipe.brief
const hangar=inspection($,()=>mode==='inspect')
document.title=recipe.title+' • Warlords of Mars'
let clockLast=performance.now(),lastMove=clockLast,renderLast=0,lastHome=0,homeStill=0,firstBtn,secondBtn,playback=false
function sec(x){return Math.floor(x/60)+':'+String(floor(x%60)).padStart(2,'0')}
function panel(title,caption,kicker,a,fn,b,fn2){
 $('title').textContent=title;$('kicker').textContent=kicker;$('about').textContent=caption
 $('primary').textContent=a;$('secondary').textContent=b;firstBtn=fn;secondBtn=fn2
}
function home(){
 score.pause();resetKeys();paused=false;mode='home';filmTime=0;setPanel()
}
function watch(){
 soundInit();paused=false;mode='film';resetKeys();filmTime=0;scoreAt(0);lastMove=performance.now();setPanel()
}
// A lighting study uses the existing film camera. Selecting a sun never
// advances the clock, alters a Visit or manufactures a second battlefield.
const stills=[['The ridge',21],['The relay',14],['The pass',42.8],['Rhino',48],['High orbit',3]]
let plate=0
const options=daylight.looks.map(({name},i)=>{
 const b=document.createElement('button')
 b.textContent=name;b.onclick=()=>lightChoice(i)
 $('options').appendChild(b)
 return b
})
function plateDraw(step=0){
 plate=(plate+step+stills.length)%stills.length
 const [name,time]=stills[plate]
 $('shotName').textContent='0'+(plate+1)+'  /  '+name
 const {shot}=direct(time);present(shot)
}
function lightingLabel(){
 const i=daylight.index,name=daylight.looks[i].name
 $('tone').textContent=name
 $('solar').title=name+' · Cycle lighting (L)'
 $('solar').setAttribute('aria-label','Lighting, '+name+'. Cycle lighting (L)')
 options.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
}
function lightChoice(i){
 if(i===daylight.index)return
 daylight.select(i);lightingLabel()
 if(mode==='study')plateDraw()
 else if(mode==='play')live()
 else if(mode==='film'||mode==='victory')frameDraw(filmTime)
 else if(mode==='inspect')hangar.draw(0)
 else cover(homeTime)
}
lightingLabel()
$('solar').onclick=()=>lightChoice((daylight.index+1)%options.length)
$('compare').onclick=()=>{
 score.pause();resetKeys();mode='study';paused=false;setPanel();plateDraw()
}
$('pilotLight').onclick=()=>{soundInit();newRun()}
$('shotBefore').onclick=()=>plateDraw(-1)
$('shotAfter').onclick=()=>plateDraw(1)
setPanel=function(){
 const movie=mode==='film'||mode==='victory'
 const inspect=mode==='inspect',study=mode==='study'
 $('explore').hidden=mode!=='home';$('rigView').hidden=!inspect
 const piloting=mode==='play'&&!paused
 $('study').hidden=$('pilotLight').hidden=!study
 $('solar').hidden=study
 hud.hidden=study||mode==='play'&&paused
 $('sound').hidden=study||inspect||piloting
 $('seat').hidden=mode!=='home'&&mode!=='play'&&mode!=='lost'
 $('seat').setAttribute('aria-pressed',String(inCab))
 $('seat').title=inCab?'Switch to chase view (V)':'Switch to cockpit view (V)'
 $('angle').textContent=inCab?'Cockpit':'Chase'
 $('tools').classList.toggle('inFlight',piloting)
 const format=study?'study':inspect?'inspect':movie?'film':mode==='play'?'play':''
 if(stage.dataset.format!==format){stage.dataset.format=format;size()}
 $('sheet').hidden=study||inspect||(mode==='play'&&!paused)||movie
 $('deck').hidden=!movie||mode==='victory'
 $('thumbs').hidden=mode!=='play'||paused||!touching
 $('tools').style.opacity=1;$('tools').style.pointerEvents='auto';$('back').hidden=$('sheet').hidden===false
 $('back').textContent=(movie||inspect||study)?'Menu':'Pause'
 if(paused&&mode==='play'){
  const hint=touching?'Move with the stick. Stop on the marker to scan. Tap the view button to switch cameras. Drag the windshield to look around.':navigator.getGamepads?.()[0]?'Move with the left stick, boost with A and fire with RT. Press the right stick to switch cameras. Tilt it to look around in the cockpit.':'WASD to move, Shift to boost, Space to fire. Stop on the marker to scan. V switches cameras. In the cockpit, drag with the right mouse button to look around.'
  panel('On hold',hint,'PILOT   /   '+missions[run.phase].toUpperCase(),'Resume',pause,'Return to menu',home)
 }
 if(mode==='home')panel(recipe.title,heroIntro,'01   /   IRON ROSE','Watch  ·  1:20',watch,'Pilot the mission',newRun)
 if(mode==='lost')panel('Frame down','Keep moving when the targeting rings appear. Save your cutter for the moment the Rhino braces.','SIGNAL LOST   /   '+missions[run.phase].toUpperCase(),'Retry',newRun,'Menu',home)
 if(mode==='complete')panel('Course clear','The new track clears Bloomquarry by nine and a half kilometres. Cole’s daughter sleeps through the burn.','MISSION COMPLETE   /   '+sec(run.time),'Fly again',newRun,'Menu',home)
 if(mode==='end')panel(recipe.title,'Take the Vanguard over the ridge. Where you stop, when you fire and how you dodge are up to you.','END OF TRANSMISSION','Pilot the mission',newRun,'Replay film',watch)
 $('handoff').hidden=mode!=='play'||!paused
 $('hold').textContent=paused?'▶':'II'
}
function pause(){
 if(mode==='play'||mode==='film'||mode==='victory'){
  paused=!paused;resetKeys()
  if(paused){score.pause();audioContext?.suspend().catch(()=>{})}else{soundInit();score.play().catch(()=>{})}
  setPanel()
  if(mode==='play')live()
 }
}
$('primary').onclick=()=>{soundInit();firstBtn()}
$('secondary').onclick=()=>{soundInit();secondBtn()}
$('inspect').onclick=()=>{
 score.pause();resetKeys();mode='inspect';paused=false;setPanel()
 hangar.start();hangar.draw(0)
}
$('take').onclick=()=>{soundInit();newRun()}
$('hold').onclick=pause
$('seat').onclick=switchView
// A second finger can change the view while the first stays on the stick.
// Mobile browsers can suppress the synthetic click after a drag or long frame.
for(const button of [$('back'),$('seat'),$('solar')]){
 button.addEventListener('touchend',e=>{
  if(mode!=='play'||paused||!e.cancelable)return
  e.preventDefault()
  const finger=e.changedTouches[0],r=button.getBoundingClientRect()
  if(finger&&finger.clientX>=r.left&&finger.clientX<=r.right&&finger.clientY>=r.top&&finger.clientY<=r.bottom)button.click()
 },{passive:false})
}
$('back').onclick=()=>{if(mode==='play')pause();else home()}
$('sound').onclick=()=>{musicOn=!musicOn;score.muted=!musicOn;$('sound').textContent=musicOn?'Sound on':'Sound off';if(!musicOn)audioContext?.suspend().catch(()=>{});else soundInit()}
$('track').oninput=e=>{filmTime=+e.target.value;scoreAt(filmTime);frameDraw(filmTime);lastMove=performance.now()}
function interact(){lastMove=performance.now()}
window.addEventListener('pointermove',interact);window.addEventListener('pointerdown',interact)
window.addEventListener('keydown',e=>{
 interact()
 if(e.code==='Tab'||e.ctrlKey||e.metaKey||e.altKey)return
 if(mode==='inspect'&&e.target.tagName==='INPUT'&&e.code!=='Escape')return
 if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyL'){$('solar').click();return}
 if(mode==='study'){
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){plateDraw(e.code==='ArrowRight'?1:-1);return}
  if(/^Digit[1-4]$/.test(e.code)){lightChoice(Number(e.code.slice(-1))-1);return}
 }
 keyChange(e,true)
 if(e.code==='Escape'){if(mode==='play')pause();else home()}
 if(e.code==='KeyP'){if(mode==='play')pause();else if(mode!=='victory'){soundInit();newRun()}}
 if(e.code==='KeyV'&&['play','home','lost'].includes(mode))switchView()
 if(e.code==='KeyM')$('sound').click()
 if(e.code==='KeyR'&&mode==='lost'){newRun();return}
 if(e.code==='Space'&&mode==='inspect')$('cycle').click()
 if(e.code==='Space'&&(mode==='film'||mode==='victory'))pause()
 if(e.code==='Enter'&&!$('sheet').hidden&&document.activeElement.tagName!=='BUTTON')$('primary').click()
 if(mode==='film'&&['ArrowLeft','ArrowRight'].includes(e.code)){filmTime=clamp(filmTime+(e.code==='ArrowRight'?5:-5),0,79.9);scoreAt(filmTime);frameDraw(filmTime)}
})
window.addEventListener('keyup',e=>keyChange(e,false))
window.addEventListener('blur',()=>{resetKeys();if(mode==='play'&&!paused)pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['film','victory','play'].includes(mode)&&!paused)pause()})
function stick(e){
 const r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,z=e.clientY-r.top-r.height*.5,d=min(39,r.width*.37),l=max(d,hypot(x,z))
 const stickX=x/l,stickY=z/l;inputEvent(e,{stickX,stickY});$('nub').style.transform='translate('+d*.9*stickX+'px,'+d*.9*stickY+'px)'
}
for(const id of ['stick','fire','thrust']){
 let e=$(id)
 e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);if(id==='stick'){stickId=ev.pointerId;stick(ev)}
 if(id!=='stick')inputEvent(ev,{[id==='fire'?'fire':'boost']:true})}
 e.onpointermove=ev=>{if(id==='stick'&&ev.pointerId===stickId)stick(ev)}
 e.onpointerup=e.onpointercancel=e.onlostpointercapture=ev=>{
  if(id!=='stick')inputEvent(ev,{[id==='fire'?'fire':'boost']:false})
  else if(ev.pointerId===stickId){stickId=null;inputEvent(ev,{stickX:0,stickY:0});$('nub').style.transform='none'}
 }
}
stage.onpointerdown=ev=>{if(ev.button===0&&mode==='play'&&!paused&&!touching)inputEvent(ev,{fire:true})}
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,ev=>{if(!touching&&(type==='pointercancel'||ev.button===0))inputEvent(ev,{fire:false})})
function cover(t){
 beginScene(t)
 let n=cam.aspect<1,base=site(5,106,.13)
 let q=relative(base,9,0,-13);q.y=ground(q.x,q.z)
 let u=sin(t*.14)
 lens(relative(base,n?-.9:-4.47+u*.95,n?1.45:2.06+u*.28,n?17:15.34+u*.2),relative(base,n?0:-5.79,n?1.53:4.42,n?0:-2),n?41:46,-.03)
 chassis(hero,base,2.52,t);chassis(cole,q,2.32,t,0)
 let y=sin(t*1.7)*.025
 hero.bones[1].rotation.x+=y;hero.bones[2].rotation.z+=sin(t*.43)*.09
 rose.position.set(186+u*50,265,-618);present('home');ctx.resetTransform();ctx.clearRect(0,0,hud.width,hud.height)
}
function animate(now){
 requestAnimationFrame(animate)
 const d=clamp((now-clockLast)/1000,0,.15);clockLast=now
 if(mode==='film'||mode==='victory'){
  if(!paused){
   if(!score.paused&&score.readyState>=2)filmTime=score.currentTime
   else filmTime+=d
   if(filmTime>=79.98||score.ended){
    let won=mode==='victory';mode=won?'complete':'end';setPanel();return
   }
   frameDraw(filmTime);movieSounds(filmTime)
  }
  let shown=paused||now-lastMove<2150
  for(const e of [$('deck'),$('tools')]){e.style.opacity=shown?1:0;e.style.pointerEvents=shown?'auto':'none'}
  $('clock').textContent=sec(filmTime)+' / 1:20';$('track').value=filmTime
 }else if(mode==='play'){
  if(!paused){
   eyeControls(d)
   playFrame(now)
   if(mode==='play'){live();liveSounds()}
  }
 }else if(mode==='inspect'){
  hangar.draw(d)
 }else if(mode!=='study'&&now-lastHome>60){
  lastHome=now;homeTime+=d;cover(homeTime)
 }
}
window.addEventListener('resize',()=>{if(mode==='study')plateDraw();if(paused&&(mode==='film'||mode==='victory'))frameDraw(filmTime);if(paused&&mode==='play')live()})
home()
const returned=MojuloVisit.register({
 id:'mojulo-survey', version:1,
 pause(){if(mode==='play'&&!paused)pause()},
 capture:mission.capture,
 restore(visit){
   run=mission.restore(visit);mode='play';paused=true;resetKeys()
   score.currentTime=run.phase===5?58:run.phase===4?38:10
   score.loop=true;score.volume=.6
   setPanel();live()
 }
})
if(!returned)cover(0)
window.ready=true
requestAnimationFrame(animate)
if(opt.has('verify'))window.probe={run:()=>run,update:(dt,i)=>update(dt,i),draw:live,newRun,mode:()=>mode,controls,timing:inputClock.status,shot:direct,home,watch,visible,site,words,ground,pause,
  light:()=>daylight.index,view:()=>inCab?'cockpit':'chase',eye:()=>cam.position.toArray(),
  lease:()=>({
   fittings:rhino.fittings.map(({e})=>[e.name,...e.position.toArray(),...e.quaternion.toArray()]),
   open:rhino.style.uniforms.warning.value,charge:rhino.style.uniforms.charge.value,
   scouts:drones.filter(d=>d.visible).map(d=>d.hull.style.uniforms.charge.value)
  }),
  report:()=>report,limit:n=>{if(!Number.isInteger(n)||n<0||n>72)throw Error('pages');viewLimit=n;lastCut=null}}
}
