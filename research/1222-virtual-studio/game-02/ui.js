const $=id=>document.getElementById(id),names=['Steel Serpents','Fable of Artesia','Ebon Spirits','Fallen Angel','Pole Vault'],short=['Steel','Artesia','Ebon','Angel','Vault'],titles=['Split Weighbridge','Broken Weighbridge','Chain Toll','Last Hoist','Broken Weighbridge'],modes=['Run','Jump','Jump +19','Roll','Jump +61','Jump +19 +65'],cards=[...L.cards,C.mergeDeep(L.cards[1],fifth.patch)]
const findings=['Four launch frames cleared the cut (92–95). The arcade admitted 22 (76–97). The same low hop feels very different on either side of the rail. The shortcut label promises a time saving that the straight course does not guarantee.','At frame 60 both routes worked. At frame 76 the cut had already drowned the courier at frame 68. On the scales, the wall arrested the approach and left room to jump. The courier arrived at frame 190.','Neither predicted roll worked. The covered walk cleared on a plain run. On the slip, waiting 50 frames and rolling at 220 cleared the second beam and reached the ferry at 285. Waiting alone failed at 221.','One held jump never cleared the cargo. Presses at 19, 38 and 74 used an air jump, landed on the crate, then jumped from its roof. On the floats, presses at 32 and 73 both began on solid ground.','The pit admitted exactly eight consecutive frames, 58–65. From a first press at 19, the stores admitted 22 second presses, 78–99. Other rails could cross the pit too.']
const cases=[[[0,1,92,'Cut 92'],[0,1,96,'Cut 96'],[1,1,96,'Arcade 96']],[[0,1,60,'Cut 60'],[0,1,76,'Cut 76'],[1,1,76,'Scales 76']],[[0,3,106,'Roll 106'],[0,0,0,'Wait only',50],[0,3,170,'Wait + roll',50],[1,0,0,'Walk']],[[0,1,19,'One jump'],[0,1,19,'Cargo',[19,38,74]],[1,1,32,'Floats',[32,73]]],[[0,1,58,'Pit 58'],[0,1,66,'Pit 66'],[1,1,19,'Stores',[19,99]]]]
let i=2,j=2,l=0,m=3,t=106,wait=0,seq=null,s,frames=[],f=0,live=false,run=false,clock=0,last=0,keys=new Set(),base=''
const button=(label,call,on=false,extra='')=>'<button class="'+extra+(on?' on':'')+'" onclick="'+call+'">'+label+'</button>'
const opts=a=>a.map((v,n)=>'<option value="'+n+'">'+v+'</option>').join('')
const X=y=>380+38*y,Y=x=>200+18*x,Z=z=>484-34*z
const rect=(x,y,w,h,c,b='none',other='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="'+b+'" '+other+'/>'
const txt=(x,y,v,c='#a8c3c8',size=12)=>'<text x="'+x+'" y="'+y+'" font-family="monospace" font-size="'+size+'" fill="'+c+'">'+v+'</text>'
const line=(x,y,u,v,c,extra='')=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="'+c+'" '+extra+'/>'
const box=(k,c,b)=>rect(X(k.y[0]),Y(k.x[0]),38*(k.y[1]-k.y[0]),18*(k.x[1]-k.x[0]),c,b)
function map(){
 const w=worlds[i]
 let a='<defs><pattern id="water" width="23" height="9" patternUnits="userSpaceOnUse">'+rect(0,0,23,9,'#16415b')+'<path d="M0 4Q6 0 11 4T23 4" fill="none" stroke="#397697"/></pattern><pattern id="roof" width="7" height="7" patternUnits="userSpaceOnUse">'+rect(0,0,7,7,'#20554e')+line(2,0,2,7,'#428872')+'</pattern></defs>'
 a+=txt(38,24,'SOUTH QUAY   /   01')+txt(567,24,'NORTH FERRY  →', '#ffd080',14)+rect(38,38,684,324,'#253f47','#54747c')
 for(let n=-8;n<=8;n++)a+=line(X(n),38,X(n),362,'#2d4a50')+line(38,Y(n),722,Y(n),'#2d4a50')
 a+=rect(X(7),38,76,324,'#315852')+line(X(7),38,X(7),362,'#97dbb8','stroke-width="2" stroke-dasharray="6 4"')
 for(let k of w.gaps)a+=box(k,'url(#water)','#5898b1')
 for(let k of w.blocks)a+=box(k,'#706c60','#ccb995')+txt(X((k.y[0]+k.y[1])/2)-13,Y((k.x[0]+k.x[1])/2)+5,k.h,'#ffedd1')
 for(let k of w.shelters)a+=box(k,'url(#roof)','#82d8a8')
 w.routes.forEach((r,n)=>{let y=Y(r.x),c=n===l?'#ffce75':'#a3bcbe';a+=line(X(-7.5),y,X(7),y,c,'stroke-dasharray="5 5"')+txt(45,y+5,'0'+(n+1),c,14)+txt(45,y-16,r.name.toUpperCase(),c,12)})
 return a+txt(38,388,'SIDE VIEW   /   HEIGHT IN METRES')+line(38,484,722,484,'#748c8c')+txt(38,510,'−9')+txt(374,510,'0')+txt(696,510,'+9')
}
function draw(){
 const [x,y,z,cover,inv,out,act]=frames[f],w=worlds[i],px=X(y),py=Y(x),col=out==='Water'||out==='Beam'?'#ff896e':inv?'#fff':'#ffcd71'
 let a=base
 for(let [list,c] of [[w.gaps,'url(#water)'],[w.blocks,'#b3a98e'],[w.shelters,'#6fcca6'],[w.sentries,'#fa866d']])for(let k of list){
 let fire=k.period&&R.active(k,f)
 if(k.period)a+=box(k,fire?'#fa75584d':'none',fire?'#fa816a':'#967168')
 if(x<k.x[0]||x>k.x[1])continue
 if(k.period&&!fire)continue
 let h=k.h||k.height||.14
 a+=rect(X(k.y[0]),k.h||k.period?Z(h):484,38*(k.y[1]-k.y[0]),c[0]==='u'?12:34*h,c,'none',k.period?'opacity=".78"':'')
 }
 let trace=frames.slice(0,f+1)
 for(let side of [false,true])a+='<polyline fill="none" stroke="#ffcf7d" stroke-width="2.5" points="'+trace.map(([x,y,z])=>X(y).toFixed(1)+','+(side?Z(z):Y(x)).toFixed(1)).join(' ')+'"/>'
 for(let h of [py,Z(z)])a+='<circle cx="'+px+'" cy="'+h+'" r="12" fill="#0e2029" stroke="'+col+'" stroke-width="2"/><circle cx="'+px+'" cy="'+h+'" r="5.5" fill="'+col+'"/>'
 a+=txt(494,388,'Z '+z.toFixed(2)+' m   '+(inv?'PROTECTED':cover?'SHELTER':act||'RUN').toUpperCase(),col,14)
 $('plan').innerHTML=a;$('frame').textContent='f '+f+' / 299';$('scrub').value=f;$('play').textContent=run?'Pause':live?'Start':f===frames.length-1?'Replay':'Play'
 let desc=live?'Free play':seq?'Jump at '+seq.join(', '):(wait?'Wait '+wait+' · ':'')+modes[m]+(m?' at '+(t+wait):'')
 $('result').textContent=desc+'  /  '+(out||(!live?'Ends at '+(frames.length-1)+' · '+frames.at(-1)[5]:'Clock '+(run?'running':'ready')))
}
function available(a,b,q){let v=matrix[a][b][q];return wait?later[wait].found[a][b][q]:v.pick==null?null:{m:v.pick,t:v.mid}}
function panels(){
 let w=worlds[i],r=w.routes[l]
 $('tabs').innerHTML=short.map((v,n)=>button('0'+(n+1)+' · '+v,'home('+n+')',n===i)).join('')
 $('rail').value=j;$('lane').innerHTML=opts(w.routes.map(v=>v.name));$('lane').value=l
 $('tag').textContent='DESIGNED FOR '+names[i].toUpperCase();$('name').textContent=w.name;$('principle').textContent=w.principle;$('route').textContent=r.name;$('intent').textContent=r.intent
 $('note').innerHTML='<p><b>'+names[j]+'</b> · '+(available(i,j,l)?'Crossing found':'No crossing in grid')+' with '+(wait?wait+' frames of waiting.':'immediate departure.')+'</p><small>REPLAY THE STUDY</small>'
 $('cases').innerHTML=cases[i].map((a,n)=>button(a[3],'example('+i+','+n+')')).join('')
 if(i===2)$('cases').innerHTML+=button('Fallen Angel · jump 98','fly()')
 $('delays').innerHTML=[0,10,20,30,40,50,60].map(d=>button(d?d+' f':'Leave now','setDelay('+d+')',wait===d)).join('')
 let g=worlds.map((_,a)=>names.map((_,b)=>[0,1].filter(q=>available(a,b,q)).length))
 $('grid').innerHTML='<table><tr><th>Yard ↓ / Rail →</th>'+names.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+g.map((row,a)=>'<tr><th>0'+(a+1)+' '+titles[a]+'</th>'+row.map((v,b)=>'<td class="'+(a===b?'inherit':'')+'">'+button(v+' / 2','swap('+a+','+b+')',i===a&&j===b,'n'+v)+'</td>').join('')+'</tr>').join('')+'</table>'
 let scores=orders.map(p=>p.reduce((v,b,a)=>v+g[a][b],0)),homeScore=scores[0],best=Math.max(...scores)
 $('summary').textContent='Original assignments cleared '+homeScore+'/10 routes. Swaps cleared '+(g.flat().reduce((a,b)=>a+b)-homeScore)+'/40. Of 120 one-to-one assignments, '+scores.filter(v=>v>homeScore).length+' scored higher and '+(scores.filter(v=>v===homeScore).length-1)+' tied with them. Best score '+best+'/10.'
 $('pair').innerHTML=w.routes.map((v,q)=>button(v.name+' · '+(available(i,j,q)?'clear':'miss'),'swap('+i+','+j+','+q+')',l===q)).join('')
 $('mode').value=m
 let a=matrix[i][j][l].modes[m]
 $('wins').textContent=a.filter(v=>v[0]==='F').length+' / '+a.length+' scripts reached the ferry'
 $('timing').textContent=names[j]+' · '+r.name+' · '+modes[m]+'. Additional numbers are offsets from the initial press in frames. The kernel decides whether a press takes effect.'
 $('samples').innerHTML=a.map((v,k)=>'<button aria-label="Frame '+k*2+' '+v+'" title="Start '+k*2+' · '+v+'" class="'+v[0]+(!wait&&!seq&&t===k*2?' on':'')+'" onclick="sample('+2*k+')"></button>').join('')
}
function perm(a){return a.length?a.flatMap(v=>perm(a.filter(k=>k!==v)).map(p=>[v,...p])):[[]]}
const orders=perm([0,1,2,3,4])
function start(free=false,go=false){
 run=false;live=free;keys.clear();clock=0;frames=[];f=0;panels();base=map();s=R.begin(cards[j],worlds[i],l)
 if(live)frames=[[...s.hero.p,false,false,'','']]
 else if(seq)frames=R.custom(cards[j],worlds[i],l,seq)
 else for(let n=0;n<300;n++){s=K.step(s,n<wait?[0,0,0]:R.pad(n-wait,m,t));frames.push(R.state(s,worlds[i]));if(frames.at(-1)[5])break}
 $('scrub').max=frames.length-1;$('scrub').disabled=live;$('manual').textContent=live?'Exit free play':'Free play';$('manual').className=live?'on':''
 if(!live&&!go)f=Math.floor((frames.length-1)*.47)
 run=go;draw()
}
function swap(a,b,q){i=a;j=b;l=q??(available(a,b,0)?0:available(a,b,1)?1:0);seq=null;let v=available(a,b,l);m=v?.m??(i===2?3:1);t=v?.t??(i===2?106:32);start();$('plan').scrollIntoView({block:'nearest'})}
function home(a){wait=0;swap(a,a)}
function example(a,n){i=j=a;let v=cases[a][n];l=v[0];m=v[1];t=v[2];seq=Array.isArray(v[4])?v[4]:null;wait=seq?0:v[4]||0;start(false,true);$('plan').scrollIntoView({block:'nearest'})}
function fly(){i=2;j=3;l=0;wait=0;t=98;m=1;seq=null;start(false,true);$('plan').scrollIntoView({block:'nearest'})}
function sample(k){wait=0;seq=null;t=k;start(false,true);$('plan').scrollIntoView({block:'nearest'})}
function setDelay(n){wait=n;swap(i,j,l)}
$('rail').innerHTML=opts(names);$('mode').innerHTML=opts(modes)
$('rail').onchange=e=>swap(i,+e.target.value,l);$('lane').onchange=e=>swap(i,j,+e.target.value)
$('mode').onchange=e=>{m=+e.target.value;let k=matrix[i][j][l].modes[m].findIndex(v=>v[0]==='F');sample(Math.max(0,k)*2)}
$('play').onclick=()=>{if(live&&frames.at(-1)[5])start(true);if(!live&&f===frames.length-1)f=0;run=!run;draw()}
$('reset').onclick=()=>{start(live);f=0;draw()};$('manual').onclick=()=>start(!live)
$('scrub').oninput=e=>{run=false;f=+e.target.value;draw()}
$('findings').innerHTML=worlds.map((w,a)=>'<details><summary>0'+(a+1)+' · '+names[a]+' / '+w.name+'</summary><p>'+w.prediction+'</p><p><b>Observed</b> · '+findings[a]+'</p>'+button('View test','example('+a+',0)')+'</details>').join('')
const controls={ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→',Space:'Jump',KeyK:'Roll',ShiftLeft:'Sprint'}
function press(c){if(!live)start(true);if(frames.at(-1)[5])return;keys.add(c);run=true}
window.onkeydown=e=>{if(!live||!(e.code in controls||['Enter','KeyR','ShiftRight'].includes(e.code)))return;e.preventDefault();if(e.code==='KeyR')start(true);else press(e.code)}
window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>{keys.clear();run=false;draw()}
for(let [c,label] of Object.entries(controls)){let b=document.createElement('button');b.textContent=label;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(c)};b.onlostpointercapture=()=>keys.delete(c);$('touch').append(b)}
function tick(now){
 let dt=Math.min(100,now-last);last=now
 if(run){
 clock+=dt*.06*+$('rate').value
 if(clock>=1){while(clock>=1&&run){clock--
 if(live){let k=c=>+keys.has(c)
 s=K.step(s,[127*(k('ArrowDown')-k('ArrowUp')),127*(k('ArrowRight')-k('ArrowLeft')),k('Space')+4*k('KeyK')+8*(k('ShiftLeft')||k('ShiftRight'))])
 if(!s.f||s.f===1)frames=[]
 frames.push(R.state(s,worlds[i]));f=frames.length-1;if(frames[f][5])run=false
 }else if(f<frames.length-1)f++;else run=false
 }draw()}}
 requestAnimationFrame(tick)
}
start();f=106;draw();requestAnimationFrame(tick)
