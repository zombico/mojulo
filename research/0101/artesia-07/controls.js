// Guard and travel are separate meshes exported on the same skeleton.
// Let authored combat own the wrists and weapon. B changes clothes here, J cuts.
const guardKits8=new WeakMap()
function guard8(player,o,t,drawn){
 if(!guardKits8.has(player))guardKits8.set(player,dress8(player))
 const locked=drawn||o.flash||o.talking||o.hp<=0
 const s={mode:locked?'guard':'foot',clock:60,step:2.5*t/motion.frames.length,
          vx:0,vz:o.run?-5:0,hit:!!o.flash||o.hp<=0}
 guardKits8.get(player).act(suit8.value,t/60,s,'idle')
}
const look={value:0},prints=footprint7(),suit8={value:0,rest:0,bank:0,impact:0},slot='artesia.wings.ar07',names=Object.keys(routes)
let field
let gallery8
const studio8=()=>gallery8??=atelier8(coastView.renderer,suit8,()=>{clear7();text7('coast8','To Lagoona　→')})
function inspect8(){clear7();text7('coast8',title?'To Lagoona　→':'Return　→');studio8().open()}
el('studio8').hidden=true
let trainer
const training=()=>trainer??=school9(coastView.renderer,suit8,()=>{clear7();studio8().open()})
el("yard8").onclick=e=>{e.currentTarget.blur();clear7();training().open()}
const api={active:true,get studio(){return studio8()},get yard(){return training()},story:story9,guard8,dress8,changeAttire(){suit8.value^=1},setLook,get style(){return look.value},frame,watch,step,paint,get state(){return s},get route(){return replay},get cursor(){return index}}
let s=start7(),title=true,menu=false,end=false,replay='',index=0,hold=false,yaw=0,pitch=.28
let previous=0,bank=0,input={},tap={},drag=null,cache='',durable=true,map=null
const bearing=()=>Math.atan2(-s.x,s.z+42),diff=a=>Math.atan2(Math.sin(a),Math.cos(a))
const text7=(id,msg)=>{if(el(id).textContent!==msg)el(id).textContent=msg}
try{cache=localStorage.getItem(slot)||'';if(cache)reopen7(cache)}catch{cache='';durable=false}
function store7(){
 if(title||replay)return
 cache=save7(s)
 try{localStorage.setItem(slot,cache)}catch{durable=false}
}
function clear7(){input={};tap={};drag=null;previous=bank=0}
let scenic=false
function scenery(show){
 scenic=show;el('hud7').classList.toggle('clear7',show)
}
function ui(){
 scenery(false)
 clear7()
 el('intro7').hidden=!title||menu
 el('hud7').hidden=title||menu||end
 el('end7').hidden=!end||menu
 el('menu7').hidden=!menu
 el('watch7').hidden=!replay
 el('legend7').hidden=el('pad7').hidden=!!replay
 text7('name7',replay)
 text7('stop7',hold?'Resume':'Pause')
 text7('start7',cache?'Continue':'Set out')
 text7('note7',durable?'Your crossing saves on this device. Watching a route keeps your save until you take control.':'Saves last for this session only.')
 if(menu)chart()
}
let asideUntil=0
function aside(msg){text7('aside9',msg);asideUntil=s.t+191}
function account9(){
  const deeds={tower:'summit',climb:'climb',sail:'sail',glide:'glide',swim:'swim'}
  text7('account7',(replay?'Crossing complete. ':'You lit the beacon. ')+(s.log.map(k=>deeds[k]).join(' · ')||'On foot')+'　 /　'+(s.t/60).toFixed(1)+' s　 /　'+s.rescues+' rescues')
  text7('wander7',replay?'Take control':'Keep exploring')
  text7('reply9',s.log.includes('glide')?'From Gullwatch, you saw the flashes under the waves.':s.log.includes('sail')?'Carys was right. The light came from below the water.':s.log.includes('swim')?'Underwater you felt three knocks travel through the stone.':'From the old road you heard three knocks beneath the tide.')
}
function cutCoast9(id){
 clear7()
 story9.start(id,()=>paint(),()=>{clear7();ui();paint()})
}
function resetView(){asideUntil=0;suit8.bank=suit8.impact=suit8.rest=0;prints.reset();yaw=0;pitch=.28;title=menu=end=hold=false;index=0;replay=''}
function home(){
 store7();resetView();title=true;s=start7();ui()
}
function start(fresh=false){
 const introduce=fresh||!cache
 resetView();s=cache&&!fresh?reopen7(cache):start7()
 if(s.t)yaw=s.a
 if(s.lit&&s.finished===s.t){end=true;account9()}
 store7();ui()
 if(!s.t&&!s.lit&&introduce)cutCoast9("signal")
}
function watch(name){
 if(!routes[name])return
 store7();resetView();s=start7();replay=name;ui()
}
function takeover(){
 if(!replay)return
 replay='';hold=menu=false;store7();ui()
}
function ceres(){
 home();field?.release();field=null;api.active=false;el('way').hidden=true;document.body.classList.remove('shore7')
 last=acc=0;keys={};draw()
}
function toggleMenu(){
 store7();menu=!menu;ui()
}
const pick=(id,fn)=>el(id).onclick=e=>{e.currentTarget.blur();fn()}
pick('dress7',inspect8);pick('inspect7',inspect8)
pick('start7',()=>start());pick('new7',()=>start(true));pick('another7',()=>start(true))
pick('scenic7',()=>scenery(true));pick('open7',toggleMenu);pick('field7',toggleMenu);pick('close7',toggleMenu)
pick('home7',home);pick('quit7',home);pick('face7',()=>{yaw=bearing();pitch=.28})
pick('watch9',()=>{watch('Wing');cutCoast9('signal')})
// Use a disposable expedition. Neither campaign progress nor the replay cursor
// belongs to a portrait, even when a saved game exists on this device.
pick('portrait9',()=>{
 const study=expedition()
 clear7()
 story9.start('portrait',()=>coastView.draw(study,0,story9.shot.t*1000,true),()=>{
  clear7();ui();paint()
 })
})
pick('yardTitle9',()=>{clear7();training().open();el('duel9').click()})
pick('descend9',()=>{
 if(stored&&!confirm('Start at the Salt Stair with Ramba and replace your Ceres save? Your Lagoona crossing stays separate.'))return
 ceres();begin(false,true,true)
})
pick('take7',takeover);pick('stop7',()=>{hold=!hold;ui()})
pick('next7',()=>watch(names[(names.indexOf(replay)+1)%names.length]))
pick('wander7',()=>{end=false;replay='';store7();ui()})
pick('ceres7',ceres);pick('back7',ceres)
pick('island',()=>{api.active=true;el('way').hidden=false;document.body.classList.add('shore7');home()})
el('crest7').append(el('cover').querySelector('.sigil').cloneNode(true))
for(const route of names){
 const b=document.createElement('button');b.textContent=route;b.onclick=()=>watch(route);el('flights7').append(b)
}
function chart(){
 const c=el('chart7'),ctx=c.getContext('2d'),X=x=>316+x*5.36,Y=z=>355+z*5.36
 if(!map){
  map=document.createElement('canvas');map.width=316;map.height=355
  const m=map.getContext('2d')
  for(let j=0;j<355;j++)for(let i=0;i<316;i++){
   const h=floor7((i*2-316)/5.36,(j*2-355)/5.36)
   m.fillStyle=h<-3?'#1a485e':h<-.55?'#226880':h<.25?'#53aea9':h<1?'#d9b077':h<3?'#819454':h<6?'#648359':h<9?'#416555':'#345155'
   m.fillRect(i,j,1,1)
  }
 }
 ctx.drawImage(map,0,0,632,710)
 ctx.beginPath();ctx.strokeStyle='#fff2bc';ctx.lineWidth=3
 for(const [x,z] of [...s.trail,[s.x,s.z]])ctx.lineTo(X(x),Y(z))
 ctx.stroke()
 function dot(x,z,name,color='#ffda82'){
  ctx.fillStyle=color;ctx.strokeStyle='#0b2938';ctx.lineWidth=5;ctx.font='bold 19px Georgia';ctx.lineJoin='round'
  ctx.beginPath();ctx.arc(X(x),Y(z),8,0,7);ctx.stroke();ctx.fill()
  ctx.strokeText(name,X(x)+14,Y(z)+6);ctx.fillText(name,X(x)+14,Y(z)+6)
 }
 dot(...FIRE,'Crown light');dot(...TOWER,'Gullwatch');dot(...HOME,'Headland')
 dot(-29,-3,'Old road');dot(s.boat.x,s.boat.z,'Skiff');dot(s.x,s.z,'','#ff8970')
}
const choices=[...el('looks7').querySelectorAll('button')]
function setLook(n){
 if(!choices[n])return
 look.value=n
 el('way').dataset.paint=n
 choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
 el('cycle7').querySelector('span').textContent=choices[n].textContent
}
choices.forEach((b,i)=>b.onclick=()=>{setLook(i);b.blur()})
const cycleLook=()=>setLook((look.value+1)%3)
pick('cycle7',cycleLook);setLook(0)
function press(k){
 if(gallery8?.active){studio8().key(k);return}
 if(k==='b'){inspect8();return}
 if(k==='j'){suit8.value^=1;return}
 if(k==='v'){cycleLook();return}
 if(['1','2','3'].includes(k)){setLook(+k-1);return}
 if(k==='m'||k==='escape'||k==='p'){if(!end)toggleMenu();else el('wander7').click();return}
 if(menu||end)return
 if(title){if(k==='enter'||k===' ')start();return}
 if(k==='h'){scenery(!scenic);return}
 if(k==='c'){yaw=bearing();pitch=.28;return}
 if(replay){if(k===' ')el('stop7').click();return}
 input[k]=true
 if(k===' ')tap.jump=true
 if(k==='e')tap.use=true
 if(k==='x')tap.drop=true
}
const key7=k=>({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}[k]||k)
window.addEventListener('keydown',e=>{
 if(!api.active||e.altKey||e.ctrlKey||e.metaKey)return
 if(trainer?.active){if(e.key==="Tab"||e.target.tagName==="INPUT"||e.target.tagName==="BUTTON"&&[" ","Enter"].includes(e.key))return;e.preventDefault();if(!e.repeat)trainer.key(e.key.toLowerCase());return}
 const k=key7(e.key.toLowerCase())
 if((k===' '||k==='enter')&&e.target.tagName==='BUTTON')return
 if(['w','a','s','d',' ','e','x','shift','q','r','m','p','escape','c','h','v','1','2','3','enter','b','j'].includes(k)){
  e.preventDefault();if(!e.repeat)press(k)
 }
})
window.addEventListener('keyup',e=>delete input[key7(e.key.toLowerCase())])
window.addEventListener('blur',()=>{if(api.active){store7();clear7();if(replay){hold=true;ui()}}})
window.addEventListener('pagehide',()=>{if(api.active)store7()})
for(const b of document.querySelectorAll('#pad7 button')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.move)}
 b.onlostpointercapture=()=>delete input[b.dataset.move]
}
const view7=el('view')
view7.addEventListener('pointerdown',e=>{
 if(!api.active||gallery8?.active||title||menu||end)return
 view7.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0}
})
view7.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return
 drag.d+=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)
 yaw+=(e.clientX-drag.x)*.005;pitch=cap(pitch+(e.clientY-drag.y)*.004,-.13,.86)
 drag.x=e.clientX;drag.y=e.clientY
})
view7.addEventListener('pointerup',e=>{if(scenic&&drag?.id===e.pointerId&&drag.d<5)scenery(false)})
view7.addEventListener('lostpointercapture',()=>drag=null)
function step(){
 if(story9.shot||gallery8?.active||title||menu||hold||end)return
 const heading=s.a,before=s.mode,was=s.lit,vy=s.vy
 if(replay){
  const rec=routes[replay]
  if(index>=rec.steps.length)return
  tick7(s,rec.steps[index++])
  if(!drag){
   const walk=replay==='Meadow'&&index<370
   const goal=walk?(index<231?.115+.21*Math.sin(index*.012):.155+(index-231)*.003):replay==='Wing'&&index>=rec.marks.lookout?bearing():s.a
   yaw+=diff(goal-yaw)*.044
   if(replay==='Meadow')pitch+=((index<315?.245:.28)-pitch)*.03
  }
 }else{
  const held=k=>+!!input[k],f=held('w')-held('s'),r=held('d')-held('a')
  yaw+=(held('r')-held('q'))*.036
  tick7(s,{x:r*Math.cos(yaw)+f*Math.sin(yaw),z:r*Math.sin(yaw)-f*Math.cos(yaw),fast:held('shift'),...tap});tap={}
 }
 suit8.rest=s.mode==='foot'&&Math.hypot(s.vx,s.vz)<=.26?suit8.rest+1:0
 const rate=cap(diff(s.a-heading)/.18,-1,1)
 suit8.bank+=.28*(rate-suit8.bank)
 suit8.impact=before==='air'&&s.mode==='foot'?cap(-vy/9):suit8.impact*.91
 prints.step(s,vy)
 if(!s.lit&&before!==s.mode){
  if(s.mode==='glide')aside('Artesia　·　There. Beyond the arch.')
  if(s.mode==='sail')aside('Artesia　·　Carys left the sail rigged for me.')
  if(s.mode==='swim'&&s.log.length===1&&s.t<850&&!s.rescues)aside('Artesia　·　The old road’s under my feet.')
 }
 if(!s.lit&&s.z< -12&&s.z-s.vz/60>=-12&&s.mode==='foot')aside('Artesia　·　Just a little farther.')
 if(!was&&s.lit){
  end=true;effect('bell');store7()
  account9()
  cutCoast9('answer')
 }else if(before!==s.mode){
  if(s.mode==='glide')effect('blade')
  else if(s.mode==='sail')effect('glass')
 }
 if(s.t%100===0)store7()
}
function guidance(){
 if(replay)return hold?'Paused　·　Drag to look around':''
 if(!s.lit&&s.mode==='foot'&&d7(s,FIRE)<3.75)return 'E　·　Light the beacon'
 if(boatDist7(s)<4.2&&['swim','foot'].includes(s.mode))return 'E　·　Take the skiff'
 if(s.until>s.t)return s.tip
 if(s.mode==='climb')return 'Push forward to climb　·　X to let go'
 if(s.mode==='air')return 'Space　·　Open the wing'
 if(s.mode==='sail')return 'Steer toward shore　·　E to disembark'
 if(s.mode==='glide')return 'Steer against the drift　·　X to fold'
 if(s.mode==='swim')return 'Watch your stamina in the current'
 if(onTower(s.x,s.z))return 'Face light　·　Jump, then tap jump again'
 if(s.t<260)return 'Light the far beacon　·　Tower to the west, skiff to the east'
 return ''
}
function paint(ts=0){
 if(trainer?.active){trainer.draw();return}
 if(gallery8?.active){studio8().draw();return}
 field??=landscape7(coastView.renderer,look,prints)
 field(s,title?ts*.001:s.t/60+(story9.shot?.t||0),yaw,pitch,title,replay==='Meadow'&&index<340?cap(Math.min(index/88,(340-index)/55)):0)
 if(title||menu||end)return
 text7('where7',describe7(s))
 text7('motion7',({foot:'On foot',air:'Airborne',swim:'Swimming',climb:'Climbing',glide:'Gliding',sail:'Sailing'})[s.mode])
 el('energy7').style.width=cap(s.energy,0,100)+'%';el('energy7').style.background=s.energy<23?'#ff986d':'#8ff4c7'
 const [u,,v]=air7(s.x,s.z,s.t/60)
 text7('wind7','Wind '+length(u,v).toFixed(1)+' m/s　·　'+Math.round(Math.max(0,s.y))+' m high')
 el('direction7').innerHTML='<b style="transform:rotate('+diff(bearing()-yaw)+'rad)">↑</b>'+Math.round(d7(s,FIRE))+' m'+(s.lit?'　Lit':'')
 el('aside9').hidden=asideUntil<=s.t||scenic
 const msg=guidance();text7('guide7',msg);el('guide7').hidden=!msg
}
function frame(ts){
 if(trainer?.active){trainer.frame(ts);return}
 const dt=previous?cap(ts-previous,0,220):0;previous=ts
 if(gallery8?.active){studio8().frame(dt);return}
 if(!hold&&!title&&!menu&&!end){
  bank+=dt*.06
  while(!story9.shot&&bank>=1){bank--;step()}
 }
 paint(ts)
}
document.body.classList.add('shore7');ui();paint();window.crossing=api
return api
