// Recipes name behaviours. Hosts supply trusted implementations and can
// share the same effect across many props without embedding JS in a recipe.
export function bindReactions(bodies,links,effects){
 return links.map(({from,on,to,range,effect})=>{
  if(!Object.hasOwn(bodies,from)||!Object.hasOwn(bodies,to))
   throw Error('Unknown reaction endpoint: '+from+' -> '+to);
  if(!Object.hasOwn(effects,effect)||typeof effects[effect]!=='function')
   throw Error('Unknown reaction effect: '+effect);
  if(!Number.isFinite(range)||range<0||typeof on!=='string'||!on)
   throw Error('A link needs an event name and a nonnegative range');
  return {from,on,to,range,apply:effects[effect]};
 });
}

// Local events in metres, Z up. Supply fresh bodies per world. A contact
// from an external solver can enter through the same emit() as a manual use.
export function reactionField(bodies,rules,integrate,hz=120){
 if(!Number.isFinite(hz)||hz<=0)throw RangeError('Invalid step rate');
 const step=1/hz,queue=[],history=[];
 let ticks=0,carry=0;
 function emit(kind,source,value=1){
  const {x,y,z}=bodies[source];
  queue.push({kind,source,value,x,y,z,time:ticks/hz});
 }
 function dispatch(){
  for(let i=0;i<queue.length;i++){
   if(i>=128)throw Error('Reaction cycle at '+queue[i].kind);
   const event=queue[i];
   history.push(event);
   if(history.length>64)history.shift();
   for(const rule of rules){
    if(rule.on!==event.kind||rule.from&&rule.from!==event.source)continue;
    const target=bodies[rule.to];
    if(Math.hypot(target.x-event.x,target.y-event.y,target.z-event.z)>rule.range)continue;
    if(!rule.when||rule.when(target,event,bodies))rule.apply(target,event,emit);
   }
  }
  queue.length=0;
 }
 function advance(seconds){
  if(!Number.isFinite(seconds)||seconds<0)throw RangeError('Invalid simulation interval');
  dispatch();
  carry+=seconds;
  while(carry+1e-12>=step){
   ticks++;carry-=step;
   integrate(bodies,step,emit,ticks/hz);
   dispatch();
  }
 }
 return {bodies,emit,advance,history,get time(){return ticks/hz}};
}

// Semi-implicit flight with a damped bounce, then resting contact.
export function flight(body,dt,floor,restitution=.28){
 body.vz-=9.81*dt;
 for(const k of ['x','y','z'])body[k]+=body['v'+k]*dt;
 if(body.z>floor)return false;
 body.z=floor;
 body.vz*=-restitution;body.vx*=.63;body.vy*=.63;
 if(body.vz>.36)return false;
 body.vx=body.vy=body.vz=0;
 return true;
}
