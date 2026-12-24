function observe(o,m,k=0){
 let q=o.hero,peers=q.hands.map(h=>h.peer).filter(i=>i!=null),style=m.style||0
 if(o.time<24&&o.time%4>3.23||o.time<24&&o.time%4===0){
  let a=q.id*chordPi/2+o.time*.41
  m.focus=null;m.reason='reset';m.seen={}
  return {lx:Math.cos(a),ly:Math.sin(a),rx:-Math.cos(a),ry:-Math.sin(a)}
 }
 m.seen=m.seen||{}
 for(let u of o.others)m.seen[u.id]={...u,time:o.time}
 let targets=Object.values(m.seen).filter(u=>u.time-o.time<1.5&&!peers.includes(u.id))
 let cost=u=>cDist(q,u)+(u.time-o.time)*3+(style===2&&u.id!==0?1.4:0)
 targets.sort((a,b)=>cost(a)-cost(b))
 if(k===1)targets.sort((a,b)=>cDist(q,a)-cDist(q,b))
 if(k===2)targets.sort((a,b)=>(b.id===m.focus)-(a.id===m.focus))
 if(k===3)targets=targets.filter(u=>u.time===o.time)
 const prior=m.focus,chosen=targets[0]
 m.focus=chosen?.id??null
 m.reason=prior===m.focus?'keep':prior==null?'acquire':peers.includes(prior)?'linked':m.seen[prior].time-o.time>=1.5?'expired':!targets.some(t=>t.id===prior)?'unavailable':m.seen[prior].time===o.time?'distance':'stale'
 m.count=targets.length
 let u=targets[0],d=u?cDist(q,u):Math.hypot(q.x,q.y),a=u?cDir(q,u):Math.atan2(-q.y,-q.x)
 let speed=u?Math.min(1,Math.max(0,(d-.78)*2)):d>1?1:.18
 let face=u?a:d>3?a:q.angle+(style===3?-.12:.12)
 if(peers.length===1&&u&&d<2)face+=q.hands[0].peer==null?-.55:.55
 if(peers.length===2)speed=0
 for(let p of o.pillars){
  let r=cDist(q,p),da=cDiff(cDir(q,p),a),limit=Math.asin(Math.min(1,(p.r+.44)/r))
  if(r<d+.2&&Math.abs(da)<limit)a=cDir(q,p)+(da>0?-limit:limit)
 }
 m.stuck=peers.length===1?(m.stuck||0)+1:0
 if(k===4)m.stuck=0
 return {lx:speed*Math.cos(a),ly:speed*Math.sin(a),rx:Math.cos(face),ry:Math.sin(face),a:true,b:true,x:m.stuck>[150,210,95,125][style],y:false}
}
