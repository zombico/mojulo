export const game = 'violet-channel/1'
export const help = `node pcb.mjs run navigator REV < request.json
Input {"edition":"short","tide":3,"walk":["slip"]} with Low 0, High 2 or Storm 3 and the full legal walk of island IDs. Output {title:string,text:string}. Follow the listed stops from left to right. Fast minimizes total moves and Tour maximizes distinct islands, breaking ties in favor of the other award. Each line scores the whole trip. If an award is out of reach, see the best remaining finish and how far to rewind for the overall record. When a win is impossible, undo the indicated moves first. At victory, replay directions aim for any missed record.`

export function run({rules,site,input,observe}) {
  const {tide,walk} = input
  const limit = rules.limit
  const {start} = rules
  const lenses = rules.lenses
  const {open} = observe(tide)
  const exits = new Map(site.points.map(p => [p.id,[]]))
  site.paths.forEach(([a,b],i) => {
    if (open[i]) {
      exits.get(a).push(b)
      exits.get(b).push(a)
    }
  })

  // Keep the best completion of each kind for each prefix of this walk.
  const fast = [], tour = []
  function visit(path, shared) {
    if (rules.won(path)) {
      const win = {path, moves:path.length-1, islands:new Set(path).size}
      for (let i=1; i<=shared; i++) {
        const f=fast[i], t=tour[i]
        if (!f || win.moves<f.moves || (win.moves===f.moves && win.islands>f.islands)) fast[i]=win
        if (!t || win.islands>t.islands || (win.islands===t.islands && win.moves<t.moves)) tour[i]=win
      }
    } else if (path.length<=limit) {
      for (const id of exits.get(path.at(-1))) {
        const matches = shared===path.length && walk[shared]===id
        visit(path.concat(id), shared + Number(matches))
      }
    }
  }
  visit([start],1)
  if (!fast[1]) return {title:'No winning route',text:'Try a different tide.'}
  const n=walk.length, k=fast.length-1
  const won = k===n && fast[k].moves===n-1
  const missing = lenses.filter(id=>!walk.includes(id))
  const title = won ? 'Twin Light lit' : k<n ? 'Rewind to rescue the trip' : 'Routes to Twin Light'
  const lines = [limit+1-n+' moves left. '+(missing.length?'Need '+missing.join(' + ')+'.':'Both lenses collected.')]
  if(k<n) lines.push('Undo '+(n-k)+' to '+walk[k-1]+' first.')
  function route(record,i) {
    return record.moves+' moves, '+record.islands+' islands: '+record.path.slice(i).join(' > ')
  }
  for (const [name,choices,key] of [['Fast',fast,'moves'],['Tour',tour,'islands']]) {
    let i=k
    while(choices[i][key]!==choices[1][key]) i--
    if(won) {
      lines.push(i===n ? name+' earned: '+choices[n][key]+' '+key+'.'
        : name+' retry: undo '+(n-i)+', then '+route(choices[i],i))
    } else {
      lines.push(name+' · '+route(choices[k],k))
      if(i<k) lines.push('For '+choices[1][key]+' '+key+', undo '+(k-i)+' more.')
    }
  }
  return {title,text:lines.join('\n')}
}
