const $=id=>document.getElementById(id)
const ctx=[0,1].map(i=>$('c'+i).getContext('2d')),chart=$('force').getContext('2d')
ctx.forEach(c=>c.scale(1.8,1.8));chart.scale(2,2)
let takes,t=0,seconds,playing=false,prev=0,actual,prior,tests
$('mass').innerHTML=Array.from({length:21},(_,i)=>'<option value="'+(2+i/2)+'">'+(2+i/2)+' kg</option>').join('')
const kg=x=>x.toFixed(2)+' kg'
function graph(){
 const c=chart,x=u=>48+828*u/seconds,y=f=>114-f*.92
 c.clearRect(0,0,900,135)
 for(let F of [0,50,100]){
 c.strokeStyle='#d8dbcf';c.lineWidth=1;c.beginPath();c.moveTo(48,y(F));c.lineTo(876,y(F));c.stroke()
 c.fillStyle='#294953';c.font='13px monospace';c.fillText(F+'N',5,y(F)+4)
 }
 takes.forEach((a,i)=>{
 c.strokeStyle=i?'#207873':'#ce7537';c.lineWidth=i?2.4:4;c.beginPath()
 a.frames.forEach((q,k)=>c.lineTo(x(k/240),y(q.F)));c.stroke()
 })
 c.strokeStyle='#263b43';c.lineWidth=1.8;c.beginPath();c.moveTo(x(t),6);c.lineTo(x(t),124);c.stroke()
}
function draw(){
 takes.forEach((a,i)=>{
 const f=observe(a,t)
 paint(ctx[i],f)
 $('info'+i).textContent=(f.grip>1?'Two hands':'One hand')+' · '+Math.round(1000*f.height)+' / 320 mm'
 })
 const q=observe(takes[1],t)
 $('answer').textContent=q.estimate!==null?'Measured '+kg(q.estimate):q.bound?'At least '+(Math.floor(q.bound*100)/100).toFixed(2)+' kg':'Expected '+kg(prior)
 const n=tests.filter(e=>e.time<=t+.00001).length
 Array.from($('events').children).forEach((b,i)=>b.className=i===n-1?'now':i<n?'seen':'')
 let e=tests[n-1]
 $('live').textContent=e?'Test '+n+' applied '+e.force.toFixed(2)+' N for 100 ms. '+(e.dz>1e-10?'The case rose '+(e.dz*1000).toFixed(3)+' mm.':'The case stayed on the tray.'):'The first reading arrives after 100 ms of applied force.'
 $('time').value=Math.round(t*1000);$('clock').textContent=t.toFixed(2)+' s'
 $('play').textContent=playing?'Pause':t>=seconds?'Replay':'Play'
 graph()
}
function seek(u){playing=false;t=Math.min(seconds,Math.max(0,u));draw()}
function solve(m=2){
 prior=m;actual=+$('mass').value
 takes=[false,true].map(feedback=>rehearse(work,plant(actual),{feedback,prior,rightOnly:$('one').checked}))
 seconds=Math.max(...takes.map(a=>a.seconds))
 $('time').max=Math.ceil(seconds*1000)
 const a=takes[1],pulls=a.events.filter(e=>e.state==='Pull')
 tests=a.events.filter(e=>e.state==='Stall'||e.state==='Movement').map((e,i)=>({...e,force:pulls[i].force}))
 $('events').innerHTML=tests.map((e,i)=>'<button data-n="'+i+'">'+(i+1)+' · '+(e.dz>1e-10?'Rise':'Stall')+'</button>').join('')
 const first=takes[0].frames.at(-1),second=a.frames.at(-1)
 $('comparison').textContent='Starting estimate '+kg(prior)+'. '+(first.height>.319?'The original lift succeeds. ':'The original lift leaves the case on the tray. ')+(second.height>.319?'With feedback Iva completes the lift after '+tests.length+(tests.length===1?' test.':' tests.'):a.estimate!==null?'Iva measures the weight, but no complete lift passes.':'Iva reaches her pull limit with only a lower bound on the weight.')
 $('learn').disabled=a.estimate===null||second.height<.319||Math.abs(a.estimate-prior)<1e-6
 seek(0)
}
$('events').onclick=e=>{if(e.target.dataset.n!==undefined)seek(tests[+e.target.dataset.n].time)}
$('play').onclick=()=>{if(t>=seconds)t=0;playing=!playing;prev=performance.now();draw()}
$('time').oninput=()=>seek(+$('time').value/1000)
$('force').onclick=e=>seek((e.offsetX/$('force').clientWidth*900-48)/828*seconds)
$('learn').onclick=()=>solve(takes[1].estimate)
for(let [id,m] of [['match',2],['heavy',6],['limit',12]])$(id).onclick=()=>{$('mass').value=m;$('one').checked=false;solve()}
for(let id of ['one','mass'])$(id).onchange=()=>solve()
function tick(now){
 if(playing){t=Math.min(seconds,t+Math.max(0,now-prev)/1000*+$('speed').value);if(t>=seconds)playing=false;draw()}
 prev=now;requestAnimationFrame(tick)
}
$('heavy').onclick();requestAnimationFrame(tick)
