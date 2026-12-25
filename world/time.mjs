// One Sun. A Moon receives pulses from its parent only while that parent
// permits it. Evaluation always reads the same pre-turn moment.
const entries=Object.entries
const own=Object.hasOwn
const id=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)
const ids=a=>Array.isArray(a)&&a.length>0&&a.every(id)&&new Set(a).size===a.length
function check(ok){if(!ok)throw Error('Invalid temporal constitution')}
function map(x){check(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(id))}
function shape(x,keys){map(x);check(Object.keys(x).length===keys.length&&keys.every(k=>own(x,k)))}
function cycle(c){check(ids(c.phases)&&Number.isSafeInteger(c.every)&&c.every>0&&c.every<=24)}
export function validateTime(d){
  const {time:t,inhabitants}=d
  shape(t,['sun','moons','wake','duties'])
  shape(t.sun,['phases','every'])
  cycle(t.sun)
  for(const x of [t.moons,t.wake,t.duties])map(x)
  check(!own(t.moons,'Sun')&&entries(t.moons).length<=64)
  const clocks=new Map([['Sun',t.sun],...entries(t.moons)])
  for(const [,m] of entries(t.moons)){
    shape(m,['parent','during','phases','every',...(own(m,'startAt')?['startAt']:[])])
    cycle(m)
    check(!own(m,'startAt')||(id(m.startAt)&&own(d.regions,m.startAt)))
    check(clocks.has(m.parent)&&ids(m.during)&&m.during.every(p=>clocks.get(m.parent).phases?.includes(p)))
  }
  for(const name of Object.keys(t.moons)){
    const seen=new Set()
    for(let k=name;k!=='Sun';k=t.moons[k].parent){
      check(!seen.has(k))
      seen.add(k)
    }
  }
  for(const [who,w] of entries(t.wake)){
    shape(w,['clock','during'])
    check(own(inhabitants,who)&&clocks.has(w.clock)&&ids(w.during)&&w.during.every(p=>clocks.get(w.clock).phases.includes(p)))
  }
  for(const [,order] of entries(t.duties))check(ids(order)&&order.every(who=>own(inhabitants,who)))
}
export function temporalLaw(d,key){
  if(!d.time||typeof key!=='string')return false
  const [kind,a,b,...extra]=key.split(':')
  if(extra.length||!id(a))return false
  const t=d.time
  if(kind==='awake')return b===undefined&&own(d.inhabitants,a)
  if(kind==='duty')return own(t.duties,a)&&t.duties[a].includes(b)
  return kind==='phase'&&(a==='Sun'||own(t.moons,a))&&
    (a==='Sun'?t.sun:t.moons[a]).phases.includes(b)
}
export function counters(d,old={}){
  return Object.fromEntries(entries(d.time.moons).map(([name,m])=>[
    name,own(old,name)&&old[name]!==null?old[name]:m.startAt?null:0
  ]))
}
export function validateCounters(d,values,tick){
  if(!d.time){if(values!==undefined)throw Error('Unexpected clocks');return}
  shape(values,Object.keys(d.time.moons))
  for(const [name,n] of entries(values))
    check(n===null?!!d.time.moons[name].startAt:Number.isSafeInteger(n)&&n>=0&&n<=tick)
}
function resolve(c,n,active){
  const beat=n===null?null:Math.floor(n/c.every)
  return {elapsed:n,beat,phase:n===null?null:c.phases[beat%c.phases.length],active}
}
export function moment(s){
  const d=s.definition,t=d.time
  const clocks=new Map([['Sun',resolve(t.sun,s.tick,true)]])
  const starts=[]
  function get(name){
    if(clocks.has(name))return clocks.get(name)
    const m=t.moons[name],p=get(m.parent),n=s.clocks[name]
    const available=p.active&&m.during.includes(p.phase)
    if(n===null&&available&&s.at===m.startAt)starts.push(name)
    const result=resolve(m,n,available&&n!==null)
    clocks.set(name,result)
    return result
  }
  for(const k of Object.keys(t.moons))get(k)
  const awake=[],dormant=[]
  for(const who of Object.keys(d.inhabitants)){
    const w=own(t.wake,who)&&t.wake[who]
    const active=!w||(get(w.clock).active&&w.during.includes(get(w.clock).phase))
    if(active)awake.push(who)
    else dormant.push(who)
  }
  const available=new Set(awake)
  const duties=Object.fromEntries(entries(t.duties).map(([k,order])=>[k,order.find(w=>available.has(w))??null]))
  return {clocks:Object.fromEntries(clocks),awake,dormant,duties,starts:available.has(d.resident)?starts:[]}
}
export function signals(m){
  return [...m.awake.map(w=>'awake:'+w),
    ...entries(m.clocks).filter(([,c])=>c.active).map(([k,c])=>'phase:'+k+':'+c.phase),
    ...entries(m.duties).filter(([,v])=>v).map(([k,v])=>'duty:'+k+':'+v)]
}
export function advance(s,before,action){
  const t=s.definition.time
  const pulse=new Map([['Sun',(s.tick+1)%t.sun.every===0]])
  function step(k){
    if(pulse.has(k))return pulse.get(k)
    const m=t.moons[k]
    const moves=before.clocks[k].active&&step(m.parent)
    if(moves)s.clocks[k]++
    pulse.set(k,moves&&s.clocks[k]%m.every===0)
    return pulse.get(k)
  }
  for(const k of Object.keys(t.moons))step(k)
  if(action.op==='start'){
    if(!before.starts.includes(action.clock))throw Error('Clock cannot start here or now')
    s.clocks[action.clock]=0
  }
}
export function transitions(before,after){
  const events=[]
  for(const who of after.awake)if(before.dormant.includes(who))events.push({op:'wake',who})
  for(const who of after.dormant)if(before.awake.includes(who))events.push({op:'sleep',who})
  for(const [role,to] of entries(after.duties)){
    const from=before.duties[role]
    if(from!==to)events.push({op:'handoff',role,from,to})
  }
  return events
}
// Speculation advances a private branch. It cannot touch a store or regional service.
export function zawarudo(definition,state,actions=[{op:'wait'}]){
  if(!definition.time||!state.context.time||!Array.isArray(actions)||actions.length>state.gas)
    throw Error('Expected a timed world and a forecast within remaining gas')
  const s={definition,tick:state.tick,at:state.at,clocks:Object.fromEntries(
    Object.keys(definition.time.moons).map(k=>[k,state.context.time.clocks[k].elapsed]))}
  return actions.map(action=>{
    if(!['wait','start'].includes(action?.op))throw Error('Forecast wait or start only')
    const before=moment(s)
    advance(s,before,action)
    s.tick++
    const after=moment(s)
    return {tick:s.tick,...after,events:transitions(before,after)}
  })
}
