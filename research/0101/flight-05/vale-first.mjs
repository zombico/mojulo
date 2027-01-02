export default function vale(o){
  const {t,me:m,allies,enemies,memo,sub,add,dot,norm,unit,dist,intercept}=o
  const squad=[m,...allies].sort((a,b)=>a.id-b.id)
  // Rank opponents by how soon two of our ships can fire together.
  function window(a,e){
    const r=sub(e.p,a.p), d=norm(r), lead=unit(add(r,e.v,d/900))
    const turn=Math.acos(Math.min(1,Math.max(-1,dot(a.f,lead))))
    return turn/1.45+d/930+Math.max(0,d-1000)/420
  }
  function cost(e){
    const delays=squad.map(a=>window(a,e)).sort((a,b)=>a-b)
    const votes=squad.filter(a=>a.target===e.id).length
    const depleted=1-Math.min(...e.shield)/e.cap
    return .48*delays[0]+.52*(delays[1]??delays[0])+.002*e.max
      -1.5*(1-e.hp/e.max)-.35*depleted-.12*votes
  }
  let main=enemies.reduce((a,b)=>cost(a)<=cost(b)?a:b)
  const personal=e=>window(m,e)-(e===main?1.08:0)-.19*(m.target===e.id)-.7*(1-e.hp/e.max)
  const mark=enemies.reduce((a,b)=>personal(a)<=personal(b)?a:b)
  const d=dist(m.p,mark.p), facing=dot(m.f,unit(sub(intercept(mark),m.p)))
  const fore=dot(m.f,sub(mark.p,m.p))>0
  const weak=m.shield[fore?0:1]<.42*m.cap
  const threats=enemies.filter(e=>e.target===m.id&&dist(e.p,m.p)<1250&&dot(e.f,unit(sub(m.p,e.p)))>.93)
  // Draw a crowded firing lane sideways while the rest keep shooting.
  if(t>0.35&&t>(memo.until??-5)+1.05&&d>340&&threats.length>=2&&allies.length){
    memo.until=t+.61
    memo.break=unit(add(m.f,m.u,(m.id===2?-1:1)*1.65))
  }
  if(t<memo.until){
    return {target:mark.id,aim:add(m.p,memo.break,800),throttle:1,
      power:weak?'shields':'engines',intent:'Draw their fire'}
  }
  const close=d<350, running=dot(mark.f,unit(sub(mark.p,m.p)))>.45
  const chase=facing>.75&&(d>970||running&&d>320)
  let throttle=chase?1:(close||facing<.65?.04:.23)
  if(t<3.6&&!running) throttle=m.id===0?.25:.02
  const power=weak&&m.hit<1?'shields':facing>.88&&d<1450?'lasers':
    m.hit<2?'shields':chase?'engines':'even'
  return {target:mark.id,throttle,power,
    intent:mark!==main?'Take a quick shot':facing<.65?'Turn to rejoin':chase?'Close the gap':'Converge fire'}
}
