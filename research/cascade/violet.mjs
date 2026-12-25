// Edition belongs to a play session. Map revision alone cannot select a deadline.
export function violetRules(site, edition, tide) {
  if (!['short','long'].includes(edition)) throw Error('Choose edition short or long')
  if (![0,2,3].includes(tide)) throw Error('Unknown tide')
  const [start, finish] = site.trip
  const lenses = Object.freeze(['rose','cobalt'])
  const ids = new Set(site.points.map(p => p.id))
  if (start !== 'slip' || finish !== 'light' || !lenses.every(id => ids.has(id)))
    throw Error('Expected The Violet Channel')
  const limit = edition === 'short' && tide === 3 ? 7 : 8
  const complete = (here, has) => here === finish && lenses.every(has)
  const won = path => complete(path.at(-1), id => path.includes(id))
  return Object.freeze({edition,tide,start,finish,lenses,limit,complete,won})
}

export function violetTurn(site, input, observe) {
  const {edition,tide,walk} = input
  const rules = violetRules(site, edition, tide)
  if (!Array.isArray(walk) || walk[0] !== rules.start || walk.length > rules.limit+1)
    throw Error('Bad start or move budget exceeded')
  const {open} = observe(tide)
  for (let i=1; i<walk.length; i++) {
    if (rules.won(walk.slice(0,i))) throw Error('Walk continued after victory')
    const from=walk[i-1], to=walk[i]
    if (!site.paths.some(([a,b],j) => open[j] &&
        ((a===from && b===to) || (b===from && a===to))))
      throw Error('Illegal crossing at move '+i)
  }
  return rules
}

// Calculate medals once per map and tide, including the first-victory stop.
export function violetTargets(rules, exits) {
  let fast=Infinity, tour=0
  function visit(path) {
    if (rules.won(path)) {
      fast=Math.min(fast,path.length-1)
      tour=Math.max(tour,new Set(path).size)
    } else if (path.length<=rules.limit) {
      for (const id of exits(path.at(-1))) visit([...path,id])
    }
  }
  visit([rules.start])
  return [fast,tour]
}
