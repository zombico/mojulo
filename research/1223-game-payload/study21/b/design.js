function bell(s){
 const t=realTell(s),x=s.foe.x-s.x,y=s.foe.y-s.y,r=Math.hypot(x,y)||1
 return {x:x/r,y:y/r,r,line:t.kind==='line',waiting:t.until>t.hit-t.lock,open:t.open}
}
function missedBell(s){
 const h=s.history
 for(let i=h.length-1;i>=0;i--){
   if(h[i][1]==='commit')return true
   if(['evade','caught','hurt','score'].includes(h[i][1]))break
 }
 return false
}
function demo(s){
 const {x,y,r,line,waiting,open}=bell(s),still=[0,0,false,false]
 if(s.stun||s.k?.time||s.status!=='play')return still
 if(s.claimed)return [x,y,false,false]
 if(open){
   if(s.counter||missedBell(s))return [0,0,true,false]
   return s.k?.pull>=.54||r<=1.53?[0,0,false,true]:[x,y,false,false]
 }
 if(line)return r>1.16&&realTell(s).until>=15?[x,y,false,false]:[0,0,true,false]
 if(waiting)return r>1?[x,y,false,false]:still
 if(r<2.08)return [-x,-y,true,false]
 return still
}
function cue(s){
 const {line,waiting,r,open}=bell(s),k=s.k||{}
 const gold='#ffce79',jade='#72efcb',red='#ff9085',blue='#95d8ff'
 if(s.status!=='play')return [s.status==='won'?'Bell and bow • landed':'Bell and bow • reset',debrief(s),gold]
 if(s.stun)return ['Find your feet','Let go of both keys. Watch for the next shape.',red]
 if(s.claimed)return [k.long?'Harpoon home':'Hook home','After Moor, walk back to their chest. Start both shapes close.',jade]
 if(k.time)return [k.long?'Ride the harpoon':'Ride the hook','Release J. Your bearing is fixed through Moor.',blue]
 if(open&&(s.counter||missedBell(s)))return ['Cover the miss','Stay still and hold Space for Shield. Let this opening go.',red]
 if(open&&!line&&!(k.pull>=.54)&&r>1.53)return ['Bow • slack','Skip the long shot. Walk in for the next exchange.',red]
 if(open)return [line?'Bell • J':'Bow • J',line?'Tap J with the stick still to hook inside their retreat.':'Tap J with the stick still to fly back down the line you drew.',jade]
 if(line){
   if(waiting&&r>1.16)return ['Bell • close','Walk in without Space. Get chest to chest before lock.',blue]
   return ['Bell • hold',k.label==='Shield'?'Keep Shield until contact, then tap J without steering.':'Stop moving and hold Space for Shield. Tap J on contact.',gold]
 }
 if(waiting)return ['Bow • get close','Start at their chest. At lock hold Space and run straight back.',blue]
 if(r<2.08)return ['Bow • draw','Hold Space straight away from them. Release a foot inside the rim.',gold]
 return ['Bow • coast','Release stick and Space. Tap J as the sweep passes, without steering.',jade]
}
function debrief(s){
 const h=s.history.map(e=>e[1])
 const i=h.lastIndexOf('hurt')
 if(i>=0){
   if(['punish','interrupt'].includes(h[i+1]))
     return h.lastIndexOf('evade',i)>h.lastIndexOf('caught',i)?
       'Coast from just inside the arc and tap J as the sweep passes to beat the counter.':
       'Get chest to chest before setting Shield so the hook can catch their retreat.'
   return 'Set Shield early on lines and start running back at arc lock.'
 }
 if(h.includes('denied'))return 'Wait for contact before tapping J so the strike clears their guard.'
 if(h.includes('escaped'))return 'Try tapping J on impact to beat the counter instead of having to cover.'
 if(!h.includes('caught')||!h.includes('evade'))return 'Try alternating stillness on lines with a straight draw on arcs.'
 return 'Try looking only at the rim and the impact as you play the return.'
}
