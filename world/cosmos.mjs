import {knowledgeLaw} from './sati.mjs'

const entries=Object.entries
const own=Object.hasOwn
const id=k=>typeof k==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k)
const map=x=>x&&typeof x==='object'&&!Array.isArray(x)
const exact=(x,keys)=>map(x)&&Object.keys(x).length===keys.length&&keys.every(k=>own(x,k))
function check(ok){if(!ok)throw Error('Invalid commons or work history')}

export function validateCosmos(d){
  const c=d.cosmos
  const discover=map(c)&&own(c,'materials')
  check(exact(c,['at','households',discover?'materials':'trades'])&&id(c.at)&&own(d.regions,c.at))
  const {households}=c,trades=discover?c.materials:c.trades
  check(map(households)&&map(trades)&&entries(households).length<=16&&entries(trades).length<=16)
  for(const [who,h] of entries(households)){
    check(own(d.inhabitants,who)&&exact(h,discover?['capacity','start']:['need','capacity','start'])&&(discover||id(h.need))&&
      Number.isInteger(h.capacity)&&h.capacity>=1&&h.capacity<=24&&Number.isInteger(h.start)&&h.start>=0&&h.start<=h.capacity)
  }
  for(const [name,t] of entries(trades)){
    if(discover){
      check(d.capabilities.includes(name)&&exact(t,['relieves','cost'])&&id(t.relieves)&&id(t.cost))
      continue
    }
    check(id(name)&&exact(t,['skill','makes','when'])&&d.capabilities.includes(t.skill)&&id(t.makes)&&
      (t.when===null||typeof t.when==='string'&&knowledgeLaw(d,'believes:'+d.resident+':'+t.when)))
  }
}

// The material response is resolved only on commitment or replay. Offers
// use witnessed effects, never the material's untested relief property.
function exchange(c,history){
  const stock={},strain={},lessons=new Map(),links=new Map(),served=new Map()
  for(const [who,h] of entries(c.households)){
    stock[who]=h.start
    strain[who]=Array(h.capacity-h.start).fill('Fatigue')
  }
  function resolve(who,trade,to){
    check(own(stock,who)&&own(stock,to)&&who!==to&&own(c.materials,trade)&&stock[who]>0)
    const symptom=strain[to][0],link=links.get([who,to,trade].join(':'))
    const lesson=lessons.get([to,symptom,trade].join(':'))
    check(symptom&&lesson?.effective!==false)
    const units=link?2:1
    check(strain[to].filter(x=>x===symptom).length>=units)
    return {symptom,units:c.materials[trade].relieves===symptom?units:0}
  }
  for(const e of history){
    const {who,trade,to,turn,units}=e
    const result=resolve(who,trade,to)
    check(units===result.units&&e.symptom===result.symptom)
    const {symptom}=result
    stock[who]--
    strain[who].push(c.materials[trade].cost)
    const key=[to,symptom,trade].join(':')
    if(!lessons.has(key))lessons.set(key,{to,symptom,trade,effective:units>0,turn})
    if(!units)continue
    stock[to]+=units
    for(let i=0;i<units;i++)strain[to].splice(strain[to].indexOf(symptom),1)
    served.set(to,turn)
    const pair=[who,to,trade].join(':')
    const link=links.get(pair)??{who,to,trade,since:turn,deliveries:0,units:0}
    link.deliveries++
    link.units+=units
    links.set(pair,link)
  }
  return {stock,strain,lessons,links,served,resolve}
}

export function contribute(s,c){
  const {who,trade,to,units}=c
  const def=s.definition.cosmos
  const outcome=def.materials?exchange(def,s.work).resolve(who,trade,to):{units}
  s.work.push({turn:s.tick+1,who,trade,to,...outcome})
}

// Replay transfers instead of persisting a second mutable balance. The first
// successful batch teaches a worker how to make two units on the same input.
function settle(c,history){
  if(c.materials)return exchange(c,history)
  const stock=Object.fromEntries(entries(c.households).map(([k,h])=>[k,h.start]))
  const practice=new Set(),served=new Map()
  for(const e of history){
    const {who,to,trade,units,turn}=e
    check(own(stock,who)&&own(stock,to)&&who!==to&&own(c.trades,trade)&&stock[who]>0)
    const key=who+':'+trade
    check(c.trades[trade].makes===c.households[to].need&&units===(practice.has(key)?2:1)&&
      stock[to]+units<=c.households[to].capacity)
    stock[who]--
    stock[to]+=units
    practice.add(key)
    served.set(to,turn)
  }
  return {stock,practice,served}
}
export function validateWork(d,history,tick,memory=[]){
  if(!d.cosmos){check(history===undefined);return}
  check(Array.isArray(history)&&history.length<=tick)
  let prev=0
  for(const e of history){
    check(exact(e,['turn','who','trade','to','units',...(d.cosmos.materials?['symptom']:[])])&&Number.isInteger(e.turn)&&e.turn>prev&&e.turn<=tick&&
      !memory.some(m=>m.turn===e.turn)&&id(e.who)&&id(e.trade)&&id(e.to))
    prev=e.turn
  }
  settle(d.cosmos,history)
}
export function keepWork(s,d){
  if(!s.work?.length)return
  validateWork(d,s.work,s.tick,s.memory)
  const old=s.definition.cosmos
  check(d.cosmos.at===old.at)
  for(const [k,v] of entries(old.households)){
    const h=d.cosmos.households[k]
    check(h&&h.start===v.start&&h.need===v.need)
  }
  for(const {trade} of s.work){
    if(old.materials){
      const a=old.materials[trade],b=d.cosmos.materials[trade]
      check(a.cost===b.cost&&a.relieves===b.relieves)
      continue
    }
    const a=old.trades[trade],b=d.cosmos.trades[trade]
    check(a.makes===b.makes&&a.skill===b.skill)
  }
}

// TAO is a local surface of opportunities. No assignment, job queue or
// requested output count enters the planner. Each worker sees public gaps.
export function commons(s,h){
  const c=s.definition.cosmos,{stock,practice,served,strain,lessons,links}=settle(c,s.work)
  const surface=[],present=new Set([h.resident,...h.nearby])
  const here=s.at===c.at
  for(const [who,balance] of entries(stock)){
    const actor=h.embodiment?.actors[who]
    const skills=actor?.skills??(who===h.resident?h.skills:s.definition.inhabitants[who].has)
    for(const [trade,t] of entries(c.materials??c.trades)){
      if(!skills.includes(strain?trade:t.skill))continue
      for(const [to,b] of entries(c.households)){
        if(to===who||(!strain&&b.need!==t.makes))continue
        const symptom=strain?.[to][0]
        const lesson=lessons?.get([to,symptom,trade].join(':'))
        const link=links?.get([who,to,trade].join(':'))
        const units=(strain?link:practice.has(who+':'+trade))?2:1
        const gap=b.capacity-stock[to]
        const blocked=!here||!present.has(who)||!present.has(to)?'Absent or dormant':
          actor?.controls.find(r=>r.op==='work')?.blocked||
          (!balance?'No supplies':!gap?'Full':lesson?.effective===false?'Ruled out by trial':
            (strain?strain[to].filter(x=>x===symptom).length:gap)<units?'No room for batch':null)
        // More severe shortages and longer unserved neighbours take priority.
        const value=10*gap/b.capacity+(s.tick-(served.get(to)??0))/4+units-1+(lesson?.effective?2:0)
        const needs=t.when?['believes:'+who+':'+t.when]:[]
        if(h.time)needs.push('awake:'+who,'awake:'+to)
        surface.push({who,trade,to,units,resource:strain?trade:b.need,...(strain?{symptom:symptom??null,trial:!lesson}:{}),blocked,value,needs})
      }
    }
  }
  const reserves=entries(c.households).map(([who,h])=>({who,resource:strain?(strain[who][0]??'Rested'):h.need,stock:stock[who],capacity:h.capacity}))
  return {stock,reserves,surface,history:s.work,...(strain?{
    strain,discoveries:[...lessons.values()],relationships:[...links.values()]
  }:{})}
}
export const label=j=>j.trade+' → '+j.to
export function choose(state){
  const {cosmos:c,attention}=state.context
  const offers=[]
  for(const [who,p] of entries(attention)){
    if(p.decision==='stop'||p.decision==='wait')continue
    const probe=p.candidates.find(q=>q.question===p.question)
    if(probe&&probe.outcomes.some(o=>o.probability>0&&o.work)){
      offers.push({op:'attend',who,question:p.question,value:probe.expected-p.price})
    }else if(!probe&&p.now.work)offers.push({op:'work',who,...p.now.work,value:p.now.value})
  }
  const last=who=>c.history.findLast(e=>e.who===who)?.turn??0
  offers.sort((a,b)=>b.value-a.value||last(a.who)-last(b.who))
  c.offers=offers
  c.next=offers[0]??null
  const blocked=[...new Set(c.surface.map(j=>j.blocked).filter(Boolean))]
  c.reason=!state.gas?'Out of gas':c.next?null:c.reserves.every(r=>r.stock===r.capacity)?'All stores full':
    c.surface.some(j=>!j.blocked)?'No viable contribution at this moment':blocked.join(' · ')||'No available trade'
}
export function commonsSummary(c){
  const n=c.next
  return [
    c.strain?'Market · '+c.history.length+' attempts':'Commons · '+c.history.length+' contributions',
    ...c.reserves.map(r=>r.who+' · '+r.resource+' '+r.stock+'/'+r.capacity),
    ...(c.discoveries??[]).map(e=>e.to+' · '+e.trade+(e.effective?' relieves ':' failed for ')+e.symptom),
    ...(c.relationships??[]).map(r=>r.who+' → '+r.to+' · '+r.trade+' · '+r.deliveries+' deliveries'),
    n?n.who+' · '+(n.op==='attend'?'Investigate '+n.question:n.trade+' → '+n.to+(c.strain&&!c.discoveries.some(e=>e.to===n.to&&e.trade===n.trade&&e.symptom===c.strain[n.to][0])?' (trial)':' × '+n.units)):c.reason,
    ...c.offers.slice(1).map(o=>'Also available · '+o.who+' · '+(o.trade??o.question)),
    ...c.history.slice(-5).map(e=>'T'+e.turn+' · '+e.who+' · '+e.trade+' → '+e.to+' × '+e.units)
  ].join('\n')
}
