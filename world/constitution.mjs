// Definitions are plain data. Only installed regional code can execute.
export function primeWorld() {
  return {
    regions: {B:'bellwater',V:'violet',R:'river'},
    links: [['B','V'],['V','R']],
    resident: 'visitor',
    inhabitants: {visitor:{at:'B',has:[]}},
    capabilities: [], teachers: [], laws: [],
    edition:'long'
  }
}

function requireValid(ok, detail) {
  if (!ok) throw Error('Invalid constitution: '+detail)
}
const id = x => typeof x==='string' && /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)
const list = a => Array.isArray(a) && a.every(id) && new Set(a).size===a.length
function shape(obj, keys) {
  requireValid(obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k)), keys.join(', '))
}

export function constitute(input) {
  const d = JSON.parse(JSON.stringify(input))
  shape(d,Object.keys(primeWorld()))
  const {regions,links,resident,inhabitants,capabilities,teachers,laws,edition}=d
  requireValid(['long','short'].includes(edition),'edition')
  for (const map of [regions,inhabitants])
    requireValid(map && typeof map==='object' && !Array.isArray(map) && list(Object.keys(map)), 'IDs')
  const kinds=Object.values(regions)
  requireValid(kinds.every(k=>typeof k==='string'),'kind')
  const native=kinds.filter(k=>k!=='place')
  requireValid(native.every(k=>['bellwater','violet','river'].includes(k)) &&
    new Set(native).size===native.length,'regional services')
  const exists = x => id(x) && Object.hasOwn(regions,x)
  requireValid(list(capabilities) && !capabilities.includes('pilot'),'capabilities')
  requireValid(id(resident) && Object.hasOwn(inhabitants,resident),'resident')
  for (const person of Object.values(inhabitants)) {
    shape(person,['at','has'])
    requireValid(exists(person.at) && list(person.has) &&
      person.has.every(x=>capabilities.includes(x)), 'inhabitant')
  }
  for (const a of [links,teachers,laws]) requireValid(Array.isArray(a),'expected array')
  const seen=new Set()
  for (const link of links) {
    requireValid(Array.isArray(link) && link.length===2 && link.every(exists) &&
      link[0]!==link[1], 'link')
    const key=[...link].sort().join(':')
    requireValid(!seen.has(key),'duplicate link')
    seen.add(key)
  }
  for (const rule of teachers) {
    shape(rule,['from','to','skill'])
    requireValid(rule.to===resident && rule.from!==resident && id(rule.from) &&
      Object.hasOwn(inhabitants,rule.from) && inhabitants[rule.from].has.includes(rule.skill),'teacher')
  }
  for (const law of laws) {
    shape(law,['at','on','requires'])
    const actions = {place:[],bellwater:['review'],violet:['step','pilot'],river:['river']}
    requireValid(exists(law.at) && ['enter','learn',...actions[regions[law.at]]].includes(law.on) &&
      ((law.requires==='pilot' && kinds.includes('bellwater'))||capabilities.includes(law.requires)), 'law')
  }
  return d
}

export function surroundings(s) {
  const {regions,links,inhabitants,resident,teachers}=s.definition
  const nearby=Object.keys(inhabitants).filter(x=>x!==resident && inhabitants[x].at===s.at)
  return {
    kind:regions[s.at], resident, nearby,
    exits:links.filter(pair=>pair.includes(s.at)).map(pair=>pair.find(x=>x!==s.at)),
    skills:[...inhabitants[resident].has,...s.learned,...(s.program?['pilot']:[])],
    lessons:teachers.filter(t=>nearby.includes(t.from))
  }
}

export function authorize(s,c) {
  const here=surroundings(s)
  const entering=c.op==='walk'
  if (entering && !here.exits.includes(c.to)) throw Error('No link')
  for (const law of s.definition.laws) {
    if (law.at===(entering?c.to:s.at) && law.on===(entering?'enter':c.op) &&
        !here.skills.includes(law.requires)) throw Error('Requires '+law.requires)
  }
  if (c.op==='learn') {
    if (!here.lessons.some(t=>t.from===c.from && t.skill===c.skill) || here.skills.includes(c.skill))
      throw Error('Lesson unavailable')
    s.learned.push(c.skill)
  }
}
