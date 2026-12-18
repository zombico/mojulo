import {assemble} from './module.js'
const $=id=>document.getElementById(id),pi=Math.PI
async function review(){
  const {R,scene,camera,controls,rows,units,harness,parts}=await assemble()
  const selected=results.filter(r=>r.layout==='high'&&r.dt===.002)
  $('mass').textContent=selected[0].torsoKg.toFixed(2)+' kg torso'
  $('bom').innerHTML=rows([['pack','LiTech 13S2P','10 Ah'],['compute','Seeed J4012','Orin NX'],['supply','RSD-100C-24','24 V'],['fanL','2 × NF-A4x10','PWM']].map(([k,a,b])=>['<a target="_blank" rel="noopener" href="'+parts[k].url+'">'+a+' ↗</a>',b]))
  const notes=[
    'Concept frame and OEM envelopes. The raised pack moves torso mass up 15.6 mm. Connector details and cable routes are illustrative.',
    'Rear pack, central frame and front electronics. The proposed distribution board still needs isolation, protection, precharge and a braking path.',
    '100 N for 0.1 s at 3.12 s · Low pack fell, raised pack recovered. At 3.24 s both recovered. Both fell at 125 N. Results repeated at 1 and 2 ms.',
    'Amber pack feed → distribution → leg buses and 24 V converter. Teal CAN paths split left and right. The 54.6 V full pack exceeds the J4012 input limit.'
  ]
  const buttons=[...document.querySelectorAll('nav button')]
  function mode(i){
    buttons.forEach((b,j)=>b.classList.toggle('active',i===j))
    $('mode').textContent=['Torso module','Exploded view','Rear withdrawal','Power distribution'][i]
    $('detail').textContent=notes[i]
    for(const [k,u] of Object.entries(units)){
      u.position.set(...parts[k].xyz)
      if(i===1)u.position.x+=k==='pack'?-212:k.startsWith('fan')?0:k==='compute'?205:k==='supply'?157:106
      if(i===1&&k.startsWith('fan'))u.position.z+=68
    }
    if(i===2)units.pack.position.x-=215
    harness.visible=i===0||i===3
    camera.position.set(...[[885,940,625],[570,1500,639],[-890,1050,630],[1140,480,425]][i])
    controls.target.set(i===2?-114:-22,0,210);controls.update()
  }
  buttons.forEach((b,i)=>b.onclick=()=>mode(i))
  const time=$('time'),test=$('test')
  function plot(){
    const push=[0,100,125][test.selectedIndex]
    const r=selected.find(v=>v.push===push&&v.onset===3.24)
    const c=power.cases.find(v=>v.push===push&&v.trace),t=c.trace
    time.max=t.length-1
    const j=+time.value,[s,v,a]=t[j]
    $('num').textContent=s.toFixed(2)+' s   /   '+v.toFixed(2)+' V   /   '+a.toFixed(2)+' A'
    const ctx=$('chart').getContext('2d')
    ctx.clearRect(0,0,624,140);ctx.beginPath()
    t.forEach((row,n)=>ctx.lineTo(624*n/(t.length-1),134-125*row[2]/c.peakA))
    ctx.strokeStyle='#157975';ctx.lineWidth=3;ctx.stroke()
    ctx.fillStyle='#ea7530';ctx.fillRect(621*j/(t.length-1),0,3,140)
    $('summary').innerHTML=rows([['Peak current',c.peakA.toFixed(2)+' A'],['Minimum bus',c.minV.toFixed(2)+' V'],['Source energy',c.sourceWh.toFixed(3)+' Wh'],['Outcome',r.fall?'Fall at '+r.fall+' s':r.payloadTravel.toFixed(3)+' m']])
    $('note').textContent='36 V start falls below the 35.1 V floor. Braking energy ('+c.brakeJ.toFixed(1)+' J mechanical) needs a verified sink. Drive losses are estimates.'
  }
  time.oninput=plot;test.onchange=()=>{time.value=0;plot()}
  mode(0);plot()
  function resize(){
    const {clientWidth:w,clientHeight:h}=$('art')
    camera.aspect=w/h;camera.zoom=Math.min(1,w/h*1.12);camera.updateProjectionMatrix()
    R.setSize(w,h,false);R.render(scene,camera)
  }
  R.setPixelRatio(Math.min(2,devicePixelRatio))
  controls.addEventListener('change',()=>R.render(scene,camera))
  buttons.forEach(b=>b.addEventListener('click',resize))
  window.addEventListener('resize',resize);resize()
}
import results from '../../out/torso/results.json'
import power from '../../out/torso/power.json'
review().catch(e=>{$('api').textContent=e.message;console.error(e)})
