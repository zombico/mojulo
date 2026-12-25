import {openFile,createWorld,openWorld,restoreWorld,listWorlds,harbour,primeWorld} from './runtime.mjs'
const el=id=>document.getElementById(id)
const show=(id,value)=>el(id).textContent=value
const pretty=x=>JSON.stringify(x,null,2)
let w,ref,angle=32,busy=false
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
function actions({kind,teachers,exits,local,gas,terrain,actions:rules}){
  el('actions').replaceChildren()
  function add(label,action,blocked){
    const b=document.createElement('button')
    const missing=rules.find(r=>r.op===action.op)?.missing
    const reason=!gas?'Out of gas':blocked||(missing&&'Requires '+missing)
    b.textContent=label+(reason?' · '+reason:'')
    b.disabled=!!reason
    b.onclick=()=>run(async()=>{await w.act(action);await draw(label)})
    el('actions').append(b)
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
  for(const {to,blocked} of exits)add('Walk to '+to,{op:'walk',to},blocked)
}
async function draw(message,focus){
  const {world,view,w:width,h,rgb}=await w.render({angle,focus})
  const ctx=el('frame').getContext('2d'),image=ctx.createImageData(width,h)
  for(let y=0,p=0,i=0;y<h;y++){
    i++
    for(let x=0;x<width;x++){
      for(let c=0;c<3;c++)image.data[p++]=rgb[i++]
      image.data[p++]=255
    }
  }
  ctx.putImageData(image,0,0)
  show('place',world.at)
  show('time','TURN '+world.tick+' / '+world.gas+' GAS')
  show('resident',world.resident+' · '+world.kind)
  show('skills','Skills · '+(world.skills.join(', ')||'None yet'))
  show('detail',world.local.won?'Channel complete':view.detail)
  show('captions',view.captions.join('  ·  '))
  show('state',pretty({state:w.current,propagation:w.propagation}))
  el('focus').replaceChildren(...world.exits.map(({to})=>new Option('Look toward '+to,to)))
  el('focus').hidden=!view.exit
  if(view.exit)el('focus').value=view.exit.to
  actions(world)
  show('status',ref+'  /  Revision '+w.revision+'  /  '+message)
  el('play').hidden=false
}
async function enter(name,open){
  if(w&&el('draft').value!==pretty(w.constitution)&&!confirm('Discard unsaved edits?'))return
  w=await open(name)
  ref=name
  angle=32
  el('draft').value=pretty(w.constitution)
  saves()
  await draw('Saved locally')
}
el('load').onclick=()=>run(()=>enter(el('saves').value,openWorld))
el('create').onclick=()=>run(()=>enter(el('name').value,id=>createWorld(id,el('template').selectedIndex?primeWorld():harbour)))
el('import').onclick=()=>el('file').click()
el('file').onchange=()=>run(async()=>{
  const file=el('file').files[0]
  if(!file)return
  el('file').value=''
  const input=JSON.parse(await file.text())
  await enter(el('name').value,id=>input.format?restoreWorld(id,input):createWorld(id,input))
})
el('export').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([pretty(w.checkpoint())],{type:'application/json'}))
  a.download=ref+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
el('rotate').onclick=()=>run(()=>{angle+=45;return draw('Camera rotated',el('focus').value||undefined)})
el('focus').onchange=()=>run(()=>draw('Camera updated',el('focus').value))
el('reset').onclick=()=>el('draft').value=pretty(w.constitution)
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
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
  link.download=ref+'-turn-'+data.tick+'.html'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  show('status','Import this new file in Prime World to resume turn '+data.tick)
})
if(filePlayer){
  el('setup').hidden=el('library').hidden=true
  show('status','Opening saved world…')
  await run(async()=>{
    const {world,persistent}=await openFile(filePlayer)
    w=world
    ref=w.constitution.resident
    el('draft').value=pretty(w.constitution)
    el('storage').hidden=false
    show('storage',persistent?'Progress saves in this browser. Save playable HTML to carry it with you.':
      'Temporary session. Choose Save playable HTML before closing to keep your progress.')
    await draw('Offline')
  })
}else run(saves)
