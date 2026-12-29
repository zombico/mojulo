// One device for both editor and resident. The original SVG remains available
// for map mode, downloads and a cold start while the field is being built.
export const viewport=String.raw`
<div id="nativeView" hidden>
  <canvas id="cpuCanvas" width="1200" height="620" aria-label="Mojulo CPU view" hidden></canvas>
  <canvas id="gpuCanvas" width="1200" height="620" aria-label="Mojulo WebGPU view" hidden></canvas>
  <div class="row"><small id="backend"></small>
    <button id="benchmark" type="button">Harbour benchmark</button><button id="compareCPU" hidden>Compare with CPU</button>
    <button id="capture">Save viewport PNG</button></div>
<details id="reusePanel" hidden><summary>Frame changes</summary>
<div class="row"><label>Surface detail <select id="surfaceDetail"><option value="0">Original</option><option value="4">Retained · 4 taps</option><option value="16">Retained · 16 taps</option><option value="64">Retained · 64 taps</option></select></label>
<label>Detail budget per pass <select id="gasLimit"><option value="auto" selected>Automatic · measured</option><option value="adaptive">Adaptive · cache misses</option><option value="1024">1,024</option><option value="512">512</option><option value="256">256</option><option value="0">0 · Hold</option><option value="full">Unlimited</option></select></label>
<label><input type="checkbox" id="autoDetail" checked> Refine when still</label>
<button id="refineDetail" type="button">Spend next pass</button></div>
<pre id="reuseLog" style="white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 monospace"></pre></details>
</div>`

export const viewportScript=String.raw`
let serial=0,queue=Promise.resolve(),engine,orbit=0,zoom=1,framed=false
const nativeIDs={surfaceDetail:'surfaceDetail',benchmark:'benchmark',gasLimit:'gasLimit',autoDetail:'autoDetail',refineDetail:'refineDetail',reuseLog:'reuseLog',reusePanel:'reusePanel',backend:'backend',frame:'cpuCanvas',gpu:'gpuCanvas',compare:'compareCPU'}
async function loadEngine(){
  const [{display},{studioProjection}]=await Promise.all([
    import('/prime-world?native=world/browser/display.mjs'),
    import('/prime-world?native=world/render/frame.mjs')
  ])
  const renderer=display(key=>$(nativeIDs[key]))
  const project=studioProjection()
  const session={render:({frame})=>({frame})}
  return {renderer,project,session}
}
function cancelViewport(){
  serial++
  $('nativeView').hidden=true
  $('frame').hidden=false
  $('nativeNote').textContent=$('draftNote').textContent=''
}
function present(author,read){
  cancelViewport()
  const token=serial, note=$(author?'draftNote':'nativeNote')
  if(!$('cpuCanvas').getContext)return
  note.textContent=engine?'Drawing…':'Preparing Mojulo materials…'
  queue=queue.then(async()=>{
    if(token!==serial)return
    const {renderer,project,session}=await (engine??=loadEngine())
    if(token!==serial)return
    const view=await read()
    if(token!==serial)return
    const frame=project({...view,scope:JSON.stringify([current.ref,author])})
    await renderer.show(session,{frame})
    if(token!==serial)return
    $(author?'draftScreen':'viewport').append($('nativeView'))
    $('nativeView').hidden=false
    $('frame').hidden=!author
    note.textContent=''
  }).catch(error=>{
    if(token===serial)note.textContent='Viewport unavailable · '+error.message
  })
}
function showEyes(data){
  const link=new URL('/prime-world',location.href)
  for(const [key,value] of Object.entries({eyes:data.ref,tick:data.state.tick,revision:data.revision,
    focus:data.focus||'',angle:data.angle,pitch:data.pitch}))link.searchParams.set(key,value)
  $('viewport').title='Resident camera · '+data.state.context.resident
  present(false,async()=>{
    const response=await fetch(link.href)
    const view=await response.json()
    if(!response.ok)throw Error(view.error||'Reload the saved view')
    return view
  })
}
function showDraft(){
  if(!editing||$('bench').hidden)return
  let manifest
  try{manifest=JSON.parse($('manifest').value)}catch{}
  const native=manifest?.kind==='greybox'
  $('cameraTools').hidden=!native
  $('applyLocal').hidden=!native||current.definition.regions[selectedRegion]!=='place'
  $('live').hidden=native||!loaded||loaded.mode!=='world'||recipeDirty()
  if(!native){
    cancelViewport()
    if(!manifest)$('draftNote').textContent='Complete the recipe JSON to preview.'
    return
  }
  const lens={angle:orbit,zoom,block:framed?Number($('block').value):undefined}
  present(true,()=>({manifest,lens,environment:current.definition.environments?.[selectedRegion],region:selectedRegion,tick:current.state.tick}))
}
$('orbitLeft').onclick=()=>{orbit-=30;showDraft()}
$('orbitRight').onclick=()=>{orbit+=30;showDraft()}
$('near').onclick=()=>{zoom=Math.min(4,zoom*1.4);showDraft()}
$('far').onclick=()=>{zoom=Math.max(.25,zoom/1.4);showDraft()}
$('frameBlock').onclick=()=>{framed=true;zoom=1;showDraft()}
$('overview').onclick=()=>{orbit=0;zoom=1;framed=false;showDraft()}
$('compareCPU').onclick=()=>{
  const token=serial
  queue=queue.then(async()=>{if(token===serial)await (await engine).renderer.compare()}).catch(error=>tell(error.message,true))
}
$('capture').onclick=()=>{
  const token=serial
  queue=queue.then(async()=>{
    if(token!==serial)return
    const canvas=await (await engine).renderer.capture()
    if(token!==serial)return
    const a=document.createElement('a')
    a.download=current.ref+'-'+(editing?'draft':'resident')+'-'+current.state.tick+'.png'
    a.href=canvas.toDataURL('image/png')
    a.click()
  }).catch(error=>tell(error.message,true))
}
`
