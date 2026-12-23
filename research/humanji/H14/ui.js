const $=id=>document.getElementById(id),ctx=[0,1].map(i=>$('c'+i).getContext('2d'))
ctx.forEach(c=>c.scale(1.8,1.8))
const tags={R:'Right',L:'Left',B:'Both',X:'Skip'},parts=['grip','elbow','shoulder']
const key=w=>w?w.arm+w.id:'X',tag=w=>w?.arm??'X'
const options=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
$('mass').innerHTML=options(15,i=>'<option value="'+(2+i/2)+'">'+(2+i/2)+' kg</option>')
$('after').innerHTML=options(13,i=>'<option>'+(i+1)+'</option>')
let runs,opts,index=3,secs=4,playing=false,series=false,prev=0
function draw(){
 runs.forEach((rows,i)=>{
 const row=rows[index],t=secs<1.5?secs/1.5-1:Math.min(1,(secs-1.5)/(row.winner?.duration||1))
 paint(ctx[i],row,t,opts.mass,!!opts.travel,true)
 })
 $('position').textContent='Case '+(index+1)+' / 14'
 $('clock').textContent=secs.toFixed(2)+' s';$('time').value=Math.round(secs*1000)
 $('play').textContent=playing?'Pause':'Play case'
}
function panels(){
 const n=opts.after
 let html='<span>Case</span>'+options(14,i=>'<span class=n>'+(i+1)+'</span>')
 for(let i=0;i<2;i++){
 const row=runs[i][index],w=row.winner,q=w||row.nearest,p=all[q.id]
 html+='<span>'+(i?'Rest':'Steady')+'</span>'+runs[i].map(({winner:a},j)=>'<button data-index="'+j+'" aria-label="Case '+(j+1)+' '+tags[tag(a)]+'" class="'+tag(a)+(j===index?' selected':'')+(i&&j===n&&opts.pause?' pause':'')+'">'+(a?a.arm:'–')+'</button>').join('')
 $('count'+i).textContent=runs[i].filter(r=>r.winner).length+' / 14 lifted'
 let joint=q.joint===6?'floor':(q.arm==='B'?'':q.joint<3?'right ':'left ')+parts[q.joint%3]
 $('desc'+i).innerHTML=(w?'<b>'+tags[w.arm]+' · '+floors[p.stance].label+' · '+['upright','slight lean','deeper lean'][p.lean]+'</b> · '+Math.round(p.draw*100)+' cm tray shift':'<b>Skip this pickup</b> · closest option')+'<br>'+joint.charAt(0).toUpperCase()+joint.slice(1)+' demand '+(100*q.peak).toFixed(1)+'% of limit'
 $('m'+i).innerHTML=['Right','Left'].map((arm,k)=>'<div><strong>'+arm+' arm</strong>'+parts.map((s,l)=>{
 const pct=row.v[3*k+l]*100
 return '<div class=bar>'+s+'<i><b style="width:'+pct+'%"></b></i><em>'+Math.round(pct)+'%</em></div>'
 }).join('')+'</div>').join('')
 }
 $('tracks').innerHTML=html
 const first=runs[0].findIndex((r,i)=>key(r.winner)!==key(runs[1][i].winner))
 const a=runs[0][index],b=runs[1][index]
 const swap=choose(work,a.v.slice(3).concat(a.v.slice(0,3)),opts).winner
 $('comparison').textContent=(first<0?'Both runs choose the same plans.':'First change at case '+(first+1)+'.')+' Case '+(index+1)+' compares '+tags[tag(a.winner)].toLowerCase()+' with '+tags[tag(b.winner)].toLowerCase()+'. '+(tag(swap)!==tag(a.winner)?'Swap the steady run’s arm reserves and Iva would choose '+tags[tag(swap)].toLowerCase()+' instead.':index<n?'The break is still ahead.':opts.pause?'The second run has had '+opts.pause+' extra seconds of rest.':'No extra rest was added.')
 draw()
}
function solve(){
 opts={mass:+$('mass').value,hands:$('hands').value,travel:+$('tray').value,pause:+$('pause').value,after:+$('after').value,loss:$('off').checked?0:1}
 runs=[run(work,{...opts,pause:0}),run(work,opts)]
 playing=false;index=opts.after;secs=4;panels()
}
function preset(m,t,n){
 $('mass').value=m;$('tray').value=t;$('after').value=n;$('hands').value='any';$('pause').value=45;$('off').checked=false;solve()
}
$('swap').onclick=()=>preset(3,.18,3)
$('stance').onclick=()=>preset(2.5,0,6)
$('stop').onclick=()=>preset(7,0,5)
for(let id of ['mass','hands','tray','pause','after','off'])$(id).onchange=solve
$('tracks').onclick=e=>{if(e.target.dataset.index!==undefined){playing=false;index=+e.target.dataset.index;secs=4;panels()}}
$('time').oninput=()=>{playing=false;secs=+$('time').value/1000;draw()}
$('play').onclick=()=>{if(secs>=4)secs=0;playing=!playing;series=false;prev=performance.now();draw()}
$('series').onclick=()=>{index=0;secs=0;playing=series=true;prev=performance.now();panels()}
function tick(now){
 if(playing){
 secs+=Math.min(.12,Math.max(0,now-prev)/1000)
 if(secs>=4){
 if(series&&index<13){secs-=4;index++;panels()}
 else{secs=4;playing=false}
 }
 draw()
 }
 prev=now;requestAnimationFrame(tick)
}
preset(3,.18,3);requestAnimationFrame(tick)
