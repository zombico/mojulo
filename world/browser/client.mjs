import {routeGuide} from '../../control/lib/world/route-guide.mjs'
import {daylight,viewRecord} from '../render/view.mjs'
import {objectEditor} from './object-editor.mjs'
import {characterEditor} from '../../control/lib/world/character-editor.mjs'
import {shrineEditor} from '../../control/lib/world/shrine-editor.mjs'
import {display} from './display.mjs'
import {templateWorld} from '../templates.mjs'
import {commonsSummary} from '../cosmos.mjs'
import {attentionSummary} from '../attention.mjs'
import {bodySummary,physicalBlock} from '../stand.mjs'
import {notebook} from '../sati.mjs'
import {openFile,createWorld,openWorld,restoreWorld,listWorlds} from './runtime.mjs'
const el=id=>document.getElementById(id)
const show=(id,value)=>el(id).textContent=value
const showCharacter=characterEditor(el,change=>run(async()=>{
  await w.character(change)
  await draw('Character saved')
}),(id,frame)=>w.performance(id,frame))
const workshop=objectEditor(el,()=>w,async(region,change)=>{
  if(el('draft').value!==intentText())throw Error('Save or reset the constitution draft first.')
  await w.reviseObject(region,change)
  resetIntent()
  await draw('Object saved')
})
const syncShrine=shrineEditor(el)
el('draft').oninput=syncShrine
function resetIntent(){
  el('draft').value=intentText()
  syncShrine()
}
const pretty=x=>JSON.stringify(x,null,2)
let w,ref,angle,pitch,mode='eyes',busy=false,sun=daylight,shown
function intentText(){
  const d=w.constitution
  if(d.shrine){
    delete d.recipes[d.shrine.at]
    if(!Object.keys(d.recipes).length)delete d.recipes
  }
  return pretty(d)
}
async function run(fn){
  if(busy)return
  busy=true
  document.body.classList.add('busy')
  try{await fn()}catch(e){show('status',e.message)}
  finally{busy=false;document.body.classList.remove('busy')}
}
function saves(){
  const refs=listWorlds()
  el('saves').replaceChildren(...refs.map(s=>new Option(s,s)))
  el('load').disabled=!refs.length
  if(ref)el('saves').value=ref
  let i=1
  while(refs.includes('world-'+i))i++
  el('name').value='world-'+i
}
async function afterStep({action,label}){
  if(['reach','recruit'].includes(action.op)){angle=undefined;pitch=undefined}
  if(action.op==='walk'){angle=undefined;pitch=undefined;mode='eyes'}
  // Keep the same signal in view across a local lesson. Walking still
  // chooses a new exit at the destination.
  const focus=action.op==='learn'&&shown?.world.illustration?shown.view.exit?.to:undefined
  await draw(label,focus)
}
const syncGuide=routeGuide(el,run,()=>w,afterStep,downloadJSON)
function actions({space,embodiment,time,resident,kind,teachers,exits,local,gas,terrain,actions:rules}){
  el('actions').replaceChildren()
  function add(label,action,blocked,count=1){
    const b=document.createElement('button')
    blocked=blocked||physicalBlock(embodiment,action)
    const missing=rules.find(r=>r.op===action.op)?.missing
    const reason=!gas?'No turns left':action.op!=='wait'&&time?.dormant.includes(resident)?'Dormant':blocked||(missing&&'Requires '+missing)
    b.textContent=label+(reason?' · '+reason:'')
    b.disabled=!!reason
    b.onclick=()=>run(async()=>{
      for(let n=0;n<count;n++){
        await w.act(action)
        await afterStep({action,label})
      }
    })
    el('actions').append(b)
  }
  const community=w.current.context.cosmos
  el('commons').hidden=!community
  if(community){
    el('commons').textContent=commonsSummary(community)
    for(const lot of community.splits??[])add('Split '+lot,{op:'split',lot})
    if(community.next){
      add('Step one turn',{op:'spin',limit:1})
      add('Run up to 6 turns',{op:'spin',limit:6})
      add('Run until rest',{op:'spin',limit:24})
    }
  }
  const plans=Object.values(w.current.context.attention??{})
  el('attention').hidden=!plans.length
  el('attention').textContent=plans.map(attentionSummary).join('\n\n')
  for(const plan of plans)if(plan.question)add('Let '+plan.who+' decide',{op:'attend',who:plan.who})
  el('bodyPanel').hidden=!embodiment
  if(embodiment)show('bodyText',bodySummary(embodiment))
  const book=notebook(w.current,w.constitution)
  el('evidence').hidden=!book
  if(book){
    el('group').onchange=()=>show('notes',book.views[el('group').value||'beliefs']||'No observations yet.')
    el('group').onchange()
    for(const choice of book.choices)add(choice.label,choice.action,choice.blocked)
  }
  el('clocks').hidden=el('rhythm').hidden=!time
  el('clocks').replaceChildren()
  if(time){
    for(const [name,c] of Object.entries(time.clocks)){
      const card=document.createElement('div')
      if(!c.active)card.setAttribute('data-paused','')
      card.textContent=name+' · '+(c.elapsed??'—')+'\n'+(c.active?c.phase:c.phase?c.phase+' (paused)':'Unlit')
      el('clocks').append(card)
    }
    const duties=m=>Object.entries(m.duties).map(([k,v])=>k+' · '+(v??'vacant')).join(' / ')
    const events=(w.propagation.events??[]).map(e=>e.op==='handoff'?e.role+' '+(e.from??'vacant')+' → '+(e.to??'vacant'):e.who+' '+e.op)
    show('watch',duties(time)+'\nSleeping · '+(time.dormant.join(', ')||'none')+'\n'+events.join(' · '))
    const options=[{op:'wait'},...time.starts.map(clock=>({op:'start',clock}))]
    show('future',gas?options.map(a=>{
      const [f]=w.preview([a])
      return (a.clock?'Start '+a.clock:'Wait')+' → '+Object.entries(f.clocks).map(([k,c])=>k+' '+(c.active?c.phase:'paused')).join(', ')+'. Awake · '+f.awake.join(', ')+'. '+duties(f)
    }).join('\n\n'):'No turns left')
    for(const clock of time.starts)add('Start '+clock,{op:'start',clock})
    const team=space?.grounds?.find(g=>g.plan?.worker?.site?.team)?.plan.worker
    const stage=team?.trade.split(' ')[0]
    const label={prepare:'Assemble on the ground',brace:'Brace together',install:'Carry together and install'}
    add(team?'Wait one turn · '+label[stage]:'Wait one turn',{op:'wait'})
    if(shown.frame?.packet?.sample&&!team&&gas>=4)
      add('Play 4 turns',{op:'wait'},null,4)
  }
  for(const {from,skill} of teachers)add('Learn '+skill+' from '+from,{op:'learn',from,skill})
  if(kind==='bellwater')add('Review screen',{op:'review'})
  if(kind==='violet'&&!local.won&&local.walk.length<=local.limit){
    const here=local.walk.at(-1)
    if(local.pilot)add('Pilot one step',{op:'pilot'})
    for(const [a,b] of terrain.paths)if(a===here||b===here){
      const to=a===here?b:a
      add('Step to '+to,{op:'step',to})
    }
  }
  if(kind==='river'&&local.rev<6){
    const send=(label,cmd)=>add(label,{op:'river',cmd:{rev:local.rev,...cmd}})
    const other=k=>k==='E'?'W':'E'
    if(local.pending)send('Accept as '+local.pending,{op:'accept',by:local.pending})
    else send('Offer to '+other(local.keeper),{op:'offer',to:other(local.keeper)})
    send('Turn water to '+other(local.water),{op:'turn',to:other(local.water)})
    for(const who of ['Bea','Ren'])for(const value of [true,false])
      send(who+' reports '+(value?'yes':'no'),{op:'report',who,value})
  }
  for(const x of embodiment?.choices??[])add(x.label,x.action,x.blocked)
  for(const {label,action,blocked} of space?.interactions??[])add(label,action,blocked)
  for(const m of space?.moves??[])add('Move '+m.label+' · 1 m',{op:'move',x:m.x,y:m.y},m.blocked)
  for(const {to,blocked} of exits)add('Walk to '+to,{op:'walk',to},blocked)
}
// Keep the route separate from the rendered scene and from saved commands.
function showRoute(context){
  let panel=el('routePanel')
  if(panel)panel.remove()
  const {space,recipe,cosmos}=context
  if(!space?.freight||!recipe?.blocks)return
  const g=space.grounds.find(x=>x.at===context.at)
  if(!g)return
  const worker=(g.plan??g.jobs.find(j=>j.worker))?.worker
  const done=cosmos.history.findLast(e=>e.site?.team&&e.trade.startsWith('install '))
  const team=worker?.route?.team??done?.site.team
  const trail=cosmos.history.filter(e=>e.who===g.who&&e.trade==='approach').map(e=>e.site.feet)
  const feet=worker?.feet??recipe.environment.worker?.feet
  if(!feet)return
  const route=worker?.route,goods=space.freight.goods.filter(a=>!a.carrier&&a.point)
  panel=document.createElement('div')
  panel.id='routePanel'
  const label=document.createElement('div'),map=document.createElement('canvas')
  const forecast=route?' · '+route.cost+(route.cost===1?' action forecast':' actions forecast')+(g.reason?' (paused)':''):''
  const limit=v=>Math.round(25*v.hands*v.scale**2)
  label.textContent=team?g.who+' + '+team.other+'  ·  '+team.mass+' kg / '+(limit(team.lead)+limit(team.mate))+' kg'+
    (worker?.route?.team?forecast:' · Installed on turn '+done.turn):g.who+' · '+trail.length+' steps walked'+forecast
  map.width=640
  map.height=240
  map.style.cssText='width:100%;max-width:520px;height:auto;display:block;border-radius:8px;margin:6px 0'
  map.setAttribute('aria-label',label.textContent)
  const ctx=map.getContext('2d')
  ctx.fillStyle='#10222a'
  ctx.fillRect(0,0,640,240)
  const points=[feet,...trail,...(route?.points??[]),...goods.map(a=>a.point)]
  if(team)points.push(team.start,team.partner,team.end)
  const bounds=i=>[Math.min(...points.map(a=>a[i])),Math.max(...points.map(a=>a[i]))]
  const [l,r]=bounds(0),[b,t]=bounds(1),scale=Math.min(80,580/(r-l+1),210/(t-b+1))
  ctx.translate(320-scale*(r+l)/2,120+scale*(t+b)/2)
  ctx.scale(scale,-scale)
  for(const block of recipe.blocks){
    const [x,y,z]=block.at,[w,d,h]=block.size
    if(z+h<feet[2]-.001||z>feet[2]+1.7)continue
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate((block.turn??0)*Math.PI/180)
    ctx.fillStyle=block.tone==='floor'?'#324c52':'#ba7257'
    ctx.fillRect(-w/2,-d/2,w,d)
    ctx.restore()
  }
  function line(points,color,dash){
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x,y)
    ctx.strokeStyle=color
    ctx.lineWidth=4/scale
    ctx.setLineDash(dash)
    ctx.stroke()
  }
  line(trail,'#76e3c0',[])
  if(route)line(route.points,'#fff2c9',[8/scale,6/scale])
  if(team){
    const pending=!!worker?.route?.team
    if(!pending)line([team.start,done.site.feet],'#76e3c0',[])
    line([team.partner,team.end],'#81caff',pending?[8/scale,6/scale]:[])
    const [x,y]=pending?team.partner:team.end
    ctx.fillStyle='#81caff'
    ctx.beginPath()
    ctx.arc(x,y,8/scale,0,Math.PI*2)
    ctx.fill()
  }
  for(const {point:[x,y]} of goods){
    ctx.fillStyle='#ffbc50'
    ctx.fillRect(x-.08,y-.08,.16,.16)
  }
  ctx.fillStyle='#76e3c0'
  ctx.beginPath()
  ctx.arc(feet[0],feet[1],8/scale,0,Math.PI*2)
  ctx.fill()
  panel.append(label,map,team?'Mint · '+g.who+'　 /　 Blue · '+team.other+'　 /　 Gold · stock':'Mint · worker and past positions　 /　 Dashed · forecast　 /　 Gold · supplies')
  el('detail').parentElement.after(panel)
}
const renderer=display(el)
el('compare').onclick=()=>run(renderer.compare)
function moveLamp(scope,next){
  return run(async()=>{
    if(el('draft').value!==intentText())throw Error('Save or reset the constitution draft first.')
    const d=w.constitution,pin=d.recipes[w.current.at]
    if(pin.digest!==scope)throw Error('The stage changed. Reopen the view.')
    pin.manifest.lights=structuredClone(next.lights)
    pin.digest=next.id
    await w.edit(d)
    resetIntent()
    await draw('Lighting updated')
  })
}
async function draw(message,focus){
  shown=await renderer.show(w,{angle,focus,pitch,mode,sun,onStageMove:moveLamp})
  const {world,view}=shown
  el('residentTools').hidden=!shown.frame||!!shown.frame.stage
  el('sunTint').value=sun
  el('daylight').disabled=sun===daylight
  showRoute({...w.current.context,at:w.current.at})
  angle=view.angle
  pitch=view.pitch
  el('switchView').hidden=!world.space?.position&&!globalThis.mojuloFile?.stages?.[world.recipe?.digest]
  el('gaze').hidden=!view.camera
  show('switchView',view.camera?'Map':'Resident view')
  show('rotate',view.camera?'Right':'Rotate 45°')
  show('place',world.recipe?.parts?.[0]==='pass-v1/court'?'Ember Pass':world.at)
  show('time','TURN '+world.tick+' / '+world.gas+' TURNS LEFT')
  workshop.sync(world.at)
  show('resident',showCharacter(w.current)+' · '+world.kind)
  // Label a skill's effect only once the resident has acquired it.
  const definition=w.constitution
  const clears=world.illustration?.fog===false?definition.presentation?.fog?.until.skill:undefined
  const skills=world.skills.map(skill=>skill===clears?skill+' (clears fog)':skill)
  show('skills','Skills · '+(skills.join(', ')||'None yet'))
  const pass=world.recipe?.parts?.[0]==='pass-v1/court'
  const hint=world.at==='Garden'&&world.recipe?.environment?
    (world.skills.includes('greeting')?'Walk to the teahouse.':'Learn the greeting from Ren.'):pass&&(!world.skills.includes('signal')?'Learn the signal from Ren.':
    !world.space.paths[0].blocked?'The pass is clear. Walk to Sanctuary.':
    world.space.holding?'Slide the chest east or west.':
    world.space.interactions.some(i=>i.action.op==='reach'&&!i.blocked)?'Reach for the offering chest.':
    'Approach the chest. From the starting point, move north twice.')
  const history=world.recipe?.environment?.history
  const counts=history?.reduce((sum,row)=>row.map((n,i)=>n+sum[i]),[0,0,0,0])
  const apprentice=world.recipe?.environment?.joinery
  const lift=world.space?.grounds?.find(g=>g.plan?.worker?.site?.team)
  const lesson=lift?'Wait to take part in the lift. Moving away can break the grip.':apprentice&&(world.skills.includes(apprentice.skill)?
    (world.space.interactions.find(j=>j.action.op==='maintain')?.blocked??'Use the repair actions when the deck weathers.'):
    w.current.context.knowledge?.beliefs.some(b=>b.value==='demonstrated')?'Learn Mend from Ren.':
    w.current.context.cosmos.history.some(e=>e.site?.witness)?'Choose Iva observes Joinery.':'Wait nearby to watch Ren work.')
  const load=world.space?.freight?.load
  const carrying=load?'Carrying '+load.kg+'/'+load.limit+' kg · '+load.count+'/'+load.hands+' hands. ':''
  const directions=load&&world.skills.includes(apprentice.skill)&&world.space.freight.goods.length&&
    !load.count&&world.space.freight.goods.filter(a=>!a.carrier).sort((a,b)=>
      Math.hypot(...a.point.map((x,i)=>x-world.space.position[i]))-Math.hypot(...b.point.map((x,i)=>x-world.space.position[i])))[0]
  const guide=directions?'Nearest supply · '+directions.id+' at '+directions.point.join(', ')+'. ':''
  const status=counts?'Water '+counts[0]+' · Timber exposure '+counts[1]+' · Growth '+counts[2]+' · Wear '+counts[3]+'. ':''
  const care=world.space?.grounds?.map(g=>g.message).join(' · ')
  show('detail',world.crossing?(world.crossing.mute?'The middle lanterns await '+definition.presentation.crossing.until+'.':'The middle lanterns are lit. The crossing is visible from the quay.'):carrying+guide+status+(care?care+'. '+(lesson||world.space.paths.find(p=>p.blocked)?.blocked||hint||''):hint||(world.local.won?'Channel complete':view.detail)))
  const signal=world.illustration&&view.exit
  const captions=signal?[signal.to+'   /   '+(signal.blocked??'Passable'),...view.captions]:view.captions
  show('captions',captions.join('  ·  '))
  show('state',pretty({state:w.current,propagation:w.propagation}))
  const direction=signal?'Check route light for ':'Look toward '
  el('focus').setAttribute('aria-label',signal?'Route light':'Look toward')
  el('focus').replaceChildren(...world.exits.map(({to})=>new Option(direction+to,to)))
  el('focus').hidden=!view.exit
  if(view.exit)el('focus').value=view.exit.to
  actions(world)
  syncGuide(w,world,w.revision,definition)
  show('status',ref+'  /  Revision '+w.revision+'  /  '+message)
  el('play').hidden=false
}
async function enter(name,open){
  if(w&&el('draft').value!==intentText()&&!confirm('Discard unsaved edits?'))return
  w=await open(name)
  ref=name
  sun=daylight
  angle=undefined;mode='eyes';pitch=undefined
  resetIntent()
  saves()
  await draw('Saved locally')
}
el('load').onclick=()=>run(()=>enter(el('saves').value,openWorld))
el('create').onclick=()=>run(()=>enter(el('name').value,id=>createWorld(id,templateWorld(el('template').value||'harbour'))))
el('import').onclick=()=>el('file').click()
el('file').onchange=()=>run(async()=>{
  const file=el('file').files[0]
  if(!file)return
  el('file').value=''
  const input=JSON.parse(await file.text())
  await enter(el('name').value,id=>input.format?restoreWorld(id,input):createWorld(id,input))
})
function relight(tint){
  return run(()=>{
    sun=tint
    return draw('Local light updated',el('focus').value||undefined)
  })
}
el('sunTint').onchange=()=>relight(el('sunTint').value)
el('daylight').onclick=()=>relight(daylight)
el('savePNG').onclick=()=>run(async()=>{
  const canvas=await renderer.capture()
  const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!image)throw Error('Could not encode this view')
  download(image,ref+'-turn-'+shown.world.tick+'.png')
  show('status','PNG saved · '+canvas.width+' × '+canvas.height+' · Current display detail')
})
el('saveView').onclick=()=>run(async()=>{
  const record=await viewRecord(shown)
  downloadJSON(record,ref+'-turn-'+record.tick+'-view.json')
  show('status','View saved · Reopen with the matching world at this turn. Save playable HTML to carry both world and progress.')
})
el('loadView').onclick=()=>el('viewFile').click()
el('viewFile').onchange=()=>run(async()=>{
  const file=el('viewFile').files[0]
  if(!file)return
  el('viewFile').value=''
  const {lens}=await w.render({format:'view',record:JSON.parse(await file.text())})
  angle=lens.angle
  pitch=lens.pitch
  sun=lens.sun
  await draw('View verified · Local detail budget retained',lens.focus)
})
el('export').onclick=()=>downloadJSON(w.checkpoint(),ref+'.json')
function downloadJSON(data,filename){
  download(new Blob([pretty(data)],{type:'application/json'}),filename)
}
function download(blob,filename){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=filename
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function look(turn,tilt=0,toggle=false){
  return run(()=>{
    if(toggle)mode=mode==='eyes'?'map':'eyes'
    angle=turn===undefined?undefined:(angle??32)+turn
    pitch=turn===undefined||pitch===undefined?undefined:Math.max(-80,Math.min(80,pitch+tilt))
    return draw('Camera updated',el('focus').value||undefined)
  })
}
el('rotate').onclick=()=>look(el('gaze').hidden?45:30)
el('focus').onchange=el('centre').onclick=()=>look()
el('left').onclick=()=>look(-30)
el('up').onclick=()=>look(0,15)
el('down').onclick=()=>look(0,-15)
el('switchView').onclick=()=>look(undefined,0,true)
el('reset').onclick=resetIntent
el('apply').onclick=()=>run(async()=>{
  await w.edit(JSON.parse(el('draft').value))
  el('reset').onclick()
  await draw('Constitution saved')
})
const filePlayer=globalThis.mojuloFile
el('html').onclick=()=>run(async()=>{
  const data=w.checkpoint()
  let html
  if(filePlayer)html=filePlayer.save(data)
  else{
    const {standalone}=await import('./portable.mjs')
    const response=await fetch('./player.json')
    if(!response.ok)throw Error('Player bundle unavailable')
    html=standalone(await response.json(),data)
  }
  download(new Blob([html],{type:'text/html;charset=utf-8'}),ref+'-turn-'+data.tick+'.html')
  show('status','Import this new file in Prime World to resume turn '+data.tick)
})
if(filePlayer){
  el('setup').hidden=el('library').hidden=true
  show('status','Opening saved world…')
  await run(async()=>{
    const {world,persistent}=await openFile(filePlayer)
    w=world
    ref=w.constitution.resident
    resetIntent()
    el('storage').hidden=false
    show('storage',persistent?'Progress saves in this browser. Save playable HTML to carry it with you.':
      'Temporary session. Choose Save playable HTML before closing to keep your progress.')
    await draw('Offline')
    workshop.openFirst()
  })
}else run(saves)
