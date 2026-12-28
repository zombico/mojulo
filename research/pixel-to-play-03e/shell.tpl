<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Kurotani · The Cost of Knowing</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1218;color:#f7ecda;font:14px system-ui;overflow:hidden}main{height:100dvh;display:flex;flex-direction:column}header,footer,nav,section{display:flex;align-items:center;gap:8px}header,footer{padding:12px 2vw;justify-content:space-between}strong{font:24px Georgia;letter-spacing:1px}small,label{color:#b4bcc5;font:11px monospace;letter-spacing:1.1px}button{border:1px solid #46515c;border-radius:6px;padding:8px 12px;background:#161f29;color:#dce2e7;cursor:pointer;font:inherit;white-space:nowrap}button:hover{background:#2d3e4a}button.active{color:#ffd49b;border-color:#e8ae69;background:#392d24}nav{overflow:auto;padding:9px 2vw;justify-content:safe center}#stage{position:relative;min-height:0;flex:1;touch-action:none}canvas,#art{width:100%;height:100%;display:block;position:absolute;object-fit:contain;background:#090d12}#art[hidden],#stats[hidden],#pad[hidden]{display:none}#stats,#tag,#boot{position:absolute;background:#0b1019d9;padding:9px 13px;left:2%;top:14px;pointer-events:none;font:12px monospace;border-radius:5px}#stats{top:auto;bottom:16px;white-space:pre-line;line-height:1.6}#boot{left:50%;top:50%;transform:translate(-50%,-50%)}#pad{position:absolute;right:14px;bottom:14px;display:grid;grid-template-columns:repeat(3,44px);gap:3px}#pad button{background:#111b26b5;padding:11px}#pad button:first-child{grid-column:2}#pad button:nth-child(2){grid-column:1}body.clean header,body.clean footer,body.clean nav,body.clean #tag,body.clean #pad{display:none}
@media(max-width:820px){header small,footer small{display:none}header,footer{padding:6px;flex-wrap:wrap}strong{font-size:18px}button{font-size:12px;padding:7px}section{gap:4px}#tag{font-size:10px}nav{padding:5px}}
#report{position:absolute;right:2%;top:14px;color:#faf5e6;background:#0d151eea;border:1px solid #46515c;padding:15px 20px;border-radius:9px;max-width:92%;line-height:1.65;font-size:13px;white-space:pre-line}#report:empty{display:none}
#test{background:#f8c481;color:#141414;border:0;font-weight:600}#phase{color:#9fe3df}body.running #stage{pointer-events:none}#stats{font-size:12px}body.running canvas{object-fit:contain}footer section{flex-wrap:wrap;justify-content:flex-end;gap:5px}footer button{padding:7px 9px;font-size:13px}button:disabled{opacity:.48}
@media(max-width:1100px){footer small{max-width:26vw;line-height:1.6}}
#report{max-height:90%;overflow:auto;cursor:pointer;font-variant-numeric:tabular-nums;white-space:pre-wrap}
#tune{color:#fbc383;border-color:#986b43}footer small{max-width:35vw}#report:empty{display:none}body.running #report{pointer-events:auto}
@media(max-height:520px){#report{font-size:11px;line-height:1.2}}
</style>
<main><header><section><strong>Kurotani</strong><small> / 03E / VIRTUAL ILLUMINATION</small></section><section id=worlds><button>Cedar</button><button>Slate</button><button id=ref>Target</button><button id=studyArt>Redesign</button></section></header>
<div id=stage><canvas tabindex=0></canvas><img id=art hidden alt="ImageGen artistic proposal"><div id=tag>LIVE 3D</div><div id=stats hidden></div><div id=pad hidden><button data-k=w>↑</button><button data-k=a>←</button><button data-k=s>↓</button><button data-k=d>→</button></div><div id=report></div><div id=boot>Building the village…</div></div>
<nav></nav><footer><small>DRAG TO LOOK　 WASD MOVE　 SHIFT RUN　 C LADDER　 1–6 VIEWS　 H HIDE UI</small><section><button id=climb hidden>Climb</button><button id=fly>Walk</button><button id=fx>Shading on</button><button id=perf>Stats</button><button id=phase>Direct light</button><button id=map>Light map</button><button id=power>Dim lamps</button><button id=bolt>Lightning</button><button id=adaptive>Auto 60</button><button id=tune>Find costs</button><button id=test>Test 720p</button></section></footer></main>
<script type=importmap>MAPDATA</script>
<script type=module>
const $=q=>document.querySelector(q)
try{
 const T=await import('three'),{machine}=await import('machine'),{adaptiveGas}=await import('adaptive'),{pipeline}=await import('gpu')
 const c=$('canvas'),stage=$('#stage'),r=new T.WebGLRenderer({canvas:c,antialias:false,powerPreference:'high-performance'})
 r.info.autoReset=false
 const {field}=await import('illumination')
 let memory,show=false,power=1
 $('#power').onclick=()=>{power=power===1?.12:1;art.hidden=true;refresh()}
  $('#map').onclick=()=>{if(first)$('#phase').click();report.innerText='';show=!show;art.hidden=true;refresh()}
 $('#bolt').onclick=()=>{t=which?9:8.3;art.hidden=true;refresh()}
 const {governor,summary}=await import('governor'),meter=governor(r.getContext()),report=$('#report')
 const records=new Map();let auto=true,trial=null,physicalW=0,physicalH=0
 const {planner,profile}=await import('probe');let plan;const current=pipeline(T,r,adaptiveGas);let gpu=current;const cam=new T.PerspectiveCamera(58,16/9,.08,550)
 cam.rotation.order='YXZ'
 const names=['Arrival','Turn around','Behind the inn','Inside the inn','Rooftop','Shrine']
 const {ascent}=await import("ladder");let ladder;let scene,world,which=0,spot=0,fly=false,fx=true,first=false,keys={},drag=null,t=0,prev=0,frames=0,stamp=0,rate=0
 const art=$('#art'),tag=$('#tag'),stats=$('#stats'),pad=$('#pad')
  const {verify,verdict}=await import('verify')
 const namesMode={normal:'Standard',cull:'Object culling',depth:'Depth first',both:'Cull + depth',flat:'Flat material',dark:'Local lights off'}
 const tunes=[null,null]
 const selected=()=>!first?'normal':tunes[which]?.use?tunes[which].choice:'normal'
 let tuning=false,cancel=false
 async function tune(){
 if(tuning){cancel=true;return}
 show=false;memory.set(false);power=1;tuning=true;cancel=false;first=true;gpu=current;keys={};drag=null
 art.hidden=true;refresh()
 document.body.classList.remove('clean');document.body.classList.add('running')
 document.querySelectorAll('button:not(#tune)').forEach(b=>b.disabled=true)
 $('#tune').textContent='Cancel';meter.clear()
 const progress=async label=>{
 report.innerText=label+'\nMeasuring offscreen · live view paused'
 await new Promise(ok=>setTimeout(ok,22))
 if(cancel)throw Error('Calibration cancelled')
 }
 const view=cam.clone(),v=world.views[0];view.position.set(...v.slice(0,3));view.lookAt(...v.slice(3))
 try{
 const result=await profile(T,r,pipeline(T,r,adaptiveGas),plan,scene,view,world,(i,n)=>progress('480 × 270   /   '+(i<0?'Warm-up':(i+1)+' of 3')+'   /   '+namesMode[n]))
 if(result.choice!=='normal'){
 result.validation=await verify(T,r,pipeline(T,r,adaptiveGas),plan,scene,cam,world,result.choice,(i,n)=>progress('720p   /   '+['Warm-up','Arrival','Inn','Shrine'][i+1]+'   /   '+namesMode[n]))
 Object.assign(result,verdict(result.validation,result.choice))
 }
 tunes[which]=result
 window.profiles=tunes
 const m=result.ms,fmt=x=>x.toFixed(2)+' ms'
 const label={geometry:'Geometry and base rendering',materials:'Surface shading',lamps:'Local lighting',post:'Postprocessing'}
 report.innerText=['CEDAR','SLATE'][which]+'   /   '+(first?namesMode[selected()]:'Light grid')+'\n'+label[result.dominant]+' led the small test.\n\n480 × 270  ·  synchronized median\n'+Object.keys(namesMode).map(k=>namesMode[k]+'    '+fmt(m[k])).join('\n')+'\nPost pass    '+fmt(m.post)+'\n\n'+(result.validation?
 '720p   /   '+namesMode[result.choice]+'\n'+result.wins+' of 3 views faster   ·   '+result.changed.toLocaleString()+' pixels changed\n'+(100*Math.abs(result.gain)).toFixed(1)+'% '+(result.gain>0?'less':'more')+' total time · '+(result.use?'Applied':'Kept standard'):
 'No shortcut passed the small test.')+'\nClick to dismiss'
 }catch(e){report.innerText=e.message+'\nPrevious settings kept. Click to dismiss.'}
 finally{
 tuning=false;prev=0;meter.clear();resize();document.body.classList.remove('running')
 document.querySelectorAll('button').forEach(b=>b.disabled=false)
 $('#tune').textContent='Find costs';refresh()
 }
 }
 $('#tune').onclick=tune

 const target='ARTDATA',proposal=['FEEDBACKA','FEEDBACKB'];let idea=false;if(target)art.src=target;else $('#ref').hidden=true;$('#studyArt').hidden=!proposal.every(Boolean)
 function refresh(){
 $('#power').innerText=power===1?'Dim lamps':'Restore lamps'
 tag.innerText=art.hidden?'LIVE 3D  /  '+['CEDAR','SLATE'][which]+'  /  '+(first?'03C':'03E')+'  /  '+(first?namesMode[selected()]:'Light grid'):idea?'IMAGEGEN  /  '+['CEDAR','SLATE'][which]+'  /  PROPOSAL':'IMAGEGEN  /  CONCEPT'
 $('#map').classList.toggle('active',!!show)
 if(show&&art.hidden)tag.innerText='GREEN  grid light   /   GOLD  direct light   /   BLUE  other'
 $('#fly').innerText=fly?'Fly · Q/E':'Walk';$('#fx').innerText=fx?'Shading on':'Shading off';$('#phase').innerText=first?'Use light grid':'Direct light'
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
 if(tuning||trial)return
 const {build}=await import(['cedar','slate'][i]+'1')
 memory?.dispose();plan?.dispose();if(scene)scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}})
 meter.clear();report.innerText="";gpu=current;scene=new T.Scene();which=i;world=build(T,scene,machine);ladder=ascent(T,scene,i,cam);jump(Math.max(0,spot));resize()
 memory=field(T,r,scene);plan=planner(T,r,scene);window.study={memory,selected,tune,run:(w,h,n)=>profile(T,r,pipeline(T,r,adaptiveGas),plan,scene,cam,world,async()=>{},w,h,n),world,scene,cam,load,jump,renderer:r}
 }
 names.forEach((n,i)=>{let b=document.createElement('button');b.textContent=(i+1)+'  '+n;b.onclick=()=>jump(i);$('nav').append(b)})
 $('#worlds').children[0].onclick=()=>load(0);$('#worlds').children[1].onclick=()=>load(1)
 for(const [i,id] of ['#ref','#studyArt'].entries())$(id).onclick=()=>{art.hidden=!art.hidden&&idea===!!i;idea=!!i;art.src=idea?proposal[which]:target;refresh()}
 $('#phase').onclick=()=>{first=!first;show=false;art.hidden=true;report.innerText='';meter.clear();resize();refresh()}
 $('#perf').onclick=()=>stats.hidden=!stats.hidden
 $('#adaptive').onclick=()=>{auto=!auto;meter.clear();resize();$('#adaptive').textContent=auto?'Auto 60':'Fixed 1×'}
 function finish(result){
 trial=null;document.body.classList.remove('running')
 document.querySelectorAll('button').forEach(b=>b.disabled=false)
 $('#test').innerText='Test 720p';report.innerText=result;meter.clear();resize();jump(0);prev=0
 }
 function test(){show=false;power=1;
 if(trial){finish('');return}
 document.body.classList.remove('clean');document.body.classList.add('running')
 document.querySelectorAll('button:not(#test)').forEach(b=>b.disabled=true)
 keys={};drag=null;fx=true;jump(0);meter.clear()
 trial={time:null,prev:null,values:[]};$('#test').innerText='Stop test';resize()
 report.innerText='1280 × 720 · Preparing…'
 }
 $('#test').onclick=test;report.onclick=()=>{if(!trial&&!tuning)report.textContent=''}
 document.addEventListener('visibilitychange',()=>{meter.clear();if(trial)finish('Test interrupted');if(tuning)cancel=true})
 $('#fx').onclick=()=>{fx=!fx;refresh()}
 $('#climb').onclick=()=>ladder.climb()
 $('#fly').onclick=()=>{ladder.reset();fly=!fly;if(!fly&&world.blocked(cam.position.x,cam.position.z))jump(0);else if(!fly)cam.position.y=world.floor(cam.position.x,cam.position.z)+1.65;refresh()}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 c.onpointermove=e=>{if(!drag)return;cam.rotation.y-=(e.clientX-drag[0])*.004;cam.rotation.x=Math.max(-1.45,Math.min(1.45,cam.rotation.x-(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY];spot=-1;refresh()}
 c.onlostpointercapture=()=>drag=null
 for(const b of pad.children){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false}
 onkeydown=e=>{if(tuning){if(e.key==="Escape")cancel=true;return}if(trial){if(e.key==='Escape')finish('');return}if(e.ctrlKey||e.metaKey)return;let k=e.key.toLowerCase();keys[k]=true;if(e.repeat)return;if(/^[1-6]$/.test(k))jump(+k-1);if(k==='h')document.body.classList.toggle('clean');if(k==='c'&&!fly)ladder.climb();if(k==='f')$('#fly').click()}
 onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=()=>keys={}
 new ResizeObserver(resize).observe(stage)
 function tick(now){
 const dt=Math.max(0,Math.min(.09,(now-prev)/1000));prev=now
 if(art.hidden&&!tuning){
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
 const line=['Cedar','Slate'][which]+'  /  '+(first?'03C':'03E')+'  /  '+(first?namesMode[selected()]:'Light grid')+'  /  '+result+'\n1280 × 720 · '+q.values.length+' frame intervals\n'+m.fps.toFixed(1)+' FPS · p95 '+m.p95.toFixed(1)+' ms\n'+m.late+' intervals over 17.17 ms · Click to dismiss'
 window.benchmark={world:which,version:first?'03C':'03E',...m,intervals:q.values}
 records.set(which+':'+first,line.split(' · Click')[0])
 const other=records.get(which+':'+!first)
 finish(line.split(' · Click')[0]+(other?'\n\n'+other:'')+'\nClick to dismiss')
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
 if(fly||(!world.blocked(p.x+dx,p.z)&&Math.abs(world.floor(p.x+dx,p.z)-world.floor(p.x,p.z))<.58))p.x+=dx
 if(fly||(!world.blocked(p.x,p.z+dz)&&Math.abs(world.floor(p.x,p.z+dz)-world.floor(p.x,p.z))<.58))p.z+=dz
 if(fly)p.y+=d*(+!!keys.e-!!keys.q)
 else p.y=world.floor(p.x,p.z)+1.65
 }
 if(meter.begin(now,!trial&&auto))resize()
 const quality=trial||!auto?1:meter.quality
 t+=dt;cam.updateMatrixWorld();world.update(trial?trial.time===null?0:(now-trial.time)*.001:t,dt,cam,quality)
 memory.set(!first,show,power);const m=gpu.draw(scene,cam,fx,quality,plan,selected());meter.end()
 if(!stats.hidden&&now-stamp>350){
 const a=meter.read()
 stats.textContent=physicalW+' × '+physicalH+'  /  '+a.fps.toFixed(1)+' FPS  /  p95 '+a.p95.toFixed(1)+' ms\n'+(a.gpu===null?'GPU timer unavailable':'GPU p95 '+a.gpu.toFixed(1)+' ms')+'  /  '+m.calls+' scene draws\n'+m.tri.toLocaleString()+' triangles  /  '+m.cost+' shade pages drawn'+(first?'':' · '+memory.bakes+' grid build(s)')
 stamp=now
 }
 window.metrics=m;window.frameCount=(window.frameCount||0)+1
 }
 requestAnimationFrame(tick)
 }
 await load(location.hash.includes('slate')?1:0);$('#boot').hidden=true;requestAnimationFrame(tick)
}catch(e){$('#boot').textContent='This study needs WebGL 2. '+e.message;console.error(e)}
</script></html>
