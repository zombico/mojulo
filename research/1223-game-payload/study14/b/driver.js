function demo(s,course){
  const here=course.findIndex(r=>s.y>=r[1]&&s.y<r[2])
  const row=course[here], next=course[here+1]
  const clip=(v,a)=>Math.max(-a,Math.min(a,v))
  if(row[4]){
    const bias=-.17*row[4]/3
    const x=clip((row[0]+bias-s.x)*.92-.079*row[4]-.12*s.vx,.64)
    return [x,Math.sqrt(1-x*x),true]
  }
  const dx=(next?next[0]:0)-s.x
  const dy=(next?next[1]:25)-s.y
  const low=next?dy<.48:Math.hypot(dx,dy)<1.35
  const x=dx-.13*s.vx
  const y=next?Math.max(.45,dy-.17*s.vy):dy-.09*s.vy
  const n=Math.max(next ? .01 : .96,Math.hypot(x,y))
  return [x/n,y/n,low]
}
