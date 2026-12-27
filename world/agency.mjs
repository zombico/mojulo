import {household} from './cosmos.mjs'
import {moment,validateCounters} from './time.mjs'

const record=o=>o&&typeof o==='object'&&!Array.isArray(o)
const id=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)
const between=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
const defaults={gas:6,reserve:1,trust:{}}
function check(ok){if(!ok)throw Error('Invalid reciprocal agency or reply')}
export function validateAgency(d){
  if(d.agency===undefined)return
  check(record(d.agency))
  for(const [who,a] of Object.entries(d.agency)){
    check(Object.hasOwn(d.inhabitants,who)&&record(a)&&Object.keys(a).length===3&&
      between(a.gas,0,24)&&between(a.reserve,0,a.gas)&&record(a.trust))
    for(const [other,v] of Object.entries(a.trust))
      check(who!==other&&Object.hasOwn(d.inhabitants,other)&&between(v,-3,3))
  }
}

// A directed relationship. Only actual deliveries and completed joint moves
// affect reciprocity. Asking, refusing and promising never earn credit.
function account(who,from,prior,work,care=[]){
  const paid=prior.filter(e=>e.effort?.partner?.who===who)
  const helped=work.filter(e=>e.who===who&&e.site?.team&&e.trade.startsWith('install ')).length+paid.filter(e=>e.effort.kind==='moved').length
  const gifts=(a,b)=>work.filter(e=>e.who===a&&e.to===b&&e.units>0).length
  return {spent:paid.length+care.filter(e=>e.who===who).length+work.filter(e=>e.who===who).length,
    received:gifts(from,who),given:gifts(who,from)+helped}
}

// Pure decision over the evidence available before the request. One shared
// turn for asking, one for moving. Only participation uses the helper's gas.
export function reciprocity(r){
  if(r.worldGas<2)return 'time'
  if(r.budget-r.spent<r.reserve+2)return 'gas'
  if(r.duty)return 'duty'
  if(r.stock===0)return 'need'
  const scarce=r.stock!==null&&2*r.stock<r.capacity
  const balance=r.trust+r.received-r.given
  if(balance<0)return 'relationship'
  if(scarce&&balance<1)return 'need'
  return 'accept'
}

export function replyFor(s,who,prior,clocks=s.clocks){
  const d=s.definition,from=d.resident
  const policy=d.agency&&Object.hasOwn(d.agency,who)?d.agency[who]:defaults
  const work=(s.work??[]).filter(e=>e.turn<=s.tick)
  const time=d.time?moment({...s,clocks}):null
  const duty=Object.keys(time?.duties??{}).find(k=>time.duties[k]===who)??null
  const facts={who,from,duty,worldGas:24-s.tick,budget:policy.gas,reserve:policy.reserve,
    trust:Object.hasOwn(policy.trust,from)?policy.trust[from]:0,
    ...household(d.cosmos,who,work,s.tick,s.memory),...account(who,from,prior,work,s.upkeep?.filter(e=>e.tick<=s.tick))}
  return {...facts,decision:reciprocity(facts),clocks:clocks?{...clocks}:null}
}

export function describeReply(e,log,work=[],care=[]){
  const r=e.reply,accepted=r.decision==='accept'
  const reason={
    time:'There is no time left for the push.',
    gas:'I need to keep enough gas for my own work.',
    duty:'I am on '+r.duty+' duty.',
    need:'I need '+r.need+' first.',
    relationship:'I need some help in return first.',
    accept:r.received>r.given?'You helped me. I can help you.':'I can help.'
  }[r.decision]
  const used=care.filter(v=>v.tick>e.tick&&v.who===r.who).length+log.filter(v=>v.tick>=e.tick&&v.effort?.partner?.who===r.who).length+
    work.filter(v=>v.turn>e.tick&&v.who===r.who).length
  return {...r,accepted,reason,tick:e.tick,block:e.block,remaining:Math.max(0,r.budget-r.spent-used)}
}

export function verifyReply(s,e,prior){
  const r=e.reply
  if(!r){
    // Phase 21 joins had no reply. New policies always require one.
    check(!(e.effort?.kind==='declined'||e.effort?.kind==='joined'&&s.definition.agency&&e.revision===s.authorRevision))
    return
  }
  const accepted=r.decision==='accept'
  const keys=['who','from','duty','worldGas','budget','reserve','trust','need','stock','capacity','received','given','spent','decision','clocks']
  check(record(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k))&&id(r.who)&&r.from===s.definition.resident&&r.who!==r.from&&
    (r.duty===null||id(r.duty))&&r.worldGas===25-e.tick&&between(r.budget,0,24)&&
    between(r.reserve,0,r.budget)&&between(r.trust,-3,3)&&
    (r.stock===null?r.need===null&&r.capacity===null:id(r.need)&&between(r.capacity,1,24)&&between(r.stock,0,r.capacity))&&
    r.decision===reciprocity(r)&&e.effort?.kind===(accepted?'joined':'declined')&&
    (!accepted||e.effort.partner?.who===r.who))
  check(r.clocks===null||record(r.clocks)&&Object.entries(r.clocks).every(([k,v])=>id(k)&&(v===null||between(v,0,e.tick-1))))
  const work=(s.work??[]).filter(v=>v.turn<e.tick)
  const a=account(r.who,r.from,prior,work,s.upkeep?.filter(v=>v.tick<e.tick))
  check(r.spent===a.spent&&r.given===a.given&&r.received===a.received)
  if(e.revision!==s.authorRevision)return
  const d=s.definition
  check(d.inhabitants[r.who]?.at===e.at)
  validateCounters(d,r.clocks??undefined,e.tick-1)
  const then={...s,at:e.at,tick:e.tick-1,clocks:r.clocks??undefined}
  if(d.time)check(moment(then).awake.includes(r.who))
  const expected=replyFor(then,r.who,prior)
  for(const [k,v] of Object.entries(expected))if(k!=='clocks')check(r[k]===v)
}
