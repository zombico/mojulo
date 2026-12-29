const $=id=>document.getElementById(id)
const put=(id,str)=>$(id).textContent=str
const press=(b,value)=>b.setAttribute('aria-pressed',String(value))
const option=(el,items,v)=>{
  el.replaceChildren(...items.map(([key,label])=>new Option(label,key)))
  el.value=v
}
const modes=[
  ['turn','θ','Turns'],['spacing','T','Period'],['area','∫','Signed area'],
  ['balance','Δ','Balance'],['width','↔','Width']
]
const headings=ledger.protocol.groups.flatMap(([s,n])=>Array(n).fill(s))
const pad=i=>String(i+1).padStart(2,'0')
const isTurn=()=>mode==='turn'
const nav=document.querySelector('nav')
const card=(tag,formula,work,info='')=>'<div class="step"><small>'+tag+'</small><div class="formula">'+formula+'</div><div class="work">'+work+'</div>'+(info?'<p>'+info+'</p>':'')+'</div>'
const key=(text,c,dash=false)=>'<span style="--c:'+c+'" class="'+(dash?'dashed':'')+'">'+text+'</span>'
function solution(metric,value,explain){
  put('metric',metric)
  put('value',value)
  put('explain',explain)
}
let borrowed=false,mode='turn',id='20',setting=0,reveal=false,focusGap=-1,exported
function chosen(){return studies.find(st=>st.id===id)}
function currentRun(){return ledger.entries[setting].results[+id]}
function setup(which){
  mode=which
  ;[...nav.children].forEach((b,i)=>press(b,modes[i][0]===mode))
  const opts=isTurn()?headings.map((name,i)=>[i,pad(i)+' · '+name]):
    studies.filter(st=>st.runs[0].tool===mode).map(st=>[st.id,st.title])
  id=isTurn()?'20':opts[0][0]
  option($('choose'),opts,id)
  selectStudy()
}
function selectStudy(){
  setting=id==='hydro'?1:0
  const opts=isTurn()?ledger.entries.map((e,i)=>[i,'Agent '+e.name.toUpperCase()]):
    chosen().runs.map((s,i)=>[i,s.setting])
  option($('setting'),opts,setting)
  reset()
}
function reset(){
  borrowed=false
  reveal=false
  focusGap=-1
  $('tape').hidden=!isTurn()
  $('calipers').hidden=isTurn()
  if(isTurn()){
    const n=currentRun().ticks.length
    $('gas').disabled=n===2
    $('gas').max=n
    $('gas').value=n
  }else{
    const last=chosen().runs[setting].x.length-1
    $('a').max=last-1
    $('b').max=last
    $('a').value=0
    $('b').value=last
  }
  render()
}
function photos(samples,gap){
  let list=samples
  if(gap){
    const {a,b}=gap
    const middle=samples.filter(p=>p.t>a.t&&p.t<b.t)
    list=[a,...(middle.length?[middle[Math.floor(middle.length/2)]]:[]),b]
  }
  $('photos').replaceChildren()
  $('photos').style.gridTemplateColumns='repeat('+list.length+',1fr)'
  for(const p of list){
    const f=document.createElement('figure'),c=document.createElement('canvas'),cap=document.createElement('figcaption')
    c.width=c.height=256
    c.getContext('2d').putImageData(new ImageData(photograph(cases[+id],p.k).data,256,256),0,0)
    cap.textContent=p.t+' s · '+(p.q===null?'No bearing':fmt(p.q*360,1)+'°')
    f.append(c,cap)
    $('photos').append(f)
  }
}
function showTurns(){
  const i=+id,r=currentRun(),n=+$('gas').value
  const samples=observations(r,n)
  const share=i>=20&&setting===1&&n===r.ticks.length
  $('extra').hidden=!share
  borrowed=borrowed&&share
  const extra=borrowed?observations(ledger.entries[0].results[i]).find(p=>p.k===20):null
  if(extra)samples.push(extra)
  samples.sort((a,b)=>a.t-b.t)
  const result=turns(samples)
  press($('borrow'),borrowed)
  put('borrow',borrowed?'Remove A’s reading':'Borrow A’s 10 s reading')
  put('shared',borrowed?'Combined evidence · A’s reading at 10 s rules out the extra reverse turn. The gap from 5 to 7 s remains ambiguous.':'What if B could use A’s tenth photograph? Test an extra bearing inside the gap from 8.5 to 12 s. The original score stays fixed.')
  const {p,gaps,answers,delta,error,paths}=result
  const missing=samples.filter(v=>v.q===null).length
  if(focusGap<0||focusGap>=gaps.length){
    focusGap=gaps.findIndex(g=>share&&!borrowed?g.a.t===8.5:g.offsets.length>1)
    if(focusGap<0)focusGap=gaps.findIndex(g=>g.offsets[0]!==0)
    if(focusGap<0)focusGap=0
  }
  const gap=gaps[focusGap]
  $('gap').hidden=!gap
  $('twin').hidden=i<16
  put('twin','Switch to twin '+pad(i^1))
  option($('gap'),gaps.map((g,j)=>[j,'Inspect '+g.a.t+'–'+g.b.t+' s'+(g.offsets.length>1?' · ambiguous':'')]),focusGap)
  const model=reveal?Array.from({length:241},(_,j)=>[j/20,120*(cases[i].turns(j/20)-cases[i].turns(0))]):[]
  put('topic','01   /   Circular motion   ·   Watch '+pad(i))
  put('title','Lantern Channel')
  put('question','How much water crossed a fixed point in 12 seconds?')
  put('reveal',reveal?'Hide model':'Reveal model')
  put('ylabel','Net transport   /   litres')
  put('stamp',n+' of '+r.ticks.length+' shots'+(borrowed?' + 1 borrowed':''))
  put('trail',r.ticks.slice(0,n).map(k=>k/2+' s').join(' → ')+(missing?'  ·  '+missing+' without a bearing':''))
  const legend=paths.length===2?key('Path 1',mint)+key('Path 2',amber):paths.length?key('Feasible paths',mint):reveal?'':key('Speed limits',amber,true)
  $('legend').innerHTML=legend+(model.length?key('Model  '+fmt(volume(cases[i]))+' L',white,true):'')
  put('caption',paths.length?(borrowed?'Combined A + B readings. ':'')+'Dots use measured bearings. Lines show possible motion between them. The shaded interval is shown below.':
    'The speed limit alone allows up to 3.6 turns in either direction.')
  turnGraph($('graph'),result,gap,model)
  photos(samples,gap)
  const count=answers.length
  const values=answers.map(a=>fmt(a.value,2))
  const more=n<r.ticks.length
  const explain=result.reason||(share&&!borrowed?'B stopped with two unresolved gaps. An extra reverse turn after 8.5 s is possible. Try adding A’s 10 s reading below.':more?'Add photographs to test which whole turns still fit.':count>1?
    'The fleck vanishes between 5 and 7 s. Half a turn either way gives the same next bearing.':
    'Only one whole-turn correction survives. The endpoint errors allow ±'+fmt(error,3)+' L around this estimate.')
  solution(borrowed?'A + B   /   Combined evidence':count===0?'Missing evidence':count===1?'Estimated volume':count+' possible turn counts',
    count===0?'No reading':count===1?values[0]+' L':count===2?values.join(' or ')+' L':count===3?values.join(', ')+' L':count+' alternatives',
    result.reason||explain)
  let html=card('01   /   Read the angle','q = (θ<sub>fleck</sub> − θ<sub>mark</sub>) / 360° &nbsp; mod 1',
    gap?'q('+gap.a.t+') = '+fmt(gap.a.q,5)+' · q('+gap.b.t+') = '+fmt(gap.b.q,5):'Missing reference or fleck',
    'Subtract the fixed marker’s angle to cancel camera roll. One turn is 360° clockwise.')
  if(gap){
    const {a,b,d,offsets,limit,err}=gap
    const jumps=offsets.map(v=>fmt(d+v,4)).join(' or ')
    html+=card('02   /   Test '+a.t+'–'+b.t+' s','|Δq + k| ≤ 0.30 Δt + ε',
      '|'+fmt(d,5)+' + k| ≤ '+fmt(limit,4)+' + '+fmt(err,5),
      'Over '+fmt(b.t-a.t)+' s, the possible changes are '+jumps+' turns. k is an integer. ε adds the two angle allowances.')
    html+=card('03   /   Count full turns','V = 120 (q₁₂ − q₀ + N)',
      '120 × ('+fmt(delta,6)+' + N) L<br>N ∈ { '+answers.map(a=>fmt(a.n)).join(', ')+' }',
      count>2?'Estimates in litres are '+values.join(', ')+'. Endpoint allowance ±'+fmt(error,3)+' L.':
      'N sums the integer shifts k across all gaps. Each extra turn adds 120 L.'+(count===2?' Endpoint allowance ±'+fmt(error,3)+' L.':''))
  }else{
    html+=card('02   /   Bound travel','|V| ≤ 120 × 0.30 × 12','−432 L ≤ V ≤ 432 L','Neither the coloured reflection nor the camera gives a reliable water speed.')
  }
  $('steps').innerHTML=html
  put('limits','A 120 L circular channel, constant cross-section, uniform flow and an ideal tracer. The rate is bounded by 0.30 turn/s. This viewer re-solves each prefix of the photographed evidence in the agent’s actual query order. It uses the rounded bearings and errors in the ledger. Prefix results are reconstructions. Estimates can differ from the original answer by less than 0.001 L. The optional model overlay supplies no data to the calculation.')
  put('source','Lantern Channel · unasked/1 · watch '+pad(i)+' · agent '+ledger.entries[setting].name.toUpperCase()+' · research/1228d1/science/unasked/record.json')
  exported={format:'science-math/turns-1',watch:i+1,agent:ledger.entries[setting].name,borrowed:extra?{from:'a',sample:extra}:null,ticks:r.ticks.slice(0,n),samples,focusGap,rateTurnsPerSecond:.30,litresPerTurn:120,result}
}
function showStudy(){
  const study=chosen(),s=study.runs[setting],a=+$('a').value,b=+$('b').value
  const rec=report(study,setting,a,b),r=rec.current
  const other=setting===0?1:0,alt=study.runs[other],ref=read(alt,a,b)
  const value=(v,unit=s.unit)=>v===null?'No reading':fmt(v,5)+' '+unit
  const number=modes.findIndex(v=>v[0]===mode)
  const difference=z=>fmt(z[b],5)+' − ('+fmt(z[a],5)+')'
  const metric={spacing:'Mean spacing',area:id==='flight'?'Vertical displacement':'Signed area',balance:'Change in storage',width:'Central width'}[mode]
  const resultInfo={
    spacing:'The ruler averages the distance between successive rising crossings.',
    area:id==='flight'?'Area above zero adds height. Area below zero subtracts it.':'Each strip adds its average height times its width.',
    balance:'Count only what crosses the boundary of the selected system.',
    width:'The two nearest threshold crossings enclose the central band.'
  }
  put('topic',pad(number)+'   /   '+modes[number][2]+'   ·   '+s.evidence)
  put('title',id==='calculus'?'Calculus':study.title)
  put('question',study.question)
  put('ylabel',s.frame+'  /  '+s.yu)
  put('reveal',reveal?'Hide comparison':'Compare settings')
  put('va',value(s.x[a],s.xu))
  put('vb',value(s.x[b],s.xu))
  traceGraph($('graph'),s,r,reveal?alt:null,a,b)
  $('legend').innerHTML=key(s.setting,mint)+(reveal?key(alt.setting,white,true):'')+
    (mode==='area'?key('Negative area',rose):mode==='balance'?key('Change in storage',amber,true):r.marks?key('Crossings',amber):'')
  put('caption','Horizontal axis in '+s.xu+'. White points mark the selected window. '+r.tape.count+' samples, maximum step '+fmt(r.tape.maxStep,5)+' '+s.xu+'.')
  $('compare').textContent=reveal?alt.setting+' gives '+value(ref.value)+'. '+(r.value!==null&&ref.value!==null?'Selected minus comparison gives '+value(r.value-ref.value)+'.':'A difference requires two readings.'):
    'Move A and B to measure part of the trace, or compare with '+alt.setting+'.'
  solution(metric,value(r.value),r.reason||resultInfo[mode])
  let html=''
  if(mode==='area'){
    const residual=fmt(r.residual,7)
    html=card('01   /   Slice the curve','Aᵢ = ½ (yᵢ + yᵢ₊₁) Δxᵢ',
      (b-a)+' strips · first width '+fmt(s.x[a+1]-s.x[a],5)+' '+s.xu,
      id==='flight'?'Velocity × time gives metres. Each trapezoid keeps its sign.':'The sampled curve is linear between successive vertices.')+
      card('02   /   Add the strips','A ≈ ∫ₐᵇ f(x) dx','Σ Aᵢ = '+value(r.value),
        id==='flight'?'For the whole flight under Earth gravity, the rising and falling areas cancel.':'The displayed curve is resampled from the original scene geometry.')+
      card('03   /   Check the result',id==='flight'?'Δh = h(B) − h(A)':'ΔF = F(B) − F(A)',difference(s.total)+'<br>= '+value(r.reference),
        'Area minus the independently sampled change is '+residual+' '+s.unit+' at the displayed precision.')
  }
  if(mode==='balance'){
    html=card('01   /   Measure storage','ΔS = S(B) − S(A)',difference(s.y)+'<br>= '+value(r.value),
      id==='hydro'?'Reservoir storage is measured in cubic metres.':'Blood and tissue are counted together. Internal transfers cancel.')+
      card('02   /   Count the flows','ΔS = ∫ₐᵇ (in − out) dt',fmt(r.entered,5)+' − '+fmt(r.left,5)+' = '+value(r.entered-r.left),
        id==='hydro'?'Inflow is 100 m³/s. Outflow is 80 m³/s spill plus '+s.q+' m³/s through the turbine.':'Entry measures net exchange. Exit measures tissue use.')+
      card('03   /   Check conservation','R = entry − exit − ΔS','R = '+value(r.residual),'A zero residual means the recorded flows account for the change to the displayed precision.')
  }
  if(mode==='spacing'){
    const ys=s.y.slice(a,b+1),low=Math.min(...ys),high=Math.max(...ys)
    html=card('01   /   Pick a level','h = (min y + max y) / 2','h = '+value((low+high)/2,s.yu),'Only crossings from below count. Moving the window recalculates this level.')+
      card('02   /   Locate crossings','yᵢ < h ≤ yᵢ₊₁',r.marks?r.marks.map(v=>fmt(v)).join(', ')+' '+s.xu:r.reason,'Each crossing is interpolated between neighbouring samples.')
    if(r.marks)html+=card('03   /   Average the gaps','T = (xₙ − x₁) / (n − 1)','('+fmt(r.marks.at(-1))+' − '+fmt(r.marks[0])+') / '+(r.marks.length-1),
      'Gaps range from '+value(r.min)+' to '+value(r.max)+'. '+(id==='star'?'These are angular spacings. Two peaks can occur per rotation.':'The time per swing grows with the rod length.'))
  }
  if(mode==='width'){
    html=card('01   /   Set the threshold','y ≥ h','h = '+value(s.level,s.yu),id==='shadow'?'Captured rays score 1, escaping rays 0. The threshold locates the transition.':'The display uses red codes from 14 to 255. The half-height level is 134.5.')+
      card('02   /   Find the two edges','x* = xᵢ + Δx (h − yᵢ) / Δy',r.marks?r.marks.map(v=>value(v)).join('  ·  '):r.reason,'Search outward from the centre. Interpolate each bracketing pair.')
    if(r.marks)html+=card('03   /   Subtract the edges','W = xᵣ − xₗ',fmt(r.marks[1],5)+' − ('+fmt(r.marks[0],5)+')','The sample positions bracket the width between '+value(r.min)+' and '+value(r.max)+'.')
  }
  $('steps').innerHTML=html
  put('limits',s.limit+' All calculations use the stored samples at full precision. Displayed numbers are rounded.')
  put('source',s.evidence+' · '+s.source)
  exported=rec
}
function render(){
  press($('reveal'),reveal)
  if(isTurn())showTurns()
  else showStudy()
  $('graph').setAttribute('aria-label',$('ylabel').textContent+'. '+$('value').textContent+'. '+$('caption').textContent)
}
for(const [key,symbol,title] of modes){
  const b=document.createElement('button')
  b.innerHTML='<i>'+symbol+'</i>'+title
  b.onclick=()=>setup(key)
  nav.append(b)
}
$('choose').onchange=e=>{id=e.target.value;selectStudy()}
$('setting').onchange=e=>{setting=+e.target.value;if(isTurn())reset();else render()}
$('reset').onclick=reset
$('borrow').onclick=()=>{borrowed=!borrowed;focusGap=-1;render()}
$('gas').oninput=()=>{focusGap=-1;render()}
$('ends').onclick=()=>{$('gas').value=2;$('gas').oninput()}
$('all').onclick=()=>{$('gas').value=$('gas').max;$('gas').oninput()}
$('gap').onchange=e=>{focusGap=+e.target.value;render()}
$('twin').onclick=()=>{id=String(+id^1);$('choose').value=id;render()}
$('reveal').onclick=()=>{reveal=!reveal;render()}
$('a').oninput=()=>{if(+$('a').value>=+$('b').value)$('b').value=+$('a').value+1;render()}
$('b').oninput=()=>{if(+$('b').value<=+$('a').value)$('a').value=+$('b').value-1;render()}
$('download').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(exported,null,2)],{type:'application/json'}))
  link.download='Math-'+mode+'-'+(isTurn()?pad(+id):id)+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),20000)
}
window.addEventListener('resize',render)
setup('turn')
