// Lock tender. Press down into a short cleated step, release to bound.
function move(s,x,y,b,currentX){
  if(currentX) s.vx+=(currentX-s.vx)*2.8/60
  const clip=(a,m)=>Math.max(-m,Math.min(m,a))
  const p=s.press=(s.press||0)+clip(+!!b-(s.press||0),b?.11:.075)
  const r=Math.hypot(x,y), speed=Math.hypot(s.vx,s.vy)
  // The ribs on the sole bite best when flat, midway through stance.
  const flat=Math.sin(s.phase*2*Math.PI)**2
  const grip=5.2+1.6*flat+p*(10+10*flat)
  const stride=3.85-1.58*p-(.51-.22*p)*Math.sin(4*Math.PI*s.phase)
  const dx=x*stride-s.vx,dy=y*stride-s.vy
  const brake=Math.max(0,-(dx*s.vx+dy*s.vy)/((speed||1)*(Math.hypot(dx,dy)||1)))
  const budget=8.2+flat*2.4+p*3+brake*2
  const k=Math.min(grip+brake*3,budget/(Math.hypot(dx,dy)||1))/60
  s.vx+=dx*k
  s.vy+=dy*k
  // Both components approach the requested velocity by the same fraction.
  const v=Math.hypot(s.vx,s.vy)
  if(v>7){s.vx*=7/v;s.vy*=7/v}
  if(r>.08||v>.16){
    const target=Math.atan2(s.vx+1.4*x,s.vy+1.4*y)
    s.a+=clip(Math.atan2(Math.sin(target-s.a),Math.cos(target-s.a)),.139)
  }
  // Shorten steps under load. Coast into double support at rest.
  const walking=Math.min(1,v*2.4)
  const rate=walking*(1.38+.54*p)+v*(.78+.18*p)
  const half=s.phase*2
  const step=v<.14&&!r ? Math.min((1-half%1)%1,.05) : rate/60
  s.phase=((half+step)%2)*.5
  s.support=Math.floor(s.phase*2)
  const squat=.39*p+walking*(.07+.22*flat)+.18*brake*Math.min(1,speed)
  s.load+=(squat-s.load)*.31
}
