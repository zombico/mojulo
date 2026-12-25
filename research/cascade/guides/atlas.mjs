export const game = 'violet-channel/1'
export const help = `node pcb.mjs run atlas REV < request.json
Input JSON {"edition":"short","tide":3,"walk":["slip"]}. Use tide 0 (Low), 2 (High) or 3 (Storm) and your full legal history of island IDs, starting at Shard Slip. Output {title:string,text:string}.
Each line shows a complete award route using island IDs. Undo the specified number of crossings first if needed. The first island shown is where to begin after any undo. Follow the arrows from there. Both awards use the tide's overall records. Atlas keeps as much of your walk as possible, then breaks ties in favor of the other award. For all winning next moves without spoilers, see Beacon.`

export function run({rules,site, input, observe}) {
  const {tide, walk} = input
  const {open} = observe(tide)
  const exits = new Map(site.points.map(p => [p.id, []]))
  site.paths.forEach(([a,b], i) => {
    if (open[i]) {
      exits.get(a).push(b)
      exits.get(b).push(a)
    }
  })
  const {start} = rules
  const lenses = rules.lenses
  const limit = rules.limit
  const won = path => rules.won(path)
  let fast, wide
  function explore(path) {
    if (won(path)) {
      let keep = 1
      while (keep < walk.length && walk[keep] === path[keep]) keep++
      const moves = path.length - 1
      const islands = new Set(path).size
      const route = {path, keep, moves, islands}
      // Preserve the longest matching prefix among all record holders.
      if (!fast || moves < fast.moves || (moves === fast.moves &&
          (keep > fast.keep || (keep === fast.keep && islands > fast.islands)))) fast = route
      if (!wide || islands > wide.islands || (islands === wide.islands &&
          (keep > wide.keep || (keep === wide.keep && moves < wide.moves)))) wide = route
      return
    }
    if (path.length > limit) return
    for (const next of exits.get(path.at(-1))) explore(path.concat(next))
  }
  explore([start])
  if (!fast) return {title:'No crossing plan', text:'Neither award is reachable at this tide.'}

  function line(label, {path, keep}) {
    const undo = walk.length - keep
    if (!undo && keep === path.length) return label + ' earned!'
    return label + (undo ? ' · Undo ' + undo + ' first' : '') + '\n' + path.slice(keep - 1).join(' → ')
  }
  const left = limit + 1 - walk.length
  const missing = lenses.filter(id => !walk.includes(id))
  const title = won(walk) ? 'Twin Light lit' : !left ? 'Out of moves' :
    left + (left === 1 ? ' move left' : ' moves left') + ' · ' +
    (missing.length ? 'Need ' + missing.join(' + ') : 'Both lenses collected')
  return {title, text:[
    line('Fastest · ' + fast.moves + ' moves', fast),
    line('Most islands · ' + wide.islands, wide)
  ].join('\n')}
}
