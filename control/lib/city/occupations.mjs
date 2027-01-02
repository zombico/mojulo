// A factory receives no other job's instance. Restore builds an unpublished set
// first, so a later invalid job cannot partly overwrite a running district.
export function createOccupations(definitions){
  const ids=new Set()
  const jobs=definitions.map(({id,create,since=1})=>{
    if(typeof id!=='string'||!/^[a-z][a-z0-9-]*$/.test(id)||ids.has(id)||
       Object.hasOwn(Object.prototype,id)||typeof create!=='function'||!Number.isSafeInteger(since)||since<1)
      throw Error('Invalid or duplicate occupation')
    ids.add(id)
    return {id,since,create}
  })
  function fresh(){
    return Object.fromEntries(jobs.map(({id,create})=>{
      const job=create()
      if(!job||typeof job.capture!=='function'||typeof job.restore!=='function')throw Error('Incomplete occupation '+id)
      return [id,job]
    }))
  }
  function capture(set){
    return Object.fromEntries(jobs.map(({id})=>[id,structuredClone(set[id].capture())]))
  }
  function restore(records,version=Number.MAX_SAFE_INTEGER){
    const expected=jobs.filter(j=>j.since<=version)
    if(!Number.isSafeInteger(version)||version<0||!records||typeof records!=='object'||Array.isArray(records)||
       Object.keys(records).length!==expected.length||expected.some(j=>!Object.hasOwn(records,j.id)))throw Error('Unexpected occupation records')
    const next=fresh()
    for(const {id} of expected)next[id].restore(structuredClone(records[id]))
    return next
  }
  return Object.freeze({fresh,capture,restore,ids:Object.freeze([...ids])})
}
