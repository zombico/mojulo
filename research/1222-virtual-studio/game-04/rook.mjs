export function audit(probe) {
  const walk = probe(1,0,null)
  if (walk.end !== "Ferry") return {decision:"reject",reason:`Immediate unrolled Walk ends at ${walk.end} f${walk.f}`}
  const free=[], hits=[]
  for(let d=0; d<80; d++){
    const r=probe(0,d,null)
    if(r.end==="Ferry") free.push(d)
    if(r.end==="Beam") hits.push({d,f:r.f,tries:new Map(),wins:0})
  }
  const base=`Walk reaches f${walk.f}. Slip unrolled ${free.length}/80`+
    (free.length?` (first ${free[0]}, last ${free.at(-1)})`:"")
  if(!free.length || free.length>12 || free[0]<55)
    return {decision:"reject",reason:base+(free.length?"; too early or frequent":"; no patient crossing")}
  let calls=81
  // Lead is measured from the observed first lethal frame, separately per start.
  function sample(h,lead){
    const t=h.f-lead
    if(t<h.d || h.tries.has(lead) || calls>=480) return
    const r=probe(0,h.d,t)
    calls++
    const shield=r.frames.some(x=>x.inv && x.beam && !x.cover)
    const kind=r.end==="Ferry"?(shield?"protected":"bypass"):r.end
    h.tries.set(lead,{kind})
    if(kind==="protected") h.wins++
  }
  for(const lead of [1,8,17]) for(const h of hits) sample(h,lead)
  const successes=()=>hits.filter(h=>h.wins)
  // A movement-only roll can shift the runner into a later safe interval.
  for(const h of hits) if(h.d<free[0]) sample(h,Math.max(0,h.f-h.d-32))
  if(successes().length<3){
    for(const lead of [4,12,21,2,6,15]){
      for(const h of hits) sample(h,lead)
      if(successes().length>=3 || calls>=456) break
    }
  }
  for(const h of hits) if(h.d%2===0 && calls<441) sample(h,25)
  const ranked=successes().sort((a,b)=>b.wins-a.wins || b.d-a.d)
  let best
  for(const h of ranked){
    for(let i=0;i<=32;i++) sample(h,i)
    const at=i=>h.tries.get(i)?.kind
    for(let i=1;i<=32;i++){
      if(at(i)!=="protected" || at(i-1)!=="Beam") continue
      let j=i
      while(at(j+1)==="protected") j++
      if(at(j+1)!=="Beam") continue
      if(!best || j-i+1>best.width) best={d:h.d,from:h.f-j,to:h.f-i,width:j-i+1}
    }
    if(best?.width>=3 || calls>=480) break
  }
  const bypass=hits.filter(h=>h.d<free[0] && [...h.tries.values()].some(x=>x.kind==="bypass"))
  const summary=`${base}. Protected crossings on ${ranked.length} starts, unshielded roll wins on ${bypass.length} before first opening`
  if(bypass.length>16) return {decision:"reject",reason:summary+"; common bypass",calls}
  if(!ranked.length) return {decision:"reject",reason:summary+"; no evidence of a usable protective roll in sampled timings",calls}
  const clear=free[0]>=64 && free.length<=9 && bypass.length<=10 && ranked.length>=4 && best?.width>=3
  return {decision:clear?"accept":"uncertain",calls,reason:summary+
    (best?`. Start ${best.d}, rolls ${best.from}–${best.to} shield exposed beam and finish, both adjacent rolls hit Beam`:"; no protected window bounded by Beam losses confirmed")}
}
