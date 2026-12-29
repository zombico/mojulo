// Reader for a periodic coordinate. Each sample has a wrapped value and a
// symmetric error in turns. Only the recorded observations enter the solver.
export function observations(run,count){
  const ev=run.result.evidence
  const rows=ev.k_phase_error??ev.phaseAndErrorTurns??ev.relativeTurns
  return run.ticks.slice(0,count).sort((a,b)=>a-b).map(k=>{
    const p=rows.find(row=>row[0]===k)
    return {k,t:k/2,q:p?.[1]??null,e:p?.[2]??null}
  })
}
export function turns(samples,rate=.30,scale=120){
  const p=samples.filter(x=>x.q!==null)
  const missing=reason=>({reason,p,paths:[],answers:[],gaps:[]})
  if(!p.length||p[0].t!==0||p.at(-1).t!==12)return missing('Both endpoint bearings are required. A missing marker leaves the net rotation unknown.')
  const gaps=[]
  const start=p[0]
  let paths=[{n:[0],lo:start.q-start.e,hi:start.q+start.e}]
  for(let i=1;i<p.length;i++){
    const a=p[i-1],b=p[i],limit=rate*(b.t-a.t),d=b.q-a.q
    const next=[]
    for(const path of paths){
      const first=Math.ceil(path.lo-limit-b.q-b.e-1e-12)
      const last=Math.floor(path.hi+limit-b.q+b.e+1e-12)
      for(let n=first;n<=last;n++){
        const lo=Math.max(path.lo-limit,b.q+n-b.e)
        const hi=Math.min(path.hi+limit,b.q+n+b.e)
        if(lo<=hi+1e-12)next.push({n:[...path.n,n],lo,hi})
      }
    }
    if(!next.length)return missing('No motion satisfies all recorded error intervals and the speed limit.')
    paths=next
    gaps.push({a,b,limit,d,err:a.e+b.e})
  }
  // Pick a point on each feasible history by working backwards through its
  // intervals. A straight segment is a witness, not the recovered trajectory.
  for(const path of paths){
    const lo=[],hi=[],z=[]
    for(let j=0;j<p.length;j++){
      const q=p[j].q+path.n[j]
      lo[j]=Math.max(q-p[j].e,j?lo[j-1]-gaps[j-1].limit:-Infinity)
      hi[j]=Math.min(q+p[j].e,j?hi[j-1]+gaps[j-1].limit:Infinity)
    }
    for(let j=p.length-1;j>=0;j--){
      const l=j===p.length-1?lo[j]:Math.max(lo[j],z[j+1]-gaps[j].limit)
      const h=j===p.length-1?hi[j]:Math.min(hi[j],z[j+1]+gaps[j].limit)
      z[j]=Math.max(l,Math.min(h,p[j].q+path.n[j]))
    }
    path.xy=p.map(({t},j)=>[t,(z[j]-z[0])*scale])
  }
  const distinct=ns=>[...new Set(ns)].sort((a,b)=>a-b)
  gaps.forEach((g,j)=>g.offsets=distinct(paths.map(path=>path.n[j+1]-path.n[j])))
  const end=p.at(-1),delta=end.q-start.q,error=scale*(end.e+start.e)
  const answers=distinct(paths.map(path=>path.n.at(-1))).map(n=>({n,value:scale*(delta+n)}))
  return {p,gaps,paths,answers,delta,error}
}
