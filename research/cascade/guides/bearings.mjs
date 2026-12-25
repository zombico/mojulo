export const game = 'violet-channel/1'
export const help = 'node pcb.mjs run bearings REV < request.json — {"edition":"short","tide":2,"walk":["slip"]}. Supply tide 0, 2 or 3 and the actual site IDs from start through current position. Compare next crossings for speed and exploration, or find the shortest rewind to a winning choice.'

export function run({rules,site, input, observe}) {
  const {tide, walk} = input
  const budget = rules.limit
  const {start} = rules
  const labels = new Map(site.points.map(p => [p.id, p.label]))
  const exits = new Map(site.points.map(p => [p.id, new Set()]))
  const {open} = observe(tide)
  site.paths.forEach(([a,b], i) => {
    if (open[i]) {
      exits.get(a).add(b)
      exits.get(b).add(a)
    }
  })

  // Compare all first victories to the actual track. Longest shared
  // prefix gives the closest position from which victory is possible.
  let record = Infinity, most = 0, shared = 0
  const choices = new Map()
  function sail(route, same) {
    const here = route[route.length - 1]
    const moves = route.length - 1
    if (rules.won(route)) {
      const islands = new Set(route).size
      record = Math.min(record, moves)
      most = Math.max(most, islands)
      if (same < shared) return
      if (same > shared) {
        choices.clear()
        shared = same
      }
      const next = route[same]
      const best = choices.get(next) || {fast:Infinity, wide:0}
      best.fast = Math.min(best.fast, moves)
      best.wide = Math.max(best.wide, islands)
      choices.set(next, best)
      return
    }
    if (moves === budget) return
    for (const next of exits.get(here)) {
      const match = same === route.length && walk[same] === next
      sail([...route,next], match ? same + 1 : same)
    }
  }
  sail([start], 1)
  if (!shared) return {title:'No passage', text:'No route at this tide can light the beacon within ' + budget + ' moves.'}
  if (choices.has(undefined)) {
    const moves = walk.length - 1
    const islands = new Set(walk).size
    const speed = moves === record ? 'Fastest finish!' : 'Fastest finish here takes ' + record + ' moves.'
    const reach = islands === most ? 'Maximum islands!' : 'You can visit up to ' + most + ' islands at this tide.'
    return {title:'Violet beam lit', text:'You finished in ' + moves + ' moves and visited ' + islands + ' distinct islands. ' + speed + ' ' + reach}
  }

  const undo = walk.length - shared
  const title = undo ? 'Undo ' + undo + ' to ' + labels.get(walk[shared-1]) : 'Winning crossings'
  const lead = undo ? 'No win from here. Winning moves after undo' : 'Winning moves'
  const options = [...choices].sort((a,b) => a[1].fast - b[1].fast || b[1].wide - a[1].wide)
  const lines = options.map(([id,best]) => labels.get(id) + ' (' + best.fast + ' / ' + best.wide + ')')
  return {title, text:lead + ' (' + (budget + 1 - shared) + ' left) — ' + lines.join(', ') + '. Scores show earliest finish move / most distinct islands, possibly on different routes. Tide records ' + record + ' / ' + most + '.'}
}
