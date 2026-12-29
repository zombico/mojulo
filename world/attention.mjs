import {label} from './cosmos.mjs'
import {answers,scope} from './sati.mjs'
import {signals,zawarudo} from './time.mjs'
import {physicalBlock} from './stand.mjs'

const entries=Object.entries
const own=Object.hasOwn
const map=x=>x&&typeof x==='object'&&!Array.isArray(x)
const exact=(o,keys)=>map(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k))
const turns=x=>Number.isInteger(x)&&x>=0&&x<=24
const amount=x=>Number.isFinite(x)&&x>=0&&x<=1e6
function check(x){if(!x)throw Error('Invalid observation request or spending record')}
export function validateAttention(d){
  check(map(d.attention)&&entries(d.attention).length<=16&&d.inquiries)
  for(const [who,c] of entries(d.attention)){
    check(own(d.inhabitants,who)&&exact(c,['budget','price','fresh','uses','priors']))
    check(turns(c.budget)&&amount(c.price)&&turns(c.fresh)&&map(c.priors)&&Array.isArray(c.uses)&&c.uses.length<=32&&entries(c.priors).length<=16)
    const destinations=new Set()
    for(const u of c.uses){
      check(exact(u,['to','value','deadline'])&&typeof u.to==='string'&&own(d.regions,u.to)&&
        !destinations.has(u.to)&&amount(u.value)&&turns(u.deadline))
      destinations.add(u.to)
    }
    for(const [k,p] of entries(c.priors)){
      check(own(d.inquiries,k)&&entries(p??{}).length<=32&&exact(p,answers(d,d.inquiries[k]))&&
        Object.values(p).every(amount)&&Math.abs(Object.values(p).reduce((a,b)=>a+b,0)-1)<1e-9)
    }
  }
}
function account(events,who,c){
  const rows=events.filter(e=>e.who===who&&e.kind==='observe')
  const records=rows.map(e=>{
    const prior=e.previous===null?null:events[e.previous]
    const r=e.kar
    return {turn:e.turn,question:e.question,answer:e.value,cost:1,automatic:r?.automatic??false,
      repeat:!!prior,unchanged:prior?prior.value===e.value:null,
      correct:r?.predicted==null?null:r.predicted===e.value,
      forecast:r?.forecast??null,actual:r?.actual??null,error:r?r.actual-r.forecast:null}
  })
  const scored=records.filter(r=>r.correct!==null)
  const covered=new Set(rows.filter(e=>own(c.priors,e.question)).map(e=>e.question))
  const ratio=(n,d)=>({count:n,total:d,rate:d?n/d:null})
  return {budget:c.budget,spent:rows.length,remaining:Math.max(0,c.budget-rows.length),
    coverage:ratio(covered.size,Object.keys(c.priors).length),
    accuracy:ratio(scored.filter(r=>r.correct).length,scored.length),
    redundancy:ratio(records.filter(r=>r.unchanged).length,records.length),records}
}

// Boundary for the decision procedure. No desk values, other residents'
// beliefs, terrain answers, full save or regional service cross this boundary.
function bounded(d,state,who,c){
  const {context:h,tick,gas,at}=state
  const now=h.time,after=now&&gas?zawarudo(d,state)[0]:now
  const knowledge=(h.knowledge?.beliefs??[]).filter(b=>b.who===who).map(
    ({question,scope,value,observedTurn,witness})=>({question,scope,value,observedTurn,witness}))
  const uses=c.uses.filter(u=>h.exits.includes(u.to)).map(u=>({...u,
    needs:d.laws.filter(l=>l.on==='enter'&&l.at===u.to).map(l=>l.requires),
    blocked:h.embodiment?.entries.find(a=>a.at===u.to)?.blocked||h.space?.paths.find(a=>a.to===u.to)?.blocked||
      (h.kind==='violet'&&!state.local.won&&state.local.walk.at(-1)!=='slip'?'Return to slip':null)}))
  for(const j of h.cosmos?.surface??[])if(j.who===who)
    uses.push({to:label(j),value:j.value,deadline:24,needs:j.needs,blocked:j.blocked,
      work:{trade:j.trade,to:j.to,units:j.units}})
  const questions=entries(c.priors).map(([name,prior])=>{
    const q=d.inquiries[name], [kind,key]=q.read.split(':')
    const active=scope(q,now)
    const blocked=at!==q.at?'Remote':!active||kind==='phase'&&!now.clocks[key].active||
      kind==='duty'&&!now.duties[key]?'Dormant':physicalBlock(h.embodiment,{op:'observe',who})
    return {name,prior,blocked:blocked||null,active,later:scope(q,after)}
  })
  const publicFacts=t=>[...h.skills,...(t?signals(t):[]),...(h.embodiment?.last?['rang:'+h.embodiment.last.who]:[])]
  const frames=[now,after].map(t=>({
    facts:publicFacts(t),awake:!t||t.awake.includes(d.resident),
    scopes:Object.fromEntries(entries(d.inquiries??{}).map(([k,q])=>[k,scope(q,t)]))
  }))
  return {who,tick,gas,at,uses,questions,knowledge,frames,price:c.price,fresh:c.fresh,
    timed:!!now,available:(!now||now.awake.includes(d.resident))&&(who===d.resident||h.nearby.includes(who)),
    kar:account(h.knowledge?.events??[],who,c)}
}

// A single probe followed by at most one crossing or contribution. Evaluate all
// requirements together. Never sum the values of mutually exclusive routes.
function decide(v){
  const {who,tick,gas,kar,price,uses,knowledge,frames}=v
  function best(delay,question,answer){
    const f=frames[delay],facts=new Set(f.facts)
    let choice={to:null,value:0}
    if(!f.awake||gas<delay+1)return choice
    for(const b of knowledge)if(b.scope===f.scopes[b.question]&&
      !(question?.name===b.question&&question.active===b.scope))
      facts.add('believes:'+who+':'+b.question+':'+b.value)
    if(question&&question.active===question.later)facts.add('believes:'+who+':'+question.name+':'+answer)
    for(const u of uses)if(!u.blocked&&tick+delay+1<=u.deadline&&u.value>choice.value&&
      u.needs.every(k=>facts.has(k)))choice={to:u.to,value:u.value,...(u.work?{work:u.work}:{})}
    return choice
  }
  const now=best(0),later=best(1)
  const baseline=v.timed?Math.max(now.value,later.value-price):now.value
  let selected=null
  const candidates=v.questions.map(q=>{
    const prefix='believes:'+who+':'+q.name+':'
    const gravity=uses.filter(u=>u.needs.some(k=>k.startsWith(prefix))).map(u=>u.to)
    const known=knowledge.find(b=>b.question===q.name&&b.scope===q.active)
    const outcomes=entries(q.prior).map(([answer,probability])=>({answer,probability,...best(1,q,answer)}))
    const expected=outcomes.reduce((sum,o)=>sum+o.probability*o.value,0)
    const net=expected-price-baseline
    const mode=outcomes.filter(o=>o.probability===Math.max(...outcomes.map(x=>x.probability)))
    const reason=!v.available?'Absent or dormant':q.blocked||(!gravity.length?'No dependent route':
      !kar.remaining?'Observation budget exhausted':gas<2?'Reserve one turn to act':
      known&&tick-known.observedTurn<v.fresh?'Recent evidence':
      !outcomes.some(o=>o.probability>0&&o.to!==later.to)?'No decision changes':
      net<=1e-9?'Not worth the gas':null)
    const row={question:q.name,gravity,reason,net,expected,outcomes,predicted:mode.length===1?mode[0].answer:null}
    if(!reason&&(!selected||net>selected.net))selected=row
    return row
  })
  return {who,tick,gas,at:v.at,knowledge,kar,price,now,later,baseline,candidates,
    question:selected?.question??null,decision:!v.available?'stop':selected?'investigate':v.timed&&later.value-price>now.value?'wait':now.to?'act':'stop'}
}
export function attention(d,state){
  const policies={...d.attention}
  for(const who of Object.keys(d.cosmos?.households??{}))if(!own(policies,who))
    policies[who]={uses:[],priors:{},price:1,budget:24,fresh:0}
  return Object.fromEntries(entries(policies).map(([who,c])=>[who,decide(bounded(d,state,who,c))]))
}
export function perspective(state,who){
  const plans=state.context.attention
  if(typeof who!=='string'||!plans||!own(plans,who))throw Error('No attention commission')
  const plan=structuredClone(plans[who])
  if(state.context.cosmos?.techniques)plan.techniques=structuredClone(state.context.cosmos.techniques.filter(m=>m.who===who))
  return plan
}
export function receipt(plan,e,automatic){
  const row=plan.candidates.find(c=>c.question===e.question)
  if(!row)return
  const result=row.outcomes.find(o=>o.answer===e.value)
  e.kar={forecast:row.net,predicted:row.predicted,actual:result.value-plan.price-plan.baseline,cost:1,automatic}
}

export function attentionSummary(plan){
  const {who,question,decision,kar,now,later,candidates}=plan
  const n=x=>Number(x.toFixed(3))
  const fraction=r=>r.total?r.count+'/'+r.total:'—'
  const last=kar.records.at(-1)
  return [
    who+' · '+(question?'Investigate '+question:decision==='act'?(now.work?now.to:'Walk to '+now.to):decision==='wait'?'Wait for '+later.to:'Stop'),
    'Best now · '+(now.to??'Stop')+' ('+now.value+') · Observation price '+plan.price,
    ...candidates.map(c=>c.question+' → '+(c.gravity.join(' / ')||'—')+' · net '+n(c.net)+' · '+(c.reason||(c.question===question?'Selected':'Lower priority'))),
    'Observation budget · '+kar.spent+'/'+kar.budget+' turns · Coverage '+fraction(kar.coverage)+' · Accuracy '+fraction(kar.accuracy)+' · Redundancy '+fraction(kar.redundancy),
    ...(last?.forecast!=null?['Last '+last.question+' · Forecast '+n(last.forecast)+' · Observed gain '+n(last.actual)]:[])
  ].join('\n')
}
