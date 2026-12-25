export const game = 'violet-channel/1'
export const help = 'node pcb.mjs run compass REV < request.json. Input {"edition":"short","tide":2,"walk":["slip"]}, with tide 0, 2 or 3 and walk the actual island IDs from the start. Use edition short or long. Each winning exit lists the fewest additional moves including that exit and the most distinct islands possible by victory, possibly on different routes. If you need to undo, exit figures apply from the restored island. Record hints target the best score from the start at this tide. Undo counts are measured independently from your current position. After victory, use reset to replay.'

export function run({rules,site,input,observe}) {
  const {walk,tide} = input
  const budget = rules.limit
  const {open} = observe(tide)
  const {start} = rules
  const lenses = rules.lenses
  const labels = new Map(site.points.map(p => [p.id,p.label]))
  const exits = new Map(site.points.map(p => [p.id,[]]))
  site.paths.forEach(([a,b],i) => {
    if (open[i]) {
      exits.get(a).push(b)
      exits.get(b).push(a)
    }
  })

  // Keep each winning walk's longest shared prefix, including repeats.
  const wins = []
  function search(route) {
    const here = route[route.length-1]
    if (rules.won(route)) {
      let shared = 0
      while (shared < walk.length && walk[shared] === route[shared]) shared++
      wins.push({undo:walk.length-shared, first:route[1], next:route[shared],
        moves:route.length-1, islands:new Set(route).size})
      return
    }
    if (route.length <= budget) {
      for (const id of exits.get(here)) search([...route,id])
    }
  }
  search([start])
  if (!wins.length) return {title:'No crossing',text:'No route collects both lenses and reaches Twin Light within ' + budget + ' moves at this tide.'}

  // The nearest branch for each record can be different.
  wins.sort((a,b) => a.undo-b.undo || a.moves-b.moves || b.islands-a.islands)
  const best = wins[0]
  const speed = wins.reduce((a,b) => b.moves < a.moves ? b : a)
  const tour = wins.reduce((a,b) => b.islands > a.islands ? b : a)
  const done = !best.next
  function hint(w) {
    if (!w.next) return 'earned'
    if (done) return 'replay via ' + labels.get(w.first)
    return (w.undo ? 'undo ' + w.undo + ', then ' : '') + labels.get(w.next)
  }
  function guidance() {
    if (done) return 'You finished in ' + best.moves + ' moves across ' + best.islands + ' islands.'
    const prefix = walk.slice(0, walk.length - best.undo)
    const scores = new Map()
    for (const w of wins) {
      if (w.undo !== best.undo) break
      const moves = w.moves - (prefix.length - 1)
      const score = scores.get(w.next)
      if (!score) scores.set(w.next, {moves, islands:w.islands})
      else score.islands = Math.max(score.islands, w.islands)
    }
    const options = Array.from(scores, ([id,s]) => labels.get(id) + ' ' + s.moves + '/' + s.islands)
    const status = best.undo ? 'Undo ' + best.undo + ' to ' + labels.get(prefix.at(-1)) + '. '
      : 'Moves left ' + (budget + 1 - walk.length) + '. Lenses ' + lenses.filter(id => walk.includes(id)).length + '/2. '
    return status + 'Winning exits (min moves from here/max total islands): ' + options.join(', ') + '.'
  }
  return {title:done ? 'Violet beam lit' : best.undo ? 'Recover your route' : 'Lens compass',
    text:guidance() + ' Fastest (' + speed.moves + ' moves): ' + hint(speed) +
      '. Most islands (' + tour.islands + '): ' + hint(tour) + '.'}
}
