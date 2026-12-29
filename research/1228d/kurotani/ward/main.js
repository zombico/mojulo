import {ward} from 'ward'
import {settle} from 'gas'
import * as T from 'three'
import {start} from 'fight'
import {stage} from 'stage'
import {sound} from 'sound'
import {chapter,names,spots,dist} from 'chapter'
import {furnish} from 'props'
const $=id=>document.getElementById(id),show=(id,z)=>$(id).hidden=!z,txt=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v}
const {PI,hypot,cos,sin,min,max,abs,atan2,round}=Math
const view=stage($('view')),audio=sound(),game=chapter(view.world,v=>{view.impact(v);audio.play(v,!['step','bell','dodge'].includes(v.type))}),decor=furnish(view)
const populate=ward(view);settle(view.scene)
let keys={},press={},drag=null,stick=null,touch=matchMedia('(pointer:coarse)').matches,quiet=false,lastPanel='',nextFrame=0,time=0,last=0,debt=0,q=1,frames=0,avg=0,since=0
let cast=0,orbit=-.45
const mannequin=start()
function select(n){
 cast=(n+5)%5;orbit=-.45
 Object.assign(mannequin.p,{x:0,z:1.94,yaw:0})
 Object.assign(mannequin.e,{x:0,z:1.94,yaw:0,rank:cast,showcase:true})
 txt('who',cast?names[cast]:'Kuro')
 txt('number','The swords of Kurotani   /   0'+(cast+1)+' of 05')
 txt('bio',['The traveller. A woven hat, a saffron cord and a blade that stays low until challenged.','Bronze plates. A single overhead stroke. Let him spend his strength on your guard.','The broad hat hides a blind sentry. Quiet feet can pass him. His blade returns for a second cut.','Ivory feathers rise above the shoulders. Wait for the gleam, then step across the line of his thrust.','Red plumes over lacquer. When wounded, the Heron leads with the point more often.'][cast])
}
$('showcast').onclick=()=>{game.g.mode='cast';select(0)}
$('prev').onclick=()=>select(cast-1);$('next').onclick=()=>select(cast+1)
$('return').onclick=()=>game.g.mode='title'
const held=(...k)=>k.some(a=>keys[a]),tap=(...k)=>k.some(a=>press[a])
function clear(){keys={};press={};drag=stick=null;$('nub').style.transform='';debt=0}
function pause(){let g=game.g;if(g.mode==='play'){g.mode='pause';clear()}lastPanel=''}
function accept(){
 let g=game.g;audio.wake()
 if(g.mode==='help')g.mode='title'
 else if(g.mode==='puzzle')g.mode='play'
 else if(g.mode!=='play')game.resume()
 clear();lastPanel=''
}
function menu(){let g=game.g;if(g.mode==='play')pause();else if(['pause','puzzle','help'].includes(g.mode))accept()}
function pressKey(k){
 if(game.g.mode==='cast'){if(k==='ArrowLeft'||k==='ArrowRight')select(cast+(k==='ArrowRight'?1:-1));else if(k==='Escape'||k==='Enter')game.g.mode='title';return}
 let g=game.g
 if(['Escape','Tab','KeyM'].includes(k)){menu();return}
 if(g.mode==='puzzle'&&['Digit1','Digit2','Digit3'].includes(k)){game.choose([2,0,1][Number(k.at(-1))-1]);return}
 if(g.mode!=='play'){if(['Enter','Space','KeyE'].includes(k)&&g.mode!=='puzzle')accept();return}
 keys[k]=true;press[k]=true
}
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();if(!e.repeat)pressKey(e.code)})
addEventListener('keyup',e=>{keys[e.code]=false})
addEventListener('blur',()=>{clear();pause()})
$('go').onclick=$('ok').onclick=accept
$('more').onclick=()=>game.g.mode='help'
$('menu').onclick=menu
$('audio').onclick=()=>txt('audio',audio.toggle()?'Sound on':'Sound off')
for(let b of document.querySelectorAll('[data-n]'))b.onclick=()=>game.choose(+b.dataset.n)
addEventListener('contextmenu',e=>e.preventDefault())
let rx=0,ry=0
$('view').onpointerdown=e=>{
 if(!['play','cast'].includes(game.g.mode))return
 $('view').setPointerCapture(e.pointerId)
 if(game.g.foe&&e.pointerType==='mouse'){pressKey(e.button===2?'KeyK':'KeyJ');return}
 drag={id:e.pointerId,x:e.clientX,y:e.clientY}
}
$('view').onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(game.g.mode==='cast')orbit-=(e.clientX-drag.x)*.012;else{rx-=(e.clientX-drag.x)*.006;ry+=(e.clientY-drag.y)*.003}
 drag.x=e.clientX;drag.y=e.clientY
}
$('view').onlostpointercapture=()=>{drag=null;keys.KeyJ=keys.KeyK=false}
$('pad').onpointerdown=e=>{$('pad').setPointerCapture(e.pointerId);movePad(e)}
function movePad(e){
 let a=$('pad').getBoundingClientRect(),x=(e.clientX-a.left-54)/41,z=(54-e.clientY+a.top)/41,m=max(1,hypot(x,z))
 stick={x:x/m,z:z/m};$('nub').style.transform='translate('+stick.x*29+'px,'+(-stick.z*29)+'px)'
}
$('pad').onpointermove=e=>{if($('pad').hasPointerCapture(e.pointerId))movePad(e)}
$('pad').onlostpointercapture=()=>{stick=null;$('nub').style.transform=''}
$('quiet').onclick=()=>{quiet=!quiet;txt('quiet',quiet?'Quiet ✓':'Quiet')}
for(let [id,k] of Object.entries({hit:'KeyJ',block:'KeyK',echo:'KeyF',roll:'Space',drink:'KeyH'})){
 $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);pressKey(k)}
 $(id).onlostpointercapture=()=>keys[k]=false
}
function input(){
 if(!game.g.foe&&(held('KeyG')||tap('KeyG'))){
  const p=game.g.s.p,[x,z]=guide(p,game.target())
  const delta=atan2(x-p.x,z-p.z)-game.g.yaw
  rx+=max(-.13,min(.13,atan2(sin(delta),cos(delta))))
 }
 const i={x:stick?.x||+held('KeyD')-held('KeyA'),z:stick?.z||+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),
 turn:rx+.048*(held('KeyQ','ArrowLeft')-held('KeyR','ArrowRight')),pitch:ry,
 slow:quiet||held('ShiftLeft','ShiftRight'),use:tap('KeyE','KeyJ'),attack:tap('KeyJ'),dodge:tap('Space'),guard:held('KeyK'),parry:tap('KeyK'),echo:tap('KeyF'),heal:tap('KeyH')}
 rx=ry=0;press={};return i
}
// Walking directions are solved on the village's own collision field.
const grid=new Map(),stride=184,pack=(x,z)=>round(4*x)+70+(round(4*z)+180)*stride
const point=id=>[(id%stride-70)/4,(Math.floor(id/stride)-180)/4]
function guide(p,dest){
 let id=pack(...dest),key=id+(game.g.flags.span?50000:0)
 if(!grid.has(key)){
  let queue=[id],prev=new Int32Array(stride*250);prev[id]=id
  for(let k=0;k<queue.length;k++)for(let n of [1,-1,stride,-stride]){
   let j=queue[k]+n
   if(prev[j])continue
   let [x,z]=point(j)
   if(!game.g.flags.span&&x>5.12&&x<8.26&&abs(z+13.5)<1.35||view.world.blocked(x,z)||z< -17.55&&x< -4||x< -11.3&&x> -12.24&&z< -1.3&&z> -7.3)continue
   queue.push(j);prev[j]=queue[k]
  }
  grid.set(key,prev)
 }
 let at=pack(p.x,p.z),prev=grid.get(key)
 if(!prev[at])for(let offset of [1,-1,stride,-stride,2,-2])if(prev[at+offset]){at+=offset;break}
 let aim=dest
 for(let k=0;k<18&&prev[at];k++){
  at=prev[at];let a=point(at)
  if(Array.from({length:11},(_,n)=>(n+1)/11).some(t=>view.world.blocked(p.x+(a[0]-p.x)*t,p.z+(a[1]-p.z)*t)))break
  aim=a
 }
 return aim
}
function map(){
 const c=$('map').getContext('2d'),g=game.g,p=g.s.p,f=g.flags
 c.fillStyle='#0a111c';c.fillRect(0,0,362,570)
 let pos=(x,z)=>[146+x*9,406+z*10]
 c.fillStyle='#263a45'
 for(let x=-15;x<21;x+=.25)for(let z=-44;z<15;z+=.25)if(!view.world.blocked(x,z))c.fillRect(...pos(x,z),3,3)
 c.fillStyle='#245978';c.fillRect(191,226,30,277)
 c.fillStyle='#e2b671';c.fillRect(187,338,38,7);if(f.span)c.fillRect(188,268,37,7)
 c.fillStyle='#bc482b';c.fillRect(146,226,36,5)
 c.font='19px Georgia';c.textAlign='left'
 for(let [id,l,dx,dz] of [['inn','Inn',10,6],['tide','River',-19,-11],['winch','Winch',10,8],['kiln','Forge',-30,25],['coil','Rope',-26,27],['reed','Garden',-19,-14],['gate','Gate',15,-12],['bell','Shrine',-87,-12],['gift',f.letter||f.gift?'Pouch':'?',11,6]]){
  let [x,y]=pos(...spots[id]);c.fillStyle=(f[id]||id==='winch'&&f.span||id==='kiln'&&f.forged)?'#7bc9bf':'#f7cc84';c.fillRect(x-4,y-4,9,9);c.fillText(l,x+dx,y+dz)
 }
 c.save();c.translate(...pos(p.x,p.z));c.rotate(PI-g.yaw);c.beginPath();c.moveTo(0,-12);c.lineTo(8,9);c.lineTo(0,6);c.lineTo(-8,9);c.closePath();c.fillStyle='#fff';c.fill();c.restore()
}
function panel(){
 const g=game.g,f=g.flags,m=g.mode,key=m+g.streak.length+g.wrong
 if(key===lastPanel)return
 lastPanel=key
 show('wait',false);show('cast',m==='cast');show('intro',m==='title');show('panel',!['cast','title','play'].includes(m));show('hud',m==='play')
 if(m==='play'||m==='title'||m==='cast')return
 clear()
 $('panel').dataset.view=m
 let label='Kurotani   /   Lantern Ward',title='',line='',action='Continue'
 let book=['help','pause'].includes(m)
 show('choices',m==='puzzle');show('journal',book);show('handoff',m==='pause');show('audio',book)
 if(book){
  title=m==='pause'?game.objective():'The Last Bell';action=m==='pause'?'Resume':'Back'
  map()
  $('help').innerHTML='<small>On the road</small><p>WASD to travel. Drag or use ← → to turn. E to interact. Hold G to face the route. Shift to move quietly. M for the map. Follow the gold arrow around corners.</p><small>In a duel</small><p>Tap K as the blade comes down. Hold to guard cuts. Step sideways with Space against a thrust. When the enemy opens, press J to cut. H drinks tea.</p><small>'+(f.inn?'Echo   /   F':'Touch controls')+'</small><p>'+(f.inn?'Echo raises the lower bridge and breaks a guard. East of the river, carry Mika’s rope to the winch or forge. '+(f.letter?'Prayer · River, garden, mountain.':''):'Drag to look. Tap Guard for a parry. Cut becomes Use between duels.')+'</p>'
 }else if(m==='talk'){title=g.dialog.name;line=g.dialog.line;action=g.dialog.action}
 else if(m==='puzzle'){
  label=g.wrong?'Listen again   /   The voices fell silent':'The three voices   /   '+g.streak.length+' of 3'
  title='Answer the bell'
  line='The reeds bend after the water stirs. Only when both are still does the mountain speak.';action='Step away'
 }else if(m==='dead'){
  label=names[g.foe];title='The rain keeps falling'
  line=g.foe===3?'Step sideways when the point flashes. Close in and cut twice while his arm is extended.':'Tap guard just before impact. The instant steel rings, cut. After a thrust you have time for a second blow.';action='Return to checkpoint'
 }else if(m==='done'){
  label='Chapter I   /   Complete';title='The ferry comes home'
  line=(f.span?'Three porters made it across the north bridge. ':f.forged?'Sumi’s crest shines on your armour. ':'')+(f.spared?'The garden sentry sleeps on. ':'')+(f.gift?'The ferryman has his medicine. ':'')+'Beyond the crossing, one light still burns on the island.<br>'+g.parries+' parries &nbsp; · &nbsp; '+g.deaths+' returns &nbsp; · &nbsp; '+(f.spared?3:4)+' duels';action='Play again'
 }
 txt('chapter',label);txt('heading',title);$('story').innerHTML=line;show('story',!!line);txt('ok',action)
}
function hints(){
 const g=game.g,{s,flags:f}=g,{p,e}=s,duel=!!g.foe
 show('rival',duel);show('mission',!duel);show('guide',!duel)
 txt('life',p.hp);$('hp').style.width=p.hp+'%';txt('tea','TEA  '+('◆ '.repeat(g.flask))+('◇ '.repeat(g.max-g.flask))+(f.inn?'   /   '+(g.cool?Math.ceil(g.cool/60)+'s':'ECHO'):''))
 $('damage').style.opacity=g.flash;show('pin',false);show('touch',touch)
 if(touch){txt('hit',duel?'Cut':'Use');show('quiet',!duel);show('echo',f.inn);show('block',duel)}
 let tip=g.timer?g.tip:'',cue='',controls=''
 if(duel){
  txt('foe',names[g.foe]+(p.ward?'  ·  Ward':'')+(g.foe===4&&e.hp<=51?'  ·  Fury':''));$('enemy').style.width=e.hp/e.maxHp*100+'%'
  const left=e.strike-e.age
  if(s.end)cue=s.end==='win'?'The way is clear':'Fallen'
  else if(e.shots&&e.until>s.t)cue=e.shots===2?'Open  ·  Cut twice':'Open  ·  Cut now'
  else if(e.strike&&!e.spent&&left>=-1)cue=left<=16?'Parry now':e.act==='thrust'?'Thrust  ·  Sidestep':e.act==='return'?'Return cut':'High cut'
  else if(p.act==='recoil'&&!e.shots)cue='Deflected'
  if(!tip&&s.t<176)tip=['','Hold guard, then cut when he opens.','Two cuts. Watch for the second.','Step to the side when the point flashes.','Turn his blows against him.'][g.foe]
  controls='<b>J</b> Cut <b>K</b> Parry / hold guard <b>Space</b> Step <b>H</b> Tea'+(f.inn?'<b>F</b> Echo':'')
 }else{
  const dest=game.target(),[x,z]=guide(p,dest),it=game.interact()
  txt('task',game.objective());txt('place',p.z< -33.8?'Temple court':p.z< -19?'Fifty steps':p.x< -11?'Gardener’s path':p.x< -5&&abs(p.z+4)<3?'The Lantern Inn':p.x>8.3?'Lantern Ward':p.x>4?'River crossing':p.z>4?'South road':p.z< -12?'Shrine gate':'Kurotani')
  let a=g.yaw-atan2(x-p.x,z-p.z);$('arrow').style.transform='rotate('+a+'rad)';txt('metres',Math.ceil(dist(p,dest))+' m')
  const v=new T.Vector3(dest[0],view.world.floor(...dest)+2.04,dest[1]).project(view.cam)
  if(!it&&abs(v.x)<.91&&abs(v.y)<.63&&v.z<1&&v.z>0&&dist(p,dest)>2){
   show('pin',true);$('pin').style.left=(v.x+1)*50+'%';$('pin').style.top=(1-v.y)*50+'%'
  }
  if(f.inn&&!f.tide&&dist(p,[4.9,-6.5])<3&&!g.bridge)tip=(touch?'Echo':'F  ·  Echo')+' to raise the bridge'
  if(g.bridge)cue='Crossing   /   '+Math.ceil(g.bridge/60)+' s'
  if(f.inn&&!f.reed&&p.x< -10.7&&p.z> -10&&p.z<2&&!f[2])tip=(touch?'Tap Quiet':'Hold Shift')+' to slip past the sentry'
  if(g.hush)cue='Suspicion   /   '+Math.ceil(g.hush*100/72)+'%'
  if(p.x>5.01&&p.x<=8.3&&f.tide&&!f.coil&&!f.span&&!f.forged)tip='East to Lantern Ward   /   West to the inn'
  if(p.x>8.3&&!f.span&&!f.forged&&f.tide)tip=f.coil?'Northwest winch  ·  East forge  ·  M for map':'Optional  ·  Visit Mika at the south end'
  if(p.x>8.3&&(f.span||f.forged))tip=f.span?'Take either crossing home':'Return over the lower bridge'
  if(it)tip=(touch?'Use':'E')+'   ·   '+it[1]
  if(!tip&&!f[1])tip=touch?'Drag to look. Walk towards the gate.':'Walk towards the gate  ·  Drag to look'
  if(!tip&&f.inn&&!f.reed&&!f.tide&&p.x> -6&&p.x<3&&p.z<1)tip='West through the alley   /   East across the bridge'
  controls='<b>W A S D</b> Move <b>← →</b> Turn <b>G</b> Face route <b>E</b> Interact '+(f.inn?'<b>F</b> Echo ':'')+'<b>M</b> Map'
 }
 txt('tip',tip);txt('cue',cue);if($('controls').innerHTML!==controls)$('controls').innerHTML=controls
}
function draw(dt=0){
 const g=game.g
 decor(g,time);populate(g)
 if(g.mode==='cast'){
  orbit+=drag?0:dt*.28
  view.draw(mannequin,time,dt,{cast,orbit,yaw:PI,pitch:0,shake:0,fade:0});panel();return
 }
 view.draw(g.s,time,dt,{home:g.mode==='done',nao:g.mode==='talk'&&g.dialog.name.startsWith('Nao'),title:['title','help'].includes(g.mode),yaw:g.yaw,pitch:g.pitch,shake:g.shake,fade:g.s.end?(g.s.end==='win'?g.s.e:g.s.p).age/60:0,locked:g.foe},game.take)
 panel();if(g.mode==='play')hints()
}
function frame(now){
 const dt=min(.1,(now-last)/1000);last=now
 const active=['title','play','cast','done'].includes(game.g.mode)
 if(active){
  time+=dt;debt+=dt
  while(debt>=1/60){debt-=1/60;if(game.g.mode==='play')game.tick(input())}
  if(frames++>5){avg+=dt;since++}
  if(since===35){
   let next=avg/since>.032?max(.5,q-.16):avg/since<.019?min(1,q+.08):q
   if(next!==q){q=next;view.resize(q)}
   avg=since=0
  }
 }
 if(active||!lastPanel||!lastPanel.startsWith(game.g.mode))draw(dt)
 else panel()
 requestAnimationFrame(frame)
}
addEventListener('resize',()=>{view.resize(q);draw()})
MojuloVisit.register({id:'kurotani-village',version:1,pause,capture:()=>({clock:game.g.clock,rules:{hz:60},state:{game:game.g,time}}),restore:v=>{game.restore(v.state.game);time=v.state.time}})
if(location.search==='?test'){Object.assign(window,{game,view,select,draw,accept,menu,input,frame,shot(){draw(.016);return $('view').toDataURL('image/jpeg',.958).split(',')[1]}})}
else requestAnimationFrame(frame)
