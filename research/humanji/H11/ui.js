const $=s=>document.getElementById(s),contexts=[0,1].map(i=>$('c'+i).getContext('2d'))
contexts.forEach(c=>c.scale(1.8,1.8))
initStats(stats,old)
let current=[],mass=10,seconds=3.5,playing=false,last=0
function draw(){
 current.forEach((r,i)=>paint(contexts[i],r,seconds<1.5?seconds/1.5-1:Math.min(1,(seconds-1.5)/(r.winner?.p.duration||1)),mass,+$('tray').value>0,$('material').checked))
 $('time').value=Math.round(seconds*100);$('clock').textContent=seconds.toFixed(2)+' s'
}
function toggle(x){playing=x;$('play').textContent=x?'Pause':seconds>=3.5?'Replay':'Play'}
const mm=x=>(x>=0?'+':'')+x.toFixed(1)+' mm'
function solve(){
 mass=+$('mass').value
 $('massText').textContent=mass.toFixed(1)+' kg'
 const opt={both:$('hands').value==='2',room:+$('space').value,scale:+$('budget').value,travel:+$('tray').value}
 current=[true,false].map(legacy=>rank(mass,{...opt,legacy}))
 current.forEach((r,i)=>{
 let a=r.winner||r.nearest,p=a.p
 $('count'+i).textContent=r.count+' / '+r.tries+' pass '+(i?'now':'originally')
 let s=r.winner?'<strong>'+(p.hands===1?'Right hand':'Two hands')+' · '+floors[p.stance].label+' · '+p.duration.toFixed(1)+' s</strong><br>'+['Upright','Slight lean','Deeper lean'][p.lean]+' · '+(p.draw?Math.round(p.draw*100)+' cm closer':'Original pickup'):'<strong>Leave on support</strong><br>No candidate passes every limit.'
 let ratios=p.stat.max.map((x,k)=>x*mass/(k<3?opt.scale:1))
 $('info'+i).innerHTML='<div class=result>'+s+'</div>'+ratios.slice(0,4).map((x,k)=>'<div class=gauge>'+names[k]+'<span><i style="width:'+Math.min(100,x*100)+'%;background:'+(x>1?'#ab4732':x>.85?'#b57b29':'#347975')+'"></i></span><em>'+(100*x).toFixed(1)+'%</em></div>').join('')
 })
 let [a,b]=current.map(r=>r.winner?.p)
 $('compare').textContent=!a?'Neither search found a lift within these limits.':'The original lift’s minimum margin goes from '+mm(margin(a,mass,true).mm)+' to '+mm(margin(a,mass).mm)+' when the segments count. '+(!b?'No replacement passes.':a.id===b.id?'Iva keeps the same lift.':'The revised lift gives her '+mm(margin(b,mass).mm)+'.')
 $('play').disabled=!a&&!b;seconds=3.5;toggle(false);draw()
}
$('play').onclick=()=>{if(seconds>=3.5)seconds=0;toggle(!playing);draw()}
$('time').oninput=()=>{seconds=+$('time').value/100;toggle(false);draw()}
$('material').onchange=draw
$('mass').oninput=solve
for(let id of ['space','hands','budget','tray'])$(id).onchange=solve
for(let [id,m,room] of [['reset',10,0],['stopcase',12,0],['short',12,1],['full',12,2]])$(id).onclick=()=>{$('mass').value=m;$('space').value=room;$('hands').value='2';$('tray').value=0;$('budget').value=1;$('material').checked=true;solve()}
function tick(t){if(playing){seconds=Math.min(3.5,seconds+Math.min(.08,(t-last)/1000));if(seconds>=3.5)toggle(false);draw()}last=t;requestAnimationFrame(tick)}
solve();requestAnimationFrame(tick)
