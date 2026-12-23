export function audit(probe) {
  const walk = probe(1, 0, null)
  if (walk.end !== "Ferry")
    return {decision:"reject", reason:`Walk 0 unrolled ends ${walk.end} at ${walk.f}`}

  const runs = Array.from({length:80}, (_,d) => probe(0,d,null))
  const free = runs.flatMap((a,d) => a.end === "Ferry" ? [d] : [])
  const summary = `Walk 0 clears. Slip unrolled ${free.length}/80` +
    (free.length ? `, first ${free[0]}, last ${free.at(-1)}` : "")
  const verdict = (decision, note) => ({decision, reason:summary + ". " + note})
  if (!free.length) return verdict("reject","No patient opening.")
  if (free[0]<60 || free.length>12) return verdict("reject","Opening too early or broad.")
  const deadline = Math.min(...free.map(d=>runs[d].f))
  const rows = runs.slice(0,free[0]).flatMap((a,d) => a.end === "Beam" ?
    [{d,hit:a.f,tests:new Map()}] : [])
  let calls=81
  const bypass = new Map()
  function test(row,k) {
    const {d,hit,tests} = row
    if (k<1 || hit-k<d) return
    if (tests.has(k)) return tests.get(k)
    if (calls>=480) return
    const a = probe(0,d,hit-k)
    calls++
    const protectedFrames = a.frames.filter(t=>t.beam && t.inv && !t.cover).length
    const fast = a.end==="Ferry" && a.f<deadline
    const result = {fast,protectedFrames,end:a.end,f:a.f}
    if (fast && !protectedFrames) bypass.set(d,hit-k)
    tests.set(k,result)
    return result
  }
  // Scan the last pre-impact input, then sample earlier inputs and distant rolls.
  for (const k of [1,9,17,25]) for (const row of rows) test(row,k)
  for (const row of rows) if (calls<450) test(row,Math.max(1,Math.floor((row.hit-row.d)/2)))
  const useful = t => t?.fast && t.protectedFrames>0
  const viable = rows.filter(r=>[...r.tests.values()].some(useful))
  const witnesses=[]
  // Prioritize the fastest observed completions. Seek adjacent successes
  // bracketed by an early beam death and the original unrolled death.
  viable.sort((a,b)=>Math.min(...[...a.tests.values()].filter(useful).map(t=>t.f))-
                       Math.min(...[...b.tests.values()].filter(useful).map(t=>t.f)))
  for (const row of viable) {
    const {hit,d,tests}=row
    for (const [k,t] of [...tests]) {
      if (!useful(t)) continue
      const early=[...tests].find(([j,x])=>j>k+2 && x.end==="Beam")
      if (early && useful(test(row,k+1)) && useful(test(row,k+2))) {
        witnesses.push(`depart ${d}, roll ${hit-k-2}–${hit-k} protects, roll ${hit-early[0]} hits beam, arrival ${t.f} vs unrolled best ${deadline}`)
        break
      }
    }
    if (witnesses.length>=3) break
  }
  if (bypass.size) {
    const [d,r]=bypass.entries().next().value
    return verdict(bypass.size>=3?"reject":"uncertain",`${bypass.size} departures beat waiting without exposed protection, e.g. ${d}/${r}.`)
  }
  if (!viable.length) return verdict("reject",`No faster exposed protection in ${calls-81} targeted rolls across ${rows.length} starts.`)
  if (witnesses.length<3) return verdict("uncertain",`${viable.length} faster protected starts, only ${witnesses.length} confirmed timing windows.`)
  return verdict("accept",`${viable.length} faster protected starts, e.g. ${witnesses[0]}.`)
}
