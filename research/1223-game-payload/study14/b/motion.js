// Mudlark. Stick travels in world space even when the shoulders are set.
function move(s,x,y,b,currentX){
  if(currentX) s.vx+=(currentX-s.vx)*2.8/60
  const u=Math.hypot(x,y), angle=Math.atan2(x,y)
  const crouch=s.crouch=Math.max(0,Math.min(1,(s.crouch||0)+(b ? .14 : -.09)))
  // Press into the sole over a full short step. The first free
  // stride spends that compression, even if the stick is released.
  const spring=s.spring=Math.max(0,Math.min(1,(s.spring||0)+(b ? crouch/17 : -1/27)))
  const drive=b ? 0 : spring*u
  const beat=2*s.phase-s.support
  const heel=Math.sin(Math.PI*beat)**2
  // In the low stance, reach across on one boot and gather on the other.
  // Push best with the boot behind the intended sideways motion.
  const lateral=x*Math.cos(s.a)-y*Math.sin(s.a)
  const push=(s.support? -1:1)*lateral*crouch
  const speed=4.4-1.78*crouch+1.65*drive
  const gain=(5+8*crouch)*(.89+.22*heel+.19*push)
  const ax=(x*speed-s.vx)*gain, ay=(y*speed-s.vy)*gain
  const effort=Math.hypot(ax,ay)
  const grip=(10.8+4.7*crouch+6*drive)*(.8+.4*heel+.16*push)
  const dt=Math.min(1,grip/(effort||1))/60
  s.vx+=ax*dt
  s.vy+=ay*dt
  let v=Math.hypot(s.vx,s.vy)
  if(v>7){
    s.vx*=7/v
    s.vy*=7/v
    v=7
  }
  if(!b && u>.1){
    const turn=Math.atan2(Math.sin(angle-s.a),Math.cos(angle-s.a))
    s.a+=Math.max(-.142,Math.min(.142,.23*turn))
  }
  // Finish a step on release. At rest both soles settle.
  if(v>.09 || beat>0){
    const cadence=1.72+.71*v+.54*crouch
    s.phase+=cadence/120
    if(v<=.09 && 2*s.phase>=s.support+1) s.phase=(s.support+1)*.5
    s.phase%=1
    s.support=Math.floor(2*s.phase)
  }
  const weight=.06+.46*crouch+.18*Math.min(1,effort/15)
    +.25*Math.min(1,v)*(.5+.5*Math.cos(4*Math.PI*(s.phase-.07)))
  s.load+=.31*(weight-s.load)
}
