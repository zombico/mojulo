import {collection} from './participation.mjs'
import {propagateLight} from './light.mjs'
import {embodiment} from './stand.mjs'
import {knowledge,facts} from './sati.mjs'
import {moment,signals,transitions} from './time.mjs'
import { indra,retarget } from './indra.mjs'

// One disposable projection per open session. The active store supplies the facts.
export function bifrost() {
  let lastTime,index, revision, held, previousAt, local
  const missing = new Map()
  let trace

  function update(s) {
    const d = s.definition
    const skills = [...d.inhabitants[d.resident].has,...s.learned,...(s.program?['pilot']:[])]
    const time=d.time?moment(s):null
    const next = new Set(time?[...skills,...signals(time)]:skills)
    if(s.physical?.last)next.add('rang:'+s.physical.last.who)
    const bag=collection(s)
    if(bag?.unlocked)next.add('Quota')
    const memory=d.inquiries?knowledge(s,time):null
    if(memory)for(const fact of facts(memory))next.add(fact)
    let cold = !index || revision !== s.revision
    let rewired=[]
    if(index&&cold){
      const delta=retarget(index,d)
      if(delta!==null){
        rewired=delta
        revision=s.revision
        cold=false
        trace.rewired=delta
        trace.reusedGateIndex=true
      }
    }
    if (cold) {
      index = indra(d)
      revision = s.revision
      held = new Set()
      missing.clear()
      trace.rebuilt = true
      trace.dependencies = [...index.readers.values()].reduce((n,set)=>n+set.size,0)
    }
    const dirty = new Set(cold ? index.gates.keys() : [])
    if (!cold) {
      const start=trace.inputs.length
      for (const skill of new Set([...held,...next])) {
        if (held.has(skill)===next.has(skill)) continue
        trace.inputs.push(skill)
      }
      const spread=propagateLight(index.readers,trace.inputs.slice(start),false)
      trace.deliveries+=spread.deliveries
      for(const key of spread.targets)dirty.add(key)
    }
    held = next
    const changed = new Set()
    for (const key of dirty) {
      const blocked = index.gates.get(key).find(skill=>!held.has(skill)) ?? null
      trace.evaluated.push(key)
      if (missing.get(key)!==blocked) {
        missing.set(key,blocked)
        changed.add(key)
        if (!cold) trace.changed.push(key)
      }
    }
    const {checks,...place} = index.places.get(s.at)
    if (cold || rewired.includes(s.at) || previousAt!==s.at || checks.some(key=>changed.has(key))) {
      local = Object.fromEntries(checks.map(key=>[key,missing.get(key)]))
      previousAt = s.at
      trace.localRefreshes++
    }
    trace.total = index.gates.size
    if(s.physical)place.embodiment=embodiment(s,skills,time)
    if(bag)place.collection=bag
    if(memory)place.knowledge=memory
    if(!time){lastTime=null;return {...place,skills,requirements:local}}
    if(!cold&&lastTime)trace.events=transitions(lastTime,time)
    lastTime=time
    const active=new Set(time.awake)
    return {...place,skills,requirements:local,time,
      nearby:place.nearby.filter(w=>active.has(w)),
      lessons:place.lessons.filter(t=>active.has(t.from))}
  }

  update.exposure=(at,key,solve)=>{
    const entry=index.exposures.get(at)
    trace.landscape??={rebuilt:[],reused:[]}
    if(entry.key!==key){
      entry.value=solve()
      entry.key=key
      trace.landscape.rebuilt.push(at)
    }else trace.landscape.reused.push(at)
    return entry.value
  }
  return {
    update,
    // A failed command may have touched a staged projection. Never reuse it.
    run(execute) {
      trace = {rebuilt:false,dependencies:0,inputs:[],deliveries:0,evaluated:[],changed:[],localRefreshes:0}
      try {
        const snapshot = execute(update)
        return {...snapshot,trace}
      } catch (error) {
        index = undefined
        throw error
      }
    }
  }
}
