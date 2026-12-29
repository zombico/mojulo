const $=id=>document.getElementById(id)
const put=(id,t)=>$(id).textContent=t
const fmt=(v,d=3)=>v===null?'—':v.toLocaleString('en-US',{maximumFractionDigits:d})
const names={
  uniform:['Equal shares','Spread extra blocks evenly. Any remainder goes to the first studies in table order. This policy needs no calibration.'],
  appearance:['Visual accuracy','Minimise the average squared vertical error of plotted marks, measured as a fraction of plot height. Every study has equal weight.'],
  transfer:['Earlier calibration','Use the first setting to predict where detail will help after the experiment changes. Only the earlier calibration informs this choice.'],
  local:['Fresh calibration','Use eight pilot positions at the current setting to decide where extra rows prevent missed measurements. Score on 32 new positions.'],
  ceiling:['Hindsight ceiling','An evaluator that has seen all 32 test positions chooses the best allocation for them. This gives an upper bound for this test only.']
}
let strategy='local',selected=4,phase=0,pages=8,factor=1,scored
let stopped=matchMedia('(prefers-reduced-motion: reduce)').matches
const pretty=n=>fmt(n,Math.abs(n)<.001?6:Math.abs(n)<.01?5:3)
function btn(parent,title,click,active=false){
  const b=document.createElement('button')
  b.textContent=title;b.onclick=click;b.classList.toggle('active',active)
  b.setAttribute('aria-pressed',active)
  parent.append(b)
  return b
}
function draw(){
  pages=+$('budget').value;factor=+$('factor').value
  scored=results(data,pages,factor)
  put('cost',fmt((8+pages)*plan.rows[0]*plan.width)+' cells / render')
  put('blockLabel',pages)
  $('policies').replaceChildren()
  for(const [key,r] of Object.entries(scored)){
    const b=btn($('policies'),'',()=>{strategy=key;draw()},key===strategy)
    b.innerHTML=names[key][0]+'<div><b>'+r.hits+'</b><span> / '+r.total+' passed</span></div><div class="bar"><i style="width:'+100*r.hits/r.total+'%"></i></div>'
  }
  const r=scored[strategy]
  put('headline',names[strategy][0])
  put('coverage',r.robust+' of 8 passed every test')
  put('policyInfo',names[strategy][1])
  $('rows').replaceChildren()
  data.test.forEach((row,i)=>{
    const tr=document.createElement('tr')
    const score=r.scores[i],mode=r.modes[i],ok=score.passes===score.count
    tr.classList.toggle('selected',selected===i)
    const blocks=[0,1,2].map(j=>'<i class="'+(j<=mode?'on':'')+'"></i>').join('')
    tr.innerHTML='<td></td><td><div class="level">'+blocks+'<span>'+plan.rows[mode]+'</span></div></td><td>'+pretty(row.tolerance*factor)+' '+row.unit+'</td><td>'+pretty(score.worst)+'</td><td class="'+(ok?'pass':'bad')+'">'+score.passes+'/32</td>'
    tr.onclick=()=>{selected=i;draw()}
    btn(tr.cells[0],row.title,e=>{e.stopPropagation();tr.onclick()},selected===i)
    $('rows').append(tr)
  })
  const values=data.test[selected].offers[r.modes[selected]]
  phase=values.reduce((best,p,j)=>p.error>values[best].error?j:best,0)
  bars();bill();sketch()
}
function bars(){
  const r=scored[strategy],mode=r.modes[selected],row=data.test[selected]
  const tier=row.offers[mode],tol=row.tolerance*factor
  const max=Math.max(tol,...tier.map(p=>p.error))*1.14
  const base=$('bars')
  base.replaceChildren()
  base.style.setProperty('--target',tol/max*100+'%')
  tier.forEach((p,i)=>{
    const b=btn(base,'',()=>{phase=i;bars()},i===phase)
    b.title='Position '+(i+1)+' · '+pretty(p.error)+' '+row.unit
    b.setAttribute('aria-label',b.title)
    b.innerHTML='<i class="'+(p.error>tol?'fail':'')+'" style="height:'+Math.max(3,p.error/max*100)+'%"></i>'
  })
  const s=traces[selected],range=ranges[selected]
  const test=inspect(s,render(s,range,mode,plan.withheld[phase]))
  const sample=tier[phase]
  if(test.value!==sample.value)throw Error('Raster replay diverged')
  put('badge',row.title+'  /  illustration')
  put('study',row.question)
  put('setting',row.setting)
  put('detailText','Grid position '+(phase+1)+' of 32. Each bar shows the absolute error in '+row.unit+'.')
  put('truth',pretty(row.reference.value))
  put('pixels',pretty(test.value))
  put('error',pretty(sample.error)+' '+row.unit)
  const passed=sample.error!==null&&sample.error<=tol
  $('error').className=passed?'pass':'bad'
  let note=''
  if(s.id==='hydro'){
    const pitch=(range.high-range.low)/plan.rows[mode]
    note='One row spans '+fmt(pitch)+' m³. Rounding at both ends can change the answer by '+endpointBound(row.reference.value,pitch).map(v=>fmt(v)).join(' or ')+' m³.'
  }else if(s.tool==='area'){
    note='The largest error over all vertical offsets is about '+pretty(followup.bounds[selected][mode])+' '+s.unit+' using a piecewise linear calculation.'
  }else if(s.tool==='width'){
    note='Source edge brackets alone allow '+fmt(row.reference.min)+' to '+fmt(row.reference.max)+' '+s.unit+'. Extra vertical detail cannot narrow those horizontal brackets.'
  }else if(s.id==='star'){
    note='The mean hides gaps of '+fmt(row.reference.min)+'° to '+fmt(row.reference.max)+'°. The instrument measures phase.'
  }else note=s.limit
  put('verdict',(passed?'Within tolerance. ':'Outside tolerance. ')+note)
  put('scope',s.limit+'  Source · '+s.source)
}
function bill(){
  const count=+$('frames').value,q=invoice(data.pilot,pages,factor,count)
  if(q.total===null){
    put('invoice','Withhold the full set. No available resolution passed every pilot for '+q.unsupported.map(id=>data.test.find(r=>r.id===id).title).join(', ')+'.')
    put('audit','The best hindsight allocation at this budget meets '+scored.ceiling.hits+' of 256 checks.')
    return
  }
  const smaller=grade(data.test,q.modes,factor),dense=grade(extra,q.modes,factor)
  const problems=extra.filter((row,i)=>dense.scores[i].passes<257).map(row=>row.title)
  const total=q.upfront+(8+pages)*count
  const policyCost=strategy==='uniform'?q.cap:total
  put('invoice','The cheapest plan that satisfied every pilot costs '+q.upfront+' calibration blocks + '+q.perFrame+' blocks per render. At '+count+' renders it uses '+fmt(q.total)+' of '+fmt(q.cap)+' blocks. '+(q.breakEven?'It fits from render '+q.breakEven+' onward.':'It never repays the setup cost at this budget.'))
  put('audit','The pilot plan passes '+smaller.hits+'/256 checks, then '+fmt(dense.hits)+'/'+fmt(dense.total)+' on a denser grid.'+(problems.length?' Misses occur in '+problems.join(' and ')+'.':'')+' '+(strategy==='ceiling'?'Hindsight is an evaluation bound.':names[strategy][0]+' uses '+fmt(policyCost)+' blocks including setup.'))
}
let t=.99,last=performance.now()
function sketch(){
  if(!scored)return
  const c=$('view'),s=traces[selected],d=Math.min(devicePixelRatio,2)
  const w=Math.round(c.clientWidth*d),h=Math.round(c.clientHeight*d)
  if(!w||!h)return
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  depict(c.getContext('2d'),s,Math.floor(t*s.x.length),data.test[selected].reference)
}
function loop(now){
  if(!stopped&&now-last>40){
    t=(t+Math.min(100,now-last)/11000)%1;last=now;sketch()
  }
  requestAnimationFrame(loop)
}
$('pause').onclick=()=>{stopped=!stopped;put('pause',stopped?'Play':'Pause')}
put('pause',stopped?'Play':'Pause')
$('budget').oninput=draw
$('factor').onchange=draw
$('frames').onchange=bill
$('reset').onclick=()=>{
  $('budget').value=8;$('factor').value=1;$('frames').value=32;selected=4;strategy='local';draw()
}
$('save').onclick=()=>{
  const record={version:plan.version,pages,factor,scored,quote:invoice(data.pilot,pages,factor,+$('frames').value),
    frames:+$('frames').value,selected:data.test[selected].id,strategy,phase,
    studies:data.test.map(({id,setting,unit,tolerance,reference})=>({id,setting,unit,tolerance:tolerance*factor,value:reference.value}))}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}))
  link.download='Precision-comparison.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
window.addEventListener('resize',sketch)
const proof=followup
for(const [key,name] of [['uniform','Equal shares'],['guarded','Calibrated + bounds']]){
  const r=proof[key],tr=document.createElement('tr')
  tr.innerHTML='<td>'+name+'</td><td>'+(key==='uniform'?0:proof.upfront)+'</td><td>'+(key==='uniform'?16:proof.perFrame)+'</td><td>'+fmt(proof.total)+'</td><td>'+fmt(r.rms*100,3)+'%</td><td>'+fmt(r.hits)+' / '+fmt(r.total)+'</td>'
  $('proof').append(tr)
}
put('allocation',data.test.map((row,i)=>row.title+' '+plan.rows[proof.guarded.modes[i]]).join('  ·  '))
draw();requestAnimationFrame(loop)
