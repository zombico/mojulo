function hawserPlan(s){
 const q=realTell(s),k=s.k||{},dx=s.x-s.foe.x,dy=s.y-s.foe.y,r=Math.hypot(dx,dy)
 const x=dx/r,y=dy/r,line=q.kind==='line',t=q.until,charged=k.pull>=.54
 const hold=a=>[a,0,0,true,false],rest=a=>[a,0,0,false,false]
 if(s.status!=='play')return rest(s.status)
 if(s.stun)return rest('reset')
 if(k.time&&s.claimed)return rest('landed')
 if(k.time)return rest(k.label==='Moor'?'coast':k.long?'haul':'hook')
 if(s.claimed)return rest('wait')
 if(q.open){
  if(s.counter||s.attempt)return hold('safe')
  if(!charged&&r>1.56)return rest('miss')
  const aim=charged&&Math.cos(k.line-Math.atan2(x,y))<.91
  if(k.prev)return rest('lift')
  return [aim?'aim':charged?'go':'short',aim?-x:0,aim?-y:0,false,true]
 }
 if(t<=q.hit-q.lock+5||k.label==='Draw'||charged){
  if(line&&t<10&&!charged)return hold('guard')
  if(!charged)return [line?'back':'sweep',x,y,true,false]
  if(!line&&r<2.23&&k.label==='Taut')return ['more',x,y,true,false]
  return hold(k.label==='Shield'?'ready':'set')
 }
 if(r>1.25)return ['in',-x,-y,false,false]
 return hold(line?'close':'rim')
}
function demo(s){return hawserPlan(s).slice(1)}
function cue(s){
 const gold='#ffca70',sky='#89dbff',mint='#7bf1ba',rose='#ff968b'
 const a=hawserPlan(s)[0]
 const [tag,text,color]={
 in:['Take the slack out','Walk straight in without Space. Stop just shy of touching their body.'],
 close:['Line  /  short draw','Hold Space at rest. Just before lock, pull straight away until Taut.'],
 rim:['Arc  /  long draw','Hold Space at rest. Just before lock, pull straight away almost to the rim.'],
 back:['Pull to Taut','Space + straight back from them. Center the stick as soon as Taut appears.',gold],
 sweep:['Pull to the lip','Space + straight back. Keep pulling past Taut until nearly clear of the arc.',gold],
 more:['Keep pulling','Stay on Space and pull away. Leave a small strip of color for your slide.',gold],
 set:['Center now','Keep Space down and let go of direction. Tap J at the opening.',sky],
 ready:['Keep the tension','Hold Space and stay still. Tap J on impact or as the arc passes.',sky],
 go:['J  /  send it back','Tap J with the stick centered. The stored line points you home.',mint],
 aim:['Correct the angle','Your pull drifted sideways. Aim straight at them and tap J together.',mint],
 short:['Close enough for Hook','Tap J without direction for the short return.',mint],
 lift:['Lift J','Release J before tapping it again.',gold],
 safe:['Cover the miss','Hold Space with no direction through the counter.',rose],
 guard:['Brake for cover','Center and hold Space now. Let this line land on Shield.',rose],
 miss:['Let it pass','Release both buttons. Next time draw from closer in so you can reach.',rose],
 reset:['Find your feet','Release everything. Start the next draw just before lock.',rose],
 haul:['Ride the line','Release all inputs. Watch where the point lands even if a warning flashes.',mint],
 hook:['Short return','Release J. For Harpoon, pull until Taut before you center.'],
 coast:['Let it settle','Leave the stick centered until Moor ends.'],
 landed:['Back in reach','Rest through Moor. Watch the gap you closed.',mint],
 wait:['Home','Release both buttons and watch for the next footprint.',mint],
 won:['Home','Try again and see how little ground you can give up on each arc.',mint],
 lost:['Unwind','Next pass, watch for Shield on lines and clear ground on arcs.',rose],
 late:['Shorten the draw','Next pass, leave room for your slide when you center the stick.',gold]
 }[a]
 return [tag,text,color||sky]
}
function debrief(s){
 let h=s.history,last=h.findLast(e=>e[1]==='hurt')
 if(last){
  if(h.some(e=>e[2]===last[2]&&e[1]==='warning'&&e[0]<last[0]))
   return 'The counter caught you — tap J as the opening appears or stay covered.'
  return 'On the next draw, start just before lock so you have time to brake or glide clear.'
 }
 let late=h.some(([t,m,i])=>m==='commit'&&h.some(([u,n,j])=>i===j&&['caught','evade'].includes(n)&&t-u>3))
 if(late)return 'You left a beat between defense and return — try making the end of their swing your cue for J.'
 if(s.status==='won')return 'Try to repeat that rhythm with your feet just outside the arc and your Shield inside the line.'
 return 'Start closer and pull straight away so a centered J sends you back into reach.'
}
