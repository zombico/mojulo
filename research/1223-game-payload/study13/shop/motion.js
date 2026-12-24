// The punt keeper. A soft knee and a short, hard push off each boot.
function move(s,x,y,b,currentX){
  const dt=1/60, norm=Math.hypot, stick=norm(x,y)
  if(currentX) s.vx+=(currentX-s.vx)*2.8/60

  // Squeeze to fold down over the boots. Unfold a little more slowly.
  const brace=s.brace=(s.brace||0)+(Number(!!b)-(s.brace||0))*(b ? .28 : .14)
  const beat=s.phase*2%1
  const press=.5+.5*Math.cos(2*Math.PI*(beat-.18))
  const pace=3.55-1.32*brace
  // Each outside edge drives the hips across to the other leg.
  // The push follows intent so a released stick never generates a kick.
  const rock=(s.support ? -1 : 1)*(.23+.24*brace)*press
  const dx=x*pace+y*rock-s.vx, dy=y*pace-x*rock-s.vy
  const error=norm(dx,dy)
  // A quick correction when planted, a softer one as weight transfers.
  // Both axes draw from the same traction budget.
  const gain=(8+17*brace)*( .75+.5*press)
  const traction=(12+5*brace)*( .77+.46*press)
  const response=dt*Math.min(gain,traction/Math.max(.001,error))
  s.vx+=dx*response
  s.vy+=dy*response

  // Turn shoulders into travel. Deep in the stance, keep looking over
  // the leading knee even as the water carries the boots off line.
  const speed=norm(s.vx,s.vy)
  if(stick>.06||speed>.32){
    const aim=Math.atan2(s.vx+x*(.6+brace),s.vy+y*(.6+brace))
    const d=aim-s.a, turn=Math.atan2(Math.sin(d),Math.cos(d))
    s.a+=Math.max(-.14,Math.min(.14,.24*turn))
  }
  // Short shuffle under load, longer steps when standing tall.
  const span=.42+.116*Math.min(speed,3.6)-.13*brace
  const march=Math.min(1,Math.max(speed,stick*2)*3)
  const rate=Math.max(speed/span,1.95*march)
  let next=s.phase+.5*rate*dt
  if(speed<.08 && stick<.025 && !currentX){
    // Complete the last swing without a toe hanging in the air.
    const end=(Math.floor(s.phase*2)+1)*.5
    next=beat===0 ? s.phase : Math.min(end,s.phase+.022)
  }
  s.phase=next%1
  s.support=Math.floor(2*s.phase)
  const sink=.1+.44*brace+.15*press*march+.18*Math.min(1,error/2)
  s.load+=(sink-s.load)*.24
}
