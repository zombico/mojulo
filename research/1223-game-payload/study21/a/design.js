// Two shores
function shore(s){
 const t=realTell(s),k=s.k||{},dx=s.foe.x-s.x,dy=s.foe.y-s.y
 const d=Math.hypot(dx,dy),arc=t.kind==='arc',taut=k.pull>=.54
 const mint='#76efc3',gold='#ffd080',blue='#92d3ff',red='#ff9086'
 const say=(title,tip,color=blue,v=0,b=false,c=false)=>
  [[title,tip,color],[v*dx/(d||1),v*dy/(d||1),b,c]]
 const walk=(target,title,tip)=>say(title,tip,blue,Math.max(-1,Math.min(1,(d-target)*7)))
 if(!s.hp||!s.foe.hp||s.status==='late')
  return say(s.foe.hp?'Find the shore':'Home again',debrief(s),s.foe.hp?gold:mint)
 if(s.stun)return say('Reset','Release both buttons and find your feet again.',red)
 if(s.claimed){
  if(k.time)return say('Follow through','Leave both hands quiet until Moor finishes.',mint)
  return walk(1.18,'Come home','Walk close enough to touch gloves, then let go.')
 }
 if(k.time){
  if(s.counter&&k.long&&k.label==='Haul')
   return say('Race the counter','Keep hands off. The harpoon is already on its way.',gold)
  if(k.label==='Moor')return say('Watch the miss','Let Moor finish. Next time, release closer to the edge.',red)
  return say(k.long?'Ride the return':'Ride the hook','Let go of J. Your bearing is fixed through Moor.',mint)
 }
 if(t.open){
  if(s.counter)return say('Cover','Center the stick and hold Space through the counter.',red,0,true)
  if(d>(taut?2.69:1.45))return walk(taut?2.52:1.2,'Close the gap','Walk in without Space. Save J until you can reach.')
  if(k.prev)return say('Lift J','Release J so the next tap can fire.',gold)
  if(taut&&Math.abs(Math.atan2(Math.sin(k.line+Math.PI-Math.atan2(dx,dy)),Math.cos(k.line+Math.PI-Math.atan2(dx,dy))))>.26)
   return say('Aim the return','Point straight at your rival and tap J to correct your line.',mint,1,false,true)
  return say(taut?'Snap back!':'Hook now!',taut?'Tap J with the stick centered to ride your draw back in.':'Release Space and tap J with the stick centered.',mint,0,false,true)
 }
 if(!arc){
  if(t.until>18&&d>1.26)return walk(1.18,'Inside the line','Walk to glove range. Prepare to stop and hold Space.')
  return say(k.label==='Shield'?'Hold the catch':'Plant','Center the stick and hold Space. Tap J only once the opening appears.',gold,0,true)
 }
 if(t.until>t.hit-t.lock){
  if(d<1.48)return walk(1.55,'Make room','Ease back to two thirds of the sweep radius, then stop.')
  if(d>1.6)return walk(1.55,'Step into the fan','Walk to two thirds of the sweep radius, then stop.')
  return say('Wait for lock','At lock, pull straight away with Space. Release both as Taut appears.',gold)
 }
 if(d>2.68&&t.until>9)return walk(2.55,'Trim the drift','Ease in without Space. Stay outside the fan.')
 if(d>=2.39||taut&&d>=2.04)
  return say('Coast','Release stick and Space. Let your heels clear the fan, then tap J on open.',gold)
 return say('Draw straight back','Hold Space and move away. Let go of both as Taut appears near the rim.',gold,-1,true)
}
function cue(s){return shore(s)[0]}
function demo(s){return shore(s)[1]}
function debrief(s){
 const last=type=>s.history.reduce((a,[t,e])=>e===type?t:a,-1)
 if(last('interrupt')>last('score'))return 'Start J right as the opening appears so the counter misses its chance.'
 if(last('hurt')>last('score'))return 'Plant early for Shield on a line or clear the painted edge on a sweep.'
 if(last('evade')>last('score'))return 'Skim the rim so your return can reach before the counter.'
 if(last('caught')>last('score'))return 'Catch the line closer in so your short hook reaches.'
 if(s.foe.hp)return 'Tap J as the opening appears so your return beats the counter.'
 if(last('hurt')>=0)return 'Keep the same finish and try to catch or clear every attack on the way.'
 return 'Try to land both replies with a centered stick and no extra steps.'
}
