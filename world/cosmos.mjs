import {production,replay,validateInventory} from './production.mjs'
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
  check(exact(c,['at','households',discover?'materials':'trades',...(map(c)&&own(c,'inventory')?['inventory']:[]),...(map(c)&&own(c,'freight')?['freight']:[])])&&id(c.at)&&own(d.regions,c.at))
  const {households}=c,trades=discover?c.materials:c.trades
  check(map(households)&&map(trades)&&entries(households).length<=16&&entries(trades).length<=16)
  if(own(c,'inventory'))validateInventory(c)
  if(own(c,'freight')){
    check(d.environments?.[c.at]?.joinery&&c.inventory&&exact(c.freight,Object.keys(c.inventory))&&d.recipes[c.at].layout!==false)
    for(const [name,v] of entries(c.freight)){
      check(exact(v,['kg','points'])&&Number.isFinite(v.kg)&&v.kg>0&&v.kg<=100000&&
        Array.isArray(v.points)&&v.points.length===c.inventory[name].quantity&&v.points.every(p=>
          Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=100000)))
    }
  }
  for(const [who,h] of entries(households)){
    check(own(d.inhabitants,who)&&exact(h,discover?['capacity','start']:['need','capacity','start'])&&(discover||id(h.need))&&
      Number.isInteger(h.capacity)&&h.capacity>=1&&h.capacity<=24&&Number.isInteger(h.start)&&h.start>=0&&h.start<=h.capacity)
  }
  for(const [name,t] of entries(trades)){
    check(map(t))
    if(discover){
      const rated=own(t,'strength')
      if(rated)check(Number.isInteger(t.strength)&&t.strength>0&&t.strength<=10)
      check(d.capabilities.includes(name)&&exact(t,rated?['relieves','cost','strength']:['relieves','cost'])&&id(t.relieves)&&id(t.cost))
      continue
    }
    check(id(name)&&exact(t,['skill','makes','when'])&&d.capabilities.includes(t.skill)&&id(t.makes)&&
      (t.when===null||typeof t.when==='string'&&knowledgeLaw(d,'believes:'+d.resident+':'+t.when)))
  }
}

// Only evidence unlocks a trial. Strength stays inside the outcome calculation.
function workshop(c){
  return !!c.materials&&Object.values(c.materials).some(m=>own(m,'strength'))
}
function products(c){
  if(!workshop(c))return entries(c.materials??c.trades)
  const names=Object.keys(c.materials).sort()
  return [...entries(c.materials),...names.flatMap((a,i)=>names.slice(i+1).filter(b=>c.materials[a].cost===c.materials[b].cost).map(b=>[a+'+'+b,{}]))]
}
function methods(c){
  const known=new Map(),tested=new Map()
  const key=(who,trade)=>who+':'+trade
  function block(who,trade,symptom){
    if(!workshop(c))return null
    const prior=tested.get(key(symptom,trade))
    if(prior===false)return 'Failed experiment'
    if(!trade.includes('+'))return null
    if(known.get(key(who,trade))?.symptom===symptom)return null
    if(prior)return 'Needs demonstration'
    return trade.split('+').every(k=>tested.get(key(symptom,k))===false)?null:'Try individual materials first'
  }
  function record(e){
    const {who,trade,symptom,turn,to,units}=e
    if(own(e,'lesson')){
      const source=known.get(key(who,trade))
      check(e.lesson===true&&source&&source.uses&&source.symptom===symptom&&who!==to&&units===0&&!known.has(key(to,trade)))
      known.set(key(to,trade),{who:to,trade,symptom,turn,from:who,uses:0})
      return
    }
    tested.set(key(symptom,trade),units>0)
    if(!units||!trade.includes('+'))return
    const k=key(who,trade)
    if(!known.has(k))known.set(k,{who,trade,symptom,turn,from:null,uses:0})
    known.get(k).uses++
  }
  return {block,record,known,tested}
}

// The material response is resolved only on commitment or replay. Offers
// use witnessed effects, never the material's untested relief property.
function exchange(c,history){
  const craft=methods(c),available=new Set(products(c).map(([k])=>k))
  const stock={},strain={},lessons=new Map(),links=new Map(),served=new Map()
  for(const [who,h] of entries(c.households)){
    stock[who]=h.start
    strain[who]=Array(h.capacity-h.start).fill('Fatigue')
  }
  function resolve(who,trade,to){
    check(own(stock,who)&&own(stock,to)&&who!==to&&stock[who]>0&&available.has(trade))
    const symptom=strain[to][0],link=links.get([who,to,trade].join(':'))
    const lesson=lessons.get([to,symptom,trade].join(':'))
    check(symptom&&lesson?.effective!==false)
    const units=link?2:1
    check(strain[to].filter(x=>x===symptom).length>=units)
    check(!craft.block(who,trade,symptom))
    const total=trade.split('+').reduce((sum,k)=>{
      const m=c.materials[k]
      return sum+(m.relieves===symptom?(m.strength??10):0)
    },0)
    return {symptom,units:total>=10?units:0}
  }
  for(const e of history){
    const {who,trade,to,turn,units}=e
    if(own(e,'lesson')){
      check(workshop(c)&&own(stock,who)&&own(stock,to)&&stock[to]>0)
      craft.record(e)
      continue
    }
    const result=resolve(who,trade,to)
    check(units===result.units&&e.symptom===result.symptom)
    const {symptom}=result
    stock[who]--
    craft.record(e)
    strain[who].push(c.materials[trade.split('+')[0]].cost)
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
  return {stock,strain,lessons,links,served,resolve,craft}
}

export function contribute(s,c){
  const {who,trade,to,units}=c
  const def=s.definition.cosmos
  if(def.inventory){
    s.work.push({turn:s.tick+1,who,trade,to,units})
    return
  }
  if(c.op==='instruct'){
    s.work.push({turn:s.tick+1,who,trade,to,units:0,lesson:true,symptom:c.symptom})
    return
  }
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
// Reuse the same settlement rules for a neighbour considering a request.
// The caller supplies only work completed before the request.
export function household(c,who,work,tick,memory){
  const h=c&&own(c.households,who)&&c.households[who]
  if(!h)return {need:null,stock:null,capacity:null}
  const {stock,strain}=c.inventory?replay(c,work,tick,memory):settle(c,work)
  return {need:h.need??strain[who][0]??'Rested',stock:stock[who],capacity:h.capacity}
}
export function validateWork(d,history,tick,memory=[]){
  if(!d.cosmos){check(history===undefined);return}
  check(Array.isArray(history)&&history.length<=tick)
  if(d.cosmos.inventory){
    const result=replay(d.cosmos,history,tick,memory)
    const env=d.environments?.[d.cosmos.at]
    for(const e of history)if(e.site||e.trade.startsWith('shape ')){
      const rule=env?.joinery
      check(rule&&(e.who===d.resident||e.who===env.keeper))
      if(e.site){
        if(e.site.team)check(e.who===env.keeper&&e.site.team.other===d.resident)
        if(e.trade.startsWith('brace '))continue
        check(!e.site.witness||e.who===env.keeper)
        if(e.trade.startsWith('collect ')||e.trade.startsWith('drop '))continue
        if(e.trade==='approach'){check(e.who===env.keeper);continue}
      }
      const lot=result.lots.get(e.site&&!e.trade.startsWith('prepare ')?e.trade.split(' ')[1]:'P'+e.turn)
      const contains=(a,name)=>a.name===name||a.parents.some(id=>contains(result.lots.get(id),name))
      check(lot.strength>=rule.strength&&contains(lot,rule.timber)&&contains(lot,rule.fastener))
    }
    return result
  }
  let prev=0
  for(const e of history){
    check(exact(e,['turn','who','trade','to','units',...(d.cosmos.materials?['symptom']:[]),...(d.cosmos.materials&&own(e,'lesson')?['lesson']:[])])&&Number.isInteger(e.turn)&&e.turn>prev&&e.turn<=tick&&
      !memory.some(m=>m.turn===e.turn)&&id(e.who)&&typeof e.trade==='string'&&id(e.to))
    prev=e.turn
  }
  settle(d.cosmos,history)
}
export function keepWork(s,d){
  if(!s.work?.length)return
  validateWork(d,s.work,s.tick,s.memory)
  const old=s.definition.cosmos
  check(d.cosmos.at===old.at&&workshop(old)===workshop(d.cosmos))
  for(const [k,v] of entries(old.households)){
    const h=d.cosmos.households[k]
    check(h&&h.start===v.start&&h.need===v.need)
  }
  if(old.inventory||d.cosmos.inventory){
    check(JSON.stringify(old.freight)===JSON.stringify(d.cosmos.freight)&&JSON.stringify(old.inventory)===JSON.stringify(d.cosmos.inventory)&&
      JSON.stringify(old.materials)===JSON.stringify(d.cosmos.materials))
    return
  }
  for(const {trade} of s.work){
    if(old.materials){
      for(const k of trade.split('+')){
        const a=old.materials[k],b=d.cosmos.materials[k]
        check(a.cost===b.cost&&a.relieves===b.relieves&&a.strength===b.strength)
      }
      continue
    }
    const a=old.trades[trade],b=d.cosmos.trades[trade]
    check(a.makes===b.makes&&a.skill===b.skill)
  }
}

// TAO is a local surface of opportunities. No assignment, job queue or
// requested output count enters the planner. Each worker sees public gaps.
export function commons(s,h){
  if(s.definition.cosmos.inventory)return production(s,h)
  const c=s.definition.cosmos,{stock,practice,served,strain,lessons,links,craft}=settle(c,s.work)
  const surface=[],present=new Set([h.resident,...h.nearby])
  const here=s.at===c.at
  for(const [who,balance] of entries(stock)){
    const actor=h.embodiment?.actors[who]
    const skills=actor?.skills??(who===h.resident?h.skills:s.definition.inhabitants[who].has)
    for(const [trade,t] of products(c)){
      if(!(strain?trade.split('+'):[t.skill]).every(k=>skills.includes(k)))continue
      for(const [to,b] of entries(c.households)){
        if(to===who||(!strain&&b.need!==t.makes))continue
        const symptom=strain?.[to][0]
        const lesson=lessons?.get([to,symptom,trade].join(':'))
        const link=links?.get([who,to,trade].join(':'))
        const units=(strain?link:practice.has(who+':'+trade))?2:1
        const gap=b.capacity-stock[to]
        const blocked=!here||!present.has(who)||!present.has(to)?'Absent or dormant':
          actor?.controls.find(r=>r.op==='work')?.blocked||
          (!balance?'No supplies':!gap?'Full':craft?.block(who,trade,symptom)|| (lesson?.effective===false?'Ruled out by trial':
            (strain?strain[to].filter(x=>x===symptom).length:gap)<units?'No room for batch':null))
        // More severe shortages and longer unserved neighbours take priority.
        const proven=craft?.tested.get(symptom+':'+trade)
        const learner=craft?.known.get(who+':'+trade)
        const value=(workshop(c)&&proven?3+(learner?.uses===0?2:0):0)+10*gap/b.capacity+(s.tick-(served.get(to)??0))/4+units-1+(lesson?.effective?2:0)
        const needs=t.when?['believes:'+who+':'+t.when]:[]
        if(h.time)needs.push('awake:'+who,'awake:'+to)
        surface.push({who,trade,to,units,resource:strain?trade:b.need,...(strain?{symptom:symptom??null,trial:!lesson}:{}),blocked,value,needs})
      }
    }
  }
  const reserves=entries(c.households).map(([who,h])=>({who,resource:strain?(strain[who][0]??'Rested'):h.need,stock:stock[who],capacity:h.capacity}))
  const teaching=[]
  if(workshop(c)&&here&&s.tick<23&&present.has(h.resident)&&!h.time?.dormant.includes(h.resident)){
    const blocked=(who,op)=>h.embodiment?.actors[who]?.controls.find(r=>r.op===op)?.blocked
    for(const m of craft.known.values()){
      if(!m.uses||!present.has(m.who)||blocked(m.who,'teach'))continue
      for(const j of surface){
        if(j.trade!==m.trade||j.blocked!=='Needs demonstration'||blocked(j.who,'learn'))continue
        if(teaching.some(x=>x.to===j.who&&x.trade===j.trade))continue
        teaching.push({op:'instruct',who:m.who,to:j.who,trade:j.trade,symptom:m.symptom,value:j.value+2})
      }
    }
  }
  return {stock,reserves,surface,history:s.work,...(workshop(c)?{techniques:[...craft.known.values()],teaching}:{}),...(strain?{
    strain,discoveries:[...lessons.values()],relationships:[...links.values()]
  }:{})}
}
export const label=j=>j.trade+' → '+j.to
export function choose(state){
  const {cosmos:c,attention}=state.context
  const offers=[...(c.teaching??[])]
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
  if(c.inventory)return [
    'Shared workshop · '+c.inventory.length+' available lots',
    ...c.inventory.map(a=>a.id+' · '+a.name+' · strength '+a.strength+' · '+(a.owner??'shared')+(a.kg?' · '+a.kg+' kg · '+(a.carrier??a.point.join(', ')):'')),
    ...c.objects.filter(a=>a.generation).map(a=>'G'+a.generation+' · '+a.maker+' made '+a.id+' from '+a.parents.join(' and ')),
    ...c.techniques.filter(m=>m.from).map(m=>m.from+' taught '+m.who+' '+m.trade),
    ...c.history.filter(e=>e.site).map(e=>'T'+e.turn+' · '+e.who+' · '+e.trade+' · deck #'+e.site.block),
    ...c.history.filter(e=>e.trade.startsWith('serve ')).map(e=>e.who+' supplied '+e.to+' × '+e.units),
    n?'Next · '+n.who+' · '+n.trade+' for '+n.to:c.reason
  ].join('\n')
  return [
    c.techniques?'Workshop · '+c.techniques.length+' skill records':c.strain?'Market · '+c.history.length+' attempts':'Commons · '+c.history.length+' contributions',
    ...c.reserves.map(r=>r.who+' · '+r.resource+' '+r.stock+'/'+r.capacity),
    ...(c.techniques??[]).map(m=>m.who+' · '+m.trade+(m.from?' from '+m.from:' discovered')+' · uses '+m.uses),
    ...(c.discoveries??[]).map(e=>e.to+' · '+e.trade+(e.effective?' relieves ':' failed for ')+e.symptom),
    ...(c.relationships??[]).map(r=>r.who+' → '+r.to+' · '+r.trade+' · '+r.deliveries+' deliveries'),
    n?.op==='instruct'?n.who+' teaches '+n.trade+' to '+n.to:n?n.who+' · '+(n.op==='attend'?'Investigate '+n.question:n.trade+' → '+n.to+(c.strain&&!c.discoveries.some(e=>e.to===n.to&&e.trade===n.trade&&e.symptom===c.strain[n.to][0])?' (trial)':' × '+n.units)):c.reason,
    ...c.offers.slice(1).map(o=>'Also available · '+o.who+' · '+(o.trade??o.question)),
    ...c.history.slice(-5).map(e=>'T'+e.turn+' · '+e.who+' · '+e.trade+' → '+e.to+(e.lesson?' · taught':' × '+e.units))
  ].join('\n')
}
