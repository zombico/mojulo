function demo(s,course){
 const next=course.find(row=>row[4]&&row[2]>s.y)
 if(!next){
   const dx=-s.x,dy=25-s.y,d=Math.hypot(dx,dy)
   return d<.17?[0,0,true]:[dx/d,dy/d,true]
 }
 const [cx,entry,exit]=next
 // Gather on stone. Walk diagonally across to the takeoff line.
 if(s.y<entry-1.08&&entry>course.find(row=>row[4])[1]){
    const dx=cx-s.x,dy=Math.max(.24,entry-1.42-s.y)
    if(Math.abs(dx)>.18){
      const d=Math.hypot(dx,dy)
      return [dx/d,dy/d,true]
    }
 }
 const aim=Math.max(1.48,entry-s.y)
 const dx=cx-s.x, d=Math.hypot(dx,aim)
 return [dx/d,aim/d,false]
}
