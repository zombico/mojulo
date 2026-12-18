import {review} from './transport.js'
import data from '../../out/perception/results.json'
const $=id=>document.getElementById(id)
function mount(arms,{brick,silver,teal,brass,graphite}){
  for(const {tool,fingers} of arms){
    brick(tool,silver,49,0,-147,53,16,6)
    brick(tool,teal,58,0,-181,26,22,68)
    brick(tool,graphite,58,0,-215,13,14,3)
    for(const [i,f] of fingers.entries())brick(f,brass,(i*2-1)*4,0,-225,2,13,13)
  }
}
function draw(r,j,rows){
  const t=r.frames[j][0],o=r.observations
  const p=o[Math.min(j*4,o.length-1)]
  const event=r.events[0],changed=event&&event[0]<=t
  const status=r.reason&&j===r.frames.length-1?'Stopped':t<1.05?'Align':t<1.6?'Grasp':t<2.45?(changed?'Tighten':'Test lift'):t<3.2?'Hold':t<10.4?'Carry':t<12?'Settle':t<12.8?'Place':'Release'
  $('mode').textContent=status
  $('mass').textContent=r.massEstimate.toFixed(2)+' kg estimated'
  $('bom').innerHTML=rows([['Pickup offset',r.offsetEstimate.toFixed(2)+' mm'],['Grip target',p[1]+' N / jaw'],['Weakest pad',Math.min(...p.slice(3,7)).toFixed(1)+' N'],['Relative drop',p.slice(7,9).includes(null)?'No range':p[2].toFixed(2)+' mm']])
  $('num').textContent=t.toFixed(2)+' s'
  $('detail').textContent=(event?'Raised grip at '+event[0].toFixed(3)+' s after '+event[1].toFixed(2)+' mm of relative motion. ':r.adaptive?'Held the initial command. ':'Correction disabled. ')+(r.success?'Six steps and supported release.':'Trial stopped · '+r.reason+'.')
  $('summary').innerHTML=rows([['Actual payload',r.kg+' kg'],['Test friction','μ '+r.mu],['Peak pack current',r.nominal.peakA.toFixed(2)+' A']])
  $('note').textContent=r.success?'At 36 V the bus falls below the pack floor. '+(r.kg===6?'No gripper payload reserve at equal sharing.':'Validate sensing and clamp limits on hardware.'):'A stopped simulation does not demonstrate a safe recovery.'
  const c=$('chart').getContext('2d')
  c.clearRect(0,0,624,140)
  for(const [color,value] of [['#eb873c',v=>v[1]],['#157975',v=>Math.min(...v.slice(3,7))]]){
    c.beginPath();o.forEach((v,i)=>c.lineTo(624*i/(o.length-1),135-.91*value(v)))
    c.strokeStyle=color;c.lineWidth=3;c.stroke()
  }
  c.fillStyle='#142830';c.fillRect(620*j/(r.frames.length-1),0,3,140)
}
const names=['Standard · 3 kg','Adaptive · 6 kg','Fixed · same tray','Lower friction','Grip limit','Sensor outage']
review(data,{draw,mount,names}).catch(e=>{$('api').textContent=e.message;console.error(e)})
