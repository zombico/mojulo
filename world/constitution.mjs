import {validateShrine} from './shrine.mjs'
import {validateAgency} from './agency.mjs'
import {validateRecipes,canonical} from './recipes.mjs'
import {validateCosmos,keepWork} from './cosmos.mjs'
import {validateAttention} from './attention.mjs'
import {validateBodies,reconcile} from './stand.mjs'
import {knowledgeLaw,validateInquiries,validateMemory} from './sati.mjs'
import {validateTime,temporalLaw} from './time.mjs'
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

// Plain regional illustrations are optional. They cannot move a resident,
// grant a skill or override a bound spatial recipe.
function validatePresentation({presentation:p,regions,resident,capabilities,recipes}) {
  requireValid(p && typeof p==='object' && !Array.isArray(p) && Object.keys(p).length &&
    Object.keys(p).every(k=>k==='regions'||k==='fog'||k==='crossing'),'presentation expects regions, fog or crossing')
  if(Object.hasOwn(p,'crossing')){
    const c=p.crossing
    shape(c,['at','span','shift','until'])
    requireValid(Object.hasOwn(regions,c.at)&&regions[c.at]==='place'&&!Object.hasOwn(recipes??{},c.at)&&
      !Object.hasOwn(p.regions??{},c.at)&&!p.fog&&[8,11.875,16].includes(c.span)&&
      [-1,0,1].includes(c.shift)&&(c.until===null||capabilities.includes(c.until)),'crossing binding')
  }
  if(Object.hasOwn(p,'regions')){
    const map=p.regions
    requireValid(map && typeof map==='object' && !Array.isArray(map) && Object.keys(map).length,
      'presentation.regions expects named places')
    for(const [at,item] of Object.entries(map)){
      requireValid(Object.hasOwn(regions,at) && regions[at]==='place' && !Object.hasOwn(recipes??{},at),
        'landmarks require an unbound place')
      shape(item,['landmark'])
      requireValid(['quay','reef','lighthouse','windmill'].includes(item.landmark),
        'landmark must be quay, reef, lighthouse or windmill')
    }
  }
  if(Object.hasOwn(p,'fog')){
    shape(p.fog,['until'])
    shape(p.fog.until,['who','skill'])
    requireValid(p.fog.until.who===resident && capabilities.includes(p.fog.until.skill),
      'fog.until requires the resident and a declared skill')
  }
}

export function constitute(input) {
  const d = JSON.parse(JSON.stringify(input))
  const timed=Object.hasOwn(d,'time')
  shape(d,[...(Object.hasOwn(d,'presentation')?['presentation']:[]),...(Object.hasOwn(d,'environments')?['environments']:[]),...(Object.hasOwn(d,'shrine')?['shrine']:[]),...(Object.hasOwn(d,'agency')?['agency']:[]),...(Object.hasOwn(d,'recipes')?['recipes']:[]),...Object.keys(primeWorld()),...(Object.hasOwn(d,'cosmos')?['cosmos']:[]),...(Object.hasOwn(d,'attention')?['attention']:[]),...(Object.hasOwn(d,"embodiment")?["embodiment"]:[]),...(timed?['time']:[]),...(Object.hasOwn(d,'inquiries')?['inquiries']:[])])
  const {regions,links,resident,inhabitants,capabilities,teachers,laws,edition}=d
  requireValid(['long','short'].includes(edition),'edition')
  for (const map of [regions,inhabitants])
    requireValid(map && typeof map==='object' && !Array.isArray(map) && list(Object.keys(map)), 'IDs')
  if(Object.hasOwn(d,'environments')){
    const map=d.environments
    requireValid(map&&typeof map==='object'&&!Array.isArray(map),'environments')
    for(const [at,e] of Object.entries(map)){
      requireValid(Object.hasOwn(regions,at)&&regions[at]==='place','environment region')
      shape(e,['seed','season','density','surfaces',...(Object.hasOwn(e,'infer')?['infer']:[]),...(Object.hasOwn(e,'weather')?['weather']:[]),...(Object.hasOwn(e,'keeper')?['keeper']:[]),...(Object.hasOwn(e,'joinery')?['joinery']:[])])
      if(Object.hasOwn(e,'joinery')){
        shape(e.joinery,['skill','timber','fastener','strength'])
        const {skill,timber,fastener,strength}=e.joinery
        requireValid(e.keeper&&d.embodiment&&d.cosmos?.at===at&&d.cosmos.inventory&&
          [resident,e.keeper].every(w=>Object.hasOwn(d.cosmos.households,w))&&
          [skill,timber,fastener].every(k=>id(k)&&capabilities.includes(k))&&
          timber!==fastener&&[timber,fastener].every(k=>Object.hasOwn(d.cosmos.materials,k))&&
          Number.isInteger(strength)&&strength>0&&strength<=320,'joinery')
      }
      if(Object.hasOwn(e,'keeper'))requireValid(e.weather&&e.infer&&typeof e.keeper==='string'&&
        e.keeper!==resident&&inhabitants[e.keeper]?.at===at&&Object.hasOwn(d.agency??{},e.keeper)&&
        d.recipes?.[at]?.kind==='greybox','environment keeper')
      if(Object.hasOwn(e,'weather')){
        shape(e.weather,['clock','rain'])
        const {clock,rain}=e.weather
        const cycle=clock==='Sun'?d.time?.sun:d.time?.moons?.[clock]
        requireValid(typeof clock==='string'&&Array.isArray(cycle?.phases)&&Array.isArray(rain)&&
          new Set(rain).size===rain.length&&rain.every(p=>cycle.phases.includes(p)),'weather clock')
      }
      requireValid(!Object.hasOwn(e,'infer')||typeof e.infer==='boolean','environment inference')
      requireValid(Number.isInteger(e.seed)&&e.seed>=0&&e.seed<=65535&&
        ['spring','summer','autumn','snow'].includes(e.season)&&
        ['light','lush'].includes(e.density),'environment settings')
      requireValid(e.surfaces&&typeof e.surfaces==='object'&&!Array.isArray(e.surfaces)&&
        Object.keys(e.surfaces).length<=64&&Object.entries(e.surfaces).every(([paint,use])=>
          /^#[0-9a-f]{6}$/.test(paint)&&['tree','bank','rock','roof','lamp','water','wood','stone','plain'].includes(use)),
        'environment surfaces')
    }
  }
  validateRecipes(d)
  validateAgency(d)
  const kinds=Object.values(regions)
  requireValid(kinds.every(k=>typeof k==='string'),'kind')
  const native=kinds.filter(k=>k!=='place')
  requireValid(native.every(k=>['bellwater','violet','river'].includes(k)) &&
    new Set(native).size===native.length,'regional services')
  const exists = x => id(x) && Object.hasOwn(regions,x)
  requireValid(list(capabilities) && !capabilities.includes('pilot'),'capabilities')
  requireValid(id(resident) && Object.hasOwn(inhabitants,resident),'resident')
  if(Object.hasOwn(d,'presentation'))validatePresentation(d)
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
    requireValid((rule.to===resident||d.embodiment&&id(rule.to)&&Object.hasOwn(inhabitants,rule.to)) && rule.from!==rule.to && id(rule.from) &&
      Object.hasOwn(inhabitants,rule.from) && inhabitants[rule.from].has.includes(rule.skill),'teacher')
  }
  if(d.embodiment!==undefined)validateBodies(d)
  if(timed)validateTime(d)
  if(d.inquiries!==undefined)validateInquiries(d)
  if(Object.hasOwn(d,'cosmos'))validateCosmos(d)
  if(Object.hasOwn(d,'attention'))validateAttention(d)
  for (const law of laws) {
    shape(law,['at','on','requires'])
    const actions = {place:['move','reach','slide','recruit'],bellwater:['review'],violet:['step','pilot'],river:['river']}
    requireValid(exists(law.at) && ['enter','learn',...actions[regions[law.at]]].includes(law.on) &&
      ((law.requires==='pilot' && kinds.includes('bellwater'))||capabilities.includes(law.requires)||temporalLaw(d,law.requires)||knowledgeLaw(d,law.requires)||(d.embodiment&&Object.keys(inhabitants).some(w=>law.requires==='rang:'+w))), 'law')
  }
  validateShrine(d)
  return d
}

// Callers supply the same resident-local view used for dispatch.
export function travelBlock(state,to) {
  if (state.gas<=0) return 'Out of gas'
  if (state.context.time?.dormant.includes(state.context.resident)) return 'Resident dormant'
  if (!state.context.exits.includes(to)) return 'No link'
  const missing=state.context.requirements[to+':enter']
  if (missing) return 'Requires '+missing
  const physical=state.context.embodiment?.entries.find(e=>e.at===to)?.blocked
  if(physical)return physical
  const obstacle=state.context.space?.paths.find(p=>p.to===to)?.blocked
  if(obstacle)return obstacle
  if (state.context.kind==='violet' && !state.local.won && state.local.walk.at(-1)!=='slip')
    return 'Return to slip or win'
  return null
}

export function authorize(s,c,here) {
  const key=s.at+':'+c.op
  const missing=here.requirements[key]
  if (missing) throw Error('Requires '+missing)
  if (c.op==='learn') {
    if (!here.lessons.some(t=>t.from===c.from && t.skill===c.skill) || here.skills.includes(c.skill))
      throw Error('Lesson unavailable')
    s.learned.push(c.skill)
  }
}

export function validateEdit(s,d){
  keepWork(s,d)
  const old=s.definition
  for(const [region,pin] of Object.entries(d.recipes??{})){
    if(pin.performer&&s.character)throw Error('The resident already has a character')
    const o=pin.object
    if(!o)continue
    const prior=old.recipes?.[region]?.object
    if(!prior){
      if(o.revision!==1)throw Error('Mount the first object revision')
    }else if(canonical(o)!==canonical(prior)&&
      (o.ref!==prior.ref||o.revision!==prior.revision+1||canonical(o.previous)!==canonical(prior.source)))
      throw Error('Stale object revision or prior measurement')
  }
  reconcile(d,s.physical,s.tick)
  if(s.memory?.length){
    validateMemory(d,s.memory,s.tick,s.authorRevision)
    for(const {question:k} of s.memory){
      const a=old.inquiries[k],b=d.inquiries[k]
      if(a.at!==b.at||a.read!==b.read||a.scope!==b.scope)throw Error('Keep witnessed questions stable')
    }
  }
  if (d.resident!==old.resident || d.inhabitants[d.resident].at!==old.inhabitants[old.resident].at)
    throw Error('Keep the resident and starting region')
  if (!Object.hasOwn(d.regions,s.at)) throw Error('Keep the occupied region')
  for (const kind of ['river','violet','bellwater']) {
    const find = map => Object.keys(map).find(k=>map[k]===kind)
    if (find(d.regions)!==find(old.regions)) throw Error('Keep existing regional services')
  }
  if (s.learned.some(skill=>!d.capabilities.includes(skill)||d.inhabitants[d.resident].has.includes(skill)))
    throw Error('Keep learned skills separate from initial skills')
}
