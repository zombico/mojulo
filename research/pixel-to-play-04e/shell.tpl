<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Kurotani · Under the Brim</title>
<style>
*{box-sizing:border-box}body{margin:0;font:14px system-ui;color:#f3ebda;background:#0b1016;overflow:hidden;--gold:#f4c488}main{height:100dvh;display:flex;flex-direction:column}header,nav,footer,section,aside,label{display:flex;align-items:center;gap:9px}header,footer{justify-content:space-between;padding:13px 2vw}header{border-bottom:1px solid #272e38}strong{font:26px Georgia;letter-spacing:.4px}small,.cap{font:11px ui-monospace,monospace;letter-spacing:1.35px;text-transform:uppercase;color:#afb8c3}.cap{color:var(--gold)}button{background:#131c26;border:1px solid #36404c;color:inherit;font:inherit;padding:8px 12px;border-radius:5px;cursor:pointer;white-space:nowrap}button:hover{border-color:var(--gold)}button.active{color:#201812;background:var(--gold);border-color:var(--gold)}button:disabled{opacity:.4;cursor:auto}#crest{font:22px Georgia;background:#a23726;border:1px solid #ee6949;color:#ffead0;padding:4px 6px;line-height:1;border-radius:3px}#stage{position:relative;flex:1;min-height:0;background:#070c10;display:grid;place-items:center;overflow:hidden}
#glass{position:absolute;touch-action:none;user-select:none;cursor:grab}#glass:active{cursor:grabbing}canvas,img,#jointsLayer{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}img{object-fit:fill}#line{position:absolute;inset:0 auto 0 50%;width:2px;background:#ffe7bd;pointer-events:none}#line:after{content:'‹  ›';background:#fee2b4;color:#3e3021;border-radius:18px;width:34px;line-height:34px;text-align:center;position:absolute;top:48%;left:-16px}
#boot,#stamp,#stats,#left,#tips{position:absolute;pointer-events:none;padding:9px 13px;border-radius:4px;background:#0b121ce0}#stamp,#left{top:15px;right:16px;color:#ffdeac}#left{left:16px;right:auto}#stats{bottom:12px;right:16px;white-space:pre-line;font:12px/1.65 monospace}#tips{bottom:12px;left:16px;color:#e2e7ef;font:12px/1.5 system-ui}
#jointsLayer i{position:absolute;border-radius:100%;width:9px;height:9px;transform:translate(-50%,-50%);border:1px solid #20252b;background:#89fff0;box-shadow:0 0 0 2px #162b3770;pointer-events:auto;cursor:help}
nav{padding:10px 2vw;justify-content:center;flex-wrap:wrap;background:#101720;gap:7px}nav button{padding:6px 12px}aside{gap:3px;border-radius:7px;background:#090e15;padding:3px}aside button{background:transparent;border-color:transparent}footer{gap:10px;flex-wrap:wrap}footer section{flex-wrap:wrap}input{accent-color:#e49659;cursor:pointer;width:clamp(90px,15vw,230px)}#poseVal{font:12px monospace;min-width:34px;color:var(--gold)}
[hidden],.clean header,.clean nav,.clean footer,.clean #tips,.clean #stamp,.clean #stats,.clean #left{display:none!important}
@media(max-width:950px){button,nav button{padding:6px 8px;font-size:12px}header,footer{padding:8px;flex-wrap:wrap;gap:4px}header small,footer small{display:none}strong{font-size:19px}nav{padding:5px}section{gap:4px}#stamp,#left{font-size:9px;top:6px;padding:5px}#tips{font-size:10px;bottom:4px}#crest{font-size:17px}}
@media(max-width:620px){header{justify-content:center}footer{justify-content:center}#detail,#rear,#auto,#flash{display:none}nav{gap:4px}#tips{display:none}header .cap{display:none}aside{padding:1px}}
#results{position:absolute;top:16px;left:50%;transform:translateX(-50%);padding:16px 20px;background:#0a1019f5;border:1px solid #5a5046;max-width:92%;border-radius:8px;white-space:pre-line;font:13px/1.65 monospace;cursor:pointer;z-index:4}#results:empty{display:none}#benchmark{border-color:#997950;color:#ffd39f}#wet{width:clamp(70px,10vw,170px)}#amount{font:12px monospace;color:#8cd6e4;min-width:34px}
@media(max-width:1140px){header .cap{display:none}footer{justify-content:center}footer button{padding:6px 8px}section{gap:5px}}
@media(max-width:750px){#wipe,#ref{display:none}#tips{display:none}header,footer{justify-content:center}nav{gap:4px}button,nav button{font-size:11px;padding:5px}#results{width:96%;font-size:11px}}
#push,#face{border-color:#b99468}#dolly{width:clamp(86px,12vw,195px)}nav{flex-wrap:wrap} @media(max-width:1100px){nav button{font-size:12px;padding:6px}} @media(max-width:760px){#rear,#rig,#walk,#detail{display:none}nav{justify-content:center}}</style>
<main><header><section><span id=crest>月</span><strong>Kurotani</strong><small> / 04E</small><span class=cap>Under the Brim</span></section>
<section><aside><button id=reed>1　Lantern</button><button id=flint>2　Moon</button></aside><aside><button id=before>04D</button><button id=after>04E</button><button id=pair>Split</button></aside><button id=wipe>Wipe target</button><button id=ref>Target</button></section></header>
<div id=stage><div id=glass><canvas></canvas><img hidden alt="ImageGen concept"><div id=jointsLayer hidden></div><div id=line hidden></div><small hidden id=left>ImageGen</small><small id=stamp></small></div><div id=results></div><div id=boot>Opening the shrine…</div><div id=tips>Drag to turn · Scroll to zoom · H hides controls</div><div id=stats hidden></div></div>
<nav><button id=push>Approach</button><input type=range id=dolly aria-label="Camera approach" min=0 max=1000 value=0><button id=gaze>Eyes</button><button id=face>Portrait</button><button id=front>Front</button><button id=portrait>Waist</button><button id=cloth>Scarf</button><button id=detail>Sword hand</button><button id=rear>Back</button><button id=spin>Rotate 360°</button><button id=rig>Joints</button><button id=walk>Walk village</button></nav>
<footer><section><label for=pose>Stance</label><input type=range id=pose min=0 max=100 value=0><span id=poseVal>0%</span><button id=cycle>Animate</button></section>
<section><label for=wet>Wetness</label><input id=wet type=range min=0 max=100 value=100><span id=amount>100%</span></section><section><button id=freeze>Pause</button><button id=flash>Lightning</button><button id=auto>Auto 60</button><button id=perf>Stats</button><button id=benchmark>Test 720p</button></section></footer></main>
<script type=importmap>MAPDATA</script><script type=module>
const $=s=>document.querySelector(s),id=k=>$('#'+k)
try{
 const T=await import('three'),{stage}=await import('stage'),{governor,summary}=await import('governor')
 const game=stage($('canvas'),[(await import('reed')).build,(await import('flint')).build,(await import('oldreed')).build,(await import('oldflint')).build])
 const {cam,r,origin,figures,world,ladder}=game,meter=governor(r.getContext())
 const glass=id('glass'),art=$('img'),line=id('line'),range=id('pose'),layer=id('jointsLayer')
 const target='ARTDATA';if(target)art.src=target;else id('ref').hidden=id('wipe').hidden=true
 let index=0,mode='live',stance=0,spin=false,cycle=false,freeze=false,rig=false,auto=true,walk=false
 let turn=0,pitch=.13,focus=.95,distance=3.27,split=.5,time=2,last=0,drag=null,keys={},w,h,view='front',clock=0
 let zoomEye=false;let traveling=false,travel=0,direction=1;let markers=[],sample=0,rev=0,pair=false,wet=1,trial=null
 const results=id('results')
 function version(which){
  if(mode!=='live'){mode='live';size()}
  pair=which==='pair';rev=which==='before'?2:0
  if(pair)split=.5
  results.textContent='';select(index)
 }
 for(const k of ['before','after','pair'])id(k).onclick=()=>version(k)
 id('wet').oninput=e=>{wet=+e.target.value/100;id('amount').textContent=e.target.value+'%';if(rev)version('after')}
 
 function splitAt(f){
  split=Math.min(.98,Math.max(.02,f));line.style.left=split*100+'%';art.style.clipPath=mode==='wipe'?'inset(0 '+((1-split)*100)+'% 0 0)':'none'
 }
 function size(){
  const a=id('stage'),W=a.clientWidth,H=a.clientHeight
  const ratio=trial?16/9:mode==='live'?Math.max(.78,Math.min(W/H,2.45)):16/9
  const width=Math.min(W,H*ratio),height=width/ratio
  glass.style.width=width+'px';glass.style.height=height+'px'
  const scale=Math.min(devicePixelRatio,1280/width,720/height)*(auto?meter.scale:1)
  w=Math.max(1,Math.round(width*scale));h=Math.max(1,Math.round(height*scale))
  if(trial){w=1280;h=720}game.resize(w,h)
 }
 function refresh(){
  for(const [name,state] of Object.entries({before:rev===2,after:!pair&&!rev,pair,reed:!index,flint:index,spin,cycle,freeze,rig,walk,ref:mode==='ref',wipe:mode==='wipe'}))id(name).classList.toggle('active',!!state)
  for(const name of ['front','portrait','detail','rear','face','cloth','gaze'])id(name).classList.toggle('active',!walk&&!spin&&view===name)
  art.hidden=mode==='live';line.hidden=id('left').hidden=mode!=='wipe'&&!pair;id('left').textContent=pair?'04D   /   Original':'ImageGen';splitAt(split)
  layer.hidden=!rig||mode!=='live'
  id('stamp').textContent=mode==='ref'?'ImageGen · Concept':rev?'Reed   /   04D':(index?'Moon':'Lantern')+'   /   04E'
  id('tips').textContent=pair?'Drag to compare · Scroll to zoom · Space pauses':walk?'WASD · Drag to look · Shift to run · 6 returns to the shrine':mode==='wipe'?'Drag the divider · 1 / 2 changes the light':mode==='ref'?'Concept image · Choose Front to return':'Drag to turn · Scroll to zoom · H hides controls'
  id('walk').textContent=walk?'Return to shrine':'Walk village'
  id('freeze').textContent=freeze?'Resume':'Pause';id('auto').textContent=auto?'Auto 60':'Fixed 1×'
  id('cycle').textContent=cycle?'Stop pose':'Animate'
  id('push').textContent=traveling?'Stop':travel>.999?'Retreat':'Approach'
  id('push').classList.toggle('active',traveling)
  id('spin').textContent=spin?'Stop turn':'Rotate 360°'
  id('rig').textContent=rig?'Joints · '+markers.length:'Joints'
 }
 function pose(v){stance=v;range.value=Math.round(v*100);id('poseVal').textContent=range.value+'%'}
 function select(n){
  index=n;layer.replaceChildren()
  markers=Object.entries(figures[n+rev].joints).filter(([k,v])=>v?.isObject3D).map(([k,j])=>{
   const dot=document.createElement('i');dot.title=k;layer.append(dot);return [dot,j]
  })
  if(mode==='ref'){mode='live';size()}
  meter.clear();refresh()
 }
 function path(v){zoomEye=false;
  travel=v;id('dolly').value=Math.round(v*1000)
  const a=curve(v);[pitch,distance,focus]=a
  view=v===1?'face':v===0?'front':'move'
 }
 function curve(v){
  const d=3.27*Math.pow(.72/3.27,v),u=(3.27-d)/2.55
  return [.13-.175*u,d,.95+.695*u]
 }
 id('push').onclick=()=>{
  if(traveling){traveling=false;refresh();return}
  if(walk||mode!=='live'||!['front','face','move'].includes(view))setView('front')
  spin=freeze=false;traveling=true;direction=travel>.999?-1:1;refresh()
 }
 id('dolly').oninput=e=>{
  const v=+e.target.value/1000
  if(mode!=='live'||walk)setView('front')
  traveling=spin=false;path(v);refresh()
 }
 function setView(name){zoomEye=name==='gaze';
  traveling=false;path(name==='face'?1:0);zoomEye=name==='gaze'
  walk=spin=false;mode='live';view=name;turn=name==='rear'?Math.PI:0
  ;[pitch,distance,focus]=name==='gaze'?[-.033,.69,1.653]:name==='cloth'?[.018,.575,1.485]:name==='face'?curve(1):name==='portrait'?[.022,1.31,1.47]:name==='detail'?[.095,1.13,1.015]:[.13,3.27,.95]
  size();refresh()
 }
 for(const k of ['front','portrait','detail','rear','face','cloth','gaze'])id(k).onclick=()=>setView(k)
 id('reed').onclick=()=>{select(0);if(rev)version('after')};id('flint').onclick=()=>{select(1);if(rev)version('after')}
 for(const k of ['ref','wipe'])id(k).onclick=()=>{
  const next=mode===k?'live':k
  pair=false;setView('face');mode=next;cycle=false;pose(0);split=.5;size();refresh()
 }
 id('cycle').onclick=()=>{cycle=!cycle;clock=Math.acos(1-2*stance);freeze=false;if(mode!=='live')setView('front');refresh()}
 id('spin').onclick=()=>{if(walk||mode!=='live')setView('front');spin=!spin;freeze=false;refresh()}
 id('rig').onclick=()=>{if(mode!=='live')setView('front');rig=!rig;refresh()}
 range.oninput=()=>{cycle=false;pose(+range.value/100);if(mode==='ref')setView('front');refresh()}
 id('freeze').onclick=()=>{freeze=!freeze;meter.clear();refresh()}
 id('flash').onclick=()=>{time=9;freeze=false;refresh()}
 id('auto').onclick=()=>{auto=!auto;meter.clear();size();refresh()}
 id('perf').onclick=()=>{id('stats').hidden=!id('stats').hidden;sample=-1}
 function jump(i){
  setView('front');walk=true;ladder.reset()
  const v=world.views[i];cam.position.set(...v.slice(0,3));cam.lookAt(...v.slice(3))
  if(i===5){cam.position.copy(origin).add(new T.Vector3(0,1.64,.99));cam.lookAt(origin.x,origin.y+1.37,origin.z)}
  cam.fov=60;cam.updateProjectionMatrix();refresh()
 }
 id('walk').onclick=()=>walk?setView('front'):jump(0)
 function scrub(e){const a=glass.getBoundingClientRect();splitAt((e.clientX-a.left)/a.width)}
 glass.onpointerdown=e=>{glass.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];if(mode==='wipe'||pair)scrub(e)}
 glass.onlostpointercapture=()=>drag=null
 glass.onpointermove=e=>{
  if(!drag||mode==='ref')return
  if(mode==='wipe'||pair)return scrub(e)
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY]
  if(walk){cam.rotation.y-=dx*.004;cam.rotation.x=T.MathUtils.clamp(cam.rotation.x-dy*.004,-1.48,1.48)}
  else{traveling=spin=false;turn+=dx*.009;pitch=T.MathUtils.clamp(pitch+dy*.005,-.68,.92);view='';refresh()}
 }
 glass.onwheel=e=>{if(!walk&&mode==='live'){e.preventDefault();traveling=false;if(['move','front','face'].includes(view))path(T.MathUtils.clamp(travel-e.deltaY*.0007,0,1));else distance=T.MathUtils.clamp(distance*Math.exp(.001*e.deltaY),.54,5.4);refresh()}}
 onkeydown=e=>{
  if(trial){if(e.key==='Escape')finish('Test cancelled');return}
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const k=e.key.toLowerCase();keys[k]=true;if(e.repeat)return
  if(k==='1'||k==='2')select(+k-1)
  if(k==='6'||k==='escape')setView('front')
  if(k==='b')version(rev?'after':'before')
  if(k==='h')document.body.classList.toggle('clean')
  if(k==='c'&&walk&&ladder.near())ladder.climb()
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();id('freeze').click()}
 }
 onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=()=>keys={}
 function move(dt){
  if(ladder.update(dt))return
  if(ladder.rooftop){if(keys.c)ladder.climb();return}
  const a=cam.rotation.y,d=(keys.shift?6:3)*dt,b=+!!keys.w-!!keys.s,l=+!!keys.d-!!keys.a,p=cam.position
  const dx=(l*Math.cos(a)-b*Math.sin(a))*d,dz=(-b*Math.cos(a)-l*Math.sin(a))*d
  const ok=(x,z)=>!world.blocked(x,z)&&Math.abs(world.floor(x,z)-world.floor(p.x,p.z))<.58&&Math.hypot(x-origin.x,z-origin.z)>.53&&!game.street.lamps.some(q=>Math.hypot(q.x-x,q.z-z)<.38)
  if(ok(p.x+dx,p.z))p.x+=dx
  if(ok(p.x,p.z+dz))p.z+=dz
  p.y=world.floor(p.x,p.z)+1.65
 }
 const name=()=>index?'Moon':'Lantern'
 function finish(text){
  trial=null;results.textContent=text
  document.querySelectorAll('button,input').forEach(o=>o.disabled=false)
  id('benchmark').textContent='Test 720p';glass.style.pointerEvents=''
  meter.clear();size();refresh()
 }
 results.onclick=()=>{if(!trial)results.textContent=''}
 id('benchmark').onclick=()=>{
  if(trial)return finish('Test cancelled')
  document.body.classList.remove('clean');id('stats').hidden=true
  version('after');setView('front');cycle=freeze=rig=false;pose(0)
  wet=1;id('wet').value=100;id('amount').textContent='100%'
  trial={part:0,start:null,last:null,times:[],rows:[]}
  document.querySelectorAll('button:not(#benchmark),input').forEach(o=>o.disabled=true)
  id('benchmark').textContent='Cancel test';glass.style.pointerEvents='none'
  meter.clear();size();refresh()
 }
 document.addEventListener('visibilitychange',()=>{if(trial&&document.hidden)finish('Test interrupted · Tab hidden')})
 function benchmark(now){
  const a=trial,old=a.part===0,label=old?'04D':'04E'
  a.start??=now
  const t=now-a.start,u=Math.max(0,Math.min(1,(t-1500)/5000))
  if(t>=1500){
   if(a.last!==null)a.times.push(now-a.last)
   a.last=now
  }
  const close=Math.sin(u*Math.PI)**2
  game.frame(0,...curve(close))
  game.draw(index+(old?2:0),2+5*u,0,Math.sin(2*Math.PI*u)*.32,0,1,1)
  id('stamp').textContent=name()+'   /   '+label
  results.textContent='1280 × 720   ·   '+name()+'   /   '+label+'    '+(t<1500?'Warm-up':Math.round(u*100)+'%')
  if(u<1)return
  const stats=summary(a.times),verdict=a.times.length<15?'Too few samples':stats.fps>=59.5&&stats.p95<=17.17?'60 FPS held':'Below target'
  a.rows.push({label,stats,verdict,intervals:a.times})
  if(old){a.part=1;a.start=null;a.last=null;a.times=[];game.resize(1280,720);return}
  window.lastBenchmark={model:name(),rows:a.rows}
  finish(name()+'    /    1280 × 720    ·    Full detail\n'+a.rows.map(q=>q.label+'   '+q.stats.fps.toFixed(1)+' FPS    p95 '+q.stats.p95.toFixed(1)+' ms    '+q.verdict).join('\n')+'\nBrowser frame intervals · Click to dismiss')
 }
 const v=new T.Vector3()
 function tick(now){
  if(trial){benchmark(now);requestAnimationFrame(tick);return}
  const delta=Math.min(.075,(now-last)/1000||0);last=now
  if(mode!=='ref'){
   const dt=freeze?0:delta;time+=dt
   if(cycle){clock+=dt*1.9;pose(.5-.5*Math.cos(clock))}
   if(traveling&&!freeze){
    path(T.MathUtils.clamp(travel+direction*dt/5,0,1))
    if(travel===1||travel===0){traveling=false;refresh()}
   }
   if(spin)turn+=.64*dt
   if(walk)move(delta)
   else {game.frame(0,pitch,distance*Math.max(1,1.12/cam.aspect),focus);if(view==='gaze'||zoomEye){cam.fov=23;cam.updateProjectionMatrix()}}
   if(meter.begin(now,auto))size()
   const m=game.draw(index+rev,time,stance,turn,dt,auto?meter.quality:1,wet,pair?split:null);meter.end()
   if(!layer.hidden)for(const [dot,j] of markers){
    j.getWorldPosition(v).project(cam)
    dot.hidden=v.z>1||v.z< -1||Math.abs(v.x)>1||Math.abs(v.y)>1
    dot.style.left=50*(1+v.x)+'%';dot.style.top=50*(1-v.y)+'%'
   }
   if(!id('stats').hidden&&now-sample>280){
    const a=meter.read();sample=now
    id('stats').textContent=w+' × '+h+'   /   '+a.fps.toFixed(1)+' FPS   /   p95 '+a.p95.toFixed(1)+' ms\n'+m.calls+' draws   /   '+m.tri.toLocaleString()+' triangles (scene)\n'+markers.length+' named joints   /   '+(a.gpu===null?'GPU timer unavailable':'GPU p95 '+a.gpu.toFixed(1)+' ms')
   }
  }
  requestAnimationFrame(tick)
 }
 window.study={game,select,setView,tick,pose}
 new ResizeObserver(size).observe(id('stage'));select(location.hash==='#flint'?1:0);setView('gaze');refresh();size();id('boot').hidden=true;requestAnimationFrame(tick)
}catch(e){id('boot').innerText='WebGL 2 required · '+e.message;console.error(e)}
</script></html>
