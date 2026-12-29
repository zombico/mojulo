const $=id=>document.getElementById(id)
const put=(id,s)=>$(id).textContent=s
const press=(b,state)=>b.setAttribute('aria-pressed',String(state))
const palette=[[30,167,145],[241,105,48],[129,112,225]]
const jobNames=['Laundry','Leaves','Grove']
const titles=['First design','Changed world','Successor','Recheck']
const goals=['Fold and stack five garments. Stay below 315 mm and within the 24% mesh extension limit.','Collect all 60 units of leaves from six strips with no material missing.','Reach a view of a coded target 40 m away. Read it using local observations.']
const changed=['The receiving tray opens once every seven ticks.','Rain binds half the leaves again after the first loosening pass.','A canopy closes the upper path across rows 5–7.']
const lab=data.all
let job=0,phase=0,lineage=0,spread=1,yaw=-.62,tilt=.49,timer=null
const revised=p=>p>=2,intervened=p=>p===1||p===2
const entry=(n,p=phase)=>lab[(revised(p)?3:0)+n]
const get=(n,j=job,p=phase)=>entry(n,p).pairs[j].pair[intervened(p)?'trial':'reference'].result
const letter=i=>'ABC'[i]
const status=r=>r.pass?'Pass':r.why==='HOLD'?'Hold':r.why==='time limit'?'Timeout':'Unmet'
const button=(parent,name,fn)=>{
  const b=document.createElement('button')
  b.textContent=name
  b.onclick=fn
  $(parent).append(b)
  return b
}
function pop(heading,content){
  stop();put('heading',heading);put('text',content);$('dialog').showModal();$('dialog').scrollTop=0
}
function drawAll(quick=false){
  for(let i=0;i<3;i++)render($('body'+i),get(i).design.parts,palette[i],yaw,tilt,spread,quick)
}
function turn(c){
  let prev
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);prev=[e.clientX,e.clientY]}
  c.onpointermove=e=>{
    if(!prev)return
    yaw+=(e.clientX-prev[0])*.012
    tilt=clamp(tilt+(e.clientY-prev[1])*.01,.08,1.50)
    prev=[e.clientX,e.clientY]
    drawAll(true)
  }
  c.onlostpointercapture=()=>{prev=null;drawAll()}
  c.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    yaw+=(e.key==='ArrowLeft'?-.2:e.key==='ArrowRight'?.2:0)
    tilt=clamp(tilt+(e.key==='ArrowUp'?.13:e.key==='ArrowDown'?-.13:0),.08,1.5)
    drawAll()
  }
}
function gallery(){
  document.body.className='sheet'
  for(let j=0;j<4;j++)for(let i=0;i<3;i++){
    const r=get(i,Math.min(2,j),j===3?2:0),f=document.createElement('figure')
    f.innerHTML='<canvas></canvas><figcaption class="row"><b><span class="letter">'+letter(i)+'</span><span></span></b><span class="tag">'+(j===3?'Under canopy':jobNames[j])+' · '+r.ticks+' ticks</span></figcaption>'
    f.querySelector('b span:last-child').textContent=r.design.name
    $('matrix').append(f)
    render(f.querySelector('canvas'),r.design.parts,palette[i],-.68,j===0?.62:.39)
  }
}
function refresh(){
  stop()
  for(const [i,b] of [...$('jobs').children].entries())press(b,i===job)
  for(const [i,b] of [...$('phase').children].entries())press(b,i===phase)
  press($('spread'),spread!==1)
  const count=jobs.reduce((n,_,j)=>n+[0,1,2].filter(i=>get(i,j).pass).length,0)
  put('total',count+' / 9')
  $('brief').innerHTML='<strong>'+goals[job]+'</strong> &nbsp; '+(intervened(phase)?changed[job]:phase===3?'Back in the original world, with the successor’s design.':'')+' &nbsp; <small>'+data.protocol.ticks[job]+' ticks available</small>'
  $('cards').replaceChildren()
  for(let i=0;i<3;i++){
    const r=get(i),d=r.design,article=document.createElement('article')
    article.innerHTML='<div class="art"><canvas tabindex="0" id="body'+i+'" aria-label="Rotate body '+letter(i)+'"></canvas><small>'+letter(i)+' &nbsp; / &nbsp; '+d.parts.length+' shapes</small></div><div class="info"><div class="row"><h3></h3><span class="pill '+(r.pass?'':'fail')+'">'+status(r)+' · '+r.ticks+' ticks</span></div><p></p><div class="row"><span class="tag">'+r.points+' / 12 build points</span><button>Inspect '+letter(i)+'</button></div></div>'
    article.querySelector('h3').textContent=d.name
    article.querySelector('p').textContent=d.principle
    article.querySelector('button').onclick=()=>{lineage=i;inspect();if(innerWidth<736)$('detail').scrollIntoView()}
    $('cards').append(article)
    turn($('body'+i))
  }
  drawAll();inspect()
}
function inspect(){
  stop()
  const r=get(lineage),d=r.design,k=d.kit
  for(const [i,article] of [...$('cards').children].entries()){
    article.classList.toggle('active',i===lineage)
    press(article.querySelector('button'),i===lineage)
  }
  put('name',d.name)
  put('kind','Line '+letter(lineage)+'  /  '+titles[phase])
  put('limits',d.limit)
  const list=job===0?['Fixed folds '+(k.stations.join(', ')||'none'),k.movers+' mobile contact'+(k.movers===1?'':'s'),k.retain?'passive grip':'active grip',k.transfer?'dedicated transfer':'shared transfer',k.gap+' mm gap']:
    job===1?[k.span+' strips per pass',k.shared?'shared head':'separate heads','release → carry → collect']:
    [k.high?'upper level':'lower level','sensor radius '+k.range+(k.range===1?' cell':' cells'),'read range '+k.view+(k.view===1?' cell':' cells'),k.diagonal?'eight directions':'four directions']
  put('kit',list.join('  ·  '))
  $('readout').innerHTML=[['Bench calls',entry(lineage).log.length+' / 16'],['Build points',r.points+' / 12'],['Ticks',r.ticks+' / '+data.protocol.ticks[job]]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')
  put('label',jobNames[job]+'  /  State after each decision')
  $('outcome').className='pill'+(r.pass?'':' fail')
  put('outcome',r.why)
  $('tick').max=r.ticks
  $('tick').value=r.ticks
  trace()
}
const action=c=>Array.isArray(c)?job===0?'Fold '+c.join(' + '):job===1?c[0]+' · strips '+(c[1]+1)+'–'+(c[1]+c[2]):c[0]==='report'?'Read '+c[1]:'Move ('+c.join(', ')+')':c
function trace(){
  const n=+$('tick').value,r=get(lineage)
  const s=n===r.ticks?r.state:r.steps[n].before
  const canvas=$('trace'),w=canvas.clientWidth,h=canvas.clientHeight
  canvas.width=w*2;canvas.height=h*2
  const ctx=canvas.getContext('2d');ctx.scale(2,2)
  const mint='#73e4c1',gold='#ffbe6a',blue='#69baf4',faint='#2c4951',ink='#e4eeeb'
  const box=(x,y,b,l,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,b,l)}
  const text=(str,x,y,c=ink,size=12)=>{
    ctx.font='500 '+size+'px system-ui';ctx.fillStyle=c;ctx.fillText(str,x,y)
  }
  const circle=(x,y,d,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,d,0,2*PI);ctx.fill()}
  put('clock',n+' / '+r.ticks)
  put('command',n?action(r.steps[n-1].c):'Initial state')
  if(job===0){
    const x=w*.23,y=75
    text('Fold sequence',10,21)
    if(s.stacked<5){
      box(x-28,y-32,56,70,mint)
      if(!s.done.includes('W'))box(x-59,y-32,29,45,gold)
      if(!s.done.includes('E'))box(x+30,y-32,29,45,gold)
      if(!s.done.includes('S'))box(x-28,y+40,56,26,blue)
      for(const edge of s.done){
        if(edge==='S')box(x-27,y+8,54,29,blue)
        else box(x+(edge==='W'?-26:1),y-30,25,39,gold)
      }
    }else text('All delivered',x-35,y+20,mint)
    text(s.done.join(' · ')||'—',x-20,164)
    const l=w*.51
    text('Stack  '+s.depth.toFixed(1)+' mm',l,21)
    for(let i=0;i<5;i++)box(l,134-23*i,w*.41,20,i<s.stacked?mint:faint)
    text('315 mm limit',l,39,gold,11)
    box(l,41,w*.41,1,gold)
    put('measure',s.stacked+' / 5 packets')
  }else if(job===1){
    const unit=(w-42)/6
    for(let j=0;j<6;j++){
      let y=135;box(15+j*unit,35,unit*.81,100,faint)
      for(const [arr,color] of [[s.bound,gold],[s.loose,blue],[s.row,mint]]){
        const dy=10*arr[j];box(15+j*unit,y-dy,unit*.81,dy,color);y-=dy
      }
      text(j+1,15+j*unit+unit*.37,153)
    }
    ;['Bound','Loose','In row'].forEach((v,i)=>text(v,15+i*(w-20)/3,20,[gold,blue,mint][i]))
    box(15,166,w-42,6,faint);box(15,166,(w-42)*s.collected/60,6,mint)
    put('measure',s.collected+' / 60 collected')
  }else{
    const u=Math.min(14.5,(w-30)/17),left=10
    const X=i=>left+(i+.5)*u,Y=j=>166-(j+.5)*u
    for(let i=0;i<=8;i++)for(let j=0;j<=10;j++){
      const b=blocked(i,j,s.high,intervened(phase))
      box(X(i)-u/2,Y(j)-u/2,u-1,u-1,b?'#b67446':faint)
    }
    const path=[...r.steps.slice(0,n).map(t=>t.before),s]
    ctx.strokeStyle=mint;ctx.lineWidth=2.4;ctx.beginPath()
    for(const p of path)ctx.lineTo(X(p.x),Y(p.z))
    ctx.stroke()
    circle(X(4),Y(10),u*.35,gold)
    circle(X(s.x),Y(s.z),u*.37,mint)
    const l=left+u*10
    text(s.high?'Upper level':'Lower level',l,32,ink,15)
    text('Target (4, 10)',l,60,gold)
    text('Sensor ('+s.x+', '+s.z+')',l,83,mint)
    text('Blocked cells',l,106,'#ffb474')
    text('Judge’s map',l,141,ink)
    text('Local view for pilot',l,159,'#b2c9cc',11)
    put('measure','4 m grid')
  }
}
function stop(){clearInterval(timer);timer=null;put('play','Replay')}
function init(){
  put('diag','In a separate check, moving only the original sensor to the lower level let the three unchanged controllers finish in '+data.diagnostic.map(r=>r.ticks).join(', ')+' ticks respectively. All successors chose wheels. This grid tests the path available to a point sensor. It cannot decide which chassis fits or moves best.')
  jobNames.forEach((name,i)=>button('jobs','0'+(i+1)+'  '+name,()=>{job=i;refresh()}))
  titles.forEach((name,i)=>button('phase',name,()=>{phase=i;refresh()}))
  $('spread').onclick=()=>{spread=spread===1?1.62:1;press($('spread'),spread!==1);drawAll()}
  $('reset').onclick=()=>{yaw=-.62;tilt=.49;spread=1;press($('spread'),false);drawAll()}
  $('tick').oninput=()=>{stop();trace()}
  $('play').onclick=()=>{
    if(timer)return stop()
    if(+$('tick').value===+$('tick').max)$('tick').value=0
    trace();put('play','Pause')
    timer=setInterval(()=>{
      $('tick').stepUp();trace()
      if(+$('tick').value>=+$('tick').max)stop()
    },430)
  }
  $('guide').onclick=()=>pop('Field assignment',data.field+'\n\nWorld changes after submissions were frozen\n\n'+data.protocol.changes.join('\n\n'))
  $('notes').onclick=()=>pop('Line '+letter(lineage)+' · notes',entry(lineage).notes)
  $('commands').onclick=()=>pop('Line '+letter(lineage)+' · '+jobNames[job],get(lineage).steps.map(t=>t.tick+'   '+action(t.c)).join('\n')+'\n\nIndependent check\n'+entry(lineage).pairs[job].audit[+intervened(phase)])
  $('meter').onclick=()=>pop('Simulation calls · all three jobs',entry(lineage).log.map(e=>e.call+'   '+e.job+'  ·  '+e.why+'  ·  '+e.ticks+' ticks').join('\n'))
  $('close').onclick=()=>$('dialog').close()
  $('export').onclick=()=>{
    const a=document.createElement('a')
    a.download='Robotics-01-evidence.json'
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const tr=document.createElement('tr')
    tr.innerHTML='<td>'+letter(i)+'</td><td>'+jobNames[j]+'</td>'+titles.map((_,p)=>{
      const r=get(i,j,p)
      return '<td>'+(r.pass?r.ticks+' ticks':status(r))+'</td>'
    }).join('')
    $('rows').append(tr)
  }
  refresh()
  window.addEventListener('resize',()=>{drawAll();trace()})
}
if(location.hash==='#sheet')gallery()
else init()
