function school9(renderer,suit,leave){
 const A=arms9(),field=yard9(renderer,A),panel=el('yard9')
 let enabled=true,s=A.newState(suit.value),paused=false,last=0,bank=0,rate=1,drag=null,held={},view={mode:'director',zoom:1}
 const slider=el('time9'),cross=el('cross9')
 function reset(demo){
  s=A.newState(suit.value,demo);paused=false;last=bank=0;held={};drag=null
  view={mode:'director',zoom:1}
 }
 function seek(t,k=suit.value){
  if(!s.demo||s.t>t||s.k!==k)s=A.newState(k,true)
  while(s.t<t)A.advance(s)
 }
 function manual(){
  if(s.demo)reset(false)
  paused=false
 }
 function text(id,v){const b=el(id);if(b.textContent!==v)b.textContent=v}
 function toggle(){
  suit.value^=1
  if(s.demo)seek(s.t,suit.value)
  else s.k=suit.value
 }
 function input(key){
  if(key==='cut'||key==='bow'){manual();A.command(s,key)}
  if(key==='up'&&!s.demo)A.command(s,key)
  if(key==='cancel'&&!s.demo){A.command(s,key);paused=false}
 }
 function update(){
  const demo=s.demo
  text('attire9',s.k?'Jigsaw Knight':'Wayfinder')
  text('speed9',rate===1?'1×':'¼×')
  text('auto9',demo?'Replay':'Watch demo')
  text('stop9',paused?'Play':'Pause')
  text('look9',view.mode==='director'?'Auto camera':view.mode==='aim'?'Downrange':'Orbit')
  text('assist9',s.assist?'Aim assist on':'Manual aim')
  text('tag9',demo?'Demonstration':'Free practice')
  text('move9',A.title(s))
  text('reset9',demo?'Practise':'Reset')
  el('scrub9').hidden=!demo;el('free9').hidden=demo
  if(demo)slider.value=s.t
  const h=s.hit,dt=s.t-(h?.t||0)
  const result=h&&dt<112?(h.score===10?'Bullseye  +10':h.score?'Target  +'+h.score:'Miss'):
    s.cut&&s.t-s.cut.t<81?'Rope severed':''
  text('feedback9',result)
  text('tally9','Cuts '+s.cuts+'   ·   Hits '+s.hits+' / '+s.fired)
  text('cue9',demo?'Drag to orbit   ·   Choose a weapon to take control':
   ['nock','pull','hold'].includes(s.action)?'Release to shoot   ·   Arrows to aim   ·   X to cancel':
   'J to cut   ·   Hold K to draw   ·   X to put away')
 }
 function draw(){
  if(lesson.active)return lesson.draw()
  const info=field.draw(s,view)
  update()
  cross.hidden=!info.front||!['nock','pull','hold'].includes(s.action)
  if(!cross.hidden){cross.style.left=info.x+'px';cross.style.top=info.y+'px'}
  el('bow9').style.setProperty('--pull',info.draw*100+'%')
 }
 function aim(x,z){
  s.assist=false
  s.aim.x=cap(s.aim.x+x,-2.93,2.93);s.aim.z=cap(s.aim.z+z,.29,2.96)
 }
 function step(){
  if(!s.demo){
   const x=+!!held.arrowright-!!held.arrowleft,z=+!!held.arrowup-!!held.arrowdown
   if(x||z)aim(.042*x,.035*z)
  }
  if(s.demo&&s.t>=A.length){s=A.newState(suit.value,true)}
  A.advance(s)
 }
 function frame(ts){
  if(lesson.active)return lesson.frame(ts)
  const dt=last?cap(ts-last,0,125):0;last=ts
  if(!paused){
   bank+=dt*.06*rate
   while(bank>=1){bank--;step()}
  }
  draw()
 }
 function exit(){
  lesson.close()
  panel.hidden=true;enabled=false;held={};drag=null
  leave()
 }
 const bind=(id,fn)=>el(id).onclick=e=>{e.currentTarget.blur();fn();update()}
 bind('attire9',toggle);bind('auto9',()=>reset(true))
 bind('stop9',()=>paused=!paused);bind('speed9',()=>rate=rate===1?.25:1)
 bind('reset9',()=>reset(false));bind('exit9',exit)
 bind('cut9',()=>input('cut'));bind('return9',()=>input('cancel'))
 bind('assist9',()=>{s.assist=!s.assist})
 bind('look9',()=>{view={mode:view.mode==='director'?'aim':view.mode==='aim'?'orbit':'director',yaw:1.13,zoom:1}})
 slider.oninput=()=>{paused=true;seek(+slider.value);update()}
 slider.onchange=()=>slider.blur()
 const bow=el('bow9')
 bow.onpointerdown=e=>{e.preventDefault();bow.setPointerCapture(e.pointerId);input('bow')}
 bow.onlostpointercapture=()=>input('up')
 bow.onclick=e=>{if(e.detail===0){input('bow');input('up')}}
 panel.onpointerdown=e=>{
  if(e.target.closest('button,input'))return
  const aimDrag=!s.demo&&['pull','hold','nock'].includes(s.action)
  drag={x:e.clientX,y:e.clientY,aim:aimDrag}
  if(!aimDrag&&view.mode!=='orbit')view={mode:'orbit',yaw:view.mode==='aim'||s.action==='hold'?2.93:1.1,zoom:view.zoom,pitch:0}
  panel.setPointerCapture(e.pointerId)
 }
 panel.onpointermove=e=>{
  if(!drag||!panel.hasPointerCapture(e.pointerId))return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  if(drag.aim)aim(x*.012,-y*.012)
  else{view.yaw+=x*.009;view.pitch=cap((view.pitch||0)+y*.009,-1.19,3.6)}
  drag.x=e.clientX;drag.y=e.clientY
 }
 panel.addEventListener('lostpointercapture',e=>{if(e.target===panel)drag=null})
 panel.onwheel=e=>{e.preventDefault();view.zoom=cap(view.zoom+e.deltaY*.00074,.55,1.65)}
 window.addEventListener('keyup',e=>{
  const k=e.key.toLowerCase();if(enabled&&!lesson.active&&k==='k')input('up');delete held[k]
 })
 window.addEventListener('blur',()=>{if(enabled&&!lesson.active){held={};last=0;if(!s.demo){paused=true;input('cancel');paused=true}}})
 function key(k){
  if(lesson.active)return lesson.key(k)
  if(k==='k')input('bow')
  else if(k==='j')input('cut')
  else if(k==='x')input('cancel')
  else if(k==='b')toggle()
  else if(k===' ')paused=!paused
  else if(k==='c')el('look9').click()
  else if(k==='r')reset(s.demo)
  else if(k==='escape')exit()
  else if(k.startsWith('arrow'))held[k]=true
  update()
 }
 panel.hidden=true;el('studio8').hidden=true;el('way').hidden=true
 const lesson=lesson9(field,A,suit,()=>{panel.hidden=false;reset(true)},exit)
 bind('duel9',()=>{panel.hidden=true;held={};lesson.open()})
 return {lesson,draw,step,key,frame,seek,reset,exit,
  get active(){return enabled},get state(){return s},
  open(){reset(true);panel.hidden=false;enabled=true;el('studio8').hidden=true;el('way').hidden=true},
  film(t,k){seek(t,k);field.draw(s,{film:true,mode:'director'})}}
}
