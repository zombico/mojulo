const $=id=>document.getElementById(id),names=Object.keys(states)
let order=names.slice(),ts=[],time=0,playing=false,revealed=false,prev=0
const panels=Array.from('ABCD',(letter,i)=>{
 const el=document.createElement('figure')
 el.innerHTML='<canvas width="1000" height="600" aria-label="Take '+letter+'"></canvas><figcaption>'+letter+'</figcaption><aside><select aria-label="Reading for '+letter+'"><option value="">Your reading…</option>'+names.map(n=>'<option>'+n+'</option>').join('')+'</select><span></span></aside>'
 $('grid').append(el)
 const c=el.querySelector('canvas').getContext('2d');c.scale(2,2)
 return {c,pick:el.querySelector('select'),note:el.querySelector('span'),letter}
})
function draw(){
 panels.forEach(({c},i)=>paint(c,ts[i],time,+$('mass').value,$('trail').checked))
 $('scrub').value=Math.round(time*1000);$('stamp').textContent=time.toFixed(2)+' s'
 $('play').textContent=playing?'Pause':time>=3.2?'Replay':'Play'
}
function seek(t){time=t;playing=false;draw()}
function update(){
 const equal=$('equal').checked,held=$('held').checked,control=equal||held
 ts=order.map(n=>actHold({},states[equal?'Relaxed':n],{mass:+$('mass').value,release:!held}))
 panels.forEach(({pick,note},i)=>{pick.disabled=control||revealed;note.textContent=control?'Control':revealed?order[i]:''})
 $('reveal').disabled=control
 $('reveal').textContent=revealed?'Hide results':'Reveal takes'
 let guesses=panels.filter(p=>p.pick.value)
 $('score').textContent=control?'Control active. All four views should match.':revealed&&guesses.length?panels.filter((p,i)=>p.pick.value===order[i]).length+' of '+guesses.length+' readings matched.':''
 $('result').hidden=!revealed||control
 if(revealed&&!control)$('result').innerHTML='<table><tr><th>Take</th><th>Shoulder / elbow</th><th>Rise</th><th>Peak after release</th><th>Settled</th></tr>'+ts.map((q,i)=>'<tr><td>'+panels[i].letter+' · '+order[i]+'</td><td>'+states[order[i]].map(x=>(100*x).toFixed(1)+'%').join(' / ')+'</td><td>'+Math.round(q.peak.rise)+' mm</td><td>'+Math.round(1000*(q.peak.t-q.at))+' ms</td><td>'+(q.settle===null?'Beyond clip':q.settle.toFixed(2)+' s')+'</td></tr>').join('')+'</table><p>Percentages are fictional tension settings. Settled means the wrist stays within 5 mm of its starting height for the rest of the take.</p><small>Apprehensive tests a guarded shoulder with a yielding elbow. Exhausted tests low resistance in both joints. These interpretations are open to disagreement.</small>'
 draw()
}
function shuffle(){
 let old=order.join()
 $('held').checked=$('equal').checked=false
 do{for(let i=3;i>0;i--){let j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}}while(order.join()===old)
 revealed=false;panels.forEach(p=>p.pick.value='');time=0;playing=false;update()
}
$('play').onclick=()=>{if(time>=3.2)time=0;playing=!playing;draw()}
$('scrub').oninput=()=>seek(+$('scrub').value/1000)
$('peak').onclick=()=>seek(.8)
$('again').onclick=shuffle
$('reveal').onclick=()=>{revealed=!revealed;update()}
for(const id of ['held','equal','mass'])$(id).onchange=()=>{time=0;playing=false;update()}
$('trail').onchange=draw
function animate(now){
 if(playing){time=Math.min(3.2,time+(now-prev)*.001*+$('speed').value);if(time>=3.2)playing=false;draw()}
 prev=now;requestAnimationFrame(animate)
}
shuffle();requestAnimationFrame(animate)
