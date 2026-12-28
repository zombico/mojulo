import {input,stone} from './model.mjs'
import {show} from './paint.mjs'
const $=s=>document.getElementById(s),tabs=document.querySelectorAll('nav button')
let id=2,t=2.38,pos=stone,reach=3.25,running=false,epoch
function paint(){
 let w=show(id,t,pos,reach)
 $('lit').textContent=id>1?w.lit+' / '+input.pads.length+' in bloom':id===0?'Still water':(w.rings?'Wave travelling':'First wish')
 $('time').value=t;$('clock').textContent=t.toFixed(2)+' s';$('length').textContent=reach.toFixed(2)+' m'
}
function mode(v){
 id=v
 tabs.forEach((b,j)=>b.setAttribute('aria-pressed',Math.min(id,2)===j))
 $('tip').innerHTML=['<strong>Still water.</strong> Choose First ripple to give the pond motion.','<strong>Tap the water.</strong> Watch the moon’s reflection and the buds.','<strong>Tap the water.</strong> Each lily sends out one new wave.','<strong>Independent rebuild.</strong> Tap the water to try the other wave.'][id]
 $('status').textContent=id===3?'Showing the independent rebuild.':'Showing '+['still water.','the first wish.','the inherited wave.'][id]
 $('control').textContent=id===3?'Switch to the inherited wave':'Switch to the independent rebuild'
 $('reach').disabled=id===0
 paint()
}
function go(y){
 running=y;epoch=performance.now()-t*1000
 $('play').textContent=y?'Pause':'Play'
}
function start(){t=0;go(true);paint()}
function tick(now){
 if(running){t=Math.min(7,Math.max(0,(now-epoch)/1000));paint();if(t===7)go(false)}
 requestAnimationFrame(tick)
}
$('scene').onclick=e=>{
 const b=e.currentTarget.getBoundingClientRect()
 const y=((e.clientY-b.top)/b.height*890-350)/45
 if(y<0)return
 pos={x:(e.clientX-b.left)/b.width*16,y,at:.08}
 if(id===0)mode(1)
 start()
}
tabs.forEach((b,i)=>b.onclick=()=>{mode(i);if(i===0){go(false);t=0;paint()}else start()})
$('play').onclick=()=>{if(t>=7)t=0;go(!running)}
$('replay').onclick=start
$('time').oninput=e=>{t=+e.target.value;go(false);paint()}
$('reach').oninput=e=>{reach=+e.target.value;paint()}
$('control').onclick=()=>mode(id===3?2:3)
$('reset').onclick=()=>{pos=stone;reach=3.25;$('reach').value=reach;mode(2);start()}
$('scene').onkeydown=e=>{if(e.key==='Enter')start()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)go(false)})
mode(2)
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)start()
requestAnimationFrame(tick)
