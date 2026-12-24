function demo(s,course){
  let span=course.find(r=>r[4]&&r[2]>s.y)
  function stick(x,y,mag=1){
    let n=Math.hypot(x,y)
    let k=n?(.085+.915*Math.min(1,mag))/n:0
    return [x*k,y*k,false]
  }
  if(!span){
    let x=-s.x,y=25-s.y,d=Math.hypot(x,y)
    if(d<.19)return [0,0,false]
    if(s.vy>3.25)return stick(x,y).slice(0,2).concat(true)
    return stick(x,y,Math.min(.63,.72*d))
  }
  let x=span[0]-s.x, y=span[1]-s.y
  // Brake on stone, then walk across the landing. Face up the next span.
  if(y>.42 && !(s.push>0)){
    if(s.vy>1.6)return [0,1,true]
    if(Math.abs(x)<.24&&Math.abs(s.vx)<1.35){
      if((s.coil||0)<1)return [0,1,true]
    }else{
      let dx=x-.12*s.vx,dy=y-1.68-.13*s.vy
      return stick(dx,dy,Math.min(.62,.9*Math.hypot(dx,dy)))
    }
  }
  return stick(Math.max(-.38,Math.min(.38,.53*x-.086*s.vx)),1)
}
