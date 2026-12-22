const $=id=>document.getElementById(id),names=['Steel Serpents','Fable of Artesia','Ebon Spirits','Fallen Angel','Pole Vault'],cards=[...L.cards,C.mergeDeep(L.cards[1],fifth.patch)]
const labels=['Reed','Briar','Larch'],versions=['Original','Changed','First repair','Second audit','Short beam'],jobs=['Landing board over water','Shelter begins at y','Second beam displacement','Cargo height','Pit ends at y']
const tests=[['Cut · jump','Arcade · jump'],['Cut · jump','Scales · jump'],['Slip · roll at fixed departure','Slip · plain departure','Walk · run'],['Cargo · air jump','Cargo · no air press','Floats · ground jumps'],['Pit · launch','Stores · second press','Stores · single jump']]
const briefs=['Make an early, precise leap over water. Leave a far more forgiving dry route.','A well-timed leap should work either way. A late player should still have a second chance on the scales.','After a 50-frame wait, the slip should demand a precisely timed roll. Preserve a free crossing on the covered walk.','Require an air jump, a high landing and a second takeoff on cargo. Keep a ground-jump route on the floats.','Give the pit fewer than ten consecutive launches. The stores should allow at least twelve chances for the second vault.']
let n=2,i=2,j=0,d=1,q=0,t=195,l=0,f=0,clock=0,last=0,live=false,run=false,keys=new Set(),s,frames=[],base='',worlds=[],card,action
const button=(label,fn,on=false)=>'<button class="'+(on?'on':'')+'" onclick="'+fn+'">'+label+'</button>'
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
 $('result').textContent=(live?'Free play':action)+'  /  '+(out||(!live?'Ends at '+(frames.length-1)+' · '+frames.at(-1)[5]:'Clock '+(run?'running':'ready')))
}
const row=()=>records[n]
function stages(){const r=row();return [r.original,r.changed,r.directors[j].result,...(n===2?follow.news.slice(1):[])]}
function title(k){return k===2?(row().expected==='repair'?labels[j]:row().expected==='keep'?'Kept':'Escalated'):versions[k]}
function values(k){
 if(i!==2||q===2)return k<3?stages()[k].grid[q]:[0]
 let v=k===0?follow.news[0]:k===1?follow.stress.null:k===2?follow.stress[row().directors[j].value]:follow.news[k-2]
 return q===0?v.roll:v.open
}
function limits(){return i===2&&q<2?(q===0?[50,299]:[0,79]):G.ranges[i][q]}
function panel(){
 let r=row(),ans=r.directors[j],a=stages()
 $('tabs').innerHTML=records.map((b,k)=>button('<small>'+b.id+' / '+names[b.i]+'</small>'+b.name,'loadCase('+k+')',n===k)).join('')
 $('steps').innerHTML=a.map((_,k)=>button(title(k),'version('+k+')',k===d)).join('')
 $('director').value=j;$('test').innerHTML=opts(tests[i]);$('test').value=q
 $('tag').textContent=names[i]+'  /  '+r.original.w.name
 $('name').textContent=r.name;$('desc').textContent=r.desc;$('intent').textContent=briefs[i]
 $('action').textContent=d>=3?(d===3?'Fourth director · beam 1.80–4.95 m':'Sweep · beam 1.80–3.75 m'):labels[j]+' · '+(ans.value!=null?jobs[i]+' '+ans.value+' m':ans.decision.toUpperCase())
 $('reason').textContent=d===3?follow.director.reason:d===4?'Keeping the original width and moving the beam 1.75 m south also restores the count. The only roll starts at 195.':ans.reason
 $('examples').innerHTML=n===2?button('Plain at 50','preset(1,50)')+button('Roll 195','preset(0,195)')+button('Roll 220','preset(0,220)')+button('Plain at 68','preset(1,68)'):button('Original win','witness(0)')+button('Current win','witness(1)')+button('After review','witness(2)')
 $('probe').textContent=tests[i][q]
 $('explain').textContent=i===2?(q===0?'The courier waits 50 frames. The first review sampled even roll starts from 180 to 244. This wider view includes all 250 starts from 50 to 299. Some presses happen after the courier has already passed the beam.':q===1?'Wait up to 79 frames, then run without rolling. A later departure misses the ferry.':'Run immediately with no roll.'):i===3?(q===0?'Change the first jump. Re-press 19 frames later and again at 74. Success requires an airborne press and high landing.':q===1?'Change the first jump and re-press at 74. A green cell here would indicate a bypass.':'The first jump is at 32. Vary the second press. Both must come from solid ground.'):i===4&&q===1?'First launch at 19. Vary the second press.':'Hold forward and jump at the selected frame. Every integer timing in this interval is tested.'
 const [lo,hi]=limits();let len=hi-lo+1
 $('bands').innerHTML=a.map((_,k)=>{
 let v=values(k)
 return '<div class="band">'+button(title(k),'version('+k+')',d===k)+'<div class="strip">'+v.map(h=>'<span class="mark" style="left:'+100*(h-lo)/len+'%;width:'+100/len+'%"></span>').join('')+'<span class="cursor" style="left:'+100*(t-lo+.5)/len+'%"></span></div><span>'+v.length+'/'+len+'</span></div>'
 }).join('')
 $('time').min=lo;$('time').max=hi;$('time').value=t;$('low').textContent=lo;$('high').textContent=hi;$('chosen').textContent='Frame '+t
}
function start(free=false,go=false){
 run=false;live=free;keys.clear();clock=0;f=0
 let r=row();i=r.i;worlds[i]=stages()[d].w
 card=structuredClone(cards[i])
 if(d!==0&&r.id==='V')card.jump.height=3.15
 if(d!==0&&r.id==='P')card.air.jumps=0
 let cfg=G.script(i,q,t);l=cfg.l
 const p=cfg.p
 action=(p.delay?'Wait '+p.delay+' · ':'')+(p.jumps?'Jump '+p.jumps.join(', '):p.roll!=null?'Roll '+p.roll:'Run')
 panel();base=map()
 if(live){s=R.begin(card,worlds[i],l);frames=[[...s.hero.p,false,false,'','']]}
 else frames=G.play(card,worlds[i],l,p).a
 $('scrub').disabled=live;$('scrub').max=frames.length-1;$('manual').className=live?'on':'';$('manual').textContent=live?'Exit free play':'Free play'
 if(!free&&!go)f=Math.floor((frames.length-1)*.56)
 run=go;draw()
}
function loadCase(k,who=j){n=k;j=who;i=row().i;d=1;q=n===5?1:0;t=[94,60,195,19,53,76,94,19][n];start()}
function version(k){let old=f;d=k;start();f=Math.min(old,frames.length-1);draw()}
function preset(a,b){q=a;t=b;start(false,true)}
function witness(k){d=k;let v=values(k);if(v.length)t=v[v.length>>1];start(false,true)}
function review(k,who){loadCase(k,who);version(2);$('plan').scrollIntoView({block:'nearest'})}
function toll(k,a,b){loadCase(2);d=k;preset(a,b);$('plan').scrollIntoView({block:'nearest'})}
$('director').innerHTML=opts(labels);$('director').onchange=e=>{j=+e.target.value;version(2)}
$('test').onchange=e=>{q=+e.target.value;let v=values(0);t=v.length?v[v.length>>1]:limits()[0];start()}
$('time').oninput=e=>{$('chosen').textContent='Frame '+e.target.value}
$('time').onchange=e=>{t=+e.target.value;start()}
$('show').onclick=()=>{preset(q,+$('time').value);$('plan').scrollIntoView({block:'nearest'})}
$('ledger').innerHTML='<table><tr><th>Event</th>'+labels.map(a=>'<th>'+a+'</th>').join('')+'</tr>'+records.map((b,k)=>'<tr><td>'+b.name+'</td>'+b.directors.map((v,h)=>'<td>'+button(v.decision+(v.value!=null?' · '+v.value+' m':''),'review('+k+','+h+')')+'</td>').join('')+'</tr>').join('')+'</table>'
let rows=[['Original',follow.news[0]],['Shifted patrol',follow.stress.null],['Reed & Larch',follow.stress['-1']],['Briar',follow.stress['-1.1']],['Fourth director',follow.news[1]],['Same width',follow.news[2]]]
$('wide').innerHTML='<div class="scroll"><table><tr><th>Slip</th><th>Plain departures</th><th>Roll scripts</th><th>Winning roll if unique</th></tr>'+rows.map(([k,v])=>'<tr><td>'+k+'</td><td>'+v.open.length+'</td><td>'+v.roll.length+'</td><td>'+(v.roll.length===1?v.roll[0]:'—')+'</td></tr>').join('')+'</table></div>'
$('verdict').textContent='A fourth director could move both edges. The new beam restored the six original plain departures and one winning roll. A separate 5 cm sweep found one fixed-width placement that did the same. Both require frame 195, which the initial even-frame sample skipped.'
$('wbuttons').innerHTML=button('First repair · wait 68','toll(2,1,68)')+button('Second audit · wait 68','toll(3,1,68)')+button('Second audit · roll 195','toll(3,0,195)')+button('Short beam · roll 195','toll(4,0,195)')
$('play').onclick=()=>{if(live&&frames.at(-1)[5])start(true);if(!live&&f===frames.length-1)f=0;run=!run;draw()}
$('reset').onclick=()=>{start(live);f=0;draw()};$('manual').onclick=()=>start(!live)
$('scrub').oninput=e=>{run=false;f=+e.target.value;draw()}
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
start();f=195;draw();requestAnimationFrame(tick)
