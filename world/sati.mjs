// A question names an installed world reading. The command never supplies the answer.
const own=Object.hasOwn
const id=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)
function check(ok){if(!ok)throw Error('Invalid evidence or inquiry')}
const clock=(d,k)=>k==='Sun'?d.time?.sun:d.time&&own(d.time.moons,k)?d.time.moons[k]:null
export function answers(d,q){
  const [kind,name]=q.read.split(':')
  if(kind==='repair')return ['demonstrated']
  if(kind==='phase')return clock(d,name).phases
  if(kind==='duty')return d.time.duties[name]
  if(kind==='exit')return ['open','blocked']
  return ['E','W']
}
export function validateInquiries(d){
  const qs=d.inquiries
  check(qs&&typeof qs==='object'&&!Array.isArray(qs))
  for(const [key,q] of Object.entries(qs)){
    check(id(key)&&q&&id(q.at)&&own(d.regions,q.at)&&typeof q.read==='string')
    check(Object.keys(q).every(k=>['at','read','scope'].includes(k)))
    if(own(q,'scope'))check(id(q.scope)&&clock(d,q.scope))
    const [kind,name,...rest]=q.read.split(':')
    check(['water','keeper'].includes(q.read)?d.regions[q.at]==='river':
      !rest.length&&id(name)&&((kind==='repair'&&d.environments?.[q.at]?.joinery&&d.environments[q.at].keeper===name)||
      (kind==='phase'&&clock(d,name))||
      (kind==='duty'&&d.time&&own(d.time.duties,name))||
      (kind==='exit'&&name!==q.at&&d.links.some(pair=>pair.includes(q.at)&&pair.includes(name)))))
  }
}
export function knowledgeLaw(d,key){
  if(!d.inquiries||typeof key!=='string')return false
  const [kind,who,k,value,...rest]=key.split(':')
  return kind==='believes'&&!rest.length&&id(who)&&own(d.inhabitants,who)&&id(k)&&
    own(d.inquiries,k)&&answers(d,d.inquiries[k]).includes(value)
}
export function scope(q,time){
  if(!q.scope)return '*'
  const c=time.clocks[q.scope]
  return c.active?c.phase:null
}
const slot=(who,k,context)=>[who,k,context].join(':')

// SATI stores occurrences. Skandha projects them by holder, question and
// original witness. A later retelling cannot refresh the date of the evidence.
export function skandha(events){
  const latest=new Map(),byQuestion=new Map(),byWitness=new Map()
  function group(map,k,n){
    if(!map.has(k))map.set(k,[])
    map.get(k).push(n)
  }
  for(const e of events){
    const source=events[e.origin]
    latest.set(slot(e.who,e.question,e.scope),e)
    group(byQuestion,e.question,e.id)
    group(byWitness,source.who,e.id)
  }
  return {latest,byQuestion:Object.fromEntries(byQuestion),byWitness:Object.fromEntries(byWitness)}
}
export function validateMemory(d,events,tick,revision){
  if(!d.inquiries){check(events===undefined);return}
  check(Array.isArray(events)&&events.length<=tick&&events.length<=24)
  const latest=new Map()
  let last=0,rev=0
  for(const [i,e] of events.entries()){
    check(e&&Object.keys(e).length===12+Number(own(e,"kar"))&&e.id===i&&Number.isInteger(e.turn)&&e.turn>last&&e.turn<=tick&&
      Number.isInteger(e.revision)&&e.revision>=rev&&e.revision<=revision)
    last=e.turn;rev=e.revision
    check(id(e.who)&&own(d.inhabitants,e.who)&&id(e.question)&&own(d.inquiries,e.question))
    const q=d.inquiries[e.question]
    if(own(e,'kar')){
      const r=e.kar
      check(e.kind==='observe'&&r&&Object.keys(r).length===5&&r.cost===1&&typeof r.automatic==='boolean'&&
        Number.isFinite(r.forecast)&&Number.isFinite(r.actual)&&Math.abs(r.forecast)<=2e6&&Math.abs(r.actual)<=2e6&&
        (r.predicted===null||answers(d,q).includes(r.predicted)))
    }
    check(answers(d,q).includes(e.value)&&id(e.at)&&own(d.regions,e.at))
    check(q.scope?clock(d,q.scope).phases.includes(e.scope):e.scope==='*')
    const key=slot(e.who,e.question,e.scope),prior=latest.get(key)
    check(e.previous===(prior?.id??null)&&e.origin>(prior?.origin??-1))
    if(e.via===null)check(e.origin===i&&e.at===q.at&&e.kind==='observe')
    else{
      check(Number.isInteger(e.via)&&e.via>=0&&e.via<i&&e.kind==='teach')
      const src=events[e.via]
      check(src.who!==e.who&&src.question===e.question&&src.scope===e.scope&&src.value===e.value&&
        src.origin===e.origin&&latest.get(slot(src.who,e.question,e.scope))===src)
    }
    latest.set(key,e)
  }
}
export function knowledge(s,time){
  const events=s.memory??[],qs=s.definition.inquiries
  const {latest,byQuestion,byWitness}=skandha(events)
  const beliefs=[...latest.values()].map(e=>({
    ...e,active:e.scope===scope(qs[e.question],time),witness:events[e.origin].who,
    observedTurn:events[e.origin].turn,from:e.via===null?null:events[e.via].who,
    revised:e.previous!==null&&events[e.previous].value!==e.value
  }))
  return {events,beliefs,byQuestion,byWitness}
}
export const facts=k=>k.beliefs.filter(b=>b.active).map(b=>'believes:'+b.who+':'+b.question+':'+b.value)
export function options(state,d){
  const {knowledge:k,nearby,resident,time}=state.context
  if(!k||time?.dormant.includes(resident))return []
  const people=[resident,...nearby],out=[]
  for(const [question,q] of Object.entries(d.inquiries)){
    if(q.at!==state.at||!scope(q,time))continue
    const [kind,name]=q.read.split(':')
    if(kind==='phase'&&!time.clocks[name].active||kind==='duty'&&!time.duties[name])continue
    if(kind==='repair'){
      const demo=state.context.cosmos?.history.findLast(e=>e.who===name&&e.site?.witness&&e.trade.startsWith('install '))
      if(demo&&!k.beliefs.some(b=>b.who===resident&&b.question===question&&b.turn>demo.turn))
        out.push({label:resident+' observes '+question+' · '+name+' T'+demo.turn,action:{op:'observe',who:resident,question}})
      continue
    }
    for(const who of people)out.push({label:who+' observes '+question,action:{op:'observe',who,question}})
  }
  for(const b of k.beliefs){
    if(!b.active||!people.includes(b.who))continue
    for(const to of people){
      if(k.beliefs.some(x=>x.active&&x.question===b.question&&x.who===to&&x.origin>=b.origin))continue
      out.push({label:b.who+' teaches '+to+' · '+b.question+' = '+b.value,
        action:{op:'teach',from:b.who,to,question:b.question}})
    }
  }
  return out
}
export function record(s,c,state,travelBlock){
  const {knowledge:k,time}=state.context
  if(!options(state,s.definition).some(({action})=>Object.keys(action).every(key=>c[key]===action[key])))
    throw Error('Unavailable observation or missing, duplicate or older teaching')
  const question=c.question,q=s.definition.inquiries[question],who=c.op==='teach'?c.to:c.who
  const current=w=>k.beliefs.find(b=>b.active&&b.question===question&&b.who===w)
  const source=c.op==='teach'?current(c.from):null
  const [kind,name]=q.read.split(':')
  const value=source?source.value:kind==='repair'?'demonstrated':kind==='exit'?(travelBlock(state,name)?'blocked':'open'):
    kind==='phase'?time.clocks[name].phase:kind==='duty'?time.duties[name]:state.local[kind]
  const id=s.memory.length
  s.memory.push({id,kind:c.op,turn:s.tick+1,revision:s.authorRevision,at:s.at,who,question,
    scope:scope(q,time),value,origin:source?.origin??id,via:source?.id??null,previous:current(who)?.id??null})
}

export function notebook(state,d){
  const k=state.context.knowledge
  if(!k)return null
  const history=ids=>ids.map(i=>{
    const e=k.events[i],source=k.events[e.origin]
    return 'T'+e.turn+' · '+e.who+' · '+e.question+' = '+e.value+
      (e.scope==='*'?'':' / '+e.scope)+(e.via===null?' · observed at '+e.at:
        ' · via '+k.events[e.via].who+' (witness '+source.who+', T'+source.turn+')')+
      (e.previous===null?'':' · replaces T'+k.events[e.previous].turn)
  }).join('\n')
  const grouped=index=>Object.entries(index).map(([name,ids])=>name+'\n'+history(ids)).join('\n\n')
  const views={
    beliefs:k.beliefs.map(b=>b.who+' · '+b.question+' = '+b.value+
      (b.scope==='*'?'':' / '+b.scope)+(b.active?'':' (inactive)')+
      (b.revised?' · revised':'')+' · '+(b.from?'via '+b.from:'observed')+' · T'+b.observedTurn).join('\n'),
    question:grouped(k.byQuestion),witness:grouped(k.byWitness)
  }
  return {views,choices:options(state,d).map(choice=>{
    const {op,who}=choice.action
    return op==='observe'&&state.context.attention?.[who]?.kar?.remaining===0?
      {...choice,blocked:'Observation budget exhausted'}:choice
  })}
}
