// One router per clock and dependency schema. Facts and answers are scalar
// observations. They never carry authority to publish a world mutation.
function check(ok, code) {
  if (!ok) throw Object.assign(new Error(code), {code})
}

function scalar(value) {
  check(value === null || typeof value === 'string' || typeof value === 'boolean' ||
    (Number.isFinite(value) && !Object.is(value,-0)), 'INVALID_OBSERVATION')
  return value
}

export function createContactRouter({clock, routes, capacity=16}) {
  check(Number.isSafeInteger(capacity) && capacity>=0, 'INVALID_CAPACITY')
  check(Array.isArray(routes) && routes.length>0, 'INVALID_ROUTES')
  const names = new Set()
  const channels = routes.map(({name, fields, local, revisionIndependent=false}) => {
    check(typeof name==='string' && name.length && !names.has(name), 'INVALID_ROUTE')
    names.add(name)
    check(Array.isArray(fields) && fields.length && new Set(fields).size===fields.length &&
      fields.every(f=>typeof f==='string' && f.length), 'INVALID_FIELDS')
    check(local===undefined || typeof local==='function', 'INVALID_RULE')
    check(typeof revisionIndependent==='boolean', 'INVALID_SCOPE')
    return {name, fields:[...fields], local, revisionIndependent, cache:new Map()}
  })
  let busy=false
  let pending=null

  // Supply current facts on every poll. A deferred request is reconstructed
  // from current evidence, never executed from a stale queued payload.
  function poll(facts, review) {
    check(!busy, 'BUSY')
    busy=true
    try {
      const start=clock.status()
      check(!start.active, 'BUSY')
      const sameBase=()=>{
        const now=clock.status()
        check(now.world===start.world && now.revision===start.revision, 'STALE_CONTACT')
      }
      const entries=channels.map(channel=>{
        const {name,fields,local,revisionIndependent,cache}=channel
        const values=fields.map(field=>{
          check(Object.hasOwn(facts,field), 'MISSING_FACT')
          return scalar(facts[field])
        })
        const input=Object.freeze(Object.fromEntries(fields.map((field,i)=>[field,values[i]])))
        const key=JSON.stringify([revisionIndependent?null:start.revision,...values])
        const request=Object.freeze({name,input})
        if (cache.has(key)) return {channel,key,request,source:'reuse',value:cache.get(key)}
        const value=local?.(input)
        if (value!==undefined) return {channel,key,request,source:'local',value:scalar(value)}
        return {channel,key,request,source:'review'}
      })
      sameBase()
      const missing=entries.filter(e=>e.source==='review')
      const requests=Object.freeze(missing.map(e=>e.request))
      if (missing.length && !start.eligible) {
        pending ??= start.world
        return {status:'deferred',since:pending,requests}
      }
      let moment=null
      if (missing.length) {
        check(typeof review==='function', 'MISSING_REVIEW')
        const opened=clock.open()
        try {
          const answers=review(requests)
          check(Array.isArray(answers) && answers.length===missing.length, 'INVALID_ANSWERS')
          missing.forEach((entry,i)=>{entry.value=scalar(answers[i])})
          sameBase()
          check(clock.status().active?.id===opened.id, 'MOMENT_CHANGED')
        } finally {
          if (clock.status().active?.id===opened.id) moment=clock.close()
        }
      }
      // Install a complete batch only after validating every answer.
      for (const {channel:{cache},key,value} of entries) {
        cache.delete(key)
        cache.set(key,value)
        if (cache.size>capacity) cache.delete(cache.keys().next().value)
      }
      const since=pending
      pending=null
      return {status:'ready',world:start.world,revision:start.revision,since,moment,
        answers:Object.fromEntries(entries.map(e=>[e.channel.name,e.value])),
        sources:Object.fromEntries(entries.map(e=>[e.channel.name,e.source]))}
    } finally {
      busy=false
    }
  }
  return Object.freeze({poll})
}
