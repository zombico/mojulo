import {hash} from 'node:crypto'
// Authoring policy. Budget is expressed in redundant scene submissions per
// turn. No machine timing, random sampling or inferred pixel tolerance.
export function goldenDefaults(value){
  if(value===undefined||value===false)return null
  if(value===true)value={}
  if(!value||typeof value!=='object'||Array.isArray(value)||
    Object.keys(value).some(k=>!['shareLights','minShared','lamps'].includes(k)))
    throw Error('Invalid Golden Defaults')
  const {shareLights=true,minShared=1}=value
  if(typeof shareLights!=='boolean'||!Number.isSafeInteger(minShared)||minShared<1)
    throw Error('Invalid Golden Defaults')
  if(value.lamps!==undefined&&!['auto','retain','schedule'].includes(value.lamps))
    throw Error('Invalid Golden Defaults')
  return value.lamps===undefined?{shareLights,minShared}:{shareLights,minShared,lamps:value.lamps}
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

// Only the reviewed gen-7 relief channel. Its data varies with each recipe.
// All live lamps get a permanent slot if they fit. Camera motion still changes
// their view-space positions. A shared relight resets lastPick to -Infinity.
const formStart='const __mojForm = (function () {\n  const F = '
const formData=', keep = new Set(F.keep)'
const formEnd='window.__mojForm = __mojForm;'
const relief='b808fa31c357360b13891339d1e4643ba2d8d713e65b763d25dd2b9929d2b4f2'
export function lightingFallback(policy,review){
  const mode=policy?.lamps??'auto'
  const retain=reason=>({mode,reason,selected:'original'})
  if(!policy||mode==='retain')return retain('author preference')
  if(review?.status!=='reviewed'||!review.resident||!review.resources)return retain('unknown room')
  const {lamps,capacity}=review.resources
  if(lamps>capacity)return retain('camera chooses live lamps')
  if(!Number.isSafeInteger(lamps)||lamps<1||capacity!==4)return retain('unknown capacity')
  return null
}

export function planLighting(page,policy,review){
  const fallback=lightingFallback(policy,review)
  if(fallback)return {page,rule:fallback}
  const mode=policy.lamps??'auto'
  const {lamps,capacity}=review.resources
  const retain=reason=>({page,rule:{mode,reason,selected:'original'}})
  const a=page.indexOf(formStart),b=page.indexOf(formData,a),c=page.indexOf(formEnd,b)
  if(a<0||a!==page.lastIndexOf(formStart)||b<a||c<b||c!==page.lastIndexOf(formEnd)||
    hash('sha256',page.slice(b+formData.length,c))!==relief)return retain('unknown relief channel')
  let form
  try{form=JSON.parse(page.slice(a+formStart.length,b))}catch{return retain('unknown lamp data')}
  if(form?.live!==capacity||!Array.isArray(form.lights)||form.lights.length!==lamps||
      !form.lights.every(l=>l?.live===true&&!l.beat))return retain('inconsistent lamp data')
  // Preserve the native first-pick delay. Once populated, no other lamp can
  // enter the set until the next relight. Never reorder the original sum.
  const width=mode==='schedule'?capacity:lamps
  const body=page.slice(b,c).replace('if (t - lastPick > 250)', 'if (lastPick < 0 && t - lastPick > 250)')
    .replace('K = Math.max(1, F.live);','K = '+width+';')
  return {page:page.slice(0,b)+body+page.slice(c),
    rule:{mode,reason:'all lamps fit',selected:width<capacity?'compact':'schedule',lamps,capacity,width,relief}}
}
