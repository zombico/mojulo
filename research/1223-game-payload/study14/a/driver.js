function demo(s,course){
  const row=course.findIndex(r=>s.y>=r[1]&&s.y<r[2])
  const [cx,,end,,flow]=course[row],next=course[row+1]
  let x,y,b=false
  if(flow){
    b=true
    x=(cx-s.x)*.8-flow*.065
    y=1
  }else if(next){
    const d=end-s.y
    x=next[0]-s.x-s.vx*.13
    y=Math.max(1,d-s.vy*.15)
    b=d<.66&&Math.abs(x)<.63
  }else{
    x=-s.x-.17*s.vx
    y=end-2-s.y-.17*s.vy
    b=Math.hypot(x,y)<.95
    if(Math.hypot(x,y)<.22)return [0,0,true]
  }
  const m=Math.max(1,Math.hypot(x,y))
  return [x/m,y/m,b]
}
