const $=id=>document.getElementById(id),ctx=[0,1].map(i=>$('c'+i).getContext('2d'))
ctx.forEach(c=>c.scale(1.8,1.8))
const labels={fresh:'Fresh start',practice:'With practice',global:'Memory only',strong:'Strong first pull'}
let runs,index=8,t=0,end=0,playing=false,auto=false,prev=0,rows
const kg=m=>Number(m.toFixed(2))+' kg'
const pulls=n=>n+' pull'+(n===1?'':'s')
const group=k=>({shell:'Shell',colour:'Colour',all:'All cases'})[k]
function draw(){
 rows.forEach((r,i)=>{
 const snap=observe(r.take,t);paint(ctx[i],snap,r.cue)
 $('info'+i).textContent='Starts at '+kg(r.prior)+' · '+pulls(r.pulls)+' · '+r.peak.toFixed(1)+' mm test rise'
 })
 $('time').value=Math.round(1000*t);$('clock').textContent=t.toFixed(2)+' s'
 $('play').textContent=playing?'Pause':t>=end?'Replay':'Play'
}
function select(i){
 index=i;rows=[runs[$('control').value][i],runs.practice[i]]
 const r=rows[1],p=r.prediction
 end=Math.max(...rows.map(q=>q.take.seconds));t=0
 $('time').max=Math.ceil(end*1000)
 $('cases').innerHTML=runs.practice.map((q,j)=>'<button data-i="'+j+'" aria-current="'+(i===j)+'" aria-label="Case '+(j+1)+' '+q.cue.colour+' '+q.cue.shell+'">'+(j+1)+'<i class="'+(q.cue.shell==='Ribbed'?'rib':'')+'" style="--color:'+(q.cue.colour==='Blue'?'#408abd':'#ce722d')+'"></i><em>×'+q.pulls+'</em></button>').join('')
 $('learned').textContent=group(p.key)
 $('left').textContent=labels[$('control').value]
 const lead='Case '+r.id+' · '+r.cue.colour+' · '+r.cue.shell.toLowerCase()+' · '+kg(r.kg)
 const explained=r.prior-r.kg>1?'The first pull is too strong. Iva unloads and revises her effort.':r.pulls===1?'One pull confirms the load.':'Iva starts low and tests again after the case stays down.'
 $('compare').innerHTML='<b>'+lead+'</b> &nbsp; '+explained+' '+(p.n?'Her next starting guess for this appearance is '+kg(r.next.prior)+'.':'')
 $('history').textContent=group(p.key)+' before this lift  ·  '+(p.n?p.history.map(kg).join(' → '):'No readings yet')+'  ·  Opening guess '+kg(r.prior)
 draw()
}
function loadRuns(){
 const mode=$('mode').value
 $('exception').disabled=mode==='mixed'
 const items=sequence(mode,$('exception').checked)
 runs={};let html=''
 for(let policy of Object.keys(labels)){
 const rr=runs[policy]=series(work,items,policy)
 const sum=k=>rr.reduce((v,q)=>v+q[k],0)
 html+='<tr><td>'+labels[policy]+'</td><td>'+sum('pulls')+'</td><td>'+sum('ready').toFixed(1)+' s</td><td>'+rr.filter(r=>r.peak>5).length+'</td></tr>'
 }
 $('totals').innerHTML=html
 const n=k=>runs[k].reduce((v,r)=>v+r.pulls,0)
 $('report').textContent='Practice used '+n('practice')+' test pulls across the run. Starting at 2 kg every time used '+n('fresh')+'. A strong first pull can save time at the cost of a bigger jump on light cases.'
 playing=false;select(index)
}
for(const id of ['mode','exception'])$(id).onchange=loadRuns
$('control').onchange=()=>{playing=false;select(index)}
for(let id of ['cases','quick'])$(id).onclick=e=>{const b=e.target.closest('button');if(b){playing=false;select(+b.dataset.i)}}
$('play').onclick=()=>{if(t>=end)t=0;playing=!playing;auto=false;prev=performance.now();draw()}
$('watch').onclick=()=>{playing=auto=true;prev=performance.now();select(0)}
$('next').onclick=()=>{playing=false;select((index+1)%18)}
$('time').oninput=()=>{playing=false;t=Math.min(end,+$('time').value/1000);draw()}
function tick(now){
 if(playing){
 t=Math.min(end,t+Math.max(0,now-prev)/1000*+$('speed').value)
 if(t>=end){if(auto&&index<17)select(index+1);else playing=false}
 draw()
 }
 prev=now;requestAnimationFrame(tick)
}
loadRuns();requestAnimationFrame(tick)
