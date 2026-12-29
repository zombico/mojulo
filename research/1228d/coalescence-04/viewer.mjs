import {show} from '../moonseed/live.mjs'
import {lightAtlas} from '../coalescence-03/light.mjs'
import {sampler,waterPass} from '../coalescence-03/water.mjs'
import {cross,route} from './crossing.mjs'
import {results} from './results.json'
const $=id=>document.getElementById(id)
const c=$('scene').getContext('2d'), field=sampler(), atlas=lightAtlas()
const buttons=Array.from(document.querySelectorAll('#people button'))
let id='S',plan,frame=0
function boat(x,y,t){
  c.save();c.translate(x,y)
  function polygon(color,...points){
    c.fillStyle=color;c.beginPath()
    for(const p of points)c.lineTo(...p)
    c.closePath();c.fill()
  }
  const glow=c.createRadialGradient(0,-24,0,0,-24,98)
  for(const [d,k] of [[0,'#ff963bce'],[.45,'#ff652a49'],[1,'#ed462600']])glow.addColorStop(d,k)
  c.globalCompositeOperation='lighter';c.fillStyle=glow;c.fillRect(-100,-130,200,200)
  for(let i=0;i<40;i++){
    c.fillStyle='rgba(255,134,42,'+(.66-i*.016)+')'
    c.fillRect(9*Math.sin(i*3.6+t*4)-19+8*Math.cos(i),5+i*1.6,27+10*Math.sin(3*i+t),1.8)
  }
  c.globalCompositeOperation='source-over'
  c.rotate(.055*Math.sin(t*5))
  polygon('#481a24',[-51,-16],[48,-18],[31,4],[-27,5])
  polygon('#ffac51',[-45,-16],[-23,-23],[28,-21],[43,-15],[0,-7])
  polygon('#f1612b',[-18,-64],[18,-64],[18,-17],[-18,-17])
  const paper=c.createLinearGradient(-15,0,15,0)
  paper.addColorStop(0,'#ff982e');paper.addColorStop(.45,'#fffee0');paper.addColorStop(1,'#ffd566')
  c.fillStyle=paper;c.fillRect(-14,-60,28,40)
  c.fillStyle='#722a26'
  for(let y of [-67,-20])c.fillRect(-20,y,40,5)
  c.fillStyle='#ffda88';c.fillRect(-16,-67,32,1)
  polygon('#fff1b6',[-50,-19],[0,-9],[49,-19],[24,0],[-25,0])
  polygon('#f8ad69',[-27,-1],[0,-9],[25,0])
  polygon('#d24b30',[-17,-1],[2,-13],[20,-1])
  c.restore()
}
function paint(t){
  const sol=plan.expose(t),active=t>=.36
  if(!active)c.clearRect(0,0,1440,890)
  show('find',t,{},false,false,{sol,pass:active?waterPass(sol,true,field):null,stamp:active?atlas:null})
  const elapsed=plan.launch===null?-1:t-plan.launch
  const u=Math.min(16,Math.max(0,elapsed/.12))
  const points=route.map(q=>[q.x*90,350+q.y*45])
  c.save();c.strokeStyle='#ffe0a076';c.lineWidth=1.8;c.setLineDash([4,6])
  c.beginPath();for(const p of points)c.lineTo(...p);c.stroke()
  for(const [i,p] of points.entries()){
    c.fillStyle=elapsed>=route[i].dt?'#96f6ff':'#fff0bab5'
    c.beginPath();c.arc(...p,i%4===0?4:2.3,0,Math.PI*2);c.fill()
  }
  c.restore()
  if(plan.launch!==null){
    const i=Math.min(15,Math.floor(u))
    const [x,y]=points[i].map((v,k)=>v+(points[i+1][k]-v)*(u-i))
    boat(x,y-140*sol.rise(x/90,(y-350)/45),t)
  }
  $('time').textContent=t.toFixed(2)+' / 4.12 s'
  $('clock').value=t
  $('chart').querySelectorAll('rect').forEach((bar,i)=>bar.setAttribute('fill',elapsed>=route[i].dt?'#99e9ff':'#746284'))
}
function pause(){
  cancelAnimationFrame(frame);frame=0
  $('play').textContent=+$('clock').value>=4.12?'Replay':'Play'
}
function change(){
  pause()
  const mm=+$('limit').value
  plan=cross(id,mm/1000)
  const {launch,site,count,heights}=plan
  $('choice').textContent=['Keep the seed','Plant north','Plant south','Plant east'][site+1]
  $('limitText').textContent=mm+' mm'
  $('boat').textContent=(launch===null?'Hold the lantern ashore.':'Depart at '+launch.toFixed(1)+' s.')+' '+count+' of 12 flowers awake by moonset.'
  $('status').textContent=launch===null?'No safe departure':'17 of 17 marks safe'
  $('peak').textContent=launch===null?'':'Peak '+(1000*Math.max(...heights)).toFixed(1)+' mm'
  const level=80-.75*mm
  $('chart').innerHTML='<path stroke="#ffffff24" d="M0 80H272"/>'+heights.map((h,i)=>'<rect x="'+(i*16+3)+'" y="'+(80-Math.max(2,h*750))+'" width="10" height="'+Math.max(2,h*750)+'" rx="2"/>').join('')+
    '<path stroke="#ffc785" stroke-dasharray="5 3" stroke-width="1.5" d="M0 '+level+'H272"/>'
  $('bytes').textContent=results[id].bytes
  $('reads').textContent=results[id].reads.toLocaleString('en-US')
  $('method').textContent=(id==='S'?'Used the consolidated garden.':'Used the relay and wave directly.')+('MS'.includes(id)?' Tried earliest times first.':' Kept the supplied departure order.')
  for(const b of buttons)b.setAttribute('aria-pressed',id===b.textContent)
  for(const b of document.querySelectorAll('[data-n]'))b.setAttribute('aria-pressed',+b.dataset.n===mm)
  paint(+$('clock').value)
}
$('play').onclick=()=>{
  if(frame)return pause()
  const now=+$('clock').value,start=performance.now()-1500*(now>=4.12?0:now)
  function tick(clock){
    const t=Math.max(0,Math.min(4.12,(clock-start)/1500))
    paint(t)
    if(t>=4.12)pause()
    else frame=requestAnimationFrame(tick)
  }
  $('play').textContent='Pause';frame=requestAnimationFrame(tick)
}
for(const b of buttons)b.onclick=()=>{id=b.textContent;change()}
for(const b of document.querySelectorAll('[data-n]'))b.onclick=()=>{$('limit').value=b.dataset.n;change()}
$('limit').oninput=change
$('clock').oninput=()=>{pause();paint(+$('clock').value)}
document.onvisibilitychange=()=>{if(document.hidden)pause()}
change()
