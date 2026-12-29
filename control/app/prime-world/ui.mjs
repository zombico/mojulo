import {guideFields,guideStyles,routeGuide} from '../../lib/world/route-guide.mjs'
import {characterStyles,characterFields,characterEditor} from '../../lib/world/character-editor.mjs'
import {shrineFields,shrineEditor} from '../../lib/world/shrine-editor.mjs'
import {viewport,viewportScript} from './viewport-ui.mjs'
import {spatialSummary} from '../../../world/spatial.mjs'
import {workshop,creatorScript} from './creator-ui.mjs'
import {templateOptions} from '../../lib/world/catalogue.mjs'
import {commonsSummary} from '../../../world/cosmos.mjs'
import {attentionSummary} from '../../../world/attention.mjs'
import {bodySummary,physicalBlock} from '../../../world/stand.mjs'
import {readCheckpoint} from '../../../world/checkpoint.mjs'
export const documentHTML=String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Prime World · Mojulo</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f1e9;color:#142e36;font:16px/1.5 system-ui,sans-serif}
main,nav{max-width:1320px;margin:auto;padding:0 4vw}nav,.row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
nav{padding-block:20px;border-bottom:1px solid #c6cec7;justify-content:space-between}
a{color:inherit}h1{font:clamp(38px,5vw,68px)/1.1 Georgia;margin:32px 0 16px;letter-spacing:-.04em}
h2{font:30px Georgia;margin:0 0 14px}h3,small,summary{font:600 13px/1.5 monospace;text-transform:uppercase;letter-spacing:.08em}
button,input,select,textarea{font:inherit;color:inherit;padding:10px 14px;border:1px solid #9baea8;border-radius:6px;background:#fffcf6;max-width:100%}
button,summary,select{cursor:pointer}button:hover{background:#e0ede5}button.primary{background:#125a56;color:white;border-color:#125a56}
button:disabled{opacity:.55;cursor:default}#notice{min-height:1.5em;color:#116760}#notice.bad{color:#962f1d}
.grid{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(280px,1fr);gap:28px;align-items:start}
#nativeView canvas{width:100%;display:block;aspect-ratio:1200/620;border-radius:10px;background:#102631}
#nativeView .row,#cameraTools{margin:10px 0}
#nativeNote:empty,#draftNote:empty{display:none}
#nativeNote,#draftNote{color:#87502a}
img{width:100%;display:block;border-radius:10px;background:#102631}aside,details{padding:22px;background:#fffdf7;border:1px solid #d7dbd1;border-radius:10px}
#actions button{display:block;width:100%;text-align:left;margin:8px 0}#facts{white-space:pre-line}
details{margin:20px auto}textarea,pre{display:block;width:100%;font:14px/1.55 monospace;white-space:pre-wrap;overflow-wrap:anywhere}
textarea{height:380px;margin:12px 0}#view{margin:12px 0}#status{color:#436669}main{padding-bottom:44px}
[hidden]{display:none!important}body.busy main{pointer-events:none;opacity:.75}
@media(max-width:800px){.grid{grid-template-columns:1fr;gap:12px}nav{padding-block:12px}aside,details{padding:14px}}
#modes{margin:16px 0}#creator{background:#e6ede6;padding:18px;border-radius:12px}
#creator iframe{width:100%;height:clamp(360px,56vh,760px);border:0;background:#102631;border-radius:8px}
#library{margin-top:12px}#creator #library{height:72vh}#creator #blockTools{margin-top:16px}
#blockTools .row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:12px}
#blockTools input,#recipeTitle{width:100%}#bench{grid-template-columns:minmax(0,1.7fr) minmax(310px,1fr)}
#bench details{padding:10px}#bench p,#binding{overflow-wrap:anywhere}#bench textarea{height:300px}
@media(max-width:800px){#bench{grid-template-columns:minmax(0,1fr)}#creator{padding:10px}}
${characterStyles}
${guideStyles}
#direction{color:#e6eee8}
#direction summary{color:#a2e7cf}
#direction button:not(.primary),#direction select,#direction input{background:#17353f;color:#e6eee8;border:1px solid #527681}
</style></head><body>
<nav><a href="/">← Mojulo studio</a><small id="runtime">World workshop</small></nav>
<main><h1>Prime World</h1>
<div class="row"><form id="create" class="row"><input id="name" aria-label="New world name" pattern="[a-z][a-z0-9\-]{0,39}" maxlength="40" required value="harbour">
<select id="template" aria-label="World template">${templateOptions}</select>
<button class="primary">Create world</button></form>
<button id="bring">Import world</button><input id="returnFile" type="file" accept=".html,.json" hidden>
<select aria-label="Saved worlds" id="saves"><option value="">Saved worlds</option></select>
<button id="reload" hidden>Reload save</button></div>
<small>For a return trip, choose a new world name and import the latest playable HTML or checkpoint JSON. Your original stays intact.</small>
<p id="notice" role="status">Loading saved worlds…</p>
<section id="work" hidden>
${workshop}
<div id="residentPanel">
<div class="grid"><div><div class="viewport" id="viewport"><img id="frame" alt="Current world view">${viewport}<p id="nativeNote" role="status"></p></div>
<div class="row" id="view"><label>Look toward <select id="focus"></select></label>
<button id="switchView" hidden>Map</button><span id="gaze" hidden><button id="left">Left</button><button id="up">Up</button><button id="down">Down</button><button id="resetLook">Centre</button></span><button id="rotate">Rotate view</button><a id="download" download="prime-world.svg">Save frame</a><button id="portable">Browser checkpoint</button><button id="html">Save playable HTML</button></div>
<small id="status"></small></div>
<aside><h2 id="where"></h2>${characterFields}<details id="objects" hidden><summary>Objects</summary>
<p id="objectInfo"></p><button id="addBench">Place Tide Bench</button>
<button id="objectCopy">Save editable workshop HTML</button>
</details><div id="facts"></div><details id="forecast" hidden><summary>Zawarudo · preview next turn</summary><pre id="future"></pre></details><pre id="commons" hidden style="font:15px/1.55 system-ui;white-space:pre-wrap;background:#e3efe9;color:#173c35;padding:14px;border-radius:8px"></pre><pre id="attention" hidden style="font:14px/1.6 system-ui;white-space:pre-wrap"></pre><section id="bodyPanel" hidden><h3>Body and training</h3><pre id="bodyText" style="font:14px/1.6 system-ui;white-space:pre-wrap"></pre></section><section id="evidence" hidden><h3>Evidence</h3><select id="group" aria-label="Group evidence"><option value="beliefs">Current beliefs</option><option value="question">By question</option><option value="witness">By original witness</option></select>
<pre id="notes" style="white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 system-ui"></pre></section>${guideFields}<h3>Actions</h3><div id="actions"></div>
<h3>Last consequence</h3><div id="effects"></div></aside></div>
<details id="editor"><summary>Inspect and edit constitution</summary>
<p>Edit the saved rules, links and inhabitants. The current turn and acquired skills stay in place. Keep the resident, starting region and existing regional services.</p>
${shrineFields}
<div class="row"><button id="toggle">Change tower rule</button><button id="undo">Discard draft</button></div>
<textarea id="draft" spellcheck="false" aria-label="Constitution JSON"></textarea>
<button class="primary" id="apply">Apply edit</button><p id="feedback" role="status"></p></details></div>
<details><summary>Resident state and propagation</summary><pre id="inspect"></pre></details>
</section></main>
<script type="module">
const $=id=>document.getElementById(id)
let current,busy=false,angle=32,pitch,lens='eyes',url,source=''
const pretty=x=>JSON.stringify(x,null,2)
const dirty=()=>$('draft').value!==source
function tell(text,error=false){
  $('notice').textContent=text
  $('notice').className=error?'bad':''
  $('feedback').textContent=text
}
function choices(id,values,selected){
  $(id).replaceChildren(...values.map(v=>new Option(v||'Saved worlds',v)))
  $(id).value=selected||''
}
function draft(){
  const d=JSON.parse($('draft').value)
  if(!d||!Array.isArray(d.laws))throw Error('Expected a constitution with a laws array')
  return d
}
const showCharacter=(${characterEditor.toString()})($,change=>request({op:'character',change},'Character saved'),async(id,frame)=>{
  const response=await fetch('/prime-world',{method:'POST',headers:{'Content-Type':'application/json','X-Prime-World':'studio'},
    body:JSON.stringify({op:'performance',ref:current.ref,tick:current.state.tick,revision:current.revision,id,frame})})
  const data=await response.json()
  if(!response.ok)throw Error(data.error||'Could not sample take')
  return data.sample
})
const syncShrine=(${shrineEditor.toString()})($)
function ruleLabel(){
  syncShrine()
  try {
    const d=draft()
    $('toggle').hidden=!d.regions.Tower||!d.capabilities.includes('signals')
    $('toggle').textContent=d.laws.some(towerRule)?'Remove signals requirement':'Require signals at Tower'
  } catch { $('toggle').hidden=true }
}
function towerRule(x){return x.at==='Tower'&&x.on==='enter'&&x.requires==='signals'}
const spatialSummary=${spatialSummary.toString()}
const commonsSummary=${commonsSummary.toString()}
const attentionSummary=${attentionSummary.toString()}
const bodySummary=${bodySummary.toString()}
const physicalBlock=${physicalBlock.toString()}
${creatorScript}
${viewportScript}
async function send(payload){
  const response=await fetch('/prime-world',{method:'POST',headers:{'Content-Type':'application/json','X-Prime-World':'studio'},
    body:JSON.stringify({ref:current?.ref,tick:current?.state.tick,revision:current?.revision,...payload})})
  const data=await response.json()
  if(!response.ok)throw Error(data.error||'Could not load the world')
  return data
}
async function guideRun(fn){
  if(busy)return
  busy=true
  document.body.classList.add('busy')
  try{await fn()}catch(e){tell(e.message,true)}
  finally{busy=false;document.body.classList.remove('busy')}
}
const syncGuide=(${routeGuide.toString()})($,guideRun,()=>({
  guide:(region,{reserve,prior})=>send({op:'guide',region,reserve,note:prior}),
  async step(region,note,reserve){
    if(dirty()||!canLeave())throw Error('Save or discard the draft before taking a step.')
    const data=await send({op:'guideStep',region,note,reserve})
    angle=data.angle
    lens='eyes'
    pitch=data.pitch
    draw(data)
  }
}),({label})=>tell(label+' · '+current.ref+' saved at turn '+current.state.tick),(note,filename)=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([pretty(note)],{type:'application/json'}))
  link.download=filename
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
})
function draw(data){
  const {state:s,ref,revision,trace,exits,definition}=data
  const {context:c,local}=s
  current=data
  syncGuide(ref,{tick:s.tick,at:s.at,exits},revision,definition)
  choices('region',Object.keys(definition.regions),s.at)
  const pin=definition.recipes?.[s.at],item=pin?.object
  $('objects').hidden=!item&&(s.at!=='Quay'||definition.shrine?.at===s.at||!!pin)
  $('addBench').hidden=!!item
  $('objectCopy').hidden=!item
  $('objectInfo').textContent=item?item.source.title+' · r'+item.revision+' · '+item.source.instances.length+' components. Open the saved HTML to edit the design.':'Add the harbour set with a bench on the first deck.'
  $('addBench').onclick=()=>request({op:'reviseObject',region:s.at,change:{op:'bench',ref:'tide'}},'Bench placed')
  $('objectCopy').onclick=()=>request({op:'html'})
  mode(false)
  history.replaceState(null,'','?ref='+encodeURIComponent(ref))
  $('work').hidden=$('reload').hidden=false
  choices('saves',['',...data.refs],ref)
  choices('focus',exits.map(e=>e.to),data.focus)
  $('focus').disabled=!exits.length
  if(url) URL.revokeObjectURL(url)
  url=URL.createObjectURL(new Blob([data.svg],{type:'image/svg+xml'}))
  $('frame').src=$('download').href=url
  $('gaze').hidden=!data.camera
  $('switchView').hidden=!c.space?.position
  $('switchView').textContent=data.camera?'Map':'Resident view'
  $('rotate').textContent=data.camera?'Right':'Rotate view'
  if(data.camera)showEyes(data)
  else cancelViewport()
  $('frame').alt=c.resident+' at '+s.at+' · '+exits.map(e=>e.to+' '+(e.blocked||'passable')).join(', ')
  $('where').textContent=showCharacter(s)+' at '+s.at
  $('status').textContent=ref+'  /  Revision '+revision+'  /  Turn '+s.tick+'  /  '+s.gas+' gas'
  $('facts').textContent='Nearby · '+(c.nearby.join(', ')||'No one')+'\nSkills · '+(c.skills.join(', ')||'None yet')
  if(c.space)$('facts').textContent+='\n'+spatialSummary(c.space).join('\n')
  $('actions').replaceChildren()
  function button(label,action,reason){
    reason=reason||physicalBlock(c.embodiment,action)
    const b=document.createElement('button')
    b.textContent=label+(reason?' · '+reason:'')
    b.disabled=!!reason||!s.gas||(action.op!=='wait'&&!!c.time?.dormant.includes(c.resident))
    b.onclick=()=>request({op:'act',action,...(action.op==='slide'?{angle,pitch}:{})},label)
    $('actions').append(b)
  }
  const community=c.cosmos
  $('commons').hidden=!community
  if(community){
    $('commons').textContent=commonsSummary(community)
    for(const lot of community.splits??[])button('Split '+lot,{op:'split',lot})
    if(community.next){
      button('Step one turn',{op:'spin',limit:1})
      button('Run up to 6 turns',{op:'spin',limit:6})
      button('Run until rest',{op:'spin',limit:24})
    }
  }
  const plans=Object.values(c.attention??{})
  $('attention').hidden=!plans.length
  $('attention').textContent=plans.map(attentionSummary).join('\n\n')
  for(const plan of plans)if(plan.question)button('Let '+plan.who+' decide',{op:'attend',who:plan.who})
  $('bodyPanel').hidden=!c.embodiment
  if(c.embodiment)$('bodyText').textContent=bodySummary(c.embodiment)
  $('evidence').hidden=!data.notebook
  if(data.notebook){
    $('group').onchange=()=>$('notes').textContent=data.notebook.views[$('group').value||'beliefs']||'No observations yet.'
    $('group').onchange()
    for(const choice of data.notebook.choices)button(choice.label,choice.action,choice.blocked)
  }
  $('forecast').hidden=!data.forecasts?.length
  if(c.time){
    const {clocks,starts,duties,dormant}=c.time
    const names=['Wait',...starts.map(k=>'Start '+k)]
    $('facts').textContent+=' · Sun '+clocks.Sun.phase+' · Dormant '+(dormant.join(', ')||'none')+' · '+Object.entries(duties).map(([k,v])=>k+' '+(v||'vacant')).join(', ')
    $('future').textContent=data.forecasts.map((f,i)=>names[i]+' → '+Object.entries(f.clocks).map(([k,v])=>k+' '+(v.active?v.phase:'paused')).join(', ')+' · awake '+f.awake.join(', ')+' · '+pretty(f.duties)).join('\n')
    for(const clock of starts)button('Start '+clock,{op:'start',clock})
    button('Wait one turn',{op:'wait'})
  }
  for(const t of c.lessons) if(!c.skills.includes(t.skill))
    button('Learn '+t.skill+' from '+t.from,{op:'learn',from:t.from,skill:t.skill},c.requirements[s.at+':learn'])
  if(c.kind==='bellwater')button('Review screen',{op:'review'},c.requirements[s.at+':review'])
  if(c.kind==='violet'&&!local.won&&local.walk.length<=local.limit){
    const here=local.walk.at(-1)
    if(local.pilot)button('Pilot one step',{op:'pilot'},c.requirements[s.at+':pilot'])
    for(const [a,b] of data.paths)if(a===here||b===here){
      const to=a===here?b:a
      button('Step to '+to,{op:'step',to},c.requirements[s.at+':step'])
    }
  }
  for(const x of c.embodiment?.choices??[])button(x.label,x.action,x.blocked)
  for(const {label,action,blocked} of c.space?.interactions??[])
    button(label,action,blocked||c.requirements[s.at+':'+action.op])
  for(const m of c.space?.moves??[])button('Move '+m.label+' · 1 m',{op:'move',x:m.x,y:m.y},m.blocked||c.requirements[s.at+':move'])
  for(const e of exits)button('Walk to '+e.to,{op:'walk',to:e.to},e.blocked)
  if(c.kind==='river'){
    for(const who of ['Bea','Ren'])for(const value of [true,false])
      button(who+' reports '+(value?'yes':'no'),{op:'river',cmd:{op:'report',rev:local.rev,who,value}},c.requirements[s.at+':river'])
    for(const side of ['W','E']) for(const op of ['offer','accept','turn']){
      const cmd={op,rev:local.rev,[op==='accept'?'by':'to']:side}
      button(op+' '+side,{op:'river',cmd},c.requirements[s.at+':river'])
    }
  }
  $('effects').textContent=trace.changed.length?'Updated '+trace.changed.join(', '):
    (trace.rebuilt?'Loaded the saved rules.':'Turn '+s.tick+' · '+s.at)
  if(trace.events?.length)$('effects').textContent+=' · '+trace.events.map(e=>e.op==='handoff'?e.role+' '+(e.from||'vacant')+' → '+(e.to||'vacant'):e.who+' '+e.op).join(', ')
  $('inspect').textContent=pretty({state:s,propagation:trace})
  const intent=JSON.parse(JSON.stringify(definition))
  if(intent.shrine){
    delete intent.recipes[intent.shrine.at]
    if(!Object.keys(intent.recipes).length)delete intent.recipes
  }
  $('draft').value=source=pretty(intent)
  ruleLabel()
}
async function request(cmd,label){
  if(busy)return
  if(cmd.op!=='edit'&&dirty()&&!confirm('Discard your unsaved constitution edit?')){
    $('saves').value=current.ref
    return
  }
  if(!['previewRecipe','createRecipe','saveRecipe','bindDraft'].includes(cmd.op)&&!canLeave()){
    $('saves').value=current.ref
    return
  }
  busy=true
  $('creator').inert=true
  document.body.classList.add('busy')
  $('draft').readOnly=true
  try{
    const data=await send(cmd)
    if(['previewRecipe','saveRecipe','createRecipe'].includes(cmd.op)){
      let preview=data
      if(cmd.op!=='previewRecipe'){
        clearRecipe()
        $('recipeRef').value=data.recipeRef
        try{preview=await send({op:'previewRecipe',region:cmd.region,recipeRef:data.recipeRef})}
        catch(e){throw Error('Saved '+data.recipeRef+' in the library. '+e.message)}
      }
      editRecipe(preview)
      tell(preview.region+' · '+preview.status+' · '+preview.pin.kind+' · '+preview.pin.digest.slice(7,19))
      return
    }
    if(cmd.op==='checkpoint'||cmd.op==='html'){
      const html=cmd.op==='html'
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([html?data.html:JSON.stringify(data)],{type:html?'text/html':'application/json'}))
      link.download=current.ref+(html?'.html':'.json')
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),1000)
      tell(html?'Open the downloaded HTML to play offline.':'Import this checkpoint into a new local browser save.')
      return
    }
    if(cmd.op==='list'){
      $('runtime').textContent='World workshop · '+data.runtime.version+' · '+data.runtime.source
      choices('saves',['',...data.refs],'')
      tell('Name a new world or choose a saved world. Each action saves automatically.')
      return
    }
    if(cmd.op==='edit'&&current.revision===data.revision)label='No changes'
    angle=data.angle
    lens=cmd.mode??'eyes'
    pitch=data.pitch
    draw(data)
    tell(label+' · '+data.ref+' saved at turn '+data.state.tick)
  }catch(e){
    $('saves').value=current?.ref||''
    if(current)$('focus').value=current.focus||''
    tell(e.message,true)
  } finally {busy=false;$('creator').inert=false;document.body.classList.remove('busy');$('draft').readOnly=false}
}
const parseReturn=${readCheckpoint.toString().replaceAll('</script','<\\/script')}
$('bring').onclick=()=>{
  if($('name').reportValidity())$('returnFile').click()
}
$('returnFile').onchange=async()=>{
  const file=$('returnFile').files[0]
  if(!file)return
  $('returnFile').value=''
  const ref=$('name').value
  try{
    if(file.size>16*1024*1024)throw Error('Choose a world file up to 16 MiB')
    const progress=parseReturn(await file.text())
    if(progress?.format!=='mojulo-local-1')throw Error('Expected a saved playable HTML or checkpoint JSON')
    await request({op:'import',ref,progress},'Resumed')
  }catch(e){tell(e.message,true)}
}
$('create').onsubmit=e=>{e.preventDefault();return request({op:'create',ref:$('name').value,template:$('template').value||'harbour'},'World created')}
$('saves').onchange=e=>{if(e.target.value)request({op:'open',ref:e.target.value},'Returned')}
$('html').onclick=()=>current&&request({op:'html'})
$('portable').onclick=()=>current&&request({op:'checkpoint'})
$('reload').onclick=()=>request({op:'open'},'Reloaded')
function look(turn=0,tilt=0,mode=lens,reset=false){
  return request({op:'open',focus:$('focus').value||undefined,mode,
    angle:reset?undefined:angle+turn,pitch:reset||!current.camera?undefined:Math.max(-80,Math.min(80,pitch+tilt))},'View updated')
}
$('focus').onchange=$('resetLook').onclick=()=>look(0,0,lens,true)
$('switchView').onclick=()=>look(0,0,current.camera?'map':'eyes',true)
$('rotate').onclick=()=>look(current.camera?30:45)
$('left').onclick=()=>look(-30)
$('up').onclick=()=>look(0,15)
$('down').onclick=()=>look(0,-15)
$('draft').oninput=ruleLabel
$('undo').onclick=()=>{$('draft').value=source;ruleLabel();tell('Draft discarded')}
$('toggle').onclick=()=>{
  try {
    const d=draft()
    if(d.laws.some(towerRule))d.laws=d.laws.filter(x=>!towerRule(x))
    else d.laws.push({at:'Tower',on:'enter',requires:'signals'})
    $('draft').value=pretty(d)
    ruleLabel()
    tell('Draft changed. Apply edit to save it.')
  }catch(e){tell(e.message,true)}
}
$('apply').onclick=()=>{try{return request({op:'edit',definition:draft()},'Constitution updated')}catch(e){tell(e.message,true)}}
window.onbeforeunload=e=>{if(dirty()||recipeDirty()){e.preventDefault();e.returnValue=''}}
const ref=new URL(location.href).searchParams.get('ref')
await request({op:'list'})
if(ref)await request({op:'open',ref},'Returned')
</script></body></html>`
