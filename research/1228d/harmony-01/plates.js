// Inspection cameras sample existing objects at the film clock.
function foundryPlate(view,t,u=.5){
 const {shot}=direct(t)
 if(view===0){
   const target=rose.position.clone()
   lens(target.clone().add(V(55+65*u,49,145-38*u)),target,27,-.042)
 }else if(view===1){
   const target=rigs[2].p.position.clone()
   lens(target.clone().add(V(-14+14*u,12,36)),target.clone().add(V(0,11,0)),48,0)
 }else if(view===2){
   const target=padBodies[0].position.clone()
   lens(target.clone().add(V(19+18*u,12,27-8*u)),target.clone().add(V(0,3,0)),41,-.022)
 }
 present('foundry'+view)
}
