export const game = 'violet-channel/1'
export const help = 'node pcb.mjs run passages REV < request.json — {"edition":"short","tide":3,"walk":["slip"]}. Use tide 0, 2 or 3 and all island IDs from start through now. See full routes for fastest victory and most islands from your position, with the minimum rewind if needed. Each line gives total moves and distinct islands.'

export function run({rules,site, input, observe}) {
  const {tide, walk} = input
  const budget = rules.limit
  const {start} = rules
  const lenses = rules.lenses
  const names = new Map(site.points.map(p => [p.id,p.label]))
  const links = new Map(site.points.map(p => [p.id,[]]))
  const {open} = observe(tide)
  site.paths.forEach(([a,b],i) => {
    if (open[i]) {
      links.get(a).push(b)
      links.get(b).push(a)
    }
  })

  let fastest, widest
  function visit(path) {
    const last = path.at(-1)
    if (rules.won(path)) {
      const moves = path.length - 1
      const count = new Set(path).size
      const win = {path,moves,count}
      if (!fastest || moves < fastest.moves || (moves === fastest.moves && count > fastest.count)) fastest = win
      if (!widest || count > widest.count || (count === widest.count && moves < widest.moves)) widest = win
      return
    }
    if (path.length <= budget) {
      for (const next of links.get(last)) visit([...path,next])
    }
  }

  let prefix = walk.length
  while (prefix) {
    visit(walk.slice(0,prefix))
    if (fastest) break
    prefix--
  }
  if (!prefix) return {title:'No passage',text:'No winning route at this tide.'}
  if (fastest.moves === walk.length - 1 && prefix === walk.length)
    return {title:'Twin Light shines', text:'Both lenses delivered in ' + fastest.moves + ' moves across ' + fastest.count + ' distinct islands.'}
  const undo = walk.length - prefix
  const remaining = lenses.filter(id => !walk.slice(0,prefix).includes(id))
  const title = undo ? 'Undo ' + undo + ' to ' + names.get(walk[prefix-1]) : 'Next stops to Twin Light'
  const status = remaining.length ? 'Lenses needed at ' + remaining.map(id=>names.get(id)).join(' and ') : 'Both lenses aboard'
  const line = (label,win) => label + ' (' + win.moves + ' moves, ' + win.count + ' islands) — ' + win.path.slice(prefix).map(id=>names.get(id)).join(' → ')
  const routes = fastest === widest ? line('Best for both',fastest) : line('Fastest',fastest) + '. ' + line('Most islands',widest)
  return {title,text:(undo ? 'After undo. ' : '') + status + '. ' + routes + '.'}
}
