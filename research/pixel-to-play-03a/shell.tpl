<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Kurotani · The village behind the picture</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1218;color:#f7ecda;font:14px system-ui;overflow:hidden}main{height:100dvh;display:flex;flex-direction:column}header,footer,nav,section{display:flex;align-items:center;gap:8px}header,footer{padding:12px 2vw;justify-content:space-between}strong{font:24px Georgia;letter-spacing:1px}small,label{color:#b4bcc5;font:11px monospace;letter-spacing:1.1px}button{border:1px solid #46515c;border-radius:6px;padding:8px 12px;background:#161f29;color:#dce2e7;cursor:pointer;font:inherit;white-space:nowrap}button:hover{background:#2d3e4a}button.active{color:#ffd49b;border-color:#e8ae69;background:#392d24}nav{overflow:auto;padding:9px 2vw;justify-content:safe center}#stage{position:relative;min-height:0;flex:1;touch-action:none}canvas,#art{width:100%;height:100%;display:block;position:absolute;object-fit:contain;background:#090d12}#art[hidden],#stats[hidden],#pad[hidden]{display:none}#stats,#tag,#boot{position:absolute;background:#0b1019d9;padding:9px 13px;left:2%;top:14px;pointer-events:none;font:12px monospace;border-radius:5px}#stats{top:auto;bottom:16px;white-space:pre-line;line-height:1.6}#boot{left:50%;top:50%;transform:translate(-50%,-50%)}#pad{position:absolute;right:14px;bottom:14px;display:grid;grid-template-columns:repeat(3,44px);gap:3px}#pad button{background:#111b26b5;padding:11px}#pad button:first-child{grid-column:2}#pad button:nth-child(2){grid-column:1}body.clean header,body.clean footer,body.clean nav,body.clean #tag,body.clean #pad{display:none}
@media(max-width:820px){header small,footer small{display:none}header,footer{padding:6px;flex-wrap:wrap}strong{font-size:18px}button{font-size:12px;padding:7px}section{gap:4px}#tag{font-size:10px}nav{padding:5px}}
</style>
<main><header><section><strong>Kurotani</strong><small> / PIXEL TO PLAY 03A</small></section><section id=worlds><button>Cedar</button><button>Slate</button><button id=ref>Target</button><button id=studyArt>Redesign</button></section></header>
<div id=stage><canvas tabindex=0></canvas><img id=art hidden alt="ImageGen artistic proposal"><div id=tag>LIVE 3D</div><div id=stats hidden></div><div id=pad hidden><button data-k=w>↑</button><button data-k=a>←</button><button data-k=s>↓</button><button data-k=d>→</button></div><div id=boot>Building the village…</div></div>
<nav></nav><footer><small>DRAG TO LOOK　 WASD MOVE　 SHIFT RUN　 C LADDER　 1–6 VIEWS　 H HIDE UI</small><section><button id=climb hidden>Climb</button><button id=fly>Walk</button><button id=fx>Shading on</button><button id=perf>GPU stats</button><button id=phase>Final build</button></section></footer></main>
<script type=importmap>MAPDATA</script>
<script type=module>
const $=q=>document.querySelector(q)
try{
 const T=await import('three'),{machine}=await import('machine'),{adaptiveGas}=await import('adaptive'),{pipeline}=await import('gpu')
 const c=$('canvas'),stage=$('#stage'),r=new T.WebGLRenderer({canvas:c,antialias:false,powerPreference:'high-performance'})
 r.info.autoReset=false
 const gpu=pipeline(T,r,adaptiveGas),cam=new T.PerspectiveCamera(58,16/9,.08,550)
 cam.rotation.order='YXZ'
 const names=['Arrival','Turn around','Behind the inn','Inside the inn','Rooftop','Shrine']
 const {ascent}=await import("ladder");let ladder;let scene,world,which=0,spot=0,fly=false,fx=true,first=false,keys={},drag=null,t=0,prev=0,frames=0,stamp=0,rate=0
 const art=$('#art'),tag=$('#tag'),stats=$('#stats'),pad=$('#pad')
 const target='ARTDATA',proposal=['FEEDBACKA','FEEDBACKB'];let idea=false;if(target)art.src=target;else $('#ref').hidden=true;$('#studyArt').hidden=!proposal.every(Boolean)
 function refresh(){
 tag.innerText=art.hidden?'LIVE 3D  /  '+['CEDAR','SLATE'][which]+'  /  '+(first?'FIRST PASS':'REVISED'):idea?'IMAGEGEN  /  '+['CEDAR','SLATE'][which]+'  /  PROPOSAL':'IMAGEGEN  /  CONCEPT'
 $('#fly').innerText=fly?'Fly · Q/E':'Walk';$('#fx').innerText=fx?'Shading on':'Shading off';$('#phase').innerText=first?'First pass':'Final build'
 $('#ref').classList.toggle('active',!art.hidden&&!idea);$('#studyArt').classList.toggle('active',!art.hidden&&idea)
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===spot&&art.hidden))
 document.querySelectorAll('#worlds button:nth-child(-n+2)').forEach((b,i)=>b.classList.toggle('active',i===which&&art.hidden))
 pad.hidden= !art.hidden || !matchMedia('(pointer:coarse)').matches
 }
 function jump(i){ladder.reset();art.hidden=true;spot=i;fly=i===4;const v=world.views[i];cam.position.set(...v.slice(0,3));cam.lookAt(...v.slice(3));cam.updateMatrixWorld();refresh()}
 function resize(){const w=stage.clientWidth,h=stage.clientHeight,s=Math.min(devicePixelRatio,1600/w,950/h);cam.aspect=w/h;cam.updateProjectionMatrix();const a=Math.floor(w*s),b=Math.floor(h*s);r.setSize(a,b,false);gpu.resize(a,b)}
 async function load(i){
 const {build}=await import(['cedar','slate'][i]+(first?'0':'1'))
 if(scene)scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}})
 scene=new T.Scene();which=i;world=build(T,scene,machine);ladder=ascent(T,scene,i,cam);jump(Math.max(0,spot));resize()
 window.study={world,scene,cam,load,jump,renderer:r}
 }
 names.forEach((n,i)=>{let b=document.createElement('button');b.textContent=(i+1)+'  '+n;b.onclick=()=>jump(i);$('nav').append(b)})
 $('#worlds').children[0].onclick=()=>load(0);$('#worlds').children[1].onclick=()=>load(1)
 for(const [i,id] of ['#ref','#studyArt'].entries())$(id).onclick=()=>{art.hidden=!art.hidden&&idea===!!i;idea=!!i;art.src=idea?proposal[which]:target;refresh()}
 $('#phase').onclick=async()=>{let pos=cam.position.clone(),rot=cam.rotation.clone(),mode=fly,id=spot;first=!first;await load(which);if(id>0||mode===false&&pos.y>7&&pos.z>-2)return;cam.position.copy(pos);cam.rotation.copy(rot);fly=mode;spot=id;refresh()}
 $('#perf').onclick=()=>stats.hidden=!stats.hidden
 $('#fx').onclick=()=>{fx=!fx;refresh()}
 $('#climb').onclick=()=>ladder.climb()
 $('#fly').onclick=()=>{ladder.reset();fly=!fly;if(!fly&&world.blocked(cam.position.x,cam.position.z))jump(0);else if(!fly)cam.position.y=world.floor(cam.position.x,cam.position.z)+1.65;refresh()}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 c.onpointermove=e=>{if(!drag)return;cam.rotation.y-=(e.clientX-drag[0])*.004;cam.rotation.x=Math.max(-1.45,Math.min(1.45,cam.rotation.x-(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY];spot=-1;refresh()}
 c.onlostpointercapture=()=>drag=null
 for(const b of pad.children){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false}
 onkeydown=e=>{if(e.ctrlKey||e.metaKey)return;let k=e.key.toLowerCase();keys[k]=true;if(e.repeat)return;if(/^[1-6]$/.test(k))jump(+k-1);if(k==='h')document.body.classList.toggle('clean');if(k==='c'&&!fly)ladder.climb();if(k==='f')$('#fly').click()}
 onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=()=>keys={}
 new ResizeObserver(resize).observe(stage)
 function tick(now){
 const dt=Math.min(.09,(now-prev)/1000);prev=now
 if(art.hidden){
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
 t+=dt;cam.updateMatrixWorld();world.update(t,dt,cam);let m=gpu.draw(scene,cam,fx)
 if(now-stamp>700){rate=Math.round(frames*1000/(now-stamp));frames=0;stamp=now}frames++
 stats.textContent=rate+' fps  ·  '+m.calls+' draws  ·  '+m.tri.toLocaleString()+' triangles\nContact shading  '+m.paid+' / '+m.total+' pages  ·  '+m.cost+' drawn this frame'
 window.metrics=m;window.frameCount=(window.frameCount||0)+1
 }
 requestAnimationFrame(tick)
 }
 await load(location.hash.includes('slate')?1:0);$('#boot').hidden=true;requestAnimationFrame(tick)
}catch(e){$('#boot').textContent='This study needs WebGL 2. '+e.message;console.error(e)}
</script></html>
