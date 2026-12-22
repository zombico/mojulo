const $=id=>document.getElementById(id),names=['Rook','Tern','Wren'],tag=['Approved reference','Open practice','Closed practice'],title=k=>k<3?tag[k]:rows[k].name
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const txt=(x,y,v,c='#b9d0d1',s=13)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-family="monospace" font-size="'+s+'">'+v+'</text>'
const btn=(label,call,on=false)=>'<button class="'+(on?'on':'')+'" onclick="'+call+'">'+label+'</button>'
let clock=0,index=5,who=2,amount,even=false,reveal=true,watching=false,playing=false,trace=[],f=0,d=50,r=195,last=0,back='',dots=[],acc=0
const current=()=>rows[index],review=()=>current().reviews[who]
function sample(){
 let log=review().log
 if(!even)return log
 let plain=log.filter(v=>v[2]==null),n=log.length-plain.length
 return plain.concat(Array.from({length:n},(_,u)=>{let a=u%80,b=a+Math.floor((Math.floor(u/80)+.5)*(300-a)/(Math.floor((n-1-a)/80)+1));return [0,a,b]}))
}
const xx=v=>58+2*v,yy=v=>42+3.48*v
function layer(){
 let z=current(),a=txt(8,16,'WAIT')+txt(266,16,'ROLL FRAME →')+rect(58,42,600,278.4,'#081921')+rect(37,42,13,278.4,'#081921')
 for(let t=0;t<300;t+=50)a+=txt(xx(t),36,t)+rect(xx(t),42,1,278,'#24404c')
 for(let y=0;y<80;y+=10)a+=txt(8,yy(y)+6,y)+rect(58,yy(y),600,1,'#24404c')
 a+=txt(7,322,'79')+txt(615,338,'299')+txt(32,36,'Ø')
 a+='<path d="M58 42L216 320H58Z" fill="#233c46"/>'
 if(reveal){
 for(let h of z.bare)a+=rect(37,yy(h),13,3.48,'#82adcf')
 for(let [h,row] of z.grid.entries()){
 let start=0
 for(let e=0;e<row.length;e++){
 let [t,v]=row[e]
 if(row[e+1]?.[0]===t+1&&row[e+1][1]===v)continue
 a+=rect(xx(row[start][0]),yy(h),(e-start+1)*2,3.48,v?'#73dfae':'#568caa');start=e+1
 }}}
 back=a
 dots=sample().map(([l,h,t])=>l?'':'<circle cx="'+(t==null?43:xx(t)+1)+'" cy="'+(yy(h)+1.7)+'" r="1.45" fill="#ffcd71"/>')
}
function graph(){
 let x=r===null?43:xx(r)+1,y=yy(d)+1.7
 $('field').innerHTML=back+dots.slice(0,amount).join('')+'<path d="M'+(x-8)+' '+y+'h16M'+x+' '+(y-8)+'v16" stroke="white" stroke-width="2"/>'
 $('budget').value=amount;$('count').textContent=amount+' / '+dots.length
 $('scan').textContent=watching?'Pause':amount===dots.length?'Watch audit':'Continue'
 $('reveal').textContent=reveal?'Hide full results':'Reveal full results';$('compare').className=even?'on':''
}
function info(){
 let a=review(),z=current(),s=z.stats
 $('people').innerHTML=names.map((v,h)=>btn(v,'agent('+h+')',h===who)).join('')
 $('yard').value=index
 $('by').textContent=title(index).toUpperCase()+'  /  '+names[who].toUpperCase()
 $('verdict').innerHTML='<span class="'+a.answer.decision+'">'+a.answer.decision.toUpperCase()+'</span> · '+a.log.length
 $('reason').textContent=a.answer.reason
 $('stats').innerHTML='<strong>'+(z.ok?'Accept':'Reject')+'</strong> · '+z.bare.length+' plain starts<br>'+z.tight.length+' precise departures<br>'+s.protected+' protective wins<br>'+s.fast+' that beat waiting'
 $('reading').textContent=even?'The dots show a budget-matched spacing comparison. The verdict above remains the director’s original decision.':!z.walk?'The unrolled Walk failed. This alone breaks the commission.':!z.bare.length?'No late plain crossing survived. The time comparison is undefined.':!s.protected?'No exposed protective win.':'Best unrolled arrival at '+s.best+'. Best protected arrival at '+s.first+'. '+(s.best===s.first?'Waiting matches protection.':'Protection gains '+(s.best-s.first)+' frames.')
 $('choices').innerHTML=btn('Best plain start','bestPlain()')+btn('Best protected roll','bestRoll()')+btn('No roll','trial(d,null)',r===null)+btn('Test 50 / 195','trial(50,195)')+btn('Test 50 / 220','trial(50,220)')
}
function agent(k){who=k;watching=false;even=false;layer();amount=dots.length;$('budget').max=amount;info();graph()}
function pick(k){index=k;agent(who);if(k===5||k===8)trial(50,195);else bestRoll();$('yard').scrollIntoView({block:'nearest'})}
function bestPlain(){trial(current().bare[0]??79,null)}
function bestRoll(){let h=current().grid.findIndex(v=>v.some(x=>x[1]));if(h<0)return trial(50,220);trial(h,current().grid[h].find(x=>x[1])[0])}
function trial(h,t){
 d=h;r=t;playing=false;trace=[];let z=current(),s=R.begin(L.cards[2],z.w,0)
 for(let u=0;u<300;u++){
 s=K.step(s,[0,u<d?0:127,u===r?4:0])
 let a=R.state(s,z.w);trace.push(a)
 if(a[5])break
 }
 $('dep').value=d;$('roll').min=d;$('roll').value=r??d;$('dval').textContent=d;$('rval').textContent=r??'None'
 let end=trace.at(-1)[5],touch=trace.findIndex(([x,y,,cover,inv],u)=>inv&&!cover&&z.w.sentries.some(k=>R.active(k,u)&&R.inside(k,[x,y])))
 $('out').textContent='Depart '+d+' · '+(r===null?'No roll':'Roll '+r)+' · '+end+' at '+(trace.length-1)+(touch>=0?' · Protected contact at '+touch:' · No protected contact')
 $('frame').max=trace.length-1;f=touch>=0?touch:Math.max(0,Math.min(trace.length-1,r??trace.length-1))
 info();graph();draw()
}
function draw(){
 let w=current().w,x=v=>32+48*(v+7.5),y=trace[f][1]
 let a=rect(32,26,696,48,'#203e48')+rect(728,26,58,48,'#236452')+txt(730,19,'FERRY')
 for(let k of w.sentries.slice(0,2)){
 let active=R.active(k,f)
 a+=rect(x(k.y[0]),26,48*(k.y[1]-k.y[0]),48,active?'#b35646':'#4a5556')+txt(x(k.y[0]),19,active?'LIVE':'OFF')
 }
 a+=rect(32,48,x(y)-32,3,'#ffcd71')+'<circle cx="'+x(y)+'" cy="50" r="10" fill="#ffcd71" stroke="'+(trace[f][4]?'#fff':'#112330')+'" stroke-width="4"/>'
 a+=rect(32,91,754,10,'#284550')
 for(let [u,v] of trace.entries())if(v[4])a+=rect(32+u*754/300,91,2.6,10,w.sentries.slice(0,2).some(k=>R.active(k,u)&&R.inside(k,v))?'#77e4bb':'white')
 a+=rect(32+f*754/300,85,2,22,'#ffcd71')+txt(32,120,'0')+txt(756,120,'299')
 $('track').innerHTML=a;$('frame').value=f;$('stamp').textContent='f '+f+' / '+(trace.length-1);$('go').textContent=playing?'Pause':'Play'
}
$('yard').innerHTML=rows.map((z,k)=>'<option value="'+k+'">'+title(k)+'</option>').join('')
$('yard').onchange=e=>pick(+e.target.value)
$('scan').onclick=()=>{if(amount===dots.length)amount=0;watching=!watching;graph()}
$('budget').oninput=e=>{watching=false;amount=+e.target.value;graph()}
$('reveal').onclick=()=>{reveal=!reveal;layer();graph()}
$('compare').onclick=()=>{even=!even;watching=false;layer();amount=dots.length;info();graph()}
$('field').onclick=e=>{let box=$('field').getBoundingClientRect(),h=Math.max(0,Math.min(79,Math.floor((342*(e.clientY-box.top)/box.height-42)/3.48))),t=Math.floor((664*(e.clientX-box.left)/box.width-58)/2);trial(h,t<0?null:Math.max(h,Math.min(299,t)))}
$('dep').oninput=e=>trial(+e.target.value,r==null?null:Math.max(+e.target.value,r));$('roll').oninput=e=>trial(d,+e.target.value)
$('frame').oninput=e=>{playing=false;f=+e.target.value;draw()}
$('go').onclick=()=>{if(f>=trace.length-1)f=0;playing=!playing;draw()}
$('methods').innerHTML=notes.map((v,k)=>'<details><summary>'+names[k]+' · director’s own account</summary><p>'+v+'</p></details>').join('')
$('ledger').innerHTML='<table><tr><th>Yard</th><th>Check</th><th>Rook</th><th>Tern</th><th>Wren</th></tr>'+rows.map((z,k)=>k<3?'':'<tr><td>'+btn(title(k),'pick('+k+')')+'</td><td>'+(z.ok?'accept':'reject')+'</td>'+z.reviews.map(({answer,log},h)=>'<td>'+btn('<span class="'+answer.decision+'">'+answer.decision+' · '+log.length+'</span>','who='+h+';pick('+k+')')+'</td>').join('')+'</tr>').join('')+'</table>'
function tick(now){
 let delta=Math.min(now-last,80);last=now
 if(watching){acc+=delta*.085;if(acc>=1){amount=Math.min(dots.length,amount+Math.floor(acc));acc%=1;if(amount===dots.length)watching=false;graph()}}
 if(playing){clock+=delta*.06;f=Math.min(trace.length-1,f+Math.floor(clock));clock%=1;if(f===trace.length-1)playing=false;draw()}
 requestAnimationFrame(tick)
}
agent(2);trial(50,195);requestAnimationFrame(tick)
