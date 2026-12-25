export const game = 'violet-channel/1'
export const help = 'node pcb.mjs run courses REV < request.json — {"edition":"short","tide":0,"walk":["slip"]}. Use 0, 2 or 3 and island IDs from the start through your current stop. Follow each line from its first listed destination. Fast minimizes total moves, Scenic maximizes distinct islands, breaking ties by the other score. A star marks a tide record for that goal. If stranded, retrace your history by the stated number of moves before following either course. After victory, see replay routes for any missed records.'

export function run({rules,site, input: {tide, walk}, observe}) {
  const {start} = rules
  const lenses = rules.lenses
  const labels = new Map(site.points.map(p => [p.id, p.label]))
  const edges = new Map(site.points.map(p => [p.id, []]))
  const {open} = observe(tide)
  site.paths.forEach(([a,b], i) => {
    if (open[i]) {
      edges.get(a).push(b)
      edges.get(b).push(a)
    }
  })

  // Keep two optimal routes. A shared prefix takes priority over score
  // for live play, so a detour never forces an unnecessary restart.
  const global = {}, local = {}
  let prefix = 0
  function rank(pair, course) {
    const {moves, islands} = course
    const {fast, scenic} = pair
    if (!fast || moves < fast.moves || (moves === fast.moves && islands > fast.islands))
      pair.fast = course
    if (!scenic || islands > scenic.islands || (islands === scenic.islands && moves < scenic.moves))
      pair.scenic = course
  }
  function visit(path, matched) {
    const here = path.at(-1)
    const moves = path.length - 1
    if (rules.won(path)) {
      const course = {path, moves, islands:new Set(path).size}
      rank(global, course)
      if (matched > prefix) {
        prefix = matched
        local.fast = local.scenic = null
      }
      if (matched === prefix) rank(local, course)
      return
    }
    if (moves === rules.limit) return
    for (const next of edges.get(here)) {
      const follows = matched === path.length && walk[matched] === next
      visit([...path, next], matched + Number(follows))
    }
  }
  visit([start], 1)
  if (!prefix) return {title:'No winning course', text:'Try a different tide. No win is possible here.'}

  const undo = walk.length - prefix
  const won = !undo && local.fast.path.length === walk.length
  const lines = []
  let title
  if (won) {
    title = 'Twin Light lit'
    if (local.fast.moves === global.fast.moves && local.fast.islands === global.scenic.islands)
      return {title, text:'Both tide records earned in one trip!'}
    lines.push('Replay from ' + labels.get(start) + ' for the remaining award' +
      (local.fast.moves !== global.fast.moves && local.fast.islands !== global.scenic.islands ? 's.' : '.'))
  } else if (undo) {
    title = 'No win from here'
    lines.push('Rewind ' + undo + ' to ' + labels.get(walk[prefix-1]) + ', then follow either goal.')
  } else {
    title = (rules.limit + 1 - walk.length) + ' moves left · ' + lenses.filter(id => walk.includes(id)).length + '/2 lenses'
  }

  const {fast, scenic} = won ? global : local
  const route = course => course.path.slice(won ? 1 : prefix).map(id => labels.get(id)).join(' → ')
  const speed = (!won || local.fast.moves !== global.fast.moves)
  const reach = (!won || local.scenic.islands !== global.scenic.islands)
  const a = 'Fast' + (fast.moves === global.fast.moves ? '*' : '') + ' (' + fast.moves + ' total moves)'
  const b = 'Scenic' + (scenic.islands === global.scenic.islands ? '*' : '') + ' (' + scenic.islands + ' islands)'
  if (speed && reach && fast === scenic) lines.push(a + ' + ' + b + ' — ' + route(fast))
  else {
    if (speed) lines.push(a + ' — ' + route(fast))
    if (reach) lines.push(b + ' — ' + route(scenic))
  }
  lines.push('* Tide record')
  return {title, text:lines.join('\n')}
}
