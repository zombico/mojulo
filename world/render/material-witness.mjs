// Read-only projection of one world patch. Coefficients are illustrative, normalized
// responses to one specified load. No strength or traction is inferred from colour.
function unit(x) {
  if (!Number.isFinite(x) || x < 0 || x > 1) throw new RangeError('expected a number in [0,1]')
  return x
}
function text(x) {
  if (typeof x !== 'string' || !x.trim()) throw new TypeError('nonempty string required')
  return x
}
function tick(x) {
  if (!Number.isSafeInteger(x) || x < 0) throw new RangeError('invalid tick')
  return x
}
export function materialState(patch, events, at) {
  tick(at)
  const {id, material, revision, absorb, compliance, residual, wetBinding} = patch
  text(id); text(material); text(revision)
  for (const c of [absorb, compliance, residual, wetBinding]) unit(c)
  let skin=0, pore=0, load=0, trace=0, previous=-1
  for (const e of events) {
    if (tick(e.at)<previous) throw new RangeError('unordered events')
    previous=e.at
    if (e.at>at || e.patch!==id) continue
    const x=unit(e.value)
    switch(e.kind) {
      case 'rain': {
        const uptake=Math.min(1-pore,absorb*x)
        pore+=uptake
        skin=Math.min(1,skin+x-uptake)
        break
      }
      case 'press':
        load=compliance*x
        trace=Math.max(trace,load*residual*(1-wetBinding*(1-pore)))
        break
      case 'release': load=0; break
      case 'drain': skin*=1-x; break
      case 'dry': skin*=1-x; pore*=1-x; break
      default: throw new TypeError('unknown material event')
    }
  }
  return Object.freeze({id,material,revision,at,skin,pore,load,trace,depth:Math.max(load,trace)})
}
// Only use within a single source revision. Camera tokens must include all
// projection and lighting inputs. Evidence and the observer's conclusion are distinct.
export function observationKey(state,{world,channel,camera,recipe}) {
  const identity=[text(world),text(state.id),text(state.material),text(state.revision),tick(state.at),text(recipe)]
  if (channel==='water') return JSON.stringify([...identity,channel,unit(state.skin),unit(state.pore)])
  if (channel!=='image') throw new TypeError('unknown channel')
  return JSON.stringify([...identity,channel,text(camera),unit(state.skin),unit(state.pore),unit(state.depth)])
}
// One bounded lifetime per batch. The producer is synchronous and returns immutable evidence.
export function witnessBatch(limit,produce) {
  tick(limit)
  const seen=new Map()
  return request=>{
    const key=observationKey(request.state,request)
    if (seen.has(key)) return {key,answer:seen.get(key),cost:0}
    if (seen.size>=limit) return {key,deferred:true,cost:0}
    const answer=produce(key,request.state)
    if (answer==null || typeof answer.then==='function') throw new TypeError('missing synchronous observation')
    seen.set(key,answer)
    return {key,answer,cost:1}
  }
}
