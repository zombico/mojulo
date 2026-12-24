// The lockshoe. Squeeze to stop, fold and wind the leaf springs.
// A release spends compression on traction, never on an unsteered shove.
function move(s,x,y,b,limit){
  const speed=Math.hypot(s.vx,s.vy), r=Math.hypot(x,y)
  const demand=b?0:Math.min(1,Math.max(0,(r-.075)/.86))
  const goal=6.78*demand**1.35
  const dx=goal*x/(r||1)-s.vx, dy=goal*y/(r||1)-s.vy
  const error=Math.hypot(dx,dy)
  let spring=s.spring??0
  const beat=(s.phase*2)%1
  // Catch at the heel, push hardest in the second half of stance.
  const push=Math.sin(2*Math.PI*(beat-.43))
  const grip=b?21.8-2*push:(!goal?13:12.8+3.4*push+18*spring)
  const gain=Math.min(b?.39:.29,grip/(60*(error||1)))
  s.vx+=dx*gain
  s.vy+=dy*gain
  const v=Math.hypot(s.vx,s.vy)
  if(b) spring=Math.min(1,spring+(1+speed*.2)/25)
  else spring=Math.max(0,spring-(goal?1/16:1/32))
  s.spring=spring

  const steering=r>.075&&(b||v<.45)
  if(steering||v>.04){
    let turn=Math.atan2(steering?x:s.vx,steering?y:s.vy)-s.a
    turn=Math.atan2(Math.sin(turn),Math.cos(turn))
    s.a+=Math.max(-.16,Math.min(.16,turn))
  }
  // Short gathering steps under braking, longer rolling steps at speed.
  const length=.24+.80*Math.min(1,v/5)
  const hz=v/length+(b?1.5:0)*Math.min(1,v)
  s.phase=(s.phase+hz/120)%1
  s.support=Math.floor(s.phase*2)
  const sink=Math.sin(2*Math.PI*s.phase)**2*Math.min(1,v)
  const compression=.04+spring*.66+.16*sink+.14*Math.min(1,error/4)
  s.load+=.31*(compression-s.load)
}
