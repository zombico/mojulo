// The ferry runner. Press to gather under the hips. Let go into a direction.
function move(s,x,y,b,limit){
  let n=Math.hypot(x,y), speed=Math.hypot(s.vx,s.vy)
  let drive=Math.min(1,Math.max(0,(n-.085)/.915))
  let ux=x/(n||1),uy=y/(n||1)
  s.settled ??= true
  s.coil ??= 0
  s.push ??= 0
  if(b){
    s.push=0
    s.coil=Math.min(1,s.coil+Math.max(0,1-speed/4)/16)
  }else if(s.coil){
    s.push=drive&&s.coil>.30?s.coil:0
    s.coil=0
  }
  // Roll from heel to toe. Deepest load a quarter-step after contact.
  let roll=s.phase*2%1, pressure=.5-.5*Math.cos((roll-.25)*2*Math.PI)
  let pace=b?0:6.48*drive
  let dx=pace*ux-s.vx,dy=pace*uy-s.vy
  let error=Math.hypot(dx,dy)
  let braking=dx*s.vx+dy*s.vy<0
  let grip=(b?18:braking?15:12+13*s.push)*(.84+.32*pressure)
  let gain=Math.min(.52,grip/(60*error||1))
  s.vx+=dx*gain
  s.vy+=dy*gain
  s.push=Math.max(0,s.push-1/24)
  speed=Math.hypot(s.vx,s.vy)
  // Look through the turn, or aim from a crouch.
  if(drive||speed>.15){
    let lead=drive?(b?8:3):0
    let d=Math.atan2(s.vx+lead*ux,s.vy+lead*uy)-s.a
    d=Math.atan2(Math.sin(d),Math.cos(d))
    s.a+=Math.max(-.195,Math.min(.195,.32*d))
  }
  // Keep the weight on one foot for about a metre at top speed.
  let beat=speed/(.355+.105*speed)
  let phase=s.phase*2
  if(speed<.22 && (!drive || b)){
    if(!s.settled){
      s.settled=phase%1>=.90
      phase=s.settled?Math.floor(phase)+1:phase+.10
    }
  }else {
    s.settled=false
    phase+=beat/60
  }
  s.phase=phase%2/2
  s.support=Math.floor(s.phase*2)
  let effort=Math.min(1,speed/2)
  let bend=b ? .48+.48*s.coil :
    effort*(.065+.24*pressure)+Math.min(.30,error*.058)
  s.load+=(bend-s.load)*.29
}
