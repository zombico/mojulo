function openRoom(r){
 return Object.assign(start(['arc'],r.hit-71),{y:-r.start,room:r,step:r.step,punish:r.check>0,watchful:true,check:r.check,stride:r.stride||10})
}
function tick(s,p){
 let r=s.room
 advance(s,...p,act)
 if(s.round||s.claimed||s.hp<3)s.status=s.hp<3?'hurt':s.claimed?'touch':'miss'
}
