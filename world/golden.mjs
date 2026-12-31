import {hash} from 'node:crypto'
// Authoring policy. Budget is expressed in redundant scene submissions per
// turn. No machine timing, random sampling or inferred pixel tolerance.
export function goldenDefaults(value){
  if(value===undefined||value===false)return null
  if(value===true)value={}
  if(!value||typeof value!=='object'||Array.isArray(value)||
    Object.keys(value).some(k=>!['shareLights','minShared'].includes(k)))
    throw Error('Invalid Golden Defaults')
  const {shareLights=true,minShared=1}=value
  if(typeof shareLights!=='boolean'||!Number.isSafeInteger(minShared)||minShared<1)
    throw Error('Invalid Golden Defaults')
  return {shareLights,minShared}
}

// This closure is also embedded in the trusted stage. Only one pending
// sample, only one consumer. A stalled or paused native loop leaves the
// original animation callback in charge of that same sample.
export function presentationGate(schedule,cancel){
  let pending
  function next(advance,draw){
    if(pending)throw Error('Overlapping motion turns')
    return new Promise((resolve,reject)=>{
      const job={advance,resolve,reject}
      job.ticket=schedule(()=>{
        if(pending!==job)return
        pending=undefined
        try{advance();draw();resolve(false)}catch(e){reject(e)}
      })
      pending=job
    })
  }
  function frame(draw){
    const job=pending
    if(!job)return draw()
    pending=undefined
    cancel(job.ticket)
    try{job.advance();draw();job.resolve(true)}catch(e){job.reject(e)}
  }
  return {next,frame}
}

const begin='} else renderer.setAnimationLoop((t) => {'
const end='  __mojStep(t - __pauseOffset);\n  updateCutaway(); __mojHourPass(); renderer.render(scene, camera);\n});'
// Reviewed gen-7 single-view callback from scene-three.js. Any emitter
// change, including another camera or render pass, needs requalification.
const approved='eb242de174c83a190f244251caae685cf01e1fc9d801f3eb0b1a54d7f24f8d18'
export function planMotion(page,stride,policy){
  const i=page.indexOf(begin),j=page.indexOf(end)
  const loop=i>=0&&j>i?hash('sha256',page.slice(i,j+end.length)):null
  const supported=loop===approved&&i===page.lastIndexOf(begin)&&j===page.lastIndexOf(end)&&
    !page.includes('__turnGate')
  const possible=Math.max(0,stride-1)
  const reason=!supported?'unknown renderer':possible<policy.minShared?'below threshold':'one live camera'
  const share=supported&&possible>=policy.minShared
  const rule={format:'mojulo.golden/1',reason,loop,possible,minShared:policy.minShared,share}
  if(!share)return {page,rule}
  const draw='renderer.render(scene, camera);'
  const hooked=end.replace(draw,'__turnGate.frame(()=>renderer.render(scene, camera));')
  return {rule,page:page.slice(0,j)+hooked+page.slice(j+end.length),
    setup:'const __turnGate=('+presentationGate.toString()+')(fn=>requestAnimationFrame(fn),id=>cancelAnimationFrame(id));\n'}
}
