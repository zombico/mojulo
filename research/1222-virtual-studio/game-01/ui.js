const $=id=>document.getElementById(id),names=['Steel Serpents','Fable of Artesia','Ebon Spirits','Fallen Angel','Pole Vault'],colors=['#abd9f3','#9de4bd','#ffac87','#dfb3fc','#ffda71']
const cards=[...L.cards,C.mergeDeep(L.cards[1],fifth.patch)],tasks=[...L.tasks,'No dodge','Reverse in air']
let r=3,t=3,lane=3,j=6,live=false,playing=false,trail=[],s,f=0,clock=0,keys=new Set(),color,base
const table=(labels,rows,active=r)=>'<table><thead><tr>'+labels.split('|').map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map((row,i)=>'<tr class="'+(i===active?'sel':'')+'">'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
function reports(){
 let d=data[r],a=d.obs,u=d.reading
 $('rails').innerHTML=names.map((n,i)=>'<button class="'+(r===i?'on':'')+'" onclick="choose('+i+')">'+(i===4?'+ ':'')+n+'</button>').join('')
 $('read').innerHTML='<small>PROFILE '+d.key+' &nbsp; / &nbsp; '+(r===4?'INVENTION':'BLIND READING')+'</small><h2>'+u.name+'</h2><p>'+u.reason+'</p><p>'+u.limit+'</p><strong>'+a.reverse+' f to reverse · '+a.apex+' m jump</strong><br><small>Forward speed at apex with reverse held<br>'+(d.velocity==null?'No takeoff':d.velocity+' m/s')+'</small>'
 $('metrics').innerHTML=table('Rail|1 s run m|Reverse f|Peak m|Retry m|Low plants|High plants|First hit f|Freeze f',data.map(({obs:a},i)=>[names[i],a.run,a.reverse,a.apex,a.retry,a.low+'/12',a.high+'/12',a.first,a.freeze]))
 const effect=x=>x.flips!=null?x.flips+' flips · '+x.rev+' f turn · '+(x.velocity??'—')+' m/s at apex':x.m!=null?x.m+' m roll':x.first+' f contact'
 $('sense').textContent=names[r]+' • Compare with '+a.reverse+' frames to reverse, '+a.roll+' m roll travel and first contact at frame '+a.first+'. Apex speed uses the in-flight reversal test.'
 $('tuning').innerHTML=table('Parameter|−20%|Outcome|+20%|Outcome',d.rows.map(({p,tests:[a,b]})=>[p.replace('moves.string.0.','light.'),a.value,effect(a),b.value,effect(b)]),-1)
 $('repairs').innerHTML=table('Rail|Roll m|Proposal m|Stick|Adjusted m|Protected frames',data.slice(0,4).map(({obs,repair,key,inv},i)=>[names[i],obs.roll,repair.raw,analog[key].stick,analog[key].m,inv+' → '+analog[key].inv]))
 $('script').innerHTML=d.repair?'<strong>'+names[r]+'</strong><p>'+d.repair.idea+' '+d.repair.limit+'</p><button onclick="exercise(10)">Replay substitute</button> <button onclick="exercise(5)">Original roll</button>':'The removal test covered the four inherited profiles.'
 $('prediction').textContent=fifth.prediction
 $('result').textContent='Measured on the Fable of Artesia base with the director’s patch. Three frames to reverse, 2.20 m peak and +3.506 m/s at the apex. On the same reversal, unmodified Artesia was already moving backward at 3.992 m/s.'
 $('task').innerHTML=tasks.map((x,i)=>'<option value="'+i+'" '+(i===10&&r===4?'disabled':'')+'>'+x+'</option>').join('')
}
function tiles(){
 $('lane').innerHTML=[3,4].map(i=>'<button class="'+(lane===i?'on':'')+'" onclick="lane='+i+';exercise(lane)">'+tasks[i]+'</button>').join('')
 $('tiles').innerHTML=data[r].lanes[lane-3].map((x,i)=>'<button class="t'+x+(i===j?' on':'')+'" onclick="j='+i+';exercise(lane)">'+['−','◐','↗','●'][x]+'<br>'+(55+L.offsets[i])+'</button>').join('')
}
const line=(x,y,X,Y,c,w=1)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="'+w+'"/>'
const txt=(x,y,v,c='#a5bdc6',size=12)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-family="monospace" fill="'+c+'">'+v+'</text>'
const X=x=>380+x*35,Y=(y,z=0)=>288-y*20-z*30
function court(){
 let b='<rect width="760" height="508" fill="#101c24"/><rect x="65" y="108" width="630" height="360" rx="5" fill="#213642" stroke="#547583"/>'
 for(let i=-8;i<=8;i++)b+=line(X(i),108,X(i),468,'#2c454f')+line(65,Y(i),695,Y(i),'#2c454f')
 for(let x of [-4,4])b+='<path d="M'+X(x)+' 444V108" stroke="#89a1ac" stroke-dasharray="4 7"/>'+txt(X(x)-27,460,x<0?'LOW  .32':'HIGH 1.08')
 for(let k of L.yard.blocks){let x=X(k.x[0]),y=Y(k.y[1]),w=X(k.x[1])-x,h=Y(k.y[0])-y,z=30*k.h
 b+='<rect x="'+x+'" y="'+(y-z)+'" width="'+w+'" height="'+(h+z)+'" fill="#385664" stroke="#6e919b"/><rect x="'+x+'" y="'+(y-z)+'" width="'+w+'" height="'+h+'" fill="#607e86" stroke="#a0bac1"/>'+line(x,y-z+h,x+w,y-z+h,color,2)}
 return b+txt(85,31,'N ↑   /   18 × 18 m')+txt(490,31,names[r].toUpperCase(),color,15)
}
function draw(){
 const [x,y,z,a,b,c,act,event]=trail[f],px=X(x),py=Y(y,z),floor=L.yard.blocks.reduce((m,k)=>x>=k.x[0]&&x<=k.x[1]&&y>=k.y[0]&&y<=k.y[1]?Math.max(m,k.h):m,0)
 let path=trail.slice(Math.max(0,f-100),f+1).map(([x,y,z])=>X(x)+','+Y(y,z)).join(' ')
 let art=base+'<polyline points="'+path+'" fill="none" stroke="'+color+'" opacity=".72" stroke-width="3"/>'
 function man(x,y,c,h){return '<g transform="translate('+x+' '+y+')"><ellipse rx="13" ry="7" stroke="'+c+'" fill="#0e1923"/><path d="M-6 0L0 -16L6 0M0 -16V-33M-11 -18L0 -29L11 -18" stroke="'+c+'" stroke-linecap="round" stroke-width="6" fill="none"/><circle cy="-40" r="7" fill="'+c+'"/>'+(h?'<circle cy="-23" r="32" fill="none" stroke="white"/>':'')+'</g>'}
 art+=man(X(a),Y(b,c),'#ec917a',event.includes('hit'))+'<ellipse cx="'+px+'" cy="'+Y(y,floor)+'" rx="14" ry="8" fill="#07121c" opacity=".7"/>'+line(px,Y(y,floor),px,py,color,2)+man(px,py,color,false)
 $('court').innerHTML=art+txt(65,499,(live?'FREE':tasks[t].toUpperCase())+'   /   '+(act||'move')+'   '+event.slice(0,28),color,14)+txt(487,499,'Y '+y.toFixed(2)+'   Z '+z.toFixed(2)+' m','#f7f0de',14)
 $('time').value=f;$('frame').textContent=live?'LIVE':'F '+f+' / '+(trail.length-1);$('play').textContent=playing?'Pause':f===trail.length-1?'Replay':'Play'
}
function append(pad){s=K.step(s,pad);trail.push([...s.hero.p,...s.dummy.p,s.hero.act?.kind||'',s.events.map(e=>e.type).join(' ')]);if(trail.length>135)trail.shift();f=trail.length-1}
function start(free=false,go=false){
 live=free;keys.clear();clock=0;playing=go;trail=[];f=0
 $('play').disabled=$('time').disabled=$('rate').disabled=live;$('live').className=live?'on':'';$('live').textContent=live?'Exit free play':'Free play'
 $('task').value=t;tiles()
 if(live){s=L.spawn(cards[r]);append([0,0,0])}
 else if(t===11){s=L.spawn(cards[r]);let air=false;for(let i=0;i<100;i++){append([0,air?-127:127,i>=40?1:0]);if(s.hero.p[2]>0)air=true}}
 else if(t===10)trail=analog[data[r].key].trail
 else trail=L.trial(cards[r],t,L.offsets[j]).trail
 $('time').max=trail.length-1;f=go||live?0:Math.floor(trail.length*.56);draw()
}
function choose(i){r=i;color=colors[i];document.documentElement.style.setProperty('--c',color);if(t===10&&r===4)t=5;reports();base=court();start(live,!live&&playing)}
function exercise(i){t=i;if(i===3||i===4)lane=i;start(false,true);$('court').scrollIntoView({block:'nearest'})}
$('task').onchange=e=>exercise(+e.target.value)
$('live').onclick=()=>start(!live)
$('reset').onclick=()=>{start(live);f=0;draw()}
$('time').oninput=e=>{playing=false;f=+e.target.value;draw()}
$('play').onclick=()=>{if(f===trail.length-1)f=0;playing=!playing;draw()}
window.onkeydown=e=>{if(!live||!['KeyW','KeyS','KeyA','KeyD','KeyJ','KeyK','KeyL','Space','ShiftLeft','ShiftRight','KeyR'].includes(e.code))return;e.preventDefault();if(e.code==='KeyR')start(true);else keys.add(e.code)}
window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>keys.clear()
for(let [code,label] of Object.entries({KeyA:'←',KeyW:'↑',KeyS:'↓',KeyD:'→',Space:'Jump',KeyJ:'Hit',KeyK:'Roll',KeyL:'Guard',ShiftLeft:'Run'})){let b=document.createElement('button');b.textContent=label;b.onpointerdown=e=>{e.preventDefault();if(!live)start(true);b.setPointerCapture(e.pointerId);keys.add(code)};b.onlostpointercapture=()=>keys.delete(code);$('touch').append(b)}
let then=0
function tick(now){
 let dt=Math.min(80,now-then);then=now
 if(live||playing){
 clock+=dt*.06*(live?1:+$('rate').value)
 if(clock>=1){while(clock>=1){clock--
 if(live){let k=c=>+keys.has(c);append([127*(k('KeyD')-k('KeyA')),127*(k('KeyW')-k('KeyS')),k('Space')+2*k('KeyJ')+4*k('KeyK')+8*(k('ShiftLeft')||k('ShiftRight'))+64*k('KeyL')])}
 else if(f<trail.length-1)f++;else {playing=false;break}
 }draw()}
 }
 requestAnimationFrame(tick)
}
choose(3);requestAnimationFrame(tick)
