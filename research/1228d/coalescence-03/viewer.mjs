import {renderer} from './view.mjs'
const id=s=>document.getElementById(s)
const format=n=>n.toLocaleString('en-US')
const view=renderer(),image=id('window'),clock=id('clock')
const copy=id('before').getContext('2d',{alpha:false})
const bars=document.querySelectorAll('.meter i'), numbers=document.querySelectorAll('.key output')
let x=47,check=false,play=false,start=0
function split(value){
  x=Math.min(100,Math.max(0,value))
  image.style.setProperty('--x',x+'%')
  image.setAttribute('aria-valuenow',Math.round(x))
  id('divider').hidden=x===0||x===100
  id('left').hidden=x<18
  id('right').hidden=x>82
  for(const b of document.querySelectorAll('[data-x]'))b.setAttribute('aria-pressed',Number(b.dataset.x)===x)
}
function paint(t){
  const before=view.draw(t,'before')
  copy.drawImage(id('scene'),0,0)
  const {meter,state}=view.draw(t,check?'reuse':'after')
  const old=before.meter.base, {base,mirror,crest,limit}=meter
  if(old<base+mirror+crest || state.count!==before.state.count)throw Error('Unmatched frame')
  clock.value=t
  id('time').textContent=t.toFixed(2)+' / 4.00 s'
  id('count').textContent=state.count+' of 12 awake'
  id('old').textContent=format(old)
  id('now').textContent=format(base+mirror+crest)
  const amounts=[old,base,mirror,crest]
  bars.forEach((b,i)=>b.style.width=amounts[i]*100/limit+'%')
  numbers.forEach((b,i)=>b.textContent=format(amounts[i+1]))
  id('hint').textContent=check?'Light pass off. Look for a difference across the divider.':
    !old?'The water is still. No wave samples are needed.':format(old-base)+' samples freed. '+format(mirror+crest)+' spent on light.'
}
function pause(){play=false;id('play').textContent=+clock.value>=4?'Replay':'Play'}
function seek(t){paint(t);pause()}
function tick(now){
  if(!play)return
  const t=Math.max(0,Math.min(4,(now-start)/1600))
  paint(t)
  if(t>=4)pause()
  else requestAnimationFrame(tick)
}
id('play').onclick=()=>{
  if(play)return pause()
  const t=+clock.value
  start=performance.now()-1600*(t>=3.8?0:t)
  play=true;id('play').textContent='Pause';requestAnimationFrame(tick)
}
clock.oninput=()=>seek(+clock.value)
for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>seek(+b.dataset.t)
for(const b of document.querySelectorAll('[data-x]'))b.onclick=()=>split(+b.dataset.x)
function drag(e){
  const box=image.getBoundingClientRect()
  split(100*(e.clientX-box.left)/box.width)
}
image.onpointerdown=e=>{image.setPointerCapture(e.pointerId);drag(e)}
image.onpointermove=e=>{if(image.hasPointerCapture(e.pointerId))drag(e)}
image.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();split(x+(e.key==='ArrowRight'?3:-3))}
}
id('check').onclick=()=>{
  check=!check
  id('check').setAttribute('aria-pressed',check)
  id('check').textContent=check?'Restore the light':'Check reuse alone'
  id('right').textContent=check?'Reuse':'After'
  split(47);seek(+clock.value)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
split(47);paint(+clock.value)
