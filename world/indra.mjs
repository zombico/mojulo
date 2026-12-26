// Per-definition index. IDs cannot contain ":".
// Keep every prerequisite, even those hidden by an earlier failure.
export function indra(d) {
  const gates = new Map(), readers = new Map(), places = new Map()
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
    if (!readers.has(requires)) readers.set(requires,new Set())
    readers.get(requires).add(key)
  }
  for (const [at,place] of places) {
    for (const to of place.exits) {
      if (gates.has(to+':enter')) place.checks.push(to+':enter')
    }
    for (const op of ['learn','move','reach','slide','recruit','review','step','pilot','river']) {
      if (gates.has(at+':'+op)) place.checks.push(at+':'+op)
    }
  }
  return {gates,readers,places}
}
