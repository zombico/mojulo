const el=id=>document.getElementById(id)
const text=(id,t)=>el(id).textContent=t
const fmt=(n,d=2)=>n===null?'—':(Math.abs(n)<.5*10**(-d)?0:n).toLocaleString('en-US',{maximumFractionDigits:d})
const groups={spacing:'01  /  Crossing gaps',area:'02  /  Signed area',balance:'03  /  Balance',width:'04  /  Band width'}
const methods={
  spacing:'Each dot marks an upward crossing of the selected midline. The reading averages the gaps between crossings, with linear interpolation. Compare the extremes to see whether gaps are uniform.',
  area:'Trapezoids integrate the sampled trace between the markers. The residual compares this sum with the endpoint change of an independently recorded position or primitive.',
  balance:'The reading is final store minus starting store. The residual is net entry minus exit minus this change. The boundary determines which transfers count.',
  width:'Starting at the centre, search both ways for the first samples below the threshold. Interpolate within those two brackets. The sampling bounds assume one edge per bracket. They exclude model error.'
}
let pixels,pitch,study,s,index,a,b,k,reading,low,high,columns,coarse=false,drift=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
const nav=document.querySelector('nav')
function button(parent,name,fn){
  const btn=document.createElement('button')
  btn.textContent=name;btn.onclick=fn;parent.append(btn)
  return btn
}
for(const [group,title] of Object.entries(groups)){
  const header=document.createElement('small');header.textContent=title;nav.append(header)
  for(const t of studies.filter(d=>d.runs[0].tool===group)){
    const btn=button(nav,t.title,()=>choose(t))
    btn.dataset.id=t.id
  }
}
function choose(t){
  study=t
  for(const n of nav.querySelectorAll('button'))n.setAttribute('aria-pressed',n.dataset.id===t.id)
  el('settings').replaceChildren()
  t.runs.forEach((r,j)=>button(el('settings'),r.setting,()=>setRun(j)))
  text('title',t.title);text('question',t.question)
  a=0;b=t.runs[0].x.length-1;k=Math.round(b*.32)
  el('a').max=b-1;el('b').max=b;el('cursor').max=b
  setRun(1)
}
function setRun(j){
  index=j;s=study.runs[j]
  Array.from(el('settings').children).forEach((node,i)=>node.setAttribute('aria-pressed',i===j))
  text('tag',s.evidence+'  /  '+s.setting)
  text('axes',s.frame+'  ·  '+s.yu)
  text('limit',s.limit);text('method',methods[s.tool]);text('source',s.source)
  const y=study.runs.flatMap(run=>run.y)
  const min=Math.min(...y),max=Math.max(...y),pad=Math.max(.00001,(max-min)*.16)
  low=min-pad;high=max+pad
  paint();update()
}
function update(){
  const saved=report(study,index,a,b)
  reading=saved.current
  const r=reading
  const eye=witness(s,pixels,pitch,a,b)
  text('imageValue',eye.value==null?'Unresolved':fmt(eye.value,3)+' '+s.unit)
  text('status',eye.ok?'Trace verified against '+s.x.length+' samples':'Trace mismatch · readings held fixed')
  el('status').className=eye.ok?'':'bad'
  text('scaninfo','Max error '+fmt(eye.maxError)+' px  ·  '+fmt(pitch,5)+' '+s.yu+' per px'+(eye.missing?'  ·  '+eye.missing+' missing':''))
  text('quantity',({spacing:'Mean crossing gap',area:'Signed integral',balance:'Change in store',width:'Central width'})[s.tool])
  el('score').innerHTML=r.value===null?'Unresolved':fmt(r.value,3)+' <span>'+s.unit+'</span>'
  const rows=[]
  const add=(label,value,d=3)=>rows.push([label,typeof value==='string'?value:fmt(value,d)])
  if(r.reason)text('limit',r.reason+' '+s.limit)
  else text('limit',s.limit)
  add(study.runs[0].setting,saved.reference.value)
  add('Difference',saved.delta)
  if(r.min!=null){
    add(s.tool==='width'?'Sampling bounds':'Gap range',fmt(r.min,3)+' – '+fmt(r.max,3))
    add(s.tool==='width'?'Threshold':'Crossings',s.tool==='width'?r.level:r.marks.length)
  }
  if(r.reference!=null)add('Endpoint change',r.reference)
  if(r.entered!=null){add('Net entry',r.entered);add('Exit',r.left)}
  if(r.residual!=null)add('Residual',r.residual,6)
  el('results').replaceChildren()
  for(const [name,value] of rows){
    const row=document.createElement('div');row.className='row'
    const num=document.createElement('b');num.textContent=value
    row.append(name,num);el('results').append(row)
  }
  el('a').value=a;el('b').value=b
  text('first',fmt(s.x[a],3)+' '+s.xu);text('last',fmt(s.x[b],3)+' '+s.xu)
  frame()
}
function paint(){
  const canvas=el('trace'),n=s.x.length
  const w=canvas.width=Math.max(1100,n*2+1),h=canvas.height=coarse?72:288
  const c=canvas.getContext('2d',{willReadFrequently:true})
  c.fillStyle='#0b1b21';c.fillRect(0,0,w,h)
  for(let i=1;i<20;i++){c.fillStyle='#183038';c.fillRect(Math.round(i*w/20),0,1,h)}
  for(let i=1;i<6;i++)c.fillRect(0,Math.round(i*h/6),w,1)
  const base=s.x[0],length=s.x.at(-1)-base
  columns=s.x.map(x=>Math.round((w-1)*(x-base)/length))
  const ys=s.y.map(y=>Math.floor((high-y)/(high-low)*h)+(drift?8:0))
  if(low<=0&&high>=0){
    c.fillStyle='#547074';c.fillRect(0,Math.round(h*high/(high-low)),w,1)
  }
  c.strokeStyle='#41928b';c.lineWidth=coarse?1.15:3.5;c.beginPath()
  columns.forEach((x,i)=>c.lineTo(x+.5,ys[i]+.5));c.stroke()
  // Paint marks as part of the trace. Only these are eligible for the vertical readback.
  c.fillStyle='#5af7cc'
  const radius=coarse?0:2
  columns.forEach((x,i)=>c.fillRect(x,ys[i]-radius,1,2*radius+1))
  pixels=scan(c.getImageData(0,0,w,h).data,w,h,columns,low,high)
  pitch=(high-low)/h
  text('density',coarse?'Coarse scale':'Fine scale')
  text('drift',drift?'Restore trace':'Shift trace 8 px')
  el('drift').setAttribute('aria-pressed',drift)
  el('xaxis').replaceChildren()
  for(let j=0;j<=4;j++){
    const sp=document.createElement('span')
    sp.textContent=fmt(base+length*j/4)+(j===4?' '+s.xu:'')
    el('xaxis').append(sp)
  }
}
function size(){
  for(const id of ['guides','picture']){
    const canvas=el(id)
    canvas.width=Math.round(canvas.clientWidth*2);canvas.height=Math.round(canvas.clientHeight*2)
  }
  frame()
}
function frame(){
  if(!s||!reading)return
  el('cursor').value=k;text('clock',fmt(s.x[k],3)+' '+s.xu)
  depict(el('picture').getContext('2d'),s,k,reading)
  const canvas=el('guides'),c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  const px=x=>3+(w-6)*(x-s.x[0])/(s.x.at(-1)-s.x[0])
  const py=y=>(high-y)/(high-low)*h
  c.clearRect(0,0,w,h)
  const A=px(s.x[a]),B=px(s.x[b])
  c.fillStyle='#050c12a6';c.fillRect(0,0,A,h);c.fillRect(B,0,w-B,h)
  if(s.tool==='area'){
    c.beginPath();c.moveTo(A,py(0))
    for(let j=a;j<=b;j++)c.lineTo(px(s.x[j]),py(s.y[j]))
    c.lineTo(B,py(0));c.fillStyle='#55eec32b';c.fill()
  }
  if(reading.marks){
    c.fillStyle='#f4c07790';c.fillRect(A,py(reading.level),B-A,2)
    c.fillStyle='#ffce85'
    for(const x of reading.marks){c.beginPath();c.arc(px(x),py(reading.level),7,0,Math.PI*2);c.fill()}
  }
  c.fillStyle='#f3fafb99';c.fillRect(px(s.x[k]),0,2,h)
  for(const [x,col] of [[A,'#ffc884'],[B,'#88ffde']]){
    c.fillStyle=col;c.fillRect(x-2,0,4,h);c.fillRect(x-8,0,16,16)
  }
  c.font='21px monospace';c.fillStyle='#d4e1e4'
  c.fillText(fmt(high,2),18,24);c.fillText(fmt(low,2),18,h-9)
}
el('motion').onclick=()=>{paused=!paused;text('motion',paused?'Play':'Pause')}
text('motion',paused?'Play':'Pause')
el('cursor').oninput=e=>{if(!paused)el('motion').click();k=+e.target.value;frame()}
el('a').oninput=e=>{a=Math.min(+e.target.value,b-1);update()}
el('b').oninput=e=>{b=Math.max(+e.target.value,a+1);update()}
el('reset').onclick=()=>{a=0;b=s.x.length-1;update()}
el('density').onclick=()=>{coarse=!coarse;paint();update()}
el('drift').onclick=()=>{drift=!drift;paint();update()}
const track=el('tracebox')
let moving=''
function move(e){
  if(!moving)return
  const box=track.getBoundingClientRect()
  const j=Math.max(0,Math.min(s.x.length-1,Math.round((e.clientX-box.left)/box.width*(s.x.length-1))))
  if(moving==='?')moving=Math.abs(j-a)<Math.abs(j-b)?'a':'b'
  if(moving==='a')a=Math.min(j,b-1)
  else b=Math.max(j,a+1)
  update()
}
track.onpointerdown=e=>{track.setPointerCapture(e.pointerId);moving='?';move(e)}
track.onpointermove=move
track.onlostpointercapture=()=>moving=''
el('save').onclick=()=>{
  const data=report(study,index,a,b),link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.download='Ruler-'+study.id+'.json';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
choose(studies.find(t=>t.id==='star'))
size()
new ResizeObserver(size).observe(el('stage'))
window.addEventListener('resize',size)
let last=performance.now(),fraction=0
function loop(now){
  if(!paused&&now-last>1000/35){
    fraction+=s.x.length*Math.min(now-last,100)/9000
    k=(k+Math.floor(fraction))%s.x.length
    fraction%=1
    frame();last=now
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
