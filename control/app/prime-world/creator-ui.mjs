import detailed from '../../../world/detailed-harbour.json' with {type:'json'}
import harbour from '../../../world/harbour-recipe.json' with {type:'json'}

export const workshop=String.raw`
<div class="row" id="modes"><button id="design" class="primary">Create &amp; edit places</button>
<button id="inhabit" hidden>Return to resident</button><span id="journey"></span></div>
<section id="creator" hidden>
<div class="row"><label>Region <select id="region"></select></label>
<button id="browse" class="primary">Browse library</button>
<button id="detailedHarbour">Detailed harbour</button><button id="newHarbour">New harbour</button>
<button id="recover" hidden>Copy saved recipe</button>
<input id="recipeRef" placeholder="Sketch ref" aria-label="Sketch ref">
<button id="checkRecipe">Load revision</button></div>
<p id="binding"></p>
<div id="picker" hidden><button id="closePicker">Close library</button>
<iframe id="library" title="Mojulo recipe library"></iframe></div>
<div class="grid" id="bench" hidden>
<div><h3 id="previewHeading">Place preview</h3>
<div class="row" id="cameraTools" hidden>
<button id="overview">Overview</button><button id="frameBlock">Frame selected block</button>
<button id="orbitLeft">Orbit left</button><button id="orbitRight">Orbit right</button>
<button id="near">Zoom in</button><button id="far">Zoom out</button></div>
<div id="draftScreen"></div><p id="draftNote" role="status"></p>
<p id="previewNote"></p>
<iframe id="live" title="Live 3.3 world preview" allow="fullscreen" hidden></iframe>
<p id="compare"></p>
<button id="applyLocal" hidden>Apply to world only</button>
<button class="primary" id="acceptRecipe" disabled>Accept revision and return</button>
<p>Apply to world only saves a local copy. Accept revision uses the saved library recipe. Neither spends a turn. The native preview shows blocks only.</p></div>
<aside><h3>Library editor</h3>
<label>Sketch title <input id="recipeTitle"></label>
<div id="blockTools" hidden><p id="walkLine"></p><label>Block <select id="block"></select></label>
<div class="row"><label>X <input type="number" step="any" id="bx"></label>
<label>Y <input type="number" step="any" id="by"></label>
<label>Z <input type="number" step="any" id="bz"></label>
<label>Mass (kg) <input type="number" step="any" min="0" max="100000" placeholder="Unspecified" id="mass"></label></div></div>
<details id="raw"><summary>Recipe JSON</summary>
<textarea id="manifest" aria-label="Recipe JSON" spellcheck="false"></textarea></details>
<div class="row"><button id="saveRecipe" class="primary">Save to library</button><button id="copyRecipe">Save as new</button></div>
<p>Saving updates the library only. Review the saved preview before accepting.</p></aside>
</div></section>`

export const creatorScript=String.raw`
const harbourSeed=${JSON.stringify(harbour)}
let loaded,baseline='',selectedRegion,editing=false
const recipeText=()=>JSON.stringify([$('recipeTitle').value,$('manifest').value])
const recipeDirty=()=>editing&&!$('bench').hidden&&recipeText()!==baseline
const canLeave=()=>!recipeDirty()||confirm('Discard your unsaved recipe changes?')
function picker(open){
  $('picker').hidden=!open
  $('library').src=open?'/library?shelf=scenes&pick=prime':'about:blank'
}
function clearRecipe(){
  cancelViewport()
  orbit=0;zoom=1;framed=false
  loaded=null
  $('bench').hidden=true
  $('live').hidden=true
  $('live').src='about:blank'
  $('acceptRecipe').disabled=true
  picker(false)
}
function resetRecipe(){
  clearRecipe()
  selectedRegion=$('region').value
  const pin=current.definition.recipes?.[selectedRegion]
  $('recover').hidden=!pin
  $('recipeRef').value=pin?.ref||''
  $('binding').textContent=pin?'In this save · '+pin.ref+' · '+pin.kind+' · '+pin.digest.slice(7,19):'No recipe attached to '+selectedRegion+'. Browse the library or start a harbour.'
}
function mode(create){
  editing=create
  $('creator').hidden=$('inhabit').hidden=!create
  $('residentPanel').hidden=create
  $('design').hidden=create
  $('journey').textContent=current.state.context.resident+' at '+current.state.at+' · Turn '+current.state.tick+' · Revision '+current.revision
  $('inhabit').textContent='Return as '+current.state.context.resident
  if(!create)clearRecipe()
}
function position(){
  const selected=JSON.parse($('manifest').value).blocks[Number($('block').value)]
  const xyz=selected.at
  $('mass').value=selected.massKg??''
  const fields=['bx','by','bz']
  fields.forEach((id,i)=>$(id).value=xyz[i])
}
function blocks(){
  $('blockTools').hidden=true
  const space=selectedRegion===current.state.at&&current.state.context.space
  const coords=p=>p.map(v=>Number(v.toFixed(2))).join(', ')
  $('walkLine').textContent=space?.position?['Saved position · '+coords(space.position)+' m',
    ...space.paths.filter(p=>p.end).map(p=>p.to+' gate · '+coords(p.end)+' m')].join(' / '):'Block coordinates in metres · Z is up'
  try{
    const m=JSON.parse($('manifest').value)
    if(m.kind!=='greybox'||!m.blocks?.length||!m.blocks.every(b=>Array.isArray(b.at)))return
    const starter=m.blocks.length>=harbourSeed.blocks.length&&m.blocks.slice(0,harbourSeed.blocks.length).every((b,i)=>
      JSON.stringify(b.size)===JSON.stringify(harbourSeed.blocks[i].size))
    const labels=['Quay','Pier','Landing','Tower','Gallery','Lantern','Roof','Crate','Bollard','Lamp']
    $('block').replaceChildren(...m.blocks.map((b,i)=>new Option(starter&&labels[i]?labels[i]:(i+1)+' · '+(b.tone||'floor'),String(i))))
    $('block').value=String(starter?7:0)
    if(starter)$('walkLine').textContent+=' · The pier crosses X 0, Y 0.'
    position()
    $('blockTools').hidden=false
  }catch{}
}
function changed(){
  $('acceptRecipe').disabled=$('saveRecipe').disabled||!loaded||loaded.status==='current'||recipeDirty()
  $('previewNote').textContent=recipeDirty()?'Draft · The saved world is unchanged.':
    loaded?.mode==='world'?'Saved library revision · '+loaded.pin.digest.slice(7,19):!loaded?'Current local recipe':'No live 3.3 world view for this recipe.'
  showDraft()
}
function editRecipe(data,seed=harbourSeed,local=false){
  clearRecipe()
  loaded=data
  const m=data?.pin.manifest??seed
  $('recipeTitle').value=data?.title??seed.title??'Saved place'
  $('manifest').value=pretty(m)
  $('recipeRef').value=data?.pin.ref??''
  $('bench').hidden=false
  $('saveRecipe').disabled=false
  $('saveRecipe').hidden=!data||data.mode!=='world'
  $('copyRecipe').textContent=data?'Save as new':'Create in library'
  $('raw').open=m.kind!=='greybox'
  $('compare').textContent=data?selectedRegion+' · '+data.status+' · '+data.pin.kind+' · '+data.pin.ref:'Draft · No library changes yet.'
  if(data?.mode==='world'&&m.kind!=='greybox'){
    $('live').hidden=false
    $('live').src='/api/sketches/'+encodeURIComponent(data.pin.ref)+'/world?primeVersion='+encodeURIComponent(data.version)
  }
  baseline=data||local?recipeText():''
  blocks()
  changed()
}
$('mass').oninput=()=>{
  const m=JSON.parse($('manifest').value)
  const b=m.blocks[Number($('block').value)]
  if($('mass').value==='')delete b.massKg
  else b.massKg=Number($('mass').value)
  $('manifest').value=pretty(m)
  changed()
}
$('block').onchange=()=>{position();if(framed)showDraft()}
for(const id of ['bx','by','bz'])$(id).oninput=()=>{
  const coords=['bx','by','bz'].map(k=>$(k).value===''?NaN:Number($(k).value))
  if(!coords.every(Number.isFinite)){$('acceptRecipe').disabled=true;return}
  const m=JSON.parse($('manifest').value)
  m.blocks[Number($('block').value)].at=coords
  $('manifest').value=pretty(m)
  changed()
}
$('manifest').oninput=()=>{blocks();changed()}
$('recipeTitle').oninput=changed
$('recipeRef').oninput=()=>{
  if(!loaded)return
  const mismatch=$('recipeRef').value.trim()!==loaded.pin.ref
  $('saveRecipe').disabled=mismatch
  $('acceptRecipe').disabled=mismatch||loaded.status==='current'||recipeDirty()
  if(mismatch)$('previewNote').textContent='Load the new ref to replace this selection.'
  else changed()
}
async function loadRecipe(recipeRef){
  if(busy||!canLeave())return
  picker(false)
  $('recipeRef').value=recipeRef
  $('recipeRef').oninput()
  return request({op:'previewRecipe',region:selectedRegion,recipeRef})
}
async function openSelection(){
  const pin=current.definition.recipes?.[selectedRegion]
  if(!pin)return
  if(current.definition.shrine?.at===selectedRegion){
    editRecipe(null,pin.manifest,true)
    $('compare').textContent='Benevolent Shrine · Edit the constitution to regenerate. Applying blocks here replaces the generator with a local copy.'
    return
  }
  if(pin.ref==='local:'+selectedRegion){
    editRecipe(null,pin.manifest,true)
    $('compare').textContent='Local recipe · '+selectedRegion
    return
  }
  await loadRecipe(pin.ref)
  if(!loaded&&pin.kind==='greybox'){
    $('recover').onclick()
    tell('Library recipe unavailable. Editing a copy from the saved world.')
  }
}
$('design').onclick=()=>{
  if(busy)return
  if(dirty()&&!confirm('Discard your unsaved constitution edit?'))return
  $('draft').value=source
  mode(true)
  resetRecipe()
  return openSelection()
}
$('inhabit').onclick=()=>request({op:'open'},'Returned')
$('detailedHarbour').onclick=()=>{if(canLeave())editRecipe(null,${JSON.stringify(detailed)})}
$('newHarbour').onclick=()=>{if(canLeave())editRecipe(null)}
$('recover').onclick=()=>{
  if(!canLeave())return
  const pin=current.definition.recipes[selectedRegion]
  const copy=JSON.parse(JSON.stringify(pin.manifest))
  // Phase 16 named its starter blocks inside the manifest. Only strip that
  // known sequence in the new draft. The old checkpoint stays byte-identical.
  const ids='quay pier landing tower gallery lantern roof crate bollard lamp'
  const legacy=copy.kind==='greybox'&&copy.blocks.map(b=>b.id).join(' ')===ids
  if(legacy)for(const b of copy.blocks)delete b.id
  editRecipe(null,copy)
  tell(legacy?'Copied the old harbour without block IDs for 3.3.':'Copied the saved recipe into a new draft.')
}
$('region').onchange=()=>{
  if(busy||!canLeave()){$('region').value=selectedRegion;return}
  resetRecipe()
  return openSelection()
}
$('browse').onclick=()=>picker(true)
$('closePicker').onclick=()=>picker(false)
window.onmessage=e=>{
  if(!editing||busy||$('picker').hidden||e.origin!==location.origin||e.source!==$('library').contentWindow||
    e.data?.type!=='mojulo.library.pick'||typeof e.data.ref!=='string')return
  return loadRecipe(e.data.ref)
}
$('checkRecipe').onclick=()=>loadRecipe($('recipeRef').value.trim())
$('acceptRecipe').onclick=()=>loaded&&!recipeDirty()&&request({op:'bindRecipe',region:selectedRegion,
  recipeRef:loaded.pin.ref,digest:loaded.pin.digest},'Recipe accepted')
function saveRecipe(create){
  try{
    if(!$('blockTools').hidden&&['bx','by','bz'].some(k=>$(k).value===''))throw Error('Complete all three coordinates.')
    return request({op:create?'createRecipe':'saveRecipe',region:selectedRegion,recipeRef:loaded?.pin.ref,
      version:loaded?.version,title:$('recipeTitle').value,manifest:JSON.parse($('manifest').value)})
  }catch(e){tell(e.message,true)}
}
$('applyLocal').onclick=()=>{
  try{
    if(!$('blockTools').hidden&&['bx','by','bz'].some(id=>$(id).value===''))throw Error('Complete all three coordinates.')
    const manifest=JSON.parse($('manifest').value)
    if($('recipeTitle').value.trim())manifest.title=$('recipeTitle').value.trim()
    return request({op:'bindDraft',region:selectedRegion,source:{manifest}},'Local recipe applied')
  }catch(e){tell(e.message,true)}
}
$('copyRecipe').onclick=()=>saveRecipe(true)
$('saveRecipe').onclick=()=>saveRecipe(false)
`
