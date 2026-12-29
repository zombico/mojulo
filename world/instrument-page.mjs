import {instrumentList,measure,replayObservation} from './instruments.mjs'

function examples(){
  const records=[]
  for(const {name,designs} of instrumentList()){
    if(designs){
      for(const id of designs)records.push(measure(name,{body:id,controller:id}))
      if(name==='grove')records.push(measure(name,{body:'after/a',controller:'before/a'}))
    }else records.push(measure(name))
    if(name==='hydro')records.push(measure(name,{base:{head:60,inflow:100,turbine:40,spill:60},change:{turbine:20,spill:80}}))
    if(name==='bridge')for(const x of [-.21,-.22])records.push(measure(name,{base:{plan:'lock',x,mass:200},change:{plan:'shore'}}))
    if(name==='step')for(const actor of ['Erik','Anika'])records.push(measure(name,{base:{actor,time:1.86,transfer:false},change:{transfer:true}}))
  }
  return records
}

// Display only recorded values. The downloadable JSON is what the CLI replays.
function notebook(records){
  const $=id=>document.getElementById(id)
  const labels={
    hydro:['Reservoir','What happens to storage when turbine flow changes?'],
    bridge:['Aqueduct','How much reserve remains at the east pier?'],
    step:['Groundfall','Can the pelvis move sideways while both feet stay planted?'],
    light:['Street lighting','Which surfaces receive detail when the lamps come on?'],
    lever:['Lever','What does a longer effort arm trade for lower force?'],
    arm:['Sorting arm','How does the tool path change when the bin moves?'],
    laundry:['Folding station','Can five packets reach a receiver that opens every seventh decision?'],
    leaves:['Leaf collection','Can every unit be recovered after the first pass leaves material bound?'],
    grove:['Willowmere grove','Can the sensor still read the target when the upper route closes?']
  }
  const number=v=>typeof v==='number'?v.toLocaleString('en-US',{maximumFractionDigits:3}):String(v)
  const fmt=v=>Array.isArray(v)?v.join(' · '):number(v)
  const names=Object.keys(labels).filter(k=>records.some(r=>r.instrument===k))
  let selected,current
  const line=(x,y,u,v,attrs='')=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="currentColor" ${attrs}/>`
  const box=(x,y,w,h,fill='currentColor',opacity=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" opacity="${opacity}"/>`
  const dot=(x,y,r=5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`
  const text=(x,y,s,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`
  const path=points=>`<polyline points="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>`
  const ink='#263c41',pale='#cbd8d4'
  function figure(side,at){
    const {input:i,result:r}=current.pair[side]
    let drawing='',caption='',values=[]
    if(selected==='hydro'){
      const end=r.end_m3,scale=103/Math.max(6000,current.pair.reference.result.end_m3,current.pair.trial.result.end_m3)
      const y=145-end*scale,y0=145-6000*scale
      drawing=box(55,y,168,145-y,'currentColor',.29)+line(55,y,223,y,'stroke-width="2"')+
        line(55,y0,223,y0,'stroke-dasharray="4 3"')+text(139,24,'START   6,000 m³')+
        text(139,119,number(end)+' m³')+box(48,37,7,115,ink)+box(48,145,183,7,ink)+
        '<path d="M223 35h10l19 117h-29z" fill="'+ink+'"/>'+
        path(['12,61','39,61','39,73','72,73'])+path(['64,68','72,73','64,78'])+
        path(['213,42','244,42','264,61','344,61'])+path(['337,56','344,61','337,66'])+
        path(['203,130','262,130','280,111','344,111'])+text(304,44,'SPILL')+text(307,93,'TURBINE')
      for(let j=0;j<8;j++)drawing+=line(305,111,305+14*Math.cos(j*Math.PI/4),111+14*Math.sin(j*Math.PI/4),'stroke-width="3"')
      caption='Electrical output'
      values=[number(r.MW)+' MW',['Inflow',i.inflow+' m³/s'],['Turbine',i.turbine+' m³/s'],['Spill',i.spill+' m³/s'],['Storage change',number(r.delta_m3)+' m³']]
    }else if(selected==='bridge'){
      const x=m=>180+29*m
      drawing=box(31,82,298,10,ink)+box(x(r.cart)-16,62,32,20,pale)+text(x(r.cart),54,'CART')+
        line(x(i.x),16,x(i.x),79,'stroke-width="2"')+dot(x(i.x),77,4)
      for(const [m,name] of [[-3,'W'],[3,'E'],...(i.plan==='shore'?[[1.8,'S']]:[])])
        drawing+=box(x(m)-9,92,18,48)+box(x(m)-13,139,26,4)+text(x(m),160,name)
      caption='East reserve'
      values=[number(r.eastReserve)+' N',['Plan',i.plan],['Cart',r.cart+' m'],['Model state',r.mode],['Cost',r.cost+' work units']]
    }else if(selected==='light'){
      ;['Window','Door','Post','Bench','Hydrant'].forEach((name,j)=>{
        const x=44+68*j,h=22+42*Number(r.order[j])
        drawing+=box(x-19,135-h,38,h)+text(x,124-h,r.order[j])+text(x,154,name)
      })
      caption='Triangles'
      values=[number(r.triangles),['Lamps',i.lamps?'On':'Off'],['Detail pages',r.pages],['Tiers','0 base · 1 shade · 2 form']]
    }else if(selected==='step'){
      const project=([x,y,z])=>[180+x*.72,18+(-z-700)*.128]
      const center=project(r.pelvis)
      drawing=line(180,9,180,160,'stroke-dasharray="4 4"')+dot(...center,9)
      for(const foot of r.feet){
        const q=project(foot[3])
        drawing+=line(...center,...q,'stroke-width="2"')+dot(...q)+line(q[0]-15,q[1]+10,q[0]+15,q[1]+10,'stroke-width="4"')
      }
      caption='Pelvis X'
      values=[number(r.pelvis[0])+' mm',['Actor',i.actor],['Transfer',i.transfer?'On':'Off'],['Foot paths',JSON.stringify(current.pair.reference.result.feet)===JSON.stringify(current.pair.trial.result.feet)?'Identical':'Changed']]
    }else if(selected==='lever'){
      const span=275/Math.max(...['reference','trial'].map(k=>current.pair[k].input.effortArm+i.loadArm))
      const x=320-i.loadArm*span,start=x-i.effortArm*span
      drawing=box(start,88,320-start,7,ink)+line(start,34,start,84,'stroke-width="3"')+
        path([[start-6,74],[start,84],[start+6,74]])+box(302,61,36,27)+
        '<path d="M'+x+' 95l-18 33h36z" fill="'+ink+'"/>'+text((start+x)/2,76,i.effortArm+' m')+text(320,49,i.force+' N')
      caption='Effort'
      values=[number(r.effort)+' N',['Effort travel',number(r.travel)+' m'],['Work in',number(r.workIn)+' J'],['Work out',number(r.workOut)+' J']]
    }else if(selected==='arm'){
      const points=r.route.map(([,x,z])=>[180+x*1.4,218-z])
      drawing=path(points)+points.map(q=>dot(...q,4)).join('')+text(points[1][0],160,'Pick')+text(points[5][0],126,'Bin')
      caption='Joint samples'
      values=[r.samples,['Bin X',i.binX+' mm'],['Phases',r.route.length],['Endpoint error',r.maxError.toExponential(2)+' mm']]
    }else{
      const n=Math.min(at,r.ticks),obs=current.machine.samples[side][n-1]
      if(selected==='grove'){
        const x=u=>120+15*u,y=v=>159-15*v
        const seen=new Map()
        for(const s of current.machine.samples[side].slice(0,n))for(const [u,v,b] of s.cells)seen.set([u,v].join(),b)
        for(let u=0;u<=8;u++)for(let v=0;v<=10;v++){
          const b=seen.get([u,v].join())
          drawing+=box(x(u)-6.5,y(v)-6.5,13,13,b===undefined?'#e0e7e4':b?ink:'#b6d8cb')
        }
        drawing+=path(r.steps.slice(0,n).map(({before:s})=>[x(s.x),y(s.z)]))+dot(x(obs.x),y(obs.z))+
          text(257,14,'Target','start')+text(100,163,'Start','end')+text(334,139,'Code','end')+text(334,155,obs.code||'—','end')
      }else if(selected==='laundry'){
        r.steps.forEach((s,j)=>{
          const x=35+j%7*48,y=24+Math.floor(j/7)*30
          drawing+=box(x-16,y-12,32,23,j>=n?pale:s.c==='transfer'?'currentColor':ink,j<n?1:.28)
          if(j<n)drawing+='<g class="token">'+text(x,y+4,s.c==='transfer'?'OUT':s.c==='wait'?'·':[].concat(s.c).join(''))+'</g>'
        })
      }else{
        obs.bound.forEach((v,j)=>{
          const x=24+54*j
          let top=143
          for(const [qty,color] of [[v,ink],[obs.loose[j],pale],[obs.row[j],'currentColor']]){
            top-=qty*11
            drawing+=box(x,top,40,qty*11,color)
          }
          drawing+=text(x+20,160,j+1)
        })
        drawing+=text(180,18,'Bound  /  Loose  /  In row')
      }
      caption='Final outcome'
      values=[r.pass?'Pass':'Stopped',['Reason',r.why],['Decisions',r.ticks+' / '+current.machine.tickLimit],['Build',r.points+' points'],['At tick '+n,fmt(r.steps[n-1].c)]]
    }
    const host=$(side)
    host.querySelector('svg').innerHTML=drawing
    host.querySelector('small').textContent=caption
    host.querySelector('strong').textContent=values.shift()
    const dl=host.querySelector('dl')
    dl.replaceChildren()
    for(const [label,value] of values){
      const a=document.createElement('dt'),b=document.createElement('dd')
      a.textContent=label;b.textContent=value;dl.append(a,b)
    }
  }
  function draw(){
    for(const k of ['reference','trial'])figure(k,Number($('tick').value))
    $('index').textContent='Decision '+$('tick').value
  }
  function display(){
    current=records[Number($('cases').value)]
    const {pair:p,machine:m}=current
    $('source').textContent=p.revision+'   /   '+current.revision.slice(0,12)
    $('frame').textContent=m?m.intervention:p.frame
    $('limits').textContent=[].concat(p.assumptions).map(v=>typeof v==='string'?v:JSON.stringify(v)).join(' · ')
    $('trace').hidden=!m
    if(m){
      $('tick').max=Math.max(p.reference.result.ticks,p.trial.result.ticks)
      $('tick').value=$('tick').max
    }
    const inputs=Object.keys(p.reference.input).map(k=>{
      const v=p.reference.input[k],w=p.trial.input[k]
      return k+' '+fmt(v)+(v===w?'':' → '+fmt(w))+' '+(p.units[k]||'')
    })
    const kit=m?.body.kit
    const level=selected==='grove'?(kit.high?' · Upper route':' · Lower route'):''
    $('info').textContent=m?p.reference.result.design.name+level+'   /   '+m.objective:inputs.join('   /   ')
    $('sensors').textContent=m?'Sensors   /   '+m.sensors.join(' · '):p.prediction
    $('proof').textContent=JSON.stringify(current,null,2)
    draw()
  }
  function choose(name){
    selected=name
    for(const b of $('nav').children)b.setAttribute('aria-pressed',b.dataset.id===name)
    $('title').textContent=labels[name][0]
    $('question').textContent=labels[name][1]
    const sel=$('cases')
    sel.replaceChildren()
    records.forEach(({instrument,machine:m,pair:p},i)=>{
      if(instrument!==name)return
      const v=p.reference.input
      const title=m?'Body '+m.body.id+' · Controller '+m.controller.id:
        name==='step'?v.actor:name==='bridge'?v.mass+' kg at '+v.x+' m':
        name==='hydro'?v.head+' m head · '+v.turbine+' → '+p.trial.input.turbine+' m³/s':p.revision
      sel.add(new Option(String(sel.length+1).padStart(2,'0')+'   '+title,i))
    })
    sel.disabled=sel.length===1
    display()
  }
  names.forEach((name,i)=>{
    const b=document.createElement('button')
    b.dataset.id=name
    b.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span>'+labels[name][0]
    b.onclick=()=>choose(name)
    $('nav').append(b)
  })
  $('tick').oninput=draw
  $('cases').onchange=display
  $('save').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)+'\n'],{type:'application/json'}))
    a.download=selected+'-'+(Number($('cases').value)+1)+'.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  choose(names[0])
}

export function instrumentPage(input=[]){
  const records=input.length?input.map(replayObservation):examples()
  const card=(id,title)=>`<article id="${id}"><header><b>${title}</b><small></small></header><strong></strong>
    <svg role="img" aria-label="${title} schematic" viewBox="0 0 360 172"></svg><dl></dl></article>`
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mojulo · Instrument notebook</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f5ef;color:#183338;font:15px/1.45 system-ui,sans-serif}
button,select{font:inherit;cursor:pointer;color:inherit}button{border:0}button:focus-visible,select:focus-visible{outline:3px solid #e29758}
aside{background:#133236;color:white;position:fixed;inset:0 auto 0 0;width:235px;padding:36px 18px;display:flex;flex-direction:column;overflow:auto}
.logo{display:flex;gap:12px;align-items:center;font-size:25px;font-weight:650;letter-spacing:-1px;margin:0 12px}
.logo i{display:block;border:2px solid #85e9c2;width:26px;height:26px;transform:rotate(30deg);box-shadow:inset 0 0 0 5px #133236,inset 0 0 0 7px #85e9c2}
aside p,#top,b,small,#index,summary{font:600 11px/1.4 ui-monospace,monospace;letter-spacing:.11em;text-transform:uppercase}
aside p{margin:45px 12px 12px;color:#94bab3}nav{display:grid;gap:3px}
nav button{background:transparent;display:flex;align-items:center;gap:14px;padding:13px;border-radius:6px;font-size:14px;white-space:nowrap;color:#daeae8}
nav button:hover{background:#24484a}nav [aria-pressed=true]{background:#bcf2d9;color:#103634;font-weight:650}
nav span{font:12px monospace;opacity:.68}aside footer{margin:auto 12px 0;padding-top:30px;font-size:12px;color:#b7ceca}
main{margin-left:235px;padding:28px clamp(24px,4vw,80px) 55px;max-width:1330px}
#top,header,.row,#trace{display:flex;align-items:center;justify-content:space-between;gap:14px}
#top{padding-bottom:18px;border-bottom:1px solid #ced6d0;color:#385955}
#save{border-radius:6px;padding:11px 18px;font:600 13px system-ui;background:#183b3c;color:white;white-space:nowrap}
#save:hover{background:#286855}.row{margin:28px 0 9px;flex-wrap:wrap}
h1{font:normal clamp(36px,4.1vw,60px)/1.02 Georgia,serif;letter-spacing:-.045em;margin:0}
select{font-size:13px;max-width:100%;padding:10px;border:1px solid #b9c5bc;border-radius:6px;background:#fffefa}
#question{font-size:17px;color:#395357;margin:0 0 23px}.cards{display:grid;grid-template-columns:1fr 1fr;gap:16px}
article{background:#fffefa;padding:21px 24px 12px;border:1px solid #dae0d9;border-radius:13px;min-width:0;color:#12756c}
#trial{color:#b54b26}b:before{content:'';background:currentColor;display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:9px}
small{color:#546a6a;text-align:right;letter-spacing:.055em}strong{display:block;font-size:clamp(28px,3.3vw,46px);letter-spacing:-.045em;font-weight:550;margin:4px 0 12px}
svg{display:block;width:100%;max-height:236px;background:radial-gradient(#b5c6c577 .75px,transparent 1px) 0 0/12px 12px,#f2f6f3;border-radius:7px}
text{font:11px ui-monospace,monospace;fill:#203b40}.token text{fill:white}
dl{display:grid;grid-template-columns:auto 1fr;font-size:14px;margin:14px 0 0;color:#425659;font-variant-numeric:tabular-nums}
dt,dd{padding:9px 0;border-top:1px solid #e4e8df}dd{margin:0;text-align:right;font-weight:600;color:#183338;overflow-wrap:anywhere;padding-left:9px}
#info{font-size:14px;white-space:pre-wrap;line-height:1.7;margin:18px 0 8px;color:#1f5550}
#sensors{font-size:13px;color:#506567}#frame{margin-top:18px;font-weight:600}#limits{color:#576966;font-size:13px;margin:5px 0 20px}
#trace{margin:16px 0}#trace[hidden]{display:none}#tick{flex:1;accent-color:#136d69}#index{width:105px}
details{border-top:1px solid #c4d0ca;padding-top:16px}summary{cursor:pointer;color:#245c57}
pre{font-size:13px;max-height:390px;overflow:auto;background:#173638;color:#d4eedf;padding:20px;border-radius:8px}
@media(max-width:960px){aside{position:static;width:auto;padding:16px 18px;gap:12px}aside p,aside footer{display:none}
.logo{font-size:19px}.logo i{width:21px;height:21px}nav{display:flex;overflow-x:auto}nav button{font-size:13px;padding:10px}
main{margin:0;padding:20px}article{padding:16px}#source{letter-spacing:.03em}}
@media(max-width:630px){.cards{grid-template-columns:1fr}#top{flex-wrap:wrap}.row{margin-top:20px}#question{font-size:15px}#save{padding:9px 12px}
main{padding:16px}#info{font-size:13px}#top{font-size:10px}select{width:100%}}
</style><body><aside><div class="logo"><i></i>Mojulo</div><p>Instruments</p><nav id="nav" aria-label="Instruments"></nav>
<footer>1228e &nbsp; / &nbsp; E03E<br>Recorded model outputs<br>Diagrams are schematic.</footer></aside>
<main><div id="top"><span>Field notebook &nbsp; / &nbsp; <span id="source"></span></span><button id="save">↓ &nbsp; Save record</button></div>
<div class="row"><h1 id="title"></h1><select id="cases" aria-label="Observation"></select></div><p id="question"></p>
<div class="cards">${card('reference','Reference')}${card('trial','Trial')}</div>
<label id="trace" hidden><span id="index"></span><input type="range" id="tick" min="1" aria-label="Decision"></label>
<div id="info"></div><div id="sensors"></div><div id="frame"></div><p id="limits"></p><details><summary>Inputs, source and full record</summary><pre id="proof"></pre></details></main>
<script>(${notebook})(${JSON.stringify(records).replaceAll('<','\\u003c')})</script></body></html>`
}
