function demo(s,course){
  const row=course.find(r=>s.y>=r[1]&&s.y<r[2])
  const next=course[course.indexOf(row)+1]
  const flow=row[4]
  const clamp=(x,n)=>Math.min(n,Math.max(-n,x))
  if(!next){
    const dx=-s.x,dy=25-s.y
    const k=Math.min(1/Math.max(.001,Math.hypot(dx,dy)),1.65)
    return [dx*k,dy*k,true]
  }
  if(flow){
    const steer=clamp((row[0]-s.x)*1.1-flow*.055,.58)
    return [steer,Math.sqrt(1-steer*steer),true]
  }
  // Traverse the dry landing diagonally and sink before the lip.
  const gap=next[1]-s.y
  const heading=Math.atan2(next[0]-s.x-s.vx*.085,Math.max(.35,gap-.35))
  const tilt=clamp(heading,1.23)
  return [Math.sin(tilt),Math.cos(tilt),gap<.85]
}
