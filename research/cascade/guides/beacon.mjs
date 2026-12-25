export const game = 'violet-channel/1'
export const help = `node pcb.mjs run beacon REV < request.json
Input JSON {"edition":"short","tide":2,"walk":["slip"]}. Use edition short or long, tide 0, 2 or 3 and the full list of island IDs from the start, including repeats.
Returns {title:string,text:string}. Compare every next crossing that can still win. Each line gives the earliest possible finish and the largest possible island count (distinct sites including start and finish). These records may take different routes. If stranded, undo the indicated moves before choosing a crossing. At victory compare both awards and see how far to rewind for another try.`

export function run({rules,site, input, observe}) {
  const {tide, walk} = input
  const {open} = observe(tide)
  const labels = new Map(site.points.map(p => [p.id, p.label]))
  const exits = new Map(site.points.map(p => [p.id, []]))
  site.paths.forEach(([a,b], i) => {
    if (open[i]) {
      exits.get(a).push(b)
      exits.get(b).push(a)
    }
  })
  const lenses = rules.lenses
  const limit = rules.limit
  const won = path => rules.won(path)

  // Index first victories by prefix. A repeated island is a legal move.
  const records = new Map()
  function score(path) {
    const stats = {count:0, time:Infinity, islands:0}
    if (won(path)) {
      stats.count = 1
      stats.time = path.length - 1
      stats.islands = new Set(path).size
    } else if (path.length <= limit) {
      for (const next of exits.get(path[path.length-1])) {
        const child = score(path.concat(next))
        stats.count += child.count
        stats.time = Math.min(stats.time, child.time)
        stats.islands = Math.max(stats.islands, child.islands)
      }
    }
    if (stats.count) records.set(path.join('/'), stats)
    return stats
  }
  const best = score([rules.start])
  if (!best.count) return {title:'Beacon out', text:'No route can light the beacon in ' + limit + ' moves at this tide.'}
  const lookup = path => records.get(path.join('/'))
  const steps = n => n + (n === 1 ? ' move' : ' moves')
  if (won(walk)) {
    const report = (metric, name, unit) => {
      const actual = lookup(walk)[metric]
      if (actual === best[metric]) return name + ' earned at ' + actual + unit + '.'
      let n = 1
      while (lookup(walk.slice(0,-n))[metric] !== best[metric]) n++
      return name + ': ' + actual + unit + ', target ' + best[metric] + '. Undo ' + steps(n) + ' for another shot.'
    }
    return {title:'The violet beam is lit', text:[
      report('time','Fastest time',' moves'),
      report('islands','Most islands',' islands')
    ].join('\n')}
  }

  const prefix = walk.slice()
  while (prefix.length && !lookup(prefix)) prefix.pop()
  if (!prefix.length) return {title:'Check your walk', text:'Include the start and each crossing in order.'}
  const undo = walk.length - prefix.length
  const here = prefix[prefix.length-1]
  const {count} = lookup(prefix)
  const lines = []
  if (undo) lines.push('Undo ' + steps(undo) + ' to ' + labels.get(here) + '.')
  lines.push(count + (count === 1 ? ' winning route.' : ' winning routes.'))
  lines.push('Next stop / earliest finish / most islands (may differ by route)')
  for (const id of exits.get(here)) {
    const stats = lookup(prefix.concat(id))
    if (stats) lines.push(labels.get(id) + ' / move ' + stats.time + ' / ' + stats.islands)
  }
  return {title:undo ? 'No win from here' : 'Winning crossings', text:lines.join('\n')}
}
