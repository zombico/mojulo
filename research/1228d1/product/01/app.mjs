const el=id=>document.getElementById(id)
const put=(id,text)=>el(id).textContent=text
const press=(b,test)=>b.setAttribute('aria-pressed',String(!!test))
const fmt=(n,d=2)=>n===null?'Open':String(Number(n.toFixed(d))).replace('-','−')
const measure=r=>r.value===null?'Open':r.unit===''?r.value?'Yes':'No':fmt(r.value)+(r.unit==='°'||r.unit==='%'?'':' ')+r.unit
const controls={
  d4:[['width','Width',36,62,'mm'],['demand','Peak demand',5,22,'W'],['focal','Focal length',50,115,'px']],
  folder:[['width','Width',320,382,'mm'],['gap','Packet gap',[40,50,60,70],null,'mm'],['demand','Demand',20,45,'W']],
  keeper:[['width','Width',725,835,'mm'],['reach','Reach',96,128,'mm'],['demand','Head load',0,14,'W']]
}
const modules={d4:'Gimbal camera',folder:'Collector cassette',keeper:'Comb and blade'}
const views={d4:['Assembly','Camera','B2 core'],folder:['Assembly','Collector'],keeper:['Assembly','Head']}
const ids=Object.keys(data.products)
let id='d4',mode=0,version='B',role=3,yaw=-.56,tilt=.45,explosion=0,highlight=false,base,current,original,live,frame
const curPart=()=>data.changes[id].part
const presets={d4:[-.47,.48],folder:[-.59,.45],keeper:[-.58,.39]}
function button(parent,label,fn){
  const b=document.createElement('button')
  b.textContent=label;b.onclick=fn
  el(parent).append(b)
  return b
}
function dialog(title,content){
  put('title',title);put('prose',content);el('modal').showModal();el('modal').scrollTop=0
}
function draw(quick=false){
  const geo=assembly(id,current.parts,['assembly','module','core'][mode],explosion,highlight)
  render(el('scene'),geo,color.ocean,yaw,tilt,1,quick)
}
function drawNext(quick){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>draw(quick))
}
function restore(){
  ;[yaw,tilt]=presets[id]
  if(mode===1)yaw=-.34
  if(mode===2){yaw=-.33;tilt=.35}
  explosion=mode===2?.95:mode===1?.62:0
  el('slide').value=explosion*100
  highlight=false;press(el('focus'),false)
}
function choose(item){
  id=item;mode=0
  base=data.products[id]
  original=data.pairs[id].reference.result
  ;[...el('tabs').children].forEach((b,i)=>press(b,ids[i]===id))
  el('modes').replaceChildren()
  views[id].forEach((v,i)=>button('modes',v,()=>{mode=i;restore();refresh()}))
  restore()
  loadVersion('B')
}
function loadVersion(v){
  version=v;current=v==='B'?revise(base,data.changes[id]):base
  el('inputs').replaceChildren()
  for(const [key,label,min,max,unit] of controls[id]){
    const lab=document.createElement('label'),value=document.createElement('b')
    const input=document.createElement(Array.isArray(min)?'select':'input')
    if(Array.isArray(min))min.forEach(n=>input.add(new Option(n+' '+unit,n)))
    else{input.type='range';input.min=min;input.max=max;input.step=1}
    input.value=current.parts[curPart()][key]
    input.id='adjust-'+key
    input.setAttribute('aria-label',label)
    value.textContent=input.value+' '+unit
    lab.append(label,value,input);el('inputs').append(lab)
    input.oninput=()=>{
      current=revise(current,{part:curPart(),set:{[key]:Number(input.value)}})
      value.textContent=input.value+' '+unit
      version='Custom';refresh(true)
    }
    input.onchange=()=>drawNext(false)
  }
  refresh()
}
function gauge(){
  const w=el('bar').clientWidth,h=63,c=el('bar')
  c.width=w*2;c.height=h*2
  const g=c.getContext('2d');g.scale(2,2)
  const width=current.parts[curPart()].width,opening=width+live[3][0].value
  const within=width+live[1][0].value*2
  const max=Math.max(width,within,opening)
  const l=76,r=w-66,len=r-l
  g.font='12px system-ui'
  for(const [i,[name,v]] of [['Inside',within],['Module',width],['Opening',opening]].entries()){
    const y=12+i*20
    g.fillStyle='#deeaec';g.fillText(name,0,y)
    g.fillText(v+' mm',r+9,y)
    g.fillStyle=['#6595a3',width>opening?'#ffb477':'#7be6ce','#d0e1e5'][i]
    g.fillRect(l+(1-v/max)*len*.5,y-7,len*v/max,6)
  }
  g.strokeStyle='#f8fcff98';g.setLineDash([2,3])
  for(const sign of [-1,1]){
    const x=l+len/2+sign*len*opening/max/2
    g.beginPath();g.moveTo(x,1);g.lineTo(x,58);g.stroke()
  }
  const gap=opening-width
  put('headline',gap<0?fmt(-gap)+' mm too wide':gap===0?'Zero nominal clearance':fmt(gap)+' mm to spare')
  const side=live[1][0].value
  put('problem',side<0?'The module also exceeds the inside space by '+fmt(-side*2)+' mm.':
    'Inside clearance is '+fmt(side)+' mm per side. '+(gap<0?'The opening blocks a straight pull.':gap===0?'There is no allowance for tolerances.':'The full removal path is unverified.'))
}
function review(){
  for(const [i,b] of [...el('roles').children].entries())press(b,i===role)
  put('discipline',names[role])
  el('formulas').replaceChildren()
  const q=data.questions[disciplines[role]][id]
  live[role].forEach((r,j)=>{
    const block=document.createElement('div')
    const mark=r.status
    block.className='metric'
    const text=mark==='open'?'Open':version==='A'?'Original':mark==='revise'?'Recalculated':'Retained'
    const arg=r.paths.map((path,i)=>path+' = '+(typeof r.args[i]==='object'?'archive':r.args[i])).join(' · ')
    block.innerHTML='<small class="'+mark+'">'+text+'</small><h3></h3><b></b><p></p><p></p>'
    block.querySelector('h3').textContent=q[j]
    block.querySelector('b').textContent=(mark==='revise'?measure(original[role][j])+' → ':'')+measure(r)
    block.querySelector('p').textContent=r.formula
    block.lastChild.textContent=arg
    el('formulas').append(block)
  })
  const row=data.reviewers[role]
  const r=version==='A'?row.baseline[id]:row.revision[id]
  el('comment').replaceChildren()
  const label=document.createElement('small'),p=document.createElement('p')
  label.textContent=version==='Custom'?'User experiment · no reviewer decision':'Review '+version+' · '+names[role]
  p.textContent=version==='Custom'?'These are local calculations. The reviewer’s original findings apply only to the archived A and B records.':r.decision+(r.reason?' '+r.reason:'')
  el('comment').append(label,p)
}
function refresh(quick=false){
  press(el('before'),version==='A');press(el('after'),version==='B')
  ;[...el('modes').children].forEach((b,i)=>press(b,mode===i))
  el('focus').hidden=mode===2
  live=compute(id,current,original)
  put('current',modules[id]+'   /   '+(version==='Custom'?'Local edit':'Revision '+version))
  put('part',current.parts[curPart()].id)
  const note=id==='d4'?'The focal length changes the projected scene. Power is an assumed peak load.':id==='folder'?'Gap selects one of four archived trials. Changing the width does not run a new cloth simulation.':'Reach changes both ground clearance and the space needed to switch tools.'
  put('note',note)
  const group=live.flat()
  el('totals').innerHTML=['revise','retain','open'].map((s,i)=>'<div><b>'+group.filter(row=>row.status===s).length+'</b><small>'+['Recalculate','Carry over','Open'][i]+'</small></div>').join('')
  el('roles').replaceChildren()
  names.forEach((r,i)=>{
    const btn=button('roles',r,()=>{role=i;review()})
    const j=i===4&&id==='d4'?1:0,now=live[i][j]
    const v=document.createElement('span')
    v.className='value'+(now.status==='revise'?' dirty':'')
    v.textContent=(now.status==='revise'?measure(original[i][j])+' → ':'')+measure(now)+'  ›'
    btn.append(v)
  })
  put('source',current.intent)
  put('limits',current.sources)
  gauge();review();drawNext(quick)
}
function studio(){
  ids.forEach(key=>button('tabs',data.products[key].name,()=>choose(key)))
  el('before').onclick=()=>loadVersion('A')
  el('after').onclick=()=>loadVersion('B')
  el('home').onclick=()=>{restore();refresh()}
  el('focus').onclick=()=>{highlight=!highlight;press(el('focus'),highlight);drawNext(false)}
  const canvas=el('scene')
  let prev
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);prev=[e.clientX,e.clientY]}
  canvas.onpointermove=e=>{
    if(!prev)return
    yaw+=(e.clientX-prev[0])*.011;tilt=clamp(tilt+(e.clientY-prev[1])*.01,-1.4,1.5)
    prev=[e.clientX,e.clientY];drawNext(true)
  }
  canvas.onlostpointercapture=()=>{prev=null;drawNext(false)}
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    yaw+=e.key==='ArrowLeft'?-.25:e.key==='ArrowRight'?.25:0
    tilt=clamp(tilt+(e.key==='ArrowUp'?.15:e.key==='ArrowDown'?-.15:0),-1.4,1.5)
    drawNext(false)
  }
  el('slide').oninput=e=>{explosion=Number(e.target.value)/100;drawNext(true)}
  el('slide').onchange=()=>drawNext(false)
  el('close').onclick=()=>el('modal').close()
  el('prior').onclick=()=>{
    const r=data.reviewers[role]
    const prose=x=>x.decision+'\n\n'+x.evidence.map((s,i)=>(i+1)+'. '+s).join('\n')+(x.reason?'\n\n'+x.reason:'')
    dialog(names[role]+' · '+base.name,'A   /   Original\n'+prose(r.baseline[id])+'\n\nB   /   Replacement\n'+prose(r.revision[id]))
  }
  el('fields').onclick=()=>dialog(base.name+' · '+version,JSON.stringify(current,null,2))
  el('trial').onclick=()=>{
    const t=data.tally
    dialog('Five reviews of the same object','Five separate sessions of the same model each reviewed all three products in one discipline. They received a common record and specific questions. Their first answers were frozen before the replacements were shown.\n\nAcross three products and 45 questions\n\n'+t.revise+' recalculated      '+t.retain+' retained      '+t.open+' open\n\nAgreement with formula checks\nA values  '+t.baseline+'/45     B values  '+t.revision+'/45     Classifications  '+t.status+'/45\n\nEach number was checked to ±0.001 in its stated units. Open means the evidence cannot support the requested quantity. Judgments and aesthetic proposals were left unscored. The replacements are hypothetical and were deliberately sized to test different clearances. These are comparisons inside explicit models. Physical validation remains open.')
  }
  el('save').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify({study:data,selected:{id,version,current,live}},null,2)],{type:'application/json'}))
    a.download='Product-'+id+'-'+version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  window.addEventListener('resize',()=>{gauge();drawNext(false)})
  choose(id)
}
function poster(){
  document.body.className='print'
  for(const key of ids){
    const base=data.products[key],product=revise(base,data.changes[key])
    const rows=compute(key,product)
    const card=document.createElement('div');card.className='panel'
    card.innerHTML='<canvas></canvas><div class="card"><small>'+modules[key]+' · revision B</small><h2>'+product.name+'</h2><p>Inside &nbsp; +'+rows[1][0].value+' mm per side</p><b class="revise">Withdrawal &nbsp; '+measure(rows[3][0])+'</b></div>'
    el('trio').append(card)
    render(card.firstChild,assembly(key,product.parts,'assembly',0,false),color.ocean,...presets[key])
  }
}
if(location.hash==='#plate')poster()
else studio()
