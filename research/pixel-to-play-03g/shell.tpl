<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Kurotani · Someone Lives Here</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1218;color:#f7ecda;font:14px system-ui;overflow:hidden}main{height:100dvh;display:flex;flex-direction:column}header,footer,nav,section{display:flex;align-items:center;gap:8px}header,footer{padding:12px 2vw;justify-content:space-between}strong{font:24px Georgia;letter-spacing:1px}small,label{color:#b4bcc5;font:11px monospace;letter-spacing:1.1px}button{border:1px solid #46515c;border-radius:6px;padding:8px 12px;background:#161f29;color:#dce2e7;cursor:pointer;font:inherit;white-space:nowrap}button:hover{background:#2d3e4a}button.active{color:#ffd49b;border-color:#e8ae69;background:#392d24}nav{overflow:auto;padding:9px 2vw;justify-content:safe center}#stage{position:relative;min-height:0;flex:1;touch-action:none}canvas,#art{width:100%;height:100%;display:block;position:absolute;object-fit:contain;background:#090d12}#art[hidden],#stats[hidden],#pad[hidden]{display:none}#stats,#tag,#boot{position:absolute;background:#0b1019d9;padding:9px 13px;left:2%;top:14px;pointer-events:none;font:12px monospace;border-radius:5px}#stats{top:auto;bottom:16px;white-space:pre-line;line-height:1.6}#boot{left:50%;top:50%;transform:translate(-50%,-50%)}#pad{position:absolute;right:14px;bottom:14px;display:grid;grid-template-columns:repeat(3,44px);gap:3px}#pad button{background:#111b26b5;padding:11px}#pad button:first-child{grid-column:2}#pad button:nth-child(2){grid-column:1}body.clean header,body.clean footer,body.clean nav,body.clean #tag,body.clean #pad{display:none}
@media(max-width:820px){header small,footer small{display:none}header,footer{padding:6px;flex-wrap:wrap}strong{font-size:18px}button{font-size:12px;padding:7px}section{gap:4px}#tag{font-size:10px}nav{padding:5px}}
#report{position:absolute;right:2%;top:14px;color:#faf5e6;background:#0d151eea;border:1px solid #46515c;padding:15px 20px;border-radius:9px;max-width:92%;line-height:1.65;font-size:13px;white-space:pre-line}#report:empty{display:none}
#test{background:#f8c481;color:#141414;border:0;font-weight:600}#phase{color:#9fe3df}body.running #stage{pointer-events:none}#stats{font-size:12px}body.running canvas{object-fit:contain}footer section{flex-wrap:wrap;justify-content:flex-end;gap:5px}footer button{padding:7px 9px;font-size:13px}button:disabled{opacity:.48}
@media(max-width:1100px){footer small{max-width:26vw;line-height:1.6}}
#report{max-height:90%;overflow:auto;cursor:pointer;font-variant-numeric:tabular-nums;white-space:pre-wrap}
#tune{color:#fbc383;border-color:#986b43}footer small{max-width:35vw}#report:empty{display:none}body.running #report{pointer-events:auto}
@media(max-height:520px){#report{font-size:11px;line-height:1.2}}
header section{flex-wrap:wrap}header button{padding:7px 9px}#portrait,#flame{color:#ffcb88}#map.active{color:#08151d} @media(max-width:700px){header{gap:4px}header section,footer section{gap:4px}footer button,header button{font-size:11px;padding:5px 7px}} #stats{bottom:auto;top:50px;left:auto;right:2%}#duty{position:absolute;bottom:13px;left:2%;background:#0b121deb;border:1px solid #41505e;border-radius:9px;padding:12px 15px;max-width:95%;color:#ffefd7;box-shadow:0 5px 25px #0005}#duty b{font:18px Georgia}#status{margin:6px 0 9px;color:#bccddc;font-size:13px}#duty button{font-size:12px;padding:6px 9px}#duty button.out{border-color:#ffae68;color:#ffd59d;background:#4a2716}#duty button.on:before{content:'● ';color:#ffb456}#duty button.out:before{content:'○ '}#duty small{margin-left:14px;color:#eaba79}.clean #duty,.running #duty,#stage:has(#art:not([hidden])) #duty{display:none}
@media(max-width:740px),(max-height:600px){#duty{padding:6px;bottom:5px}#duty b,#duty small{display:none}#status{margin:2px 0 5px;font-size:11px}#duty button{font-size:10px;padding:4px}#pad{bottom:88px}}
</style>
<main><header><section><strong>Kurotani</strong><small> / 03G / SOMEONE LIVES HERE</small></section><section id=worlds><button>Cedar</button><button>Slate</button><button id=ref>Target</button><button id=portrait>Find keeper</button><button id=replay>Replay</button><button id=studyArt hidden>Redesign</button></section></header>
<div id=stage><canvas tabindex=0></canvas><img id=art hidden alt="ImageGen artistic proposal"><div id=tag>LIVE 3D</div><div id=stats hidden></div><div id=pad hidden><button data-k=w>↑</button><button data-k=a>←</button><button data-k=s>↓</button><button data-k=d>→</button></div><div id=report></div><aside id=duty><b>Night watch</b><small id=lit></small><div id=status></div><div id=lamps></div></aside><div id=boot>Building the village…</div></div>
<nav></nav><footer><small>DRAG TO LOOK　 WASD MOVE　 SHIFT RUN　 C LADDER　 1–6 VIEWS　 H HIDE UI</small><section><button id=climb hidden>Climb</button><button id=fly>Walk</button><button id=fx>Shading on</button><button id=perf>Stats</button><button id=map>Spill map</button><button id=flame>Put out torch</button><button id=hold>Wait</button><button id=bolt>Lightning</button><button id=adaptive>Auto 60</button><button id=test>Test 720p</button></section></footer></main>
<script type=importmap>MAPDATA</script>
<script type=module>
const $=q=>document.querySelector(q)
try{
 const T=await import('three'),{machine}=await import('machine'),{adaptiveGas}=await import('adaptive'),{pipeline}=await import('gpu')
 const c=$('canvas'),stage=$('#stage'),r=new T.WebGLRenderer({canvas:c,antialias:false,powerPreference:'high-performance'})
 r.info.autoReset=false
 const {field}=await import('illumination')
 let memory,show=false
 const {keeper}=await import('keeper')
 const {ward,patrol}=await import('watch'),{posts}=await import('posts')
 let actor,elapsed=0,street,watch,fixtures,pending=false,latest=''
 function makeButtons(){
  const row=$('#lamps');row.replaceChildren()
  for(const l of street.lamps){
   const b=document.createElement('button');row.append(b)
   b.onclick=()=>{
    pending=false;l.lit=!l.lit;show=false;art.hidden=true
    if(!l.lit){
     ladder.reset();fly=true;spot=-1
     const view=[[.75,1.34,-1.09,-.89,.91,-3.85],[-.46,1.3,-8.37,1.36,.98,-6.06],[.84,1.31,-11.85,-.56,1,-9.13]][l.id]
     cam.position.set(...view.slice(0,3));cam.lookAt(...view.slice(3));cam.updateMatrixWorld()
    }
    refresh();panel()
   }
  }
 }
 function panel(){
  const count=street.lamps.filter(l=>l.lit).length
  const mode=watch.mode,name=watch.target
  const note=actor.state.paused?'Keeper waiting':({Patrol:count===3?(watch.events.some(e=>e.type==='Rejoined')?'Patrol resumed. All three are lit.':'Patrolling the street'):'On patrol. No outage spotted yet.',Noticed:'Spotted a dark lantern',Approaching:'Walking to the lantern',Aligning:'Turning toward the wick',Tending:'Bringing the flame to the wick',Checking:'Checking the new flame',Returning:'Returning to the patrol route','Need flame':'Relight the carried lantern to continue'})[mode]
  const msg=note+(name?' · '+name:'')
  const key=msg+street.lamps.map(l=>+l.lit).join('')
  if(latest===key)return
  latest=key
  $('#status').textContent=msg;$('#lit').textContent=count+' / 3 LIT'
  street.lamps.forEach((l,i)=>{const b=$('#lamps').children[i];b.textContent=(l.lit?'Douse ':'Light ')+l.name;b.className=l.lit?'on':'out'})
 }
 function demo(){
  if(!watch)return
  ladder.reset();fly=true;spot=-1;art.hidden=true;report.textContent='';show=false
  Object.assign(actor.state,{present:true,lit:true,paused:false,map:false})
  for(const l of street.lamps)l.lit=true
  watch.reset();pending=true;elapsed=0;t=1.05;latest=''
  cam.position.set(.75,1.34,-1.09);cam.lookAt(-.89,.91,-3.85);cam.updateMatrixWorld()
  fixtures.sync(0);refresh();panel()
 }
 function advance(dt){
  elapsed+=dt
  if(pending&&elapsed>=.85){street.lamps[0].lit=false;pending=false}
  watch.step(dt);fixtures.sync(elapsed);panel()
 }
 $('#replay').onclick=demo
 function enable(){actor.state.present=true;art.hidden=true;report.innerText=''}
 $('#portrait').onclick=()=>{enable();actor.frame(cam);ladder.reset();spot=-1;fly=true;refresh()}
 $('#flame').onclick=()=>{enable();actor.state.lit=!actor.state.lit;show=false;refresh()}
 $('#hold').onclick=()=>{enable();actor.state.paused=!actor.state.paused;refresh()}
  $('#map').onclick=()=>{enable();report.innerText='';show=!show;art.hidden=true;refresh()}
 $('#bolt').onclick=()=>{t=which?9:8.3;art.hidden=true;refresh()}
 const {governor,summary}=await import('governor'),meter=governor(r.getContext()),report=$('#report')
 let auto=true,trial=null,physicalW=0,physicalH=0
 const gpu=pipeline(T,r,adaptiveGas);const cam=new T.PerspectiveCamera(58,16/9,.08,550)
 cam.rotation.order='YXZ'
 const names=['Arrival','Turn around','Behind the inn','Inside the inn','Rooftop','Shrine']
 const {ascent}=await import("ladder");let ladder;let scene,world,which=0,spot=0,fly=false,fx=true,keys={},drag=null,t=0,prev=0,frames=0,stamp=0,rate=0
 const art=$('#art'),tag=$('#tag'),stats=$('#stats'),pad=$('#pad')
 const target='ARTDATA',proposal=['FEEDBACKA','FEEDBACKB'];let idea=false;if(target)art.src=target;else $('#ref').hidden=true;$('#studyArt').hidden=!proposal.every(Boolean)
 function refresh(){
 if(actor){
 $('#flame').innerText=actor.state.lit?'Douse carried light':'Relight carried light'
 $('#hold').innerText=actor.state.paused?'Resume':'Wait'
 }
 tag.innerText=art.hidden?'LIVE 3D  /  '+['CEDAR','SLATE'][which]+'  /  '+'03G  /  NIGHT WATCH':idea?'IMAGEGEN  /  '+['CEDAR','SLATE'][which]+'  /  PROPOSAL':'IMAGEGEN  /  CONCEPT'
 $('#map').classList.toggle('active',!!show)
 if(show&&art.hidden)tag.innerText='GOLD  lantern reach   /   VIOLET  shadow   /   CYAN  wet reflection'
 $('#fly').innerText=fly?'Fly · Q/E':'Walk';$('#fx').innerText=fx?'Shading on':'Shading off'
 $('#ref').classList.toggle('active',!art.hidden&&!idea);$('#studyArt').classList.toggle('active',!art.hidden&&idea)
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===spot&&art.hidden))
 document.querySelectorAll('#worlds button:nth-child(-n+2)').forEach((b,i)=>b.classList.toggle('active',i===which&&art.hidden))
 pad.hidden= !art.hidden || !matchMedia('(pointer:coarse)').matches
 }
 function jump(i){ladder.reset();art.hidden=true;spot=i;fly=i===4;const v=world.views[i];cam.position.set(...v.slice(0,3));cam.lookAt(...v.slice(3));cam.updateMatrixWorld();refresh()}
 function resize(){
 const w=stage.clientWidth||1,h=stage.clientHeight||1,s=Math.min(devicePixelRatio,1280/w,720/h)*(auto?meter.scale:1)
 physicalW=trial?1280:Math.max(1,Math.round(w*s));physicalH=trial?720:Math.max(1,Math.round(h*s))
 cam.aspect=physicalW/physicalH;cam.updateProjectionMatrix()
 r.setSize(physicalW,physicalH,false);gpu.resize(physicalW,physicalH)
 }
 async function load(i){
 if(trial)return
 const {build}=await import(['cedar','slate'][i]+'1')
 memory?.dispose();if(scene)scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}})
 meter.clear();report.innerText="";scene=new T.Scene();which=i;world=build(T,scene,machine);ladder=ascent(T,scene,i,cam);jump(Math.max(0,spot));resize()
 memory=field(T,r,scene);actor=keeper(T,scene,world);street=ward(world);fixtures=posts(T,scene,street.lamps);watch=patrol(actor,street);makeButtons();demo();window.study={actor,watch,street,fixtures,advance,demo,memory,world,scene,cam,load,jump,renderer:r}
 }
 names.forEach((n,i)=>{let b=document.createElement('button');b.textContent=(i+1)+'  '+n;b.onclick=()=>jump(i);$('nav').append(b)})
 $('#worlds').children[0].onclick=()=>load(0);$('#worlds').children[1].onclick=()=>load(1)
 for(const [i,id] of ['#ref','#studyArt'].entries())$(id).onclick=()=>{art.hidden=!art.hidden&&idea===!!i;idea=!!i;art.src=idea?proposal[which]:target;refresh()}
 $('#perf').onclick=()=>stats.hidden=!stats.hidden
 $('#adaptive').onclick=()=>{auto=!auto;meter.clear();resize();$('#adaptive').textContent=auto?'Auto 60':'Fixed 1×'}
 function finish(result){
 trial=null;document.body.classList.remove('running')
 document.querySelectorAll('button').forEach(b=>b.disabled=false)
 $('#test').innerText='Test 720p';report.innerText=result;meter.clear();resize();jump(0);prev=0
 }
 function test(){
 if(trial){finish('');return}
 show=false;actor.state.lit=true;actor.state.paused=false;watch.reset();for(const l of street.lamps)l.lit=true;pending=true;elapsed=0;
 document.body.classList.remove('clean');document.body.classList.add('running')
 document.querySelectorAll('button:not(#test)').forEach(b=>b.disabled=true)
 keys={};drag=null;fx=true;jump(0);meter.clear()
 trial={time:null,prev:null,values:[]};$('#test').innerText='Stop test';resize()
 report.innerText='1280 × 720 · Preparing…'
 }
 $('#test').onclick=test;report.onclick=()=>{if(!trial)report.textContent=''}
 document.addEventListener('visibilitychange',()=>{meter.clear();if(trial)finish('Test interrupted');})
 $('#fx').onclick=()=>{fx=!fx;refresh()}
 $('#climb').onclick=()=>ladder.climb()
 $('#fly').onclick=()=>{ladder.reset();fly=!fly;if(!fly&&world.blocked(cam.position.x,cam.position.z))jump(0);else if(!fly)cam.position.y=world.floor(cam.position.x,cam.position.z)+1.65;refresh()}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 c.onpointermove=e=>{if(!drag)return;cam.rotation.y-=(e.clientX-drag[0])*.004;cam.rotation.x=Math.max(-1.45,Math.min(1.45,cam.rotation.x-(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY];spot=-1;refresh()}
 c.onlostpointercapture=()=>drag=null
 for(const b of pad.children){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false}
 onkeydown=e=>{if(trial){if(e.key==='Escape')finish('');return}if(e.ctrlKey||e.metaKey)return;let k=e.key.toLowerCase();keys[k]=true;if(e.repeat)return;if(/^[1-6]$/.test(k))jump(+k-1);if(k==='h')document.body.classList.toggle('clean');if(k==='c'&&!fly)ladder.climb();if(k==='f')$('#fly').click()}
 onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=()=>keys={}
 new ResizeObserver(resize).observe(stage)
 function blocked(x,z){return world.blocked(x,z)||street.lamps.some(l=>Math.hypot(l.x-x,l.z-z)<.38)}
 function tick(now){
 const dt=Math.max(0,Math.min(.09,(now-prev)/1000));prev=now
 if(art.hidden){
 if(trial){
 const q=trial;q.time??=now
 const elapsed=now-q.time
 if(elapsed>=1500){
 if(q.prev!==null)q.values.push(now-q.prev)
 q.prev=now
 const progress=Math.min(1,(elapsed-1500)/8000)
 const v=world.views[0];cam.position.z=v[2]-6*progress;cam.position.x=v[0]+.42*Math.sin(progress*Math.PI*2)
 cam.lookAt(v[3]+1.25*Math.sin(progress*Math.PI*3),v[4]+1.6*progress,v[5])
 report.innerText='720p · Full detail · '+Math.floor(progress*100)+'%'
 if(progress>=1){
 const m=summary(q.values)
 const result=q.values.length<15?'Too few frames':m.fps>=59.5&&m.p95<=17.17?'60 FPS cadence held':'Below target'
 const line=['Cedar','Slate'][which]+'  /  '+'03G  /  NIGHT WATCH'+'  /  '+result+'\n1280 × 720 · '+q.values.length+' frame intervals\n'+m.fps.toFixed(1)+' FPS · p95 '+m.p95.toFixed(1)+' ms\n'+m.late+' intervals over 17.17 ms · Click to dismiss'
 window.benchmark={world:which,version:'03G',...m,intervals:q.values}
 
 
 finish(line)
 }
 }
 }
 const a=cam.rotation.y,p=cam.position,d=(keys.shift?6:3)*dt,b=+!!keys.w-!!keys.s,l=+!!keys.d-!!keys.a
 cam.rotation.y+=dt*1.6*(+!!keys.arrowleft-!!keys.arrowright)
 const dx=(l*Math.cos(a)-b*Math.sin(a))*d,dz=(-b*Math.cos(a)-l*Math.sin(a))*d
 const climbing=ladder.update(dt)
 $('#climb').hidden=fly||climbing||(!ladder.near()&&!ladder.rooftop)
 $('#climb').textContent=ladder.rooftop?'C · Descend':'C · Climb'
 if(climbing&&spot!==-1){spot=-1;refresh()}
 if(!climbing&&!ladder.rooftop&&(dx||dz||fly&&(keys.e||keys.q))){
 if(spot!==-1){spot=-1;refresh()}
 if(fly||(!blocked(p.x+dx,p.z)&&Math.abs(world.floor(p.x+dx,p.z)-world.floor(p.x,p.z))<.58))p.x+=dx
 if(fly||(!blocked(p.x,p.z+dz)&&Math.abs(world.floor(p.x,p.z+dz)-world.floor(p.x,p.z))<.58))p.z+=dz
 if(fly)p.y+=d*(+!!keys.e-!!keys.q)
 else p.y=world.floor(p.x,p.z)+1.65
 }
 if(meter.begin(now,!trial&&auto))resize()
 const quality=trial||!auto?1:meter.quality
 t+=dt;cam.updateMatrixWorld();world.update(trial?trial.time===null?0:(now-trial.time)*.001:t,dt,cam,quality)
 actor.state.map=show;advance(dt);memory.set(true,false,1);const m=gpu.draw(scene,cam,fx,quality);meter.end()
 if(!stats.hidden&&now-stamp>350){
 const a=meter.read()
 stats.textContent=physicalW+' × '+physicalH+'  /  '+a.fps.toFixed(1)+' FPS  /  p95 '+a.p95.toFixed(1)+' ms\n'+(a.gpu===null?'GPU timer unavailable':'GPU p95 '+a.gpu.toFixed(1)+' ms')+'  /  '+m.calls+' scene draws\n'+m.tri.toLocaleString()+' triangles  /  '+m.cost+' shade pages drawn'+(' · '+memory.bakes+' grid build(s)')
 stamp=now
 }
 window.metrics=m;window.frameCount=(window.frameCount||0)+1
 }
 requestAnimationFrame(tick)
 }
 await load(location.hash.includes('slate')?1:0);$('#boot').hidden=true;requestAnimationFrame(tick)
}catch(e){$('#boot').textContent='This study needs WebGL 2. '+e.message;console.error(e)}
</script></html>
