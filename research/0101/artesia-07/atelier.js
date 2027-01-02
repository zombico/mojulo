// Same mesh, tailoring and acting functions as the headland. Separate pose buffer.
function atelier8(renderer,suit,leave){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,.01,24)
 const actor=figurePlayer(scene,'road'),kit=dress8(actor),players=[actor]
 let who=0
 function cast(i){
  who=i
  players[i]??=figurePlayer(scene,'carys',i===1?'carys':'morwen')
  players.forEach((p,j)=>p.root.visible=i===j)
  pose='idle';clock=0;paused=false;close=true
 }
 const paper=document.createElement('canvas'),ctx=paper.getContext('2d')
 const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;scene.background=map
 const panel=el('studio8'),tau=2*Math.PI
 let clock=0,yaw=-.23,pose='idle',close=true,paused=false,active=true,drag=null,cache=''
 const picks=[...panel.querySelectorAll('[data-pose]')]
 function backdrop(w,h,x,y,k,small){
  const code=[w,h,x,y,k,small].join()
  if(cache===code)return
  cache=code
  if(paper.width!==w||paper.height!==h)map.dispose()
  paper.width=w;paper.height=h
  const a=ctx,g=a.createLinearGradient(0,0,0,h)
  for(const [f,c] of [[0,k?'#161c41':'#113457'],[.43,k?'#6f78a2':'#137b90'],[.8,k?'#f6aea0':'#ffd89a'],[1,k?'#67507b':'#358792']])g.addColorStop(f,c)
  a.fillStyle=g;a.fillRect(0,0,w,h)
  const r=Math.min(h*.386,w*.395),light=a.createRadialGradient(x,y,0,x,y,r*1.47)
  light.addColorStop(0,'#ffedad8e');light.addColorStop(1,'#ffedef00')
  a.fillStyle=light;a.fillRect(0,0,w,h)
  for(let i=0;i<4;i++){
   a.fillStyle=['#fff6d947','#708d9b72','#2946679d','#0b2847ac'][i];a.beginPath();a.moveTo(0,h)
   for(let u=0;u<=w+4;u+=4){
    const v=u/h
    a.lineTo(u,h*(.68+.081*i+.034*Math.sin(11*v+i)+.021*Math.sin(v*21+i*2.7)+.004*Math.cos(v*140)))
   }
   a.lineTo(w,h);a.fill()
  }
  a.save();a.translate(x,y);a.scale(r,r);a.strokeStyle='#fff1b5ac';a.lineWidth=1.2/r
  for(const f of [.83,.96,.975,1.06]){a.beginPath();a.arc(0,0,f,0,tau);a.stroke()}
  for(let i=0;i<96;i++){
   a.rotate(tau/96);a.beginPath();a.moveTo(0,.978);a.lineTo(0,i%4?1:1.055);a.stroke()
   if(i%12===0){
    a.fillStyle='#ffedbbaf';a.beginPath();a.moveTo(-.022,1);a.lineTo(0,1.145);a.lineTo(.022,1);a.lineTo(0,.88);a.fill()
   }
  }
  a.restore()
  for(let i=1;i<110;i++){
   const px=w*(.5+.5*Math.sin(i*754)),py=h*(.5+.49*Math.cos(i*589.1)),b=i%8===0?h*.007:h*.002
   a.fillStyle='#fff6c6aa';a.beginPath();a.moveTo(px-b,py);a.lineTo(px,py-b*1.7);a.lineTo(px+b,py);a.lineTo(px,py+b*1.7);a.fill()
  }
  map.needsUpdate=true
 }
 function draw(t=clock,angle=yaw,kind=pose,detail=close,film=false){
  const k=who?who===2:suit.value,small=!film&&innerWidth<=740,w=innerWidth,h=innerHeight
  const ratio=film?1:Math.min(1.8,devicePixelRatio,1800/w)
  const pw=Math.round(w*ratio),ph=Math.round(h*ratio),dom=renderer.domElement
  if(dom.width!==pw||dom.height!==ph)renderer.setSize(pw,ph,false)
  const cx=film||small?.5:.689,cy=small?(detail?.382:.4):.50
  backdrop(pw,ph,cx*pw,cy*ph,k,small)
  const run=kind==='run',step=t*4.35
  if(who)players[who].play(run?'forward':kind==='salute'?'wave':'idle',run?step/2.5:t/3.1,true,t*60,0)
  else{
  actor.play(run?'forward':'idle',run?step/2.5:t/3.1,true,Math.floor(step*motion.frames.length/2.5),0)
  kit.act(k,t,{mode:'foot',step,clock:60,vx:0,vz:run?-4.35:0},kind)
  }
  const d=(detail?(run?3.29:who===2?2.97:2.64):5.14)*(small?1.74:1),target=detail?(run?1.25:who===2?1.34:1.293):.879
  camera.position.set(d*Math.sin(angle),target+.045*d,-d*Math.cos(angle));camera.lookAt(0,target,0)
  camera.setViewOffset(w,h,(.5-cx)*w,(.5-cy)*h,w,h)
  renderer.render(scene,camera)
 }
 function sync(){
  const k=suit.value
  el('looks8').hidden=!!who
  el('help8').textContent=who?'Drag to turn':'Drag to turn　 ·　 J to change attire'
  el('name8').textContent=['Artesia','Carys','Morwen'][who]
  el('credit8').textContent='Fable of Artesia　 /　 '+['Royal Guard','Ferry pilot','Shipwright'][who]
  for(const [i,id] of ['hero8','ferry8','ship8'].entries())el(id).setAttribute('aria-pressed',who===i)
  el('line8').textContent=who===1?'“I still tie up facing out to sea. One morning the wind will turn.”':who===2?'“First crossing in weeks, and she brings me a hull full of barnacles.”':k?'Even in exile, she salutes the empty watchtower.':'She knows this coast by heart. So why is the beacon dark?'
  el('sun8').setAttribute('aria-pressed',!k);el('iron8').setAttribute('aria-pressed',!!k)
  el('salute8').textContent=who?'Wave':k?'Salute':'Scan horizon'
  el('zoom8').textContent=close?'Full figure':'Portrait'
  el('play8').textContent=paused?'Play':'Pause'
  for(const b of picks)b.setAttribute('aria-pressed',pose===b.dataset.pose)
 }
 const bind=(id,fn)=>el(id).onclick=e=>{e.currentTarget.blur();fn();sync()}
 for(const [i,id] of ['hero8','ferry8','ship8'].entries())bind(id,()=>cast(i))
 bind('sun8',()=>suit.value=0);bind('iron8',()=>suit.value=1)
 bind('zoom8',()=>close=!close);bind('play8',()=>paused=!paused)
 bind('coast8',()=>{active=false;panel.hidden=true;el('way').hidden=false;leave()})
 for(const b of picks)bind(b.id,()=>{pose=b.dataset.pose;clock=0;paused=false;close=pose!=='run'})
 panel.onpointerdown=e=>{
  if(e.target.closest('button'))return
  drag=e.clientX;panel.setPointerCapture(e.pointerId)
 }
 panel.onpointermove=e=>{if(drag!=null){yaw+=(e.clientX-drag)*.009;drag=e.clientX}}
 panel.onlostpointercapture=()=>drag=null
 function key(k){
  if(['enter','escape','b'].includes(k))el('coast8').click()
  if(k==='j'&&!who){suit.value^=1;sync()}
  if(k===' ')el('play8').click()
  if(k==='a'||k==='d')yaw+=k==='a'?-.25:.25
 }
 sync();el('way').hidden=true
 return {get active(){return active},get outfit(){return suit.value},get time(){return clock},
  open(){active=true;sync();panel.hidden=false;el('way').hidden=true},
  frame(dt){if(!paused)clock+=dt*.001;draw()},draw,key,
  film(k,...args){if(!who)suit.value=k;draw(...args,true)}
 }
}
