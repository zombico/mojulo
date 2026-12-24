function demo(s,course){
  const next=course.find(row=>row[4]&&row[2]>s.y)
  if(!next){
    if(s.y<24.04)return [0,1,false]
    if(s.vy>.08||Math.abs(s.x)<.11)return [0,0,true]
    return [-Math.sign(s.x)*Math.min(.57,.22+.57*Math.abs(s.x)),0,false]
  }
  const dx=next[0]-s.x
  if(s.y>=next[1])return [Math.max(-.24,Math.min(.24,.47*dx-.08*s.vx)),.96,false]
  const runup=next[1]-s.y
  if(runup>2.8||runup<1.25)return [0,1,false]
  if(Math.abs(dx)>.09){
    if(s.vy>.08)return [Math.sign(dx),0,true]
    return [Math.sign(dx)*Math.min(.64,.21+Math.abs(dx)*.58),0,false]
  }
  if(s.spring>=1||s.vy>.18)return [0,1,false]
  return [0,1,true]
}
