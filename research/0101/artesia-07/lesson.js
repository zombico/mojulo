// The exhibition is an input source. Taking over releases the controls but
// leaves the two actors, buffered movement, hit stop and score in place.
function lesson9(field,A,suit,drill,leave){
 const D=spar9(A),panel=el('lesson9'),bar=el('line9')
 let s=D.state(suit.value),active=true,auto=true,paused=false,rate=1
 let held={},pending={},last=0,bank=0,drag=null,view={zoom:1,yaw:0,pitch:0}
 function release(){held={};pending={};drag=null;last=bank=0}
 function start(demo){
  release();s=D.state(suit.value);paused=false;auto=demo;rate=1
  view={zoom:1,yaw:0,pitch:0};update()
 }
 function open(){active=true;panel.hidden=false;start(true)}
 function close(){release();active=false;panel.hidden=true}
 function take(){
  if(s.win){start(false);return}
  if(auto)release()
  auto=false;paused=false;update()
 }
 function seek(t,k=suit.value){
  if(!auto||s.frame>t||s.h.k!==k)s=D.state(k)
  auto=true
  while(s.frame<t)D.tick(s,D.demo(s))
 }
 function toggle(){
  suit.value^=1
  if(auto)seek(s.frame)
  else{s.h.k=suit.value;D.prepare(s.h,s)}
 }
 function step(){
  if(auto){
   if(s.frame>=659)s=D.state(suit.value)
   else D.tick(s,D.demo(s))
  }else if(!s.win||s.finish<78){
   const intent={...pending,guard:!!held.k,walk:+!!held.w-!!held.s,side:+!!held.d-!!held.a}
   if(!s.freeze)pending={}
   D.tick(s,intent)
  }
 }
 function text(id,value){const o=el(id);if(o.textContent!==value)o.textContent=value}
 function pips(n){return '◆'.repeat(n)+'◇'.repeat(3-n)}
 function update(){
  const {h,e,flash}=s,left=e.wind-e.n
  const attack=e.move==='thrust'||e.move==='chop'
  const beat=flash&&s.frame-flash.frame<31
  const verb={touch:'Touch',parry:'Parry',riposte:'Riposte',block:'Blocked',taken:'Tideguard scores',shield:'Buckler'}
  let cue=auto?'Drag to orbit   ·   Pause and take over at any point':'W S  distance   ·   A D  circle   ·   J  cut   ·   K  guard   ·   Space  sidestep'
  let call=''
  if(s.win){call=s.win+' wins';cue=auto?'Try the same bout with Spar':'First to three   ·   Press R to spar again'}
  else if(h.parry){call='Parry';cue=auto?'She answers before the guard recovers':'J   ·   Riposte now'}
  else if(beat)call=verb[flash.key]||''
  else if(e.move==='open'&&e.wait===45)call='Opening'
  else if(attack&&left>=-5){
   call=left>9?(e.move==='chop'?'Overhead':'Thrust'):auto?'Committed':'Guard now'
   if(auto)cue=e.seq===1?'An early guard absorbs the thrust':e.seq===3?'She steps aside once the point commits':'A late guard opens a riposte'
  }
  text('call9',call);text('tip9',cue)
  text('mine9',pips(h.points));text('their9',pips(e.points))
  text('kit9',s.h.k?'Jigsaw Knight':'Wayfinder')
  text('again9',auto?'Replay':'Watch demo');text('hold9',paused?'Resume':'Pause')
  text('pace9',rate===1?'1×':'¼×');text('play9',auto?'Spar':'Restart')
  text('strike9',h.parry?'Riposte':'Cut')
  el('hands9').hidden=auto;el('review9').hidden=!auto;el('take9').hidden=!auto||!!s.win
  if(auto){bar.value=s.frame;text('clock9',(s.frame/60).toFixed(2)+'s')}
  for(const b of hands)b.classList.toggle('down9',!!held[b.dataset.hand])
 }
 function key(k){
  if(k==='escape'){leave();return}
  if(k==='r')start(auto)
  if(k==='b')toggle()
  if(k==='p'){paused=!paused;last=0}
  if(['j','k',' ','a','s','w','d'].includes(k)){
   if(auto)take()
   if(paused||s.win)return
   held[k]=true
   if(k==='j')pending.cut=true
   if(k===' ')pending.dodge=true
  }
  update()
 }
 function frame(ts){
  const dt=last?cap(ts-last,0,160):0;last=ts
  if(!paused){
   bank+=dt*.06*rate
   while(bank>=1){bank--;step()}
  }
  draw()
 }
 function draw(){field.duel9(s,view);update()}
 function bind(id,fn){el(id).onclick=e=>{e.currentTarget.blur();fn();update()}}
 bind('hold9',()=>key('p'));bind('kit9',toggle);bind('again9',()=>start(true))
 bind('pace9',()=>rate=rate===1?.25:1);bind('take9',take);bind('play9',()=>start(false))
 bind('drill9',()=>{close();drill()});bind('journey9',leave)
 bar.oninput=()=>{paused=true;release();seek(+bar.value);update()}
 bar.onchange=()=>bar.blur()
 const hands=panel.querySelectorAll('[data-hand]')
 for(const b of hands){
  const k=b.dataset.hand
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key(k)}
  b.onlostpointercapture=()=>delete held[k]
  b.onclick=e=>{if(!e.detail){key(k);if(k==='k')setTimeout(()=>delete held[k],180);else delete held[k]}}
 }
 window.addEventListener('keyup',e=>{if(active)delete held[e.key.toLowerCase()]})
 window.addEventListener('blur',()=>{if(active){release();if(!auto)paused=true}})
 panel.onpointerdown=e=>{
  if(e.target.closest('button,input'))return
  panel.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]
 }
 panel.onpointermove=e=>{
  if(!drag||!panel.hasPointerCapture(e.pointerId))return
  view.yaw+=(e.clientX-drag[0])*.009;view.pitch=cap(view.pitch+(e.clientY-drag[1])*.009,-.85,3.3)
  drag=[e.clientX,e.clientY]
 }
 panel.addEventListener('lostpointercapture',e=>{if(e.target===panel)drag=null})
 panel.onwheel=e=>{e.preventDefault();view.zoom=cap(view.zoom+e.deltaY*.00072,.63,1.51)}
 open()
 return {get state(){return s},get active(){return active},get auto(){return auto},get paused(){return paused},
  open,close,key,step,draw,frame,seek,take,film(t,k){seek(t,k);field.duel9(s,{film:true})}}
}
