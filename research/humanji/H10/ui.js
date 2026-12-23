const $=s=>document.getElementById(s),contexts=[0,1].map(i=>$('c'+i).getContext('2d'))
contexts.forEach(c=>c.scale(1.8,1.8))
all.forEach((p,i)=>{p.stat=stats[i];if(p.stat.max[4]===null)p.stat.max[4]=Infinity})
let current=[],mass=10,seconds=2,playing=false,last=0
function draw(){
 current.forEach((r,i)=>paint(contexts[i],r,Math.min(1,seconds/(r.winner?.p.duration||1)),mass,!i,$('material').checked))
 $('time').value=Math.round(seconds*100);$('clock').textContent=seconds.toFixed(2)+' s'
}
function toggle(x){playing=x;$('play').textContent=x?'Pause':seconds>=2?'Replay':'Play'}
function solve(){
 mass=+$('mass').value
 $('massText').textContent=mass.toFixed(1)+' kg'
 document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',mass===+b.dataset.m))
 current=[.18,0].map(travel=>rank(mass,{both:$('hands').value==='2',room:+$('space').value,scale:+$('budget').value,travel}))
 current.forEach((r,i)=>{
 let a=r.winner||r.nearest,p=a.p
 $('count'+i).textContent=r.count+' / '+r.tries+' pass'
 let s=r.winner?'<strong>'+(p.hands===1?'Right hand':'Two hands')+' · '+floors[p.stance].label+' · '+p.duration.toFixed(1)+' s</strong><br>'+['Upright','Slight lean','Deeper lean'][p.lean]+' · '+(p.draw?Math.round(p.draw*100)+' cm closer':'Original pickup'):'<strong>Leave on support</strong><br>Closest plan exceeds the '+names[a.k].toLowerCase()+' limit.'
 $('info'+i).innerHTML='<div class=result>'+s+'</div>'+a.ratios.slice(0,4).map((x,k)=>'<div class=gauge>'+names[k]+'<span><i style="width:'+Math.min(100,x*100)+'%;background:'+(x>1?'#ab4732':x>.85?'#b57b29':'#347975')+'"></i></span><em>'+(100*x).toFixed(1)+'%</em></div>').join('')
 })
 let [a,b]=current.map(r=>r.winner?.p)
 $('compare').textContent=!a?'Neither setup provides a lift within these bounds. The search stopped before taking the weight.':!b?'Only the sliding tray offers a passing plan.':a.id===b.id?'Both searches select the same lift. Extra travel is available and unused.':'Sliding the tray '+Math.round(100*a.draw)+' cm changes the preferred lift. '+(b.stance>a.stance?'With the tray locked, Iva moves her feet closer. ':b.lean>a.lean?'With the tray locked, Iva leans farther forward. ':'')+(b.hands!==a.hands?'The grip changes too.':'')
 $('play').disabled=!a;seconds=2;toggle(false);draw()
}
$('play').onclick=()=>{if(seconds>=2)seconds=0;toggle(!playing)}
$('time').oninput=()=>{seconds=+$('time').value/100;toggle(false);draw()}
$('material').onchange=draw
$('mass').oninput=solve
for(let id of ['space','hands','budget'])$(id).onchange=solve
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{$('mass').value=b.dataset.m;solve()})
$('reset').onclick=()=>{$('mass').value=10;$('space').value=2;$('hands').value=2;$('budget').value=1;$('material').checked=true;solve()}
function tick(t){if(playing){seconds=Math.min(2,seconds+Math.min(.08,(t-last)/1000));if(seconds>=2)toggle(false);draw()}last=t;requestAnimationFrame(tick)}
solve();requestAnimationFrame(tick)
