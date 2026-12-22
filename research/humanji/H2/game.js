let s=init(),pending='',drag=null,down=null,move=0,pace=0,turn=false,played=false,audio,sound=true,mode=0,frame=0,running=false,prev=0,catchTime=0,pose=0
const $=i=>document.getElementById(i),canvas=$('game'),gc=canvas.getContext('2d')
let c=gc
gc.scale(1.5,1.5)
function unlock(){try{if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}}
function tone(h,v,d,delay=0){
 if(!audio||!sound)return
 let a=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=h;g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.0001,a+d)
 o.connect(g);g.connect(audio.destination);o.start(a);o.stop(a+d)}
function jingle(){[1570,2741,3273,2104].forEach((x,i)=>tone(x,.019,.21,.026*i))}
function tap(){tone(260,.045,.09);tone(730,.012,.05,.01)}
function release(){if(s.hold&&s.keys)jingle();s.hold=false;catchTime=0}
function equip(){s.keys=!s.keys;s.hold=false;s.m=1;jingle();pose=2}
function changeView(v){s.view=v;pending='';s.dest=s.x;s.walk=0;drag=null;tap();if(v==='oven')pose=1.8}
function spot(x,y){if(y>455)return '';return x<200?'bag':x>=744?'fridge':x>530&&y>204?'oven':x>222&&x<530&&y>191?'box':''}
function go(x,y){
 if(s.keys&&Math.hypot(x-s.x-14*s.dir,y-403)<31){s.hold?release():(s.hold=true);tap();return}
 pending=spot(x,y);let home={bag:199,box:265,fridge:710,oven:542}
 s.dest=home[pending]||bound(x,60,945);s.dir=s.dest<s.x?-1:1;move=0
}
function post(){s.post=!s.post;tap();if(s.post){for(let a of s.sw){if(a.x>100&&a.x<660&&a.y>132&&a.y<207){if(Math.abs(a.x-540)<38){a.x=762;a.y=205}else a.y=195}}s.m=-.88;s.hold=s.keys;catchTime=1.55}else{s.m=.35;release()}}
function point(e){let a=canvas.getBoundingClientRect();return [(e.clientX-a.left)*1000/a.width,(e.clientY-a.top)*600/a.height]}
function press(x,y){
 down={x,y}
 if(!s.view){go(x,y);return}
 if(x>905&&y<93){changeView('');return}
 if(s.view==='box'){if(x>728&&y>94&&y<469){equip();return}
 if(!s.post&&y>461&&x>107&&x<727){changeView('fridge');return}
 if(x>48&&x<730&&y>62&&y<452){s.m=1;tap();changeView('oven');return}}
 if(s.view==='fridge'){
 let a=s.sw.slice().sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)).find(a=>Math.hypot(x-a.x,y-a.y)<37)
 if(a){drag=a;tap();return}
 if(x>90&&x<680&&((!s.post&&y>447&&y<585)||(s.post&&y>135&&y<187))){post();return}
 if(x>48&&x<940&&y>45&&y<576)return
 }
 if(s.view==='oven'&&x>157&&x<843&&y>70&&y<550){if(s.hold)release();else if(s.keys&&y>365){s.hold=true;tap()}else{pose=2;jingleIf()};return}
 changeView('')
}
function jingleIf(){if(s.keys&&!s.hold)jingle()}
function slide(x,y){
 if(!drag)return
 drag.x=bound(x,68,916);drag.y=bound(y,32,570)
 if(drag.x===916&&drag.d===1||drag.x===68&&drag.d===-1){drag.d*=-1;turn=true;s.m=.42;release();tap()}
}
function lift(){
 if(drag){
 let a=drag
 if(down&&Math.hypot(a.x-down.x,a.y-down.y)<6&&!turn)a.d*=-1
 if(a.x>=100&&a.x<660&&a.y>=141&&a.y<401){
 let col=Math.floor((a.x-100)/80),row=Math.floor((a.y-141)/65)
 a.x=140+col*80;a.y=179+65*row
 if(s.post&&!row){if(col===5){a.x=762;a.y=205}else a.y=195}
 }
 if(s.sw.some(b=>a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<44)){
 a.x=782;a.y=82;while(s.sw.some(b=>a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<44))a.y+=60}
 tap()
 }
 turn=false;down=drag=null
}
function update(dt,t){
 if(s.view==='oven'){
 if(pose>0){pose-=dt;s.walk=.65;s.phase+=dt*6}else s.walk=0
 }else if(!s.view){
 let diff=s.dest-s.x
 if(move){pending='';s.dest=move===1?945:60;diff=s.dest-s.x}
 if(Math.abs(diff)>1){
 s.dir=Math.sign(diff);let step=Math.min(Math.abs(diff),dt*161);s.x+=s.dir*step;s.phase+=step/28;s.walk=1;pace+=step
 if(pace>85){pace-=85;tone(112,.048,.11);jingleIf()}
 if(catchTime>0){catchTime-=dt;if(catchTime<=0)release()}
 }else{s.walk=0;if(pending){s.dir=pending==='bag'?-1:1;changeView(pending)}}
 if(!s.hold&&s.m<.08)s.m+=dt*.22
 }
}
canvas.onpointerdown=e=>{unlock();canvas.setPointerCapture(e.pointerId);press(...point(e))}
canvas.onpointermove=e=>{let [x,y]=point(e);if(drag)slide(x,y)
 canvas.style.cursor=drag?'grabbing':s.view==='fridge'&&s.sw.some(a=>Math.hypot(a.x-x,a.y-y)<37)?'grab':s.view||spot(x,y)?'pointer':'default'}
canvas.onpointerup=canvas.onpointercancel=lift
window.addEventListener('keydown',e=>{
 if(mode!==0||e.target.tagName==='INPUT')return
 unlock()
 if(e.key==='Escape'){changeView('');return}
 if(s.view)return
 if(['ArrowLeft','ArrowRight','a','d'].includes(e.key)){e.preventDefault();move=e.key==='ArrowLeft'||e.key==='a'?-1:1}
 if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();changeView(spot(s.x,302))}
})
window.addEventListener('keyup',()=>{if(move){move=0;s.dest=s.x}})
function drawFilm(){
 let f=Math.floor(frame),i=cuts.findLastIndex(a=>a[0]<=f)
 c=$('film').getContext('2d');shot(f===1801?f:f-f%2)
 $('frame').value=f;$('read').textContent=String(f+1).padStart(4,'0')+' / 1968   ·   '+cuts[i][1]
 $('note').textContent=cuts[i][2];$('cut').value=i
}
function play(v){running=v;$('play').textContent=v?'Pause':'Play'}
function seek(f){play(false);frame=+f;drawFilm()}
function loop(ms){
 let dt=Math.min(.09,(ms-prev)/1000);prev=ms
 if(mode===0){c=gc;update(dt,ms/1000);if(!s.view)room(s,ms/1000);else detail(s,ms/1000)}
 if(mode===2&&running){
 let old=frame;frame=Math.min(1967,frame+dt*24)
 for(let f of [340,467,517,574,636,1172,1810])if(old<f&&frame>=f)jingle()
 if(old<962&&frame>=962)tap()
 if(Math.floor(old)!==Math.floor(frame))drawFilm()
 if(frame>=1967)play(false)}
 requestAnimationFrame(loop)}
function tab(i){mode=i;move=0;play(false)
 document.querySelectorAll('section').forEach((a,k)=>a.hidden=i!==k)
 document.querySelectorAll('nav button').forEach((a,k)=>a.setAttribute('aria-pressed',i===k))
 if(i===1){c=$('page').getContext('2d');c.save();c.scale(1.5,1.5);manga();c.restore()}
 if(i===2)drawFilm()
}
$('cut').innerHTML=cuts.map(([f,n],i)=>'<option value="'+i+'">'+(i+1)+' · '+n+'</option>').join('')
$('cut').onchange=e=>seek(cuts[e.target.value][0])
$('frame').oninput=e=>seek(e.target.value)
$('play').onclick=()=>{unlock();if(frame>=1967)frame=0;play(!running)}
$('reset').onclick=()=>{s=init();move=0;pending='';drag=null;catchTime=pose=pace=0}
$('sound').onclick=()=>{unlock();sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off'}
tab(0);requestAnimationFrame(loop)
$('list').innerHTML=cuts.map(([f,n,d],i)=>'<p><b>'+String(f+1).padStart(4,'0')+'–'+String(cuts[i+1]?.[0]||1968).padStart(4,'0')+' · '+n+'</b><br>'+d+'</p>').join('')
