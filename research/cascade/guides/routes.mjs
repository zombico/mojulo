export const game = 'violet-channel/1'
export const help = 'node pcb.mjs run routes REV < request.json. Input {"edition":"short","tide":2,"walk":["slip"]} with tide 0, 2 or 3 and the complete legal walk from the start. Shows full routes from your position, using the first word of each island name. If stranded, undo the indicated moves before following either route. Scores include the retained walk. Compass shows the overall records.'

export function run({rules,site, input, observe}) {
  const {tide, walk} = input
  const {open} = observe(tide)
  const lenses = rules.lenses
  const names = new Map(site.points.map(p => [p.id, p.label.split(' ')[0]]))
  const exits = new Map(site.points.map(p => [p.id, []]))
  site.paths.forEach(([a,b],i) => {
    if (open[i]) {
      exits.get(a).push(b)
      exits.get(b).push(a)
    }
  })

  const route = walk.slice()
  const missing = () => lenses.filter(id => !route.includes(id))
  const won = () => rules.won(route)
  const score = path => (path.length-1) + ' moves, ' + new Set(path).size + ' islands'
  if (won()) return {title:'Both lenses delivered', text:score(route) + '. Your route: ' + route.map(id => names.get(id)).join(' → ') + '.'}

  let quick, scenic, count = 0
  function visit() {
    if (won()) {
      count++
      const islands = new Set(route).size
      if (!quick || route.length < quick.path.length ||
          (route.length === quick.path.length && islands > quick.islands))
        quick = {path:route.slice(), islands}
      if (!scenic || islands > scenic.islands ||
          (islands === scenic.islands && route.length < scenic.path.length))
        scenic = {path:route.slice(), islands}
      return
    }
    if (route.length > rules.limit) return
    for (const id of exits.get(route.at(-1))) {
      route.push(id)
      visit()
      route.pop()
    }
  }

  // Try the longest retained history first. Stop at the nearest playable branch.
  while (route.length) {
    visit()
    if (count) break
    route.pop()
  }
  if (!count) return {title:'No finish',text:'No winning walk fits the move limit at this tide.'}
  const undo = walk.length - route.length
  const left = missing().map(id => names.get(id))
  const status = left.length ? 'Need ' + left.join(' and ') : 'Both lenses held'
  const header = (undo ? 'Undo ' + undo + ' to ' + names.get(route.at(-1)) + '. ' : '') + status + '. '
  const line = (label, plan) => label + ' (' + score(plan.path) + '): ' +
    plan.path.slice(route.length).map(id => names.get(id)).join(' → ') + '.'
  const plans = quick.islands === scenic.islands ? line('Fastest & most islands', quick)
    : line('Fastest', quick) + ' ' + line('Most islands', scenic)
  return {title:count + ' winning ' + (count === 1 ? 'route' : 'routes') + (undo ? ' after undo' : ' from here'),
    text:header + plans}
}
