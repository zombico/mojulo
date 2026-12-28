if(!capture){
const $=id=>document.getElementById(id)
const heroIntro=recipe.brief
document.title=recipe.title+' • Warlords of Mars'
let clockLast=performance.now(),lastMove=clockLast,renderLast=0,lastHome=0,homeStill=0,firstBtn,secondBtn,playback=false,stickId=null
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
setPanel=function(){
 const movie=mode==='film'||mode==='victory'
 const format=movie?'film':mode==='play'&&!paused?'play':''
 if(stage.dataset.format!==format){stage.dataset.format=format;size()}
 $('sheet').hidden=(mode==='play'&&!paused)||movie
 $('deck').hidden=!movie||mode==='victory'
 $('thumbs').hidden=mode!=='play'||paused||!touching
 $('tools').style.opacity=1;$('tools').style.pointerEvents='auto';$('back').hidden=$('sheet').hidden===false
 $('back').textContent=movie?'Menu':'Pause'
 if(paused&&mode==='play')panel('On hold','Reach the marked site, then stop to scan. Hold fire to use the automatic lock. Move out of the orange impact rings.','PILOT   /   '+missions[run.phase].toUpperCase(),'Resume',pause,'Return to menu',home)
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
 }
}
$('primary').onclick=()=>{soundInit();firstBtn()}
$('secondary').onclick=()=>{soundInit();secondBtn()}
$('take').onclick=()=>{soundInit();newRun()}
$('hold').onclick=pause
$('back').onclick=()=>{if(mode==='play')pause();else home()}
$('sound').onclick=()=>{musicOn=!musicOn;score.muted=!musicOn;$('sound').textContent=musicOn?'Sound on':'Sound off';if(!musicOn)audioContext?.suspend().catch(()=>{});else soundInit()}
$('track').oninput=e=>{filmTime=+e.target.value;scoreAt(filmTime);frameDraw(filmTime);lastMove=performance.now()}
function interact(){lastMove=performance.now()}
window.addEventListener('pointermove',interact);window.addEventListener('pointerdown',interact)
window.addEventListener('keydown',e=>{
 interact()
 if(e.code==='Tab'||e.ctrlKey||e.metaKey||e.altKey)return
 if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 keys.add(e.code)
 if(e.code==='Escape'){if(mode==='play')pause();else home()}
 if(e.code==='KeyP'){if(mode==='play')pause();else if(mode!=='victory'){soundInit();newRun()}}
 if(e.code==='KeyM')$('sound').click()
 if(e.code==='KeyR'&&mode==='lost'){newRun();return}
 if(e.code==='Space'&&(mode==='film'||mode==='victory'))pause()
 if(e.code==='Enter'&&!$('sheet').hidden&&document.activeElement.tagName!=='BUTTON')$('primary').click()
 if(mode==='film'&&['ArrowLeft','ArrowRight'].includes(e.code)){filmTime=clamp(filmTime+(e.code==='ArrowRight'?5:-5),0,79.9);scoreAt(filmTime);frameDraw(filmTime)}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{resetKeys();if(mode==='play'&&!paused)pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['film','victory','play'].includes(mode)&&!paused)pause()})
function stick(e){
 const r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,z=e.clientY-r.top-r.height*.5,l=max(39,hypot(x,z))
 stickX=x/l;stickY=z/l;$('nub').style.transform='translate('+35*stickX+'px,'+35*stickY+'px)'
}
for(const id of ['stick','fire','thrust']){
 let e=$(id)
 e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);if(id==='stick'){stickId=ev.pointerId;stick(ev)}
 if(id==='fire')fireHeld=true;if(id==='thrust')keys.add('boost')}
 e.onpointermove=ev=>{if(id==='stick'&&ev.pointerId===stickId)stick(ev)}
 e.onlostpointercapture=()=>{if(id==='stick'){stickId=null;stickX=stickY=0;$('nub').style.transform='none'}if(id==='fire')fireHeld=false;if(id==='thrust')keys.delete('boost')}
}
stage.onpointerdown=ev=>{if(mode==='play'&&!paused&&!touching)fireHeld=true}
window.addEventListener('pointerup',()=>{if(!touching)fireHeld=false})
function cover(t){
 beginScene(t)
 let n=cam.aspect<1,base=site(5,106,.13)
 let q=relative(base,13,0,-12);q.y=ground(q.x,q.z)
 let u=sin(t*.14)
 lens(relative(base,n?-.9:-4+u*1.2,n?1.45:2.06+u*.28,n?16.5:13.8+u*.2),relative(base,n?0:-6.15,n?1.06:4.53,n?0:-2),n?41:46,-.03)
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
   let i=controls(),n=Math.ceil(d*60)
   for(let j=0;j<n&&mode==='play';j++)update(d/n,i)
   if(mode==='play'){live();liveSounds()}
  }
 }else if(now-lastHome>60){
  lastHome=now;homeTime+=d;cover(homeTime)
 }
}
window.addEventListener('resize',()=>{if(paused&&(mode==='film'||mode==='victory'))frameDraw(filmTime)})
home()
const returned=MojuloVisit.register({
 id:'mojulo-survey', version:1,
 pause(){if(mode==='play'&&!paused)pause()},
 capture:mission.capture,
 restore(visit){
   run=mission.restore(visit);mode='play';paused=true;resetKeys()
   score.currentTime=run.phase===5?58:run.phase===4?38:10
   score.loop=true;score.volume=.6
   live();setPanel()
 }
})
if(!returned)cover(0)
window.ready=true
requestAnimationFrame(animate)
if(opt.has('verify'))window.probe={run:()=>run,update:(dt,i)=>update(dt,i),draw:live,newRun,mode:()=>mode,controls,shot:direct,home,watch,visible,site,words,ground,pause,
  report:()=>report,limit:n=>{if(!Number.isInteger(n)||n<0||n>72)throw Error('pages');viewLimit=n;lastCut=null}}
}
