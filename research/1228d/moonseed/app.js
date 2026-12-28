import {sites,solve,names} from './garden.mjs'
import {show} from './live.mjs'
import {runs} from './eval/results.json'
const $=x=>document.getElementById(x), buttons=[...document.querySelectorAll('.choices button')]
let mode=-1,deadline=4,t=0,epoch=0,play=false,best,forecast,choice
function report(){
 const summary=solve({deadline})
 best=summary[0]
 choice=mode==='find'?best.site:mode
 forecast=summary[choice+2].count
 buttons.forEach((el,i)=>el.setAttribute('aria-pressed',i-1===choice))
 $('answer').textContent=mode==='find'?(choice===-1?'Keep the seed':'Plant in the '+names[choice].toLowerCase()):choice<0?'Without the seed':names[choice]+' planting'
 const score=forecast+' of 12 wake by moonset.'
 const tie=summary.slice(2).filter(s=>s.count===best.count).map(s=>names[s.site])
 $('explain').textContent=score+' '+(mode==='find'?(choice===-1?'No site improves the count.':tie.length>1?tie.join(' and ')+' tie. The first site wins.':(forecast-summary[1].count)+' more than if you kept the seed.'):choice===-1?'Try a letter in the pond.':'Try another site or compare with the best.')
 $('limit').textContent=deadline.toFixed(1)+' s'
 $('scrub').max=deadline
}
function paint(){
 const info=show(mode,t,{deadline},true,$('path').checked)
 $('stamp').textContent=t.toFixed(2)+' / '+deadline.toFixed(1)+' s'
 $('count').textContent=info.count+' / 12 awake'
 $('scrub').value=t
}
function run(b){play=b;epoch=performance.now()-1000*t;$('play').textContent=play?'Pause':'Play'}
function change(m){mode=m;report();t=0;paint();run(true)}
function tick(now){
 if(play){t=Math.max(0,Math.min((now-epoch)/1000,deadline));paint();if(t>=deadline)run(false)}
 requestAnimationFrame(tick)
}
buttons.forEach((el,i)=>el.onclick=()=>change(i-1))
$('find').onclick=()=>change('find')
$('path').onchange=paint
$('deadline').oninput=e=>{deadline=+e.target.value;t=deadline;run(false);report();paint()}
$('scene').onclick=e=>{
 const box=e.currentTarget.getBoundingClientRect(),x=(e.clientX-box.left)/box.width*1440,y=(e.clientY-box.top)/box.height*890
 const k=sites.findIndex(p=>Math.hypot(p.x*90-x,p.y*45+350-y)<67)
 if(k>=0)change(k)
}
$('play').onclick=()=>{if(t>=deadline)t=0;run(!play)}
$('restart').onclick=()=>change(mode)
$('scrub').oninput=e=>{t=+e.target.value;run(false);paint()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)run(false)})
function lab(){
 const money=+$('money').value
 $('cap').textContent=money+' bytes'
 let fit=0
 $('plot').style.setProperty('--limit',100*money/650+'%')
 $('plot').innerHTML=['bare','pool','bloom'].map((a,i)=>{
  let choices=[1,2,3,4].map(j=>runs[a+j]).filter(e=>e.pass).map(e=>e.bytes)
  let best=Math.min(...choices),n=choices.filter(x=>x<=money).length
  fit+=n
  return '<div class="bar"><span>'+['Still water','Ripples','Light relay'][i]+' ('+n+'/4)</span><output>'+best+' B</output></div><div class="rail"><div class="'+(best<=money?'ok':'')+'" style="width:'+100*best/650+'%"></div></div>'
 }).join('')
 $('runs').textContent=fit+' of 12 passing entries fit. These are observed sizes, not a limit on what is possible.'
}
$('money').oninput=lab;lab();report()
if(matchMedia('(prefers-reduced-motion: reduce)').matches){t=deadline;paint()}else change(-1)
requestAnimationFrame(tick)
