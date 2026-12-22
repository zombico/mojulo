const $=id=>document.getElementById(id)
const views=['a','b'].map(id=>$(id).getContext('2d'))
views.forEach(c=>c.scale(2,2))
const graph=$('chart').getContext('2d')
graph.scale(2,2)
let time=0,playing=false,shown=false,flipped=Math.random()<.5,previous=0,ts=[],at,mass
const mappings={both:[1,.75],pose:[1,0],force:[0,.75],none:[0,0],reverse:[1,-.75]}
function plot(){
 const c=graph,x=t=>112+758*t/5
 c.clearRect(0,0,900,190)
 function path(col,pts,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(const p of pts)c.lineTo(...p);c.stroke()}
 function label(s,x,y,k='#284953'){c.font='600 14px monospace';c.fillStyle=k;c.fillText(s,x,y)}
 for(let i=0;i<=5;i++){path('#e1e2d7',[[x(i),18],[x(i),163]]);label(i+'s',x(i)-7,181)}
 for(let y of [57,141])path('#c9cbbd',[[112,y],[870,y]])
 label('Breath',12,59);label('Wrist',12,143)
 for(let i=0;i<2;i++){
 const s=ts[i].samples,col=['#147c77','#be582c'][i]
 label(i?'B':'A',14+24*i,20,col)
 const a=[],b=[]
 for(let j=0;j<s.length;j+=6){let q=s[j];a.push([x(q.t),57-30*q.air]);b.push([x(q.t),141-.22*q.rise])}
 path(col,a,2.3);path(col,b,2.3)
 }
 if(!$('held').checked){c.setLineDash([4,4]);path('#7e8378',[[x(at),6],[x(at),163]],2);c.setLineDash([])}
 path('#172e39',[[x(time),6],[x(time),164]],1.8)
}
function draw(){
 ts.forEach((q,i)=>{
 paint(views[i],q,time,mass,$('trail').checked)
 const f=q.sample(time)
 $('air'+i).textContent=shown?(Math.abs(f.flow)<.001?'Turning':f.flow>0?'Breathing in':'Breathing out'):'Take '+(i?'B':'A')
 $('stat'+i).textContent=shown?'Peak '+Math.round(q.peak.rise)+' mm':''
 })
 $('stamp').textContent=time.toFixed(2)+' s';$('scrub').value=Math.round(1000*time)
 $('play').textContent=playing?'Pause':time>=5?'Replay':'Play'
 if(shown)plot()
}
function seek(t){playing=false;time=Math.min(5,Math.max(0,t));draw()}
function init(){
 at=+$('release').value;mass=+$('mass').value
 const mode=$('mode').value,[amplitude,gain]=mappings[mode],release=!$('held').checked
 ts=[0,1].map(i=>actHold({},states.Relaxed,{mass,phase:(i^Number(flipped))*Math.PI,at,release,amplitude,gain}))
 $('when').textContent=at.toFixed(2)+' s'
 $('reveal').textContent=shown?'Hide readings':'Reveal breaths'
 $('detail').hidden=!shown
 const diff=Math.abs(ts[0].peak.rise-ts[1].peak.rise)
 $('delta').textContent=shown?'Peak gap '+diff.toFixed(1)+' mm':''
 const desc={both:'Breath moves the shoulders and changes joint resistance.',pose:'Breath moves the shoulders. Arm resistance stays constant.',force:'Shoulders stay still. Only resistance follows the breath.',none:'Breath has no effect on the joints. Both recoveries should match.',reverse:'The same breathing motion now has the opposite effect on arm resistance.'}
 $('report').textContent=(!release?'The case stays attached. Both grips should stay level. ':shown?'At release, '+ts.map((q,i)=>(i?'B':'A')+(Math.abs(q.sample(at).flow)<.001?' was turning':q.sample(at).flow>0?' was breathing in':' was breathing out')).join(' and ')+'. ':'')+desc[mode]
 draw()
}
$('play').onclick=()=>{if(time>=5)time=0;playing=!playing;previous=performance.now();draw()}
$('scrub').oninput=()=>seek(+$('scrub').value/1000)
$('drop').onclick=()=>seek(at)
$('peak').onclick=()=>seek(at+.2)
$('again').onclick=()=>{flipped=Math.random()<.5;shown=false;time=0;playing=false;init()}
$('reveal').onclick=()=>{shown=!shown;init()}
$('trail').onchange=draw
$('chart').onclick=e=>seek((e.offsetX/$('chart').clientWidth*900-112)*5/758)
for(const id of ['mass','held','mode'])$(id).onchange=()=>{playing=false;init()}
$('release').oninput=()=>{playing=false;time=+$('release').value+.2;init()}
$('reset').onclick=()=>{$('mode').value='both';$('mass').value=6;$('held').checked=$('trail').checked=false;$('release').value=2;time=0;playing=false;init()}
function animate(now){
 if(playing){time=Math.min(5,time+Math.max(0,now-previous)*.001*+$('speed').value);if(time>=5)playing=false;draw()}
 previous=now;requestAnimationFrame(animate)
}
init();requestAnimationFrame(animate)
