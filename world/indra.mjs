import {indexLight} from './light.mjs'
// Per-definition index. IDs cannot contain ":".
// Keep every prerequisite, even those hidden by an earlier failure.
export function indra(d) {
  const gates = new Map(), edges = [], places = new Map()
  for (const [at,kind] of Object.entries(d.regions)) {
    places.set(at,{kind,resident:d.resident,nearby:[],exits:[],lessons:[],checks:[]})
  }
  for (const [a,b] of d.links) {
    places.get(a).exits.push(b)
    places.get(b).exits.push(a)
  }
  for (const [id,person] of Object.entries(d.inhabitants)) {
    if (id!==d.resident) places.get(person.at).nearby.push(id)
  }
  for (const lesson of d.teachers) {
    if(lesson.to!==d.resident)continue
    places.get(d.inhabitants[lesson.from].at).lessons.push(lesson)
  }
  for (const {at,on,requires} of d.laws) {
    const key = at+':'+on
    if (!gates.has(key)) gates.set(key,[])
    gates.get(key).push(requires)
    edges.push([requires,key])
  }
  for (const [at,place] of places) {
    for (const to of place.exits) {
      if (gates.has(to+':enter')) place.checks.push(to+':enter')
    }
    for (const op of ['learn','move','reach','slide','recruit','review','step','pilot','river']) {
      if (gates.has(at+':'+op)) place.checks.push(at+':'+op)
    }
  }
  // A single geometry dependency per weather region. Clock changes reuse
  // the exposure graph until a new definition or placement replaces it.
  const exposures=new Map(Object.entries(d.environments??{}).filter(([,e])=>e.weather)
    .map(([at])=>[at,{}]))
  return {gates,readers:indexLight(edges),places,exposures,key:reusableKey(d)}
}
// The gate readers are functions of laws, not of recipe bytes. Restrict the
// fast path to inherited sets without weather or changing regional services.
function reusableKey(d){
  if(d.environments||!Object.values(d.recipes??{}).some(p=>p.manifest?.inheritance?.schema==='orientation-05'))return null
  const {links,recipes,time,...rest}=d
  return JSON.stringify([rest,time?.sun?{...time,sun:{...time.sun,every:0}}:time])
}
export function retarget(index,d){
  if(!index?.key||index.key!==reusableKey(d))return null
  const exits=new Map([...index.places.keys()].map(k=>[k,[]]))
  for(const [a,b] of d.links){exits.get(a).push(b);exits.get(b).push(a)}
  const rewired=[]
  for(const [at,list] of exits){
    const place=index.places.get(at)
    if(place.exits.length===list.length&&place.exits.every((k,i)=>k===list[i]))continue
    place.exits=list
    // Only entry checks follow edges. All local checks retain their order.
    place.checks=[...list.map(x=>x+':enter').filter(x=>index.gates.has(x)),
      ...place.checks.filter(k=>!k.endsWith(':enter'))]
    rewired.push(at)
  }
  return rewired
}
