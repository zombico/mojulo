export function audit(probe) {
  const walk = probe(1,0,null)
  if (walk.end !== 'Ferry') return {decision:'reject', reason:'Immediate Walk ended at '+walk.end+' frame '+walk.f}
  const hits=[], free=[]
  let calls=1
  for(let d=0;d<80;d++){
    const a=probe(0,d,null)
    calls++
    if(a.end==='Ferry') free.push(d)
    if(a.end==='Beam') hits.push({d,f:a.f,obs:new Map()})
  }
  const base='Walk clear. Slip unrolled '+free.length+'/80'+(free.length?' starting at '+free[0]:'')+'. '
  function result(decision,why){return {decision,reason:base+why,calls}}
  if(!free.length || free.length>12 || free[0]<60) return result('reject','Missing, broad or early opening.')
  // Classify each success by actual overlap with an unsheltered beam.
  function test(h,r){
    if(r<h.d || r>h.f)return ''
    if(h.obs.has(r)) return h.obs.get(r)
    if(calls>=480)return ''
    calls++
    const a=probe(0,h.d,r)
    const v=a.end==='Ferry'?(a.frames.some(x=>x.inv&&x.beam&&!x.cover)?'P':'U'):a.end==='Beam'?'B':'T'
    h.obs.set(r,v)
    return v
  }
  for(const h of hits){
    test(h,h.f-1)
    test(h,h.f-10)
    test(h,h.f-19)
    test(h,h.d+Math.floor((h.f-h.d)*(.15+.67*((h.d*17)%37)/36)))
  }
  const bypass=()=>hits.filter(h=>Array.from(h.obs.values()).includes('U'))
  const protectedHits=()=>hits.filter(h=>Array.from(h.obs.values()).includes('P'))
  // Seek adjacent starts with a beam loss on either side at fixed departure.
  let witness, streak=0, prev=-2
  for(const h of protectedHits().reverse()){
    const r=Array.from(h.obs.keys()).find(t=>h.obs.get(t)==='P')
    if(test(h,r-1)!=='P'||test(h,r-2)!=='P')continue
    const left=[r-26,r-17,r-9,r-4].find(t=>test(h,t)==='B')
    const right=[h.f,r+9,r+3,r+1].find(t=>test(h,t)==='B')
    if(left===undefined||right===undefined)continue
    streak=prev===h.d+1?streak+1:1
    prev=h.d
    if(streak>=3){witness='d='+h.d+' rolls '+(r-2)+'..'+r+' protected, Beam at '+left+' and '+right+'.';break}
  }
  if(!witness){
    for(const offset of [5,14,23,2,7]){
      for(const h of hits) test(h,h.f-offset)
      if(calls>=480)break
    }
  }else{
    for(const frac of [.46]){
      for(const h of hits)test(h,h.d+Math.floor((h.f-h.d)*frac))
    }
  }
  const p=protectedHits().length, u=bypass()
  const stats=p+' protected departures, '+u.length+' bypasses sampled. '
  if(!p || u.length>13 || u.filter(h=>h.d<55).length>=6)
    return result('reject',stats+(p?'Frequent unprotected crossings.':'No protective crossing found near impacts.'))
  if(!witness || free.length>9 || free[0]<67 || free.length<2 || u.length>9 || u.some(h=>h.d<50))
    return result('uncertain',stats+(witness||'No repeatable bracketed window confirmed.'))
  return result('accept',stats+witness)
}
