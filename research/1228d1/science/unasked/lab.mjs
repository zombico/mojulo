const el=id=>document.getElementById(id)
const put=(id,v)=>el(id).textContent=v
const press=(button,value)=>button.setAttribute('aria-pressed',String(value))
const fmt=(n,places=2)=>Number(n.toFixed(places)).toString().replace('-','−')+' L'
const pad=n=>String(n+1).padStart(2,'0')
const names=stats.map(x=>x.name.toUpperCase())
const groups=ledger.protocol.groups.flatMap(([g,n])=>Array(n).fill(g))
const cap=ledger.protocol.exposures
const memo=cases.map(()=>({seen:new Set(),last:0,answer:null}))
let index=10,who=0,k=0,trial=false,marks=false,timer
const record=()=>ledger.entries[who].results[index]
const other=()=>index>=16?index^1:index<8?(index+4)%8:index<12?8+(index+1)%4:12+(index+1)%4
const bearings=['Circle fit · interval bounds','Disk constraints · gap bounds','Rim fit · winding histories']
const picture=el('photo').getContext('2d')
function plot(){
  if(trial)return
  const graph=el('graph'),ctx=graph.getContext('2d'),D=window.devicePixelRatio||1
  const w=graph.clientWidth,h=graph.clientHeight
  graph.width=w*D
  graph.height=h*D
  ctx.scale(D,D)
  const lines=(index>=16?[index,other()]:[index]).map(i=>
    Array.from({length:241},(_,j)=>120*(cases[i].turns(j/20)-cases[i].turns(0))))
  const top=Math.ceil(Math.max(0,...lines.flat())/10)*10
  const bottom=Math.min(top-10,Math.floor(Math.min(0,...lines.flat())/10)*10)
  const x=t=>40+(w-53)*t/12,y=v=>12+(h-37)*(top-v)/(top-bottom)
  const stroke=(points,color,width=1,dashes=[])=>{
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.setLineDash(dashes)
    ctx.beginPath()
    for(const [u,v] of points)ctx.lineTo(u,v)
    ctx.stroke()
    ctx.setLineDash([])
  }
  if(index>=20){
    ctx.fillStyle='#ffc7781a'
    ctx.fillRect(x(5),12,x(7)-x(5),h-37)
  }
  ctx.font='11px monospace'
  ctx.fillStyle='#a7c0c5'
  ctx.textAlign='right'
  for(const v of new Set([top,0,bottom])){
    stroke([[x(0),y(v)],[x(12),y(v)]],v===0?'#50717b':'#293f47')
    if(v===0||(Math.abs(y(0)-y(v))>=13))ctx.fillText(String(v),33,y(v)+4)
  }
  ctx.textAlign='center'
  for(const t of [0,3,6,9,12])ctx.fillText(t+'s',x(t),h-6)
  stroke([[x(k/2),12],[x(k/2),h-25]],'#8da2a7',1,[2,3])
  for(let j=lines.length-1;j>=0;j--){
    const tint=j?'#85c2ce':'#ffbc50'
    stroke(lines[j].map((v,i)=>[x(i/20),y(v)]),tint,2.2,j?[4,4]:[])
    ctx.beginPath()
    ctx.arc(x(k/2),y(lines[j][k*10]),3.6,0,tau)
    ctx.fillStyle=tint
    ctx.fill()
  }
  graph.setAttribute('aria-label','Model transport '+fmt(volume(cases[index]))+(index>=16?', twin '+fmt(volume(cases[other()])):''))
}
function expose(t){
  const desk=memo[index]
  if(trial){
    if(!desk.seen.has(t)&&desk.seen.size>=cap)return
    desk.seen.add(t)
    desk.last=t
  }
  k=t
  const w=cases[index],used=trial?[...desk.seen]:record().ticks
  picture.putImageData(new ImageData(photograph(w,k).data,256,256),0,0)
  if(marks&&!trial){
    const p=pose(w,k)
    for(const [angle,radius,color] of [[p.ceramic,1.23,'#ffbc50'],[p.fleck,1,'#ff71ae']]){
      if(angle===null)continue
      picture.beginPath()
      picture.moveTo(p.x,p.y)
      picture.lineTo(p.x+Math.cos(angle*tau)*p.r*radius,p.y+Math.sin(angle*tau)*p.r*radius)
      picture.setLineDash([3,2])
      picture.strokeStyle=color
      picture.stroke()
    }
  }
  el('ruler').hidden=trial
  if(!trial){
    const ev=record().result.evidence
    const sample=(ev.k_phase_error??ev.phaseAndErrorTurns??ev.relativeTurns).find(a=>a[0]===k)
    el('pin').hidden=!sample
    if(sample){
      el('pin').style.left='calc('+100*sample[1]+'% - 1px)'
      el('pin').style.setProperty('--tol',el('scale').clientWidth*sample[2]+'px')
    }
    put('reading',sample?(360*sample[1]).toFixed(1)+'° ± '+(360*sample[2]).toFixed(1)+'°':used.includes(k)?'Missing mark':'Unseen')
  }
  put('time',(k/2).toFixed(1)+' s')
  put('feed',trial?'Your photograph':marks?'Model overlay':used.includes(k)?'Agent '+names[who]+' · shot '+(used.indexOf(k)+1):'Extra frame · unseen')
  put('strip',trial?'Choose a time':'Agent '+names[who]+' · exposures')
  put('spent',used.length+' / '+cap+' gas')
  Array.from(el('ticks').children).forEach((b,j)=>{
    b.className=(used.includes(j)?'used ':'')+(j===k?'on':'')
    b.disabled=trial&&!used.includes(j)&&used.length>=cap
    press(b,j===k)
  })
  plot()
}
function stop(){
  clearInterval(timer)
  timer=null
  put('play','Play')
}
function addButton(parent,label,fn){
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=fn
  el(parent).append(b)
  return b
}
for(let j=0;j<25;j++){
  const b=addButton('ticks','',()=>{stop();expose(j)})
  b.title=j/2+' seconds'
  b.setAttribute('aria-label',b.title)
}
cases.forEach((_,i)=>{
  addButton('cases',pad(i),()=>go(i))
  el('pick').add(new Option('',i))
})
el('scores').innerHTML=stats.map((s,j)=>'<tr><td>'+names[j]+'</td><td>'+s.correct+'/16</td><td>'+s.withheld+'/8</td><td>'+s.total+' / '+cap*cases.length+'</td><td>'+s.score+'/24</td></tr>').join('')
const sum=field=>stats.reduce((n,s)=>n+s[field],0)
el('stats').innerHTML=[[sum('correct')+'/48','Accurate'],[sum('withheld')+'/24','Withheld'],[Math.max(...stats.map(s=>s.worst)).toFixed(3)+' L','Max error']].map(([v,label])=>'<div><b>'+v+'</b><small>'+label+'</small></div>').join('')
function review(){
  const twin=index>=16
  put('case',groups[index])
  put('truth',fmt(volume(cases[index])))
  put('response',memo[index].answer|| (twin?'All three instruments withheld a number. The two models produce the same 25 photographs.':
    'Each agent measured the fleck’s rotation relative to the tank. One net turn carries 120 L.'))
  el('results').replaceChildren()
  ledger.entries.forEach((entry,j)=>{
    const r=entry.results[index]
    const b=addButton('results','',()=>{stop();who=j;review();expose(k)})
    b.innerHTML='Agent '+names[j]+'<b>'+(r.result.litres===null?'Withheld':fmt(r.result.litres,2))+'</b><span>'+r.ticks.length+' shots</span>'
    press(b,j===who)
  })
  put('pair',twin?'Twin '+pad(other())+' · '+fmt(volume(cases[other()])):index<8?'Switch camera':index<12?'Same endpoints →':'Next blink →')
  const explain=index<8?'Compare cameras. The framing and reflections change while the same water follows the same path.':
    index<12?'Watches 09–12 have identical first and last images. Intermediate bearings distinguish zero, one, minus two and two whole turns.':
    index<16?'The fleck disappears for a single exposure. Nearby sightings still constrain the motion enough to count the turns.':
    index<18?'The floating fleck is absent. The moving light is independent of water speed.':
    index<20?'Without a fixed marker, camera rotation can hide the direction of flow.':
    'From 5 to 7 seconds, half a turn in either direction fits the evidence. Both paths end at the same bearing, 120 L apart.'
  put('meaning',(twin?'Gold shows this watch. Dashes show its twin. ':'')+explain)
  put('method',names[who]+' · '+bearings[who])
  put('reason',record().result.reason)
  put('evidence',JSON.stringify({shotOrderSeconds:record().ticks.map(t=>t/2),agentEvidenceInTicks:record().result.evidence,absoluteErrorLitres:record().error},null,2))
}
function go(i,frame=0){
  stop()
  index=(i+cases.length)%cases.length
  for(const id of ['observed','stats','jump','save','overlay','play'])el(id).hidden=trial
  document.querySelector('footer').hidden=trial
  el('personal').hidden=!trial
  el('guess').value=''
  put('error','')
  press(el('replay'),!trial)
  press(el('try'),trial)
  press(el('overlay'),marks)
  put('overlay',marks?'Hide bearings':'Mark bearings')
  el('pick').value=index
  cases.forEach((_,j)=>{
    el('pick').options[j].textContent=trial?'Watch '+pad(j):pad(j)+' · '+groups[j]
    const b=el('cases').children[j]
    press(b,j===index)
    b.className=j>=16?'twins':''
    b.title=groups[j]
  })
  if(!trial)review()
  expose(trial?memo[index].last:frame)
}
function submit(unknown){
  const n=el('guess').valueAsNumber
  if(!unknown&&!Number.isFinite(n)){put('error','Enter a signed number or withhold.');return}
  const message=unknown?(index>=16?'Withholding was justified.':'The photographs allow a measurement.'):
    index>=16?'The same photographs support another answer.':Math.abs(n-volume(cases[index]))<=2?'Within tolerance.':'Outside the 2 L tolerance.'
  memo[index].answer='You '+(unknown?'withheld':'estimated '+fmt(n))+' after '+memo[index].seen.size+' shots. '+message
  trial=false
  go(index,k)
}
el('try').onclick=()=>{trial=true;marks=false;go(index)}
el('replay').onclick=()=>{trial=false;go(index,k)}
el('prev').onclick=()=>go(index-1)
el('next').onclick=()=>go(index+1)
el('pick').onchange=e=>go(+e.target.value)
el('jump').onclick=()=>go(20,10)
el('pair').onclick=()=>go(other(),k)
el('answer').onclick=()=>submit(false)
el('unknown').onclick=()=>submit(true)
el('guess').onkeydown=e=>{if(e.key==='Enter')submit(false)}
el('overlay').onclick=()=>{marks=!marks;go(index,k)}
el('play').onclick=()=>{
  if(timer)return stop()
  const frames=record().ticks.slice().sort((a,b)=>a-b)
  let i=0
  put('play','Pause')
  expose(frames[i++])
  timer=setInterval(()=>{
    expose(frames[i++])
    if(i>=frames.length)stop()
  },650)
}
function dialog(title,content){
  stop()
  put('heading',title)
  put('body',content)
  el('dialog').showModal()
  el('dialog').scrollTop=0
}
el('brief').onclick=()=>dialog('Field assignment',brief.replace(/^# .*\n/,'').trim()+'\n\nReplay shows the recorded decisions. The graph and optional bearing guides come from the simulator and were hidden from every instrument. Playback orders requested shots by time. Inspect measurements for the actual query order.')
el('notes').onclick=()=>dialog('Agent '+names[who]+' · field notes',notes[who].replace(/^# .*\n/,'').trim())
el('close').onclick=()=>el('dialog').close()
el('save').onclick=()=>{
  const a=document.createElement('a')
  a.download='Lantern-Channel-Evidence.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify({ledger,stats,notes,brief,truthLitres:cases.map(volume)},null,2)],{type:'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
window.addEventListener('resize',plot)
go(index)
