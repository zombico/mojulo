import {shadowContext,shadowIdentity,median,adapterType,shadowVerdict} from './shadow-knowledge.mjs'
export {adapterType,shadowVerdict,createShadowKnowledge,shadowContext} from './shadow-knowledge.mjs'
// Reproducible renderer experiment. No live world handles or in-game spending.
import {studioProjection,cpuFrame,retainedCPU} from './frame.mjs'
import {stepsFor,workloads,surfaceWork} from './manifestation.mjs'
import {openGPU} from './webgpu.mjs'
import {layoutFor} from './resident-merit.mjs'
import harbour from '../harbour.json' with {type:'json'}
import {manifestHarbour,harbourParts} from '../shrine.mjs'
import {residentCamera} from '../eyes.mjs'

export const levels=Object.freeze([0,8,20,40,64])
export function harbourTrace(bays){
  if(!levels.includes(bays))throw Error('Unsupported harbour size')
  // Pin the reference intent without loading unrelated Studio templates.
  const seed={...harbour,shrine:{kind:'harbour-v1',at:'Quay',to:'Tower',
    water:'inlet',material:'cedar',cargo:'unloading'}}
  const {blocks,background}=manifestHarbour(seed).manifest,parts=harbourParts(seed)
  // Nested additions to both sides. The original pier and walking lane stay clear.
  for(let i=0;i<bays;i++){
    const side=i%2?1:-1,j=i>>1
    const x=side*(2.05+.86*Math.floor(j/8)),y=.05+.54*((j*3)%8)
    const h=.35+((j*7)%5)*.16
    function add(name,dx,z,size,paint,tone){
      parts.push('berth/'+i+'/'+name)
      blocks.push({at:[x+dx,y,z],size,paint,tone})
    }
    add('deck',0,-1.04,[.85,.53,1.04],'#80573b','floor')
    add('load',0,0,[.68,.45,h],i%3?'#327584':'#c69054','prop')
    add('lid',0,h,[.72,.48,.045],'#d3b17b','floor')
    for(const dx of [-.22,.22])add('strap'+dx,dx,0,[.048,.47,h+.06],'#3c4447','edge')
  }
  const project=studioProjection()
  return [[-1,0,0],[-1,0,.85],[0,0,.85],[0,30,.85]].map(([y,angle,x],i)=>{
    const camera=residentCamera({position:[0,y,0],body:{height:1.7},paths:[]},undefined,angle,-28)
    const scene=structuredClone(blocks)
    scene[3].at[0]=x
    return project({blocks:scene,parts,background,camera,tick:i+3,region:'Quay',digest:'bench-'+bays})
  })
}

export function comparison(pairs,key='totalMs'){
  if(!pairs.length||pairs.some(p=>![p.full[key],p.limited[key]].every(t=>Number.isFinite(t)&&t>0)))
    throw Error('Invalid timing sample')
  const ratios=pairs.map(p=>p.limited[key]/p.full[key])
  const ratio=median(ratios),wins=ratios.filter(x=>x<1).length
  return {full:median(pairs.map(p=>p.full[key])),limited:median(pairs.map(p=>p.limited[key])),
    ratio,wins,pass:pairs.length>=6&&wins>=Math.ceil(.8*pairs.length)&&ratio<.8}
}
// Require confirmation at every heavier level. A last-point win is inconclusive.
export function threshold(rows,key='total',workload='geometry'){
  if(workload!=='geometry'){
    const taps=stepsFor(workload)
    if(!workloads.includes(workload)||rows.length!==taps.length||
      rows.some((r,i)=>r.workload!==workload||r.taps!==taps[i]||r.bays!==0||!r.valid))return null
    // Zero taps has no integral to reuse. Timing noise there is not payback.
    const j=rows.findIndex((r,k)=>r.taps>0&&k<rows.length-1&&rows.slice(k).every(r=>r[key].pass))
    return j<0?null:{aboveTaps:taps[j-1]??null,firstTaps:taps[j]}
  }
  if(rows.length!==levels.length||rows.some((r,i)=>r.bays!==levels[i]))return null
  const i=rows.findIndex((_,j)=>j<rows.length-1&&rows.slice(j).every(r=>r.valid&&r[key].pass))
  return i===-1?null:{aboveBoxes:rows[i-1]?.boxes??null,firstBoxes:rows[i].boxes}
}
// Distinguish paying for scheduling from the stronger 24L adoption threshold.
// Use the same paired win frequency and confirmation at every heavier level.
export function payback(rows,workload,key='total'){
  if(workload==='geometry')return null
  return threshold(rows.map(r=>{
    const m=comparison(r.samples,key==='motion'?'motionMs':'totalMs')
    return {...r,total:{pass:r.samples.length>=6&&m.wins>=Math.ceil(.8*r.samples.length)&&m.ratio<1}}
  }),'total',workload)
}
// Compare the incremental benefit of each policy, using the original paired
// times. A win against an uncached control cannot justify scheduling by itself.
export function reuseSummary(rows,workload){
  function evaluate(control,variant){
    const study=rows.map(row=>{
      const samples=row.samples.map(s=>({full:s[control],limited:s[variant]}))
      return {...row,samples,total:comparison(samples),motion:comparison(samples,'motionMs')}
    })
    return {motion:threshold(study,'motion',workload),settled:threshold(study,'total',workload),
      payback:{motion:payback(study,workload,'motion'),settled:payback(study,workload)}}
  }
  return {cacheOnly:evaluate('full','cached'),cacheUnderBudget:evaluate('scheduled','limited'),
    scheduleAfterCache:evaluate('cached','limited')}
}
export function compareImage(a,b){
  if(a.w!==b.w||a.h!==b.h||a.rgb.length!==b.rgb.length||a.rgb.length!==(a.w*3+1)*a.h)
    throw Error('Invalid image dimensions')
  let changed=0,sum=0,bad=0
  for(let y=0,k=0;y<a.h;y++){
    k++
    for(let x=0;x<a.w;x++){
      let peak=0
      for(let c=0;c<3;c++,k++){
        const d=Math.abs(a.rgb[k]-b.rgb[k])
        sum+=d
        peak=Math.max(peak,d)
      }
      if(peak)changed++
      if(peak>8)bad++
    }
  }
  return {changed,mean:sum/(3*a.w*a.h),badFraction:bad/(a.w*a.h)}
}

// A pair uses the same prepared packets, one viewer and cleared history per arm.
// A queue fence is included for BOTH arms. Image readback follows timing.
export async function runCrossover({materials,canvas,backend='webgpu',pairs=6,gas=512,reuse=false,workload='geometry',
    signal,progress=()=>{},yieldFrame=async()=>{},visible=()=>true}={}){
  if(!['webgpu','cpu'].includes(backend)||!Number.isInteger(pairs)||pairs<6||pairs>30||pairs%2||
    ![256,512,1024].includes(gas))throw Error('Choose an even 6–30 pairs and 256, 512 or 1024 gas')
  if(!workloads.includes(workload))throw Error('Invalid workload')
  const geometry=workload==='geometry'
  if(geometry&&reuse)throw Error('Reuse comparison requires surface work')
  materials={...materials,work:undefined}
  const cpu=backend==='cpu'
  let lost
  const renderer=cpu?retainedCPU():await openGPU(canvas,materials,msg=>{lost=msg})
  const check=()=>{
    signal?.throwIfAborted()
    if(lost)throw Error(lost)
    if(!visible())throw Error('Interrupted by a hidden tab. Keep the benchmark visible.')
  }
  const rows=[],adapter=renderer.adapterInfo
  const result={schema:reuse?'mojulo.reuse/1':geometry?'mojulo.crossover/1':'mojulo.manifestation/1',workload,backend,adapter,device:cpu?'cpu':adapterType(adapter),
    timestampQueries:!!renderer.timed&&!reuse,pairs,gas,resolution:[1200,620],views:['hold','slide','step','turn'],
    started:new Date().toISOString(),rows}
  try{
    let base
    for(const level of geometry?levels:stepsFor(workload)){
      const bays=geometry?level:0,n=geometry?0:level
      const direct=surfaceWork(workload,n,false),cached=surfaceWork(workload,n,true)
      check()
      progress({rows,bays,level,phase:'building',pairs})
      await yieldFrame()
      const frames=harbourTrace(bays),last=frames.at(-1)
      const samples=[]
      const row={workload,taps:n,bays,boxes:last.packet.slots.length,faces:last.packet.faces.length,
        patches:layoutFor(last.packet.faces).total,shadows:last.illumination.shadows,samples}
      async function arm(limited,retain=limited&&reuse){
        materials.work=retain?cached:direct
        const draws=[]
        check()
        renderer.invalidate()
        const options={gas:limited?gas:Infinity,cacheAware:false}
        const start=performance.now()
        let image,merit,passes=0,spent=0,meritBytes=0,surfaceSamples=0
        const draw=async frame=>{
          check()
          image=cpu?renderer.draw(frame,materials,options):await renderer.draw(frame,false,options)
          surfaceSamples+=image.observation?.surfaceSamples??0
          if(cpu&&reuse)draws.push({solves:image.observation.surfaceSamples??0,hits:image.observation.surfaceHits??0,
            bytes:image.observation.integralBytes??0})
          merit=image.merit
          if(!cpu)await renderer.drain()
          if(limited&&(!merit||merit.spent>gas||merit.spent<0))throw Error('Unexpected grant count')
          spent+=merit?.spent??0
          meritBytes+=(image.meritBytes??0)+(image.meritReadBytes??0)
        }
        for(const f of frames)await draw(f)
        const motionMs=performance.now()-start
        const motionSamples=surfaceSamples
        const waiting=merit?.deferred??0
        while(merit?.deferred){
          const debt=merit.deferred
          await draw(last)
          if(++passes>Math.ceil(waiting/gas)||merit.deferred!==debt-merit.spent)
            throw Error('Refinement failed to converge')
        }
        const totalMs=performance.now()-start
        check()
        const final=cpu?image:await renderer.draw(last,true,options)
        return {final,metrics:{motionMs,totalMs,waiting,passes,spent,meritBytes,...(cpu?{motionSamples,surfaceSamples,...(reuse?{draws}:{})}:{})}}
      }
      const warm=await arm(false)
      const reference=cpuFrame(last,materials)
      if(!geometry){
        base??=reference
        row.effect=compareImage(base,reference)
      }
      row.reference=compareImage(reference,warm.final)
      const settled=await arm(true)
      if(reuse){
        await arm(true,false)
        await arm(false,true)
      }
      row.warmMismatch=compareImage(warm.final,settled.final).changed
      row.valid=(!n||row.effect.changed>0)&&row.warmMismatch===0&&row.reference.mean<=3&&row.reference.badFraction<=.05
      for(let i=0;i<pairs;i++){
        progress({rows,bays,level,phase:'sampling',pair:i+1,pairs})
        await yieldFrame()
        const reverse=!!(i%2)
        // Reverse each adjacent pair of orders to balance warm/cold placement.
        const order=reuse?['full','scheduled','cached','limited']:['full','limited']
        if(reuse&&(i&2))order.push(...order.splice(0,2))
        if(reverse)order.reverse()
        const record={first:order[0],mismatch:0}
        if(reuse)record.order=order
        for(const name of order){
          const run=await arm(name==='limited'||name==='scheduled',name==='limited'&&reuse||name==='cached')
          record[name]=run.metrics
          record.mismatch=Math.max(record.mismatch,compareImage(warm.final,run.final).changed)
        }
        if(record.mismatch)row.valid=false
        samples.push(record)
      }
      row.motion=comparison(samples,'motionMs')
      row.total=comparison(samples)
      if(reuse){
        const compare=(control,variant)=>{
          const pairs=samples.map(s=>({full:s[control],limited:s[variant]}))
          return {motion:comparison(pairs,'motionMs'),total:comparison(pairs)}
        }
        row.cacheOnly=compare('full','cached')
        row.cacheUnderBudget=compare('scheduled','limited')
        row.scheduleAfterCache=compare('cached','limited')
        materials.work=cached
      }
      // Independent diagnostics, never used as the clock for the paired trials.
      if(renderer.timed&&!reuse){
        row.probes=[]
        for(const frame of frames){
          check()
          renderer.invalidate()
          const stats=await renderer.draw(frame,false,{gas,probe:true})
          row.probes.push(stats.probe)
        }
      }
      rows.push(row)
    }
    check()
    result.motion=threshold(rows,'motion',workload)
    result.settled=threshold(rows,'total',workload)
    if(!geometry)result.payback={motion:payback(rows,workload,'motion'),settled:payback(rows,workload)}
    if(reuse)result.reuse=reuseSummary(rows,workload)
    result.hardwareCrossover=result.device==='hardware'&&rows.every(r=>r.valid)?result.settled:null
    return result
  }finally{renderer.close?.()}
}
// Compare four policies at one fixed cost through final refinement.
export async function runAdaptive({audit,gpu,materials,canvas,backend='webgpu',pairs=6,taps=64,fusion=false,compact=false,packing=false,storage=false,pooling=false,residency=false,unified=false,idleBudget=16*1048576,
  signal,progress=()=>{},yieldFrame=async()=>{},visible=()=>true}={}){
  if(!['webgpu','cpu'].includes(backend)||!Number.isInteger(pairs)||pairs<6||pairs>30||pairs%2||
    ![16,64,256,512].includes(taps))throw Error('Invalid adaptive replay')
  materials={...materials,work:surfaceWork(taps>64?'extended':'combined',taps)}
  const cpu=backend==='cpu',frames=harbourTrace(0)
  if(audit){
    if(cpu||taps!==64)throw Error('Hardware audit requires WebGPU and 64 taps')
    unified=true
    idleBudget=32*1048576
  }
  if(unified){
    if(!Number.isSafeInteger(idleBudget)||idleBudget<16777216||idleBudget>33554432)
      throw Error('The 24U control needs at least 16 MiB for lighting')
    residency=true
  }
  if(residency)pooling=true
  if(pooling)storage=true
  if(storage)packing=true
  if(packing&&cpu)throw Error('Resolve packing requires WebGPU')
  const options=audit?{full:{},adaptive:{gas:'adaptive'},learned:{gas:'adaptive'}}:unified?{full:{},prior:{gas:512,unified:false},aware:{gas:512},
    priorAdaptive:{gas:'adaptive',unified:false},adaptive:{gas:'adaptive'}}:residency?{full:{},prior:{gas:512,residency:false},aware:{gas:512},
    priorAdaptive:{gas:'adaptive',residency:false},adaptive:{gas:'adaptive'}}:pooling?{full:{},prior:{gas:512,pooling:false},aware:{gas:512},
    priorAdaptive:{gas:'adaptive',pooling:false},adaptive:{gas:'adaptive'}}:storage?{full:{},prior:{gas:512,adaptiveStorage:false},aware:{gas:512},
    priorAdaptive:{gas:'adaptive',adaptiveStorage:false},adaptive:{gas:'adaptive'}}:packing?{full:{},prior:{gas:512,packResolve:false},aware:{gas:512},
    priorAdaptive:{gas:'adaptive',packResolve:false},adaptive:{gas:'adaptive'}}:compact?{full:{},prior:{gas:512,sparse:false},aware:{gas:512},
    priorAdaptive:{gas:'adaptive',sparse:false},adaptive:{gas:'adaptive'}}:fusion?{full:{},prior:{gas:512,fused:false},aware:{gas:512},
    priorAdaptive:{gas:'adaptive',fused:false},adaptive:{gas:'adaptive'}}:
    {full:{},legacy:{gas:512,cacheAware:false},aware:{gas:512},adaptive:{gas:'adaptive'}}
  for(const opt of Object.values(options)){
    if(!unified)opt.unified=false
    if(residency)opt.idleBudget=idleBudget-(unified&&opt.unified===false?16777216:0)
    else opt.residency=false
  }
  if(!pooling)for(const opt of Object.values(options))opt.pooling=false
  if(!storage)for(const opt of Object.values(options))opt.adaptiveStorage=false
  if(compact&&!packing)for(const opt of Object.values(options))opt.packResolve=false
  if(!compact&&!packing)for(const opt of Object.values(options))opt.sparse=false
  const variants=Object.keys(options).slice(1)
  let lost
  const renderer=cpu?retainedCPU():await openGPU(canvas,materials,msg=>{lost=msg},gpu)
  const check=()=>{
    signal?.throwIfAborted()
    if(lost||!visible())throw Error(lost||'Hidden tab')
  }
  const adapter=renderer.adapterInfo,samples=[]
  const result={idleBudget:residency?idleBudget:undefined,schema:unified?'mojulo.unified/1':residency?'mojulo.residency/1':pooling?'mojulo.pool/1':storage?'mojulo.reservation/1':packing?'mojulo.resolve-pack/1':compact?'mojulo.sparse/1':fusion?'mojulo.fused/1':'mojulo.adaptive/1',backend,adapter,device:cpu?'cpu':adapterType(adapter),
    taps,pairs,views:['hold','slide','step','turn'],started:new Date().toISOString(),samples}
  let saved
  async function run(name){
    if(audit){
      check()
      // Start each arm with the same full-detail turn and no idle pool.
      renderer.setShadowProfile(null)
      renderer.invalidate()
      await renderer.draw(frames.at(-1),false,{idleBudget})
      await renderer.drain()
      renderer.trimPool()
      check()
      if(name==='learned'&&!renderer.setShadowProfile(saved.profile))throw Error('Profile mismatch')
    }
    renderer.invalidate()
    const draws=[],opt=options[name]
    let image
    const draw=async(frame,view)=>{
      check()
      image=cpu?renderer.draw(frame,materials,opt):await renderer.draw(frame,false,opt)
      if(!cpu)await renderer.drain()
      const m=image.merit,o=image.observation
      if(m&&(m.spent<0||m.spent>512))throw Error('Invalid grants')
      draws.push({view,...(packing?{shadow:image.shadowMerit,pool:image.pool,reservation:image.reservation,collection:image.collection??'none',resolveCapacity:image.resolveCapacity??0,
          submissions:image.submissions,compactionVisits:image.compactionVisits??0,meritReadBytes:image.meritReadBytes??0}:{}),
        prepasses:(o??image).prepasses,geometryPasses:(o??image).geometryPasses,
        pendingPeakBytes:(o??image).pendingPeakBytes,resolveVisits:(o??image).resolveVisits,
        shadedSamples:(o??image).shadedSamples,pendingBytes:(o??image).pendingBytes,policy:m?m.cacheAware?'misses':'legacy':'full',spent:m?.spent??0,
        debt:m?.deferred??0,waitingPixels:m?.deferredSamples??0,hitSamples:m?.hitSamples,
        missSamples:m?.missSamples,...(cpu?{solves:o.surfaceSamples??0,hits:o.surfaceHits??0}:{})})
    }
    const start=performance.now()
    for(const [i,frame] of frames.entries())await draw(frame,result.views[i])
    const motionMs=performance.now()-start
    while(image.merit?.deferred){
      const before=image.merit.deferred
      await draw(frames.at(-1),'refine')
      if((image.merit?.deferred??0)>=before)throw Error('No progress')
    }
    const totalMs=performance.now()-start
    const final=cpu?image:await renderer.draw(frames.at(-1),true,opt)
    return {metrics:{motionMs,totalMs,draws},final}
  }
  try{
    check()
    if(audit){
      saved=audit.inspect(shadowContext(renderer,materials.work))
      if(!saved.eligible||!saved.profile)throw Error('Calibrate retained 64 taps on this device first')
      Object.assign(result,{schema:'mojulo.hardware-audit/1',workload:'audit',current:saved.current,
        due:saved.due,timestampQueries:renderer.timed})
    }
    const warm=await run('full')
    result.reference=compareImage(cpuFrame(frames.at(-1),materials),warm.final)
    result.valid=result.reference.mean<=3&&result.reference.badFraction<=.05
    for(const name of variants){
      const test=await run(name)
      if(compareImage(warm.final,test.final).changed)result.valid=false
    }
    for(let i=0;i<pairs;i++){
      progress({pair:i+1,pairs})
      await yieldFrame()
      const order=Object.keys(options)
      if(audit)order.push(...order.splice(0,Math.floor(i/2)%3))
      else if(i&2)order.push(...order.splice(0,2))
      if(i%2)order.reverse()
      const s={order,mismatch:0}
      for(const name of order){
        const {metrics,final}=await run(name)
        s[name]=metrics
        s.mismatch=Math.max(s.mismatch,compareImage(warm.final,final).changed)
      }
      if(s.mismatch)result.valid=false
      samples.push(s)
    }
    for(const key of variants){
      const rows=samples.map(s=>({full:s.full,limited:s[key]}))
      result[key]={motion:comparison(rows,'motionMs'),total:comparison(rows)}
      if(!audit&&(fusion||compact||packing)&&(key==='aware'||key==='adaptive')){
        const prior=samples.map(s=>({full:key==='aware'?s.prior:s.priorAdaptive,limited:s[key]}))
        result[key][unified?'vsSeparate':residency?'vsFIFO':pooling?'vsUnpooled':storage?'vsFixedStorage':packing?'vsSparse':compact?'vsDense':'vsPrepass']={motion:comparison(prior,'motionMs'),total:comparison(prior)}
      }
    }
    check()
    if(audit)result.audit=summarizeAudit(result)
    return result
  }finally{renderer.close?.()}
}

export function summarizeAudit({samples,valid,device}){
  const pairs=samples.map(s=>({full:s.adaptive,limited:s.learned}))
  const motion=comparison(pairs,'motionMs'),total=comparison(pairs)
  const influenced=samples.filter(s=>s.learned.draws.some(d=>d.shadow?.learned)).length
  const changed=samples.filter(s=>s.learned.draws.some((d,i)=>
    d.shadow?.action!==s.adaptive.draws[i]?.shadow?.action)).length
  const verdict=!valid||samples.some(s=>s.mismatch)?'invalid images':
    device!=='hardware'?'unverified adapter':
    influenced!==samples.length?'incomplete profile coverage':
    !changed?'no changed decisions':
    total.pass?'settled threshold met':'settled threshold not met'
  return {motion,total,influenced,changed,verdict}
}

export function shadowProfile(report){
  if(!report.valid||adapterType(report.adapter)!=='hardware')return null
  const rules={}
  for(const [mode,rows] of Object.entries(report.samples)){
    if(!rows.length||rows.some(r=>r.mismatch||!r.valid))continue
    const build=shadowVerdict(rows,'build','direct')
    const retain=shadowVerdict(rows,'retain','release')
    // A losing warm cache cannot repay repeated construction.
    if(!retain.factor)Object.assign(build,{factor:0,reason:'warm cache lost'})
    if(build.factor===1&&retain.factor===1)continue
    const forecasts=rows.map(r=>(r.retain??r.build).forecast)
    rules[mode]={build,retain,min:Math.min(...forecasts)*.75,max:Math.max(...forecasts)*1.25}
  }
  return Object.keys(rules).length?{adapter:report.adapter,work:report.work,width:report.width,
    height:report.height,faces:report.faces,bytes:report.bytes,rules}:null
}

export async function calibrateShadows({admit,clock=()=>performance.now(),materials,canvas,pairs=6,signal,knowledge,progress=()=>{},
  yieldFrame=async()=>{},visible=()=>true,gpu=globalThis.navigator?.gpu}){
  if(!Number.isInteger(pairs)||pairs<6||pairs>30||pairs%2)throw Error('Choose 6–30 even pairs')
  const frames=harbourTrace(0),{faces,viewBox}=frames[0].packet
  let lost
  const check=()=>{
    signal?.throwIfAborted()
    if(lost||!visible())throw Error(lost||'Calibration interrupted')
  }
  check()
  const renderer=await openGPU(canvas,materials,msg=>{lost=msg||'Device lost'},gpu,true)
  const adapter=renderer.adapterInfo,bytes=Math.ceil(faces.length/64)*64*4096
  const report={schema:'mojulo.shadow-calibration/1',adapter,device:adapterType(adapter),
    timestampQueries:renderer.timed,pairs,workload:'shadows',taps:materials.work?.n??0,
    work:materials.work?.code??0,faces:faces.length,
    width:viewBox.width,height:viewBox.height,bytes,samples:{},valid:true}
  const order=['direct','retain','build','release']
  const options=(gas,on)=>({gas,pooling:false,idleBudget:on?33554432:0})
  async function trial(gas,i,actions){
    const names=order.filter(name=>actions.includes(name))
    if(i&2)names.push(...names.splice(0,2))
    if(i%2)names.reverse()
    const row={order:names,mismatch:0,valid:true}
    const start=frames[2],end=frames[(i>>1)%2?1:3]
    row.view=end===frames[1]?'step back':'turn'
    let reference,spent
    for(const name of names){
      check()
      const before=name==='retain'||name==='release'
      const after=name==='retain'||name==='build'
      if(admit){await admit();check()}
      renderer.invalidate()
      const prep=await renderer.draw(start,false,options(gas,before))
      await renderer.drain()
      check()
      if(admit){await admit();check()}
      const opt=options(gas,after)
      const begin=clock()
      const result=await renderer.draw(end,false,opt)
      await renderer.drain()
      const ms=clock()-begin
      const gpuMs=await renderer.shadowTime()
      check()
      const shadow=result.shadowMerit
      if(admit){await admit();check()}
      const image=await renderer.draw(end,true,options(gas===Infinity?Infinity:0,after))
      const grants=result.merit?.spent??0
      if(!reference){reference=image;spent=grants}
      const changed=compareImage(reference,image).changed
      row.mismatch=Math.max(row.mismatch,changed)
      row[name]={ms,gpuMs,grants,changed,forecast:shadow.forecast,action:shadow.action,
        allocated:shadow.allocated,bytes:shadow.bytes}
      if(prep.shadowMerit.keep!==before||shadow.keep!==after||!result.redraw||
        shadow.allocated!==({direct:0,build:bytes,retain:0,release:4})[name]||
        shadow.bytes!==(after?bytes:0)||grants!==spent||!(ms>0)||!Number.isFinite(ms)||
        (after&&shadow.action!==name))row.valid=false
    }
    check()
    return row
  }
  try{
    const prior=knowledge?.inspect(report)
    if(prior)report.reused=prior.current
    for(const gas of [Infinity,512]){
      const mode=gas===Infinity?'full':'512'
      const actions=[]
      if(!prior||prior.due.includes(mode+'.build'))actions.push('direct','build')
      if(!prior||prior.due.includes(mode+'.retain'))actions.push('release','retain')
      if(!actions.length)continue
      const rows=report.samples[mode]=[]
      await trial(gas,0,actions) // warm pipelines and query resources outside the sample
      for(let i=0;i<pairs;i++){
        progress({mode,pair:i+1,pairs})
        await yieldFrame()
        rows.push(await trial(gas,i,actions))
      }
    }
    check()
    report.valid=Object.values(report.samples).every(rows=>rows.every(r=>r.valid&&!r.mismatch))
    if(knowledge){
      const {current,due,durable,profile}=knowledge.update(report)
      report.knowledge={current,due,durable}
      report.profile=profile
    }else report.profile=shadowProfile(report)
    return report
  }finally{renderer.close()}
}

// Separate from foreground surface gas. Each charge admits exactly one
// rehearsal draw, including setup draws and verification readbacks.
export function shadowMaintenance({knowledge,idle,now=()=>performance.now(),limit=42}){
  if(!Number.isInteger(limit)||limit<0||limit>42)throw Error('Invalid maintenance allowance')
  const charges=[],backoff=new Map()
  let active=false
  function remaining(){
    while(charges.length&&now()-charges[0]>=60000)charges.shift()
    return limit-charges.length
  }
  async function run({context,signal,visible,prepare,apply}){
    if(active||remaining()<42||!visible()||signal.aborted)return
    const state=knowledge.inspect(context)
    const key=shadowIdentity(context)
    const target=[...state.drift,...state.expired].find(n=>!(backoff.get(key+n)>now()))
    if(!state.eligible||!target)return
    active=true
    let spent=0
    const start=now()
    const check=()=>{
      signal.throwIfAborted()
      if(!visible()||now()-start>30000)throw Error('No spare capacity')
    }
    const pause=async()=>{
      check()
      await idle(signal)
      check()
    }
    async function admit(){
      await pause()
      if(!remaining()||spent>=42)throw Error('Allowance exhausted')
      charges.push(now())
      spent++
    }
    try{
      await pause()
      const config=prepare()
      await pause()
      // Capture only this comparison. Never write through the benchmark
      // until the foreground, device and evidence have been rechecked.
      const isolated={
        inspect(report){
          if(shadowIdentity(report)!==key)throw Error('Device changed')
          return {due:[target],current:state.current}
        },
        update:()=>state
      }
      const report=await calibrateShadows({...config,pairs:6,signal,visible,knowledge:isolated,admit})
      check()
      const latest=knowledge.inspect(context)
      if(![...latest.drift,...latest.expired].includes(target))return {target,spent,status:'superseded'}
      const next=knowledge.update(report)
      if(next.current.includes(target)){
        apply(next.profile)
        backoff.delete(key+target)
        return {target,spent,status:'corrected'}
      }
      backoff.set(key+target,now()+300000)
      return {target,spent,status:'inconclusive'}
    }catch(error){
      if(!signal.aborted)backoff.set(key+target,now()+300000)
      return {target,spent,status:signal.aborted?'interrupted':'deferred'}
    }finally{active=false}
  }
  return {run,remaining}
}
