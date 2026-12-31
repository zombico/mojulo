import {stageScreen} from './stage-view.mjs'
import {shadowMaintenance} from '../render/crossover.mjs'
import {surfaceWork} from '../render/manifestation.mjs'
import {maintenanceEnabled,createShadowKnowledge,shadowContext} from '../render/shadow-knowledge.mjs'
import {showCrossover} from './crossover-panel.mjs'
import data from './stillwater.mjs'
import {inspectPass,explainViews,createProjection,createMaterials,cpuFrame,retainedCPU} from '../render/frame.mjs'
import {openGPU,previewGPU} from '../render/webgpu.mjs'

function paint(canvas,{w,h,rgb}){
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h)
  for(let y=0,p=0,i=0;y<h;y++){
    i++
    for(let x=0;x<w;x++){
      for(let c=0;c<3;c++)image.data[p++]=rgb[i++]
      image.data[p++]=255
    }
  }
  ctx.putImageData(image,0,0)
}

export function display(el){
  const gpuCanvas=el('gpu'),canvas=el('frame'),label=el('backend')
  const cpu=retainedCPU(),stage=stageScreen(canvas)
  let lastLimited=false,gpu,materials,last,owner,project,preview,disabled=false
  const limit=el('gasLimit'),auto=el('autoDetail'),refine=el('refineDetail')
  // Apply a changed memory limit on the next draw without spending detail gas.
  const anchor=limit?.closest?.('label')
  let memory
  if(anchor){
    const label=document.createElement('label')
    label.textContent='Shadow and idle memory (MiB) '
    label.title='Applies on the next draw. Active work is always protected.'
    memory=document.createElement('select')
    for(const mib of [0,1,2,4,8,12,16,20,24,28,32])memory.add(new Option(String(mib),String(mib)))
    memory.value='32'
    label.append(memory)
    anchor.after(label)
  }
  const idleBudget=()=>Number(memory?.value??32)*1048576
  const gas=()=>limit?.value==='adaptive'?'adaptive':limit?.value==='auto'?'auto':limit?.value&&limit.value!=='full'?Number(limit.value):Infinity
  let revision=0
  const knowledge=createShadowKnowledge()
  const panel=el('reusePanel')
  let evidencePanel,pinned,diagnostic,compareViews,probeView,lookPreview
  if(panel?.append&&globalThis.document?.createElement){
    const pin=document.createElement('button'),compare=document.createElement('button')
    diagnostic=document.createElement('p')
    compareViews=compare
    pin.type=compare.type='button'
    pin.textContent='Pin view'
    compare.textContent='Explain change'
    compare.disabled=true
    pin.onclick=()=>{
      if(!last)return
      pinned=last
      probeView.hidden=!last.packet.environment&&last.packet.slots?.[0]?.key!=='pass-v1/court'
      lookPreview.hidden=true
      compare.disabled=false
      diagnostic.textContent='Pinned turn '+last.tick+'. Move, look around or edit the scene, then compare.'
    }
    compare.onclick=()=>{
      if(!pinned||!last)return
      lookPreview.hidden=true
      const {decision,rank}=explainViews(pinned.packet,last.packet)
      diagnostic.textContent='Three angles · '+decision+' · '+(rank.length?
        rank.map(r=>r.family+' '+Math.round(r.gain*100)+'%').join(' / ')+
          '. Each score measures how much of the RGB change that factor alone explains in simplified views.':
        'No visible change in the simplified views.')
    }
    probeView=document.createElement('button')
    probeView.type='button'
    probeView.textContent='Find next look'
    probeView.hidden=true
    lookPreview=document.createElement('canvas')
    lookPreview.width=600
    lookPreview.height=310
    lookPreview.hidden=true
    probeView.onclick=()=>{
      if(!pinned||!last)return
      const result=inspectPass(pinned.packet,last.packet,materials)
      lookPreview.hidden=!result.image
      if(result.image)paint(lookPreview,result.image)
      diagnostic.textContent=result.image?
        (result.nearTie?'Close initial scores · ':'')+'Checked two leading looks · yaw '+result.best.yaw+'° · pitch '+result.best.pitch+'° · '+result.decision+
        ' · tested at 32, 64 and 128 pixels wide. This preview leaves Iva in place.':
        result.decision==='unchanged'?'No change since the pin.':'No angle separated the predictions well enough.'
    }
    evidencePanel=document.createElement('details')
    panel.append(pin,compare,diagnostic,probeView,lookPreview,evidencePanel)
  }
  // No forced idle timeout. A busy browser can defer work indefinitely.
  let timer,job,ready=false,summary=''
  const enabled=typeof globalThis.requestIdleCallback==='function'
  const quiet=()=>ready&&gpu&&!gpuCanvas.hidden&&!document.hidden&&maintenanceEnabled(gas(),idleBudget())&&!document.querySelector('dialog[open]')&&
    !navigator.scheduling?.isInputPending?.()
  function idle(signal){
    return new Promise((resolve,reject)=>{
      let id
      function stop(){cancelIdleCallback(id);reject(signal.reason)}
      function slot(deadline){
        if(deadline.timeRemaining()<12){id=requestIdleCallback(slot);return}
        signal.removeEventListener('abort',stop)
        resolve()
      }
      signal.addEventListener('abort',stop,{once:true})
      id=requestIdleCallback(slot)
    })
  }
  const maintenance=shadowMaintenance({knowledge,idle})
  function interrupt(){
    ready=false
    clearTimeout(timer)
    job?.abort()
  }
  function arm(delay=3000){
    if(!enabled||!ready)return
    clearTimeout(timer)
    timer=setTimeout(async()=>{
      if(!quiet())return
      const controller=job=new AbortController()
      const stop=setTimeout(()=>controller.abort(),30000)
      try{
        const result=await maintenance.run({
          context:shadowContext(gpu,materials.work),signal:controller.signal,visible:quiet,
          prepare:()=>({canvas:document.createElement('canvas'),
            materials:{...createMaterials(materials.field.slice()),work:materials.work}}),
          apply:install
        })
        if(result){
          summary='Shadow maintenance · '+result.target+' '+result.status+' · '+result.spent+' draws'
          if(!controller.signal.aborted)el('reuseLog').textContent+='\n'+summary
        }
      }finally{
        clearTimeout(stop)
        if(job===controller){job=null;if(!controller.signal.aborted)arm(61000)}
      }
    },delay)
  }
  if(enabled){
    const activity=()=>{
      const resume=ready
      interrupt()
      ready=resume
      arm()
    }
    for(const event of ['pointerdown','pointermove','keydown','wheel','visibilitychange','change'])
      document.addEventListener(event,activity,{capture:true,passive:true})
    document.addEventListener('close',activity,true)
    globalThis.addEventListener('pagehide',interrupt)
  }
  function install(profile){
    return gpu?.setShadowProfile(profile,(name,at)=>knowledge.flag(profile,name,at))??false
  }
  function restore(){
    if(gpu)install(knowledge.inspect(shadowContext(gpu,materials.work)).profile)
  }
  const benchmark=el('benchmark')
  if(benchmark)benchmark.onclick=()=>{
    job?.abort()
    ++revision
    const work=selectedWork()
    showCrossover({work,knowledge,context:gpu&&shadowContext(gpu,work),
      apply:install})
  }
  function schedule(merit){
    if(refine)refine.disabled=!merit?.deferred||gas()===0
    if(!merit?.deferred||!auto?.checked||!gas())return
    const token=revision
    setTimeout(()=>{if(token===revision&&auto.checked)refresh()},180)
  }
  async function refresh(){
    interrupt()
    if(!last)return
    const token=++revision
    if(!gpu)return fallback()
    try{
      const transfer=await gpu.draw(last,false,{gas:gas(),idleBudget:idleBudget()})
      if(token===revision)present(transfer)
    }catch(error){if(token===revision)fallback(error)}
  }
  const detail=el('surfaceDetail')
  const selectedWork=()=>surfaceWork('combined',Number(detail?.value)||0)
  if(detail)detail.onchange=()=>{
    if(materials)materials.work=selectedWork()
    restore()
    return refresh()
  }
  if(limit)limit.onchange=refresh
  if(refine)refine.onclick=refresh
  if(auto)auto.onchange=()=>{if(auto.checked)return refresh()}
  function present(transfer){
    lastLimited=!!transfer.merit
    inspect(last,transfer,transfer)
    status(true,'Mojulo WebGPU · Shrine'+cause(transfer.parts)+' · '+transfer.mode+' · '+transfer.skipped+' faces skipped · '+transfer.reuse+' pixels retained')
    schedule(transfer.merit)
    ready=!(transfer.merit?.deferred&&auto?.checked&&gas())
    arm()
  }
  function status(active,text){
    gpuCanvas.hidden=!active
    canvas.hidden=active
    label.textContent=text
    el('compare').hidden=!active
  }
  function cause(parts){
    const event=parts.find(p=>p.slide)?.slide
    if(event)return ' · '+[event.actor,event.helper].filter(Boolean).join(' + ')+' slid block '+event.block+' '+event.direction
    return parts.length===1?' · '+parts[0].part.split('/').pop()+' '+parts[0].reasons.join(', '):''
  }
  function inspect(frame,delta,transfer,observation){
    const panel=el('reusePanel')
    if(!panel)return
    panel.hidden=!frame
    if(!frame)return
    const {parts,reason}=delta
    const lines=[frame.region+' · Turn '+frame.tick+' · '+reason]
    const control=transfer?.control
    if(control){
      const c=control.calibration
      if(control.adaptive)lines.push('Adaptive · '+(control.policy==='misses'?'rank missing detail':'full detail · ranking bypassed'))
      else lines.push('Automatic · '+control.policy+(control.timed?'':' · timestamps unavailable'))
      if(c)lines.push('GPU probe · decision '+(c.decision/1e6).toFixed(3)+' ms · gated draw '+(c.render/1e6).toFixed(3)+
        ' ms · full draw '+(c.full/1e6).toFixed(3)+' ms · '+(c.keep?'keep scheduler':'bypass scheduler'))
    }else if(!transfer&&gas()==='auto')lines.push('Automatic · CPU full detail · ranking bypassed')
    const m=transfer?.merit??observation?.merit
    if(!transfer&&gas()==='adaptive')lines.push('Adaptive · '+(m?'rank missing detail':'full detail · ranking bypassed'))
    const info=el('viewInfo')
    if(info)info.textContent=frame.packet.faces.length+' faces · '+frame.illumination.shadows+' shadows · '+
      (m?m.deferred+' detail patches pending':'Full detail')
    const measured=transfer??observation
    if(m&&measured)lines.push('Geometry passes · '+measured.geometryPasses+' · Merit prepasses · '+measured.prepasses+
      ' · Shading inputs · '+measured.pendingBytes+' bytes')
    if(m&&measured)lines.push('Pending shading · '+m.deferredSamples+' pixels · '+measured.resolveVisits+
      ' inspected · '+(measured.pendingPeakBytes??measured.pendingBytes)+' peak bytes')
    if(measured?.shadowMerit){
      const s=measured.shadowMerit
      lines.push('Shadow evidence · '+s.action+' · '+s.bytes+' bytes')
      lines.push(s.learned?'Device calibration · benefit × '+s.factor.toFixed(2):'Shadow cost · default estimate')
      if(s.limit!==undefined)lines.push('Estimated benefit '+s.benefit+' · storage '+s.price+
        ' · displaced reuse '+Math.round(s.displaced)+' byte equivalents')
    }
    if(measured?.shadowWatch){
      const {samples,drift}=measured.shadowWatch
      lines.push('Passive timings · '+samples+(drift.length?' · drift detected in '+drift.join(', '):''))
    }
    if(measured?.pool){
      const p=measured.pool
      lines.push('GPU demand memory · '+p.created+' new · '+p.reused+' reused · '+p.liveBytes+
        ' active bytes · '+p.idleBytes+' of '+p.ceiling+' idle bytes')
      if(p.enabled)lines.push('Resident · '+(p.residents.join(', ')||'none')+' · '+p.evictions.length+' evictions')
    }
    if(measured?.reservation){
      const r=measured.reservation
      lines.push('Reserved · '+r.slots+' of '+r.cap+' slots · '+r.reason)
    }
    if(measured?.collection)lines.push('Collection · '+measured.collection+' · '+measured.submissions+
      ' submissions · '+(measured.compactionVisits??0)+' separate sample checks')
    if(m?.cacheAware)lines.push('Surface demand · '+m.hitSamples+' cached pixels · '+m.missSamples+' missing before grants')
    if(m){
      lines.push('Merit field · '+m.spent+' of '+m.gas+' gas spent · '+m.remaining+' left',
        'Detail patches · '+m.retained+' retained · '+m.deferred+' waiting · '+m.deferredSamples+' samples deferred')
      for(const [part,n] of m.awards.slice(0,4))lines.push('  '+part+' · '+n+' patches funded')
      if(transfer)lines.push('GPU merit · '+(transfer.meritDispatches??0)+' dispatches · '+transfer.meritBytes+' bytes up · '+
        (transfer.meritReadBytes??0)+' bytes back')
    }
    const light=frame.illumination
    if(light)lines.push('Virtual Illumination · '+light.lightSolves+' light solves · '+light.tested+' visibility tests · '+light.reused+' reused · '+light.shadows+' shadows on '+light.receivers+' faces')
    if(observation){
      const o=observation
      if(o.integralBytes)lines.push('Surface synthesis · '+(o.surfaceSamples??0)+' computed · '+(o.surfaceHits??0)+' reused · '+o.integralBytes+' bytes')
      lines.push('Temporal reconstruction · '+o.history+' of '+o.samples+' surface samples used prior visibility',
        'Observation · '+o.newCells+' new cells · '+o.edgeTests+' exact edge tests',
        'Material · '+o.detailSolves+' new evaluations · '+o.detailHits+' cached samples')
    }
    if(transfer){
      const t=transfer
      if(materials.work?.reuse)lines.push('Surface synthesis · '+materials.work.n+' taps per effect · '+t.integralBytes+' bytes reserved')
      lines.push('Observation cache · '+t.observationCapacity+' bytes · '+t.observationClearBytes+' cleared',
        'WebGPU · '+t.mode+' · Submissions '+t.submissions+' · Draw calls '+t.drawCalls,
        'Faces · '+t.packed+' packed · '+t.submitted+' of '+t.faces+' submitted · '+t.skipped+' skipped',
        'Coverage · '+t.redraw+' pixels in redraw area · '+t.reuse+' retained',
        'Triangles · '+t.sceneTriangles+' scene · '+t.resetTriangles+' reset',
        'Upload bytes · '+t.shadowBytes+' shadows · '+t.vertexBytes+' vertices · '+t.indexBytes+' indices · '+t.cameraBytes+' lens · '+t.backgroundBytes+' background · '+t.textureBytes+' textures',
        'Presentation copy · '+t.presentBytes+' bytes',
        'Resident bytes · '+t.shadowCapacity+' shadows · '+t.vertexCapacity+' vertices · '+t.indexCapacity+' indices · '+t.targetBytes+' colour and depth · '+t.setupBytes+' material textures')
    }else{
      if(reason==='surfaces'&&preview&&!m){
        const plan=previewGPU(preview,frame)
        lines.push('WebGPU estimate only · '+plan.submitted+' of '+plan.faces+' faces · '+plan.redraw+' pixels in redraw area')
      }
      preview=frame
      lines.push('CPU pixels · '+delta.redraw+' redrawn · '+delta.reuse+' reused')
    }
    if(reason==='cold'||reason==='scope'){
      lines.push('Loaded '+frame.packet.slots.length+' parts into this view.')
    }else if(!parts.length){
      lines.push('No part changes.')
    }else{
      for(const {part,reasons,slide} of parts.slice(0,8)){
        lines.push(part+' · '+reasons.join(', '))
        if(slide)lines.push('Turn '+slide.tick+cause([{slide}]))
      }
      if(parts.length>8)lines.push('And '+(parts.length-8)+' more changed parts.')
    }
    if(summary)lines.push(summary)
    el('reuseLog').textContent=lines.join('\n')
  }
  function fallback(reason){
    interrupt()
    if(!disabled&&reason)console.warn("Mojulo WebGPU",reason)
    disabled=true
    gpu?.close()
    gpu=null
    if(last){
      const image=cpu.draw(last,materials,{gas:gas()})
      schedule(image.merit)
      if(image.changes.redraw)paint(canvas,image)
      inspect(last,image.changes,null,{...image.observation,merit:image.merit})
      const {reason,reuse,parts}=image.changes
      status(false,'Mojulo CPU · '+reason+cause(parts)+' · '+reuse+' pixels reused')
    }
  }
  let crossing,screen,failed,latest
  function leaveCrossing(){
    crossing?.close()
    crossing=null
    screen?.remove()
    screen=null
  }
  async function show(session,options){
    interrupt()
    const token=++revision
    if(owner!==session){leaveCrossing();failed=false}
    const previousOwner=owner
    if(owner!==session){gpu?.invalidate();owner=session;cpu.invalidate('cold');project=createProjection(globalThis.mojuloFile?.gems)}
    const projection=await session.render({...options,project,deferCrossing:true})
    if(token!==revision)return projection
    if(pinned&&(previousOwner!==session||pinned.region!==projection.frame?.region||
      pinned.scope!==projection.frame?.scope)){
      pinned=null
      compareViews.disabled=true
      probeView.hidden=true
      diagnostic.textContent=''
    }
    if(lookPreview)lookPreview.hidden=true
    if(projection.frame?.stage){
      leaveCrossing()
      last=null
      inspect(null)
      el('play').hidden=false
      status(false,'Resident stage · WebGL 2')
      canvas.hidden=true
      await stage.show(projection,options.onStageMove)
      return projection
    }
    stage.close()
    last=projection.frame
    if(evidencePanel){
      const records=last?.packet.environmentEvidence??[]
      evidencePanel.hidden=!records.length
      const summary=document.createElement('summary'),list=document.createElement('div')
      summary.textContent='Environment evidence · '+records.length+' blocks'
      list.style && (list.style.cssText='white-space:pre-line;max-height:16em;overflow:auto')
      list.textContent=records.map(e=>'#'+e.block+' '+e.role+' · '+e.why+
        (e.sources.length?' (#'+e.sources.join(', #')+')':'')+(e.history?.some(Boolean)?' · '+['water','weathering','growth','wear'].flatMap((k,i)=>
          e.history[i]?[k+' '+e.history[i]]:[]).join(', '):'')+(e.deferred?' · budget limit':'')).join('\n')
      evidencePanel.replaceChildren(summary,list)
    }
    if(!last){
      inspect(null)
      gpu?.invalidate()
      cpu.invalidate('overview')
      const overview=async()=>{
        const data=projection.overview?await projection.overview():projection
        if(owner!==session||token!==revision)return
        paint(canvas,data)
        status(false,'Mojulo CPU · Overview')
      }
      latest=overview
      const facts=projection.world.crossing
      if(facts&&navigator.gpu&&!failed){
        const fallbackCrossing=()=>{
          if(owner!==session||!screen)return
          failed=true
          leaveCrossing()
          latest().catch(console.error)
        }
        try{
          if(!crossing){
            const {crossingView}=await import('./crossing-view.mjs')
            if(token!==revision)return projection
            screen?.remove()
            screen=document.createElement('canvas')
            screen.setAttribute('aria-label','Bellwater crossing')
            canvas.after(screen)
            const next=await crossingView(screen,globalThis.mojuloFile?.gems,fallbackCrossing)
            if(token!==revision||failed){next.close();return projection}
            crossing=next
          }
          const mode=crossing.show(facts,projection.world.tick,projection.view.angle)
          status(false,'WebGPU · Bellwater · '+mode)
          canvas.hidden=true
          return projection
        }catch(error){
          if(token!==revision)return projection
          console.warn('Crossing unavailable',error)
          failed=true
          leaveCrossing()
        }
      }else leaveCrossing()
      await overview()
    }else{
      leaveCrossing()
      materials??=createMaterials(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
      materials.work=selectedWork()
      if(!disabled){
        try{
          if(!gpu){
            gpu=await openGPU(gpuCanvas,materials,fallback)
            restore()
          }
          const transfer=await gpu.draw(last,false,{gas:gas(),idleBudget:idleBudget()})
          if(token===revision)present(transfer)
        }catch(error){fallback(error)}
      }else fallback()
    }
    return projection
  }
  async function compare(){
    job?.abort()
    if(!gpu||!last)return
    try{
      const frame=last
      ++revision
      // Settle through the actual resident gate before testing it against
      // the unbudgeted shader. A mode switch first would erase the evidence.
      const testing=lastLimited
      const result=await gpu.draw(frame,true,{idleBudget:idleBudget(),gas:testing?4194304:Infinity})
      if(frame!==last)return
      // A forced full pass tests the retained image on the same hardware.
      gpu.invalidate()
      const full=await gpu.draw(frame,true,{idleBudget:idleBudget()})
      lastLimited=false
      if(frame!==last)return
      const cpu=cpuFrame(frame,materials)
      let sum=0,bad=0,mismatch=0
      for(let y=0,i=0;y<cpu.h;y++){
        i++
        for(let x=0;x<cpu.w;x++){
          let peak=0,changed=false
          for(let k=0;k<3;k++,i++){
            if(full.rgb[i]!==result.rgb[i])changed=true
            const delta=Math.abs(cpu.rgb[i]-result.rgb[i])
            peak=Math.max(peak,delta);sum+=delta
          }
          if(changed)mismatch++
          if(peak>8)bad++
        }
      }
      const n=cpu.w*cpu.h
      status(true,'Mojulo WebGPU · '+(testing?'Settled merit':'Retained')+' vs full GPU · '+mismatch+' different pixels · CPU mean channel error '+(sum/(3*n)).toFixed(3)+
        ' / 255 · '+(100*bad/n).toFixed(2)+'% of pixels differ by >8')
    }catch(error){fallback(error)}
  }
  // Read the submitted texture explicitly. The browser may already have
  // discarded the presentation buffer by the time the user clicks Save.
  async function capture(){
    job?.abort()
    if(!last)throw Error('No resident view')
    if(!gpu)return canvas
    try{
      const pixels=await gpu.draw(last,true,{idleBudget:idleBudget(),gas:lastLimited?0:Infinity})
      const copy=document.createElement('canvas')
      copy.width=pixels.w;copy.height=pixels.h
      paint(copy,pixels)
      return copy
    }catch(error){fallback(error);return canvas}
  }
  return {show,compare,capture}
}
