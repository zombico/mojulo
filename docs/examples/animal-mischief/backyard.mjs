import {reactionField,flight,bindReactions} from '../../../control/lib/graph/rupa/reactions.js';

export const layout={
 post:[9.72,-4.98],end:[10.62,-2.15],tap:[11.75,-7.28],shade:[11.65,-2.15],
 cart:[13.32,-2.15],bed:[15.72,-5.6],stop:15.72
};
const at=([x,y],z=0)=>({x,y,z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function spray(t,age){
 const a=.74*Math.sin(2.55*(t-age));
 return {x:3.85*age*Math.sin(a),y:3.85*age*Math.cos(a),z:.34+5.17*age-4.905*age*age};
}
export const links=[
 {from:'sheet',on:'linen',to:'shade',range:1.37,effect:'tip'},
 {from:'shade',on:'knock',to:'cart',range:1.03,effect:'roll'},
 {from:'cart',on:'stop',to:'snack',range:1.02,effect:'spill'},
 ...[['tap','water'],['shade','rustle'],['cart','rattle'],['cart','brake'],['shade','knock'],['sheet','linen']]
  .map(([from,on])=>({from,on,to:'dog',range:on==='water'?8:10,effect:'investigate'})),
 ...['dinner','land'].map(on=>({from:'snack',on,to:'dog',range:11,effect:'chase'}))
];

// Keep recently closed intervals until their last droplets have landed.
export function flowing(tap,time){
 return tap.on&&time>=tap.changed||tap.bursts.some(([a,b])=>time>=a&&time<b);
}
export function playYard(plan=layout,connections=links,extension={}){
 const tap={...at(plan.tap,.34),on:false,changed:0,bursts:[]};
 const sheet={...at(plan.post,1.69),wet:0,travel:0,v:0,free:false};
 const shade={...at(plan.shade,1.68),angle:0,w:0,bumped:false,folded:false};
 const cart={...at(plan.cart,1),v:0,brake:false};
 const snack={...at(plan.cart,1.425),mode:'grill'};
 const dog={...at(plan.bed,.42),mood:'nap',heading:pi,wait:0,speed:0};
 const bodies={tap,sheet,shade,cart,snack,dog,...extension.bodies};
 const rules=bindReactions(bodies,[...connections,...(extension.links||[])],{
  ...extension.effects,
  tip(s,e,send){
   if(s.folded||s.angle)return;
   s.w=e.value*.61;send('rustle','shade');
  },
  roll(c,e,send){
   if(c.brake)return;
   c.v+=e.value;send('rattle','cart');
  },
  spill(s,e,send){
   if(s.mode!=='grill'||e.value<=1.1)return;
   Object.assign(s,{vx:.21*e.value,vy:-1.85,vz:1.15,mode:'air'});
   send('dinner','snack');
  },
  investigate(d,e){
   if(snack.mode!=='grill'||d.mood==='carry')return;
   d.goal={x:e.x,y:Math.min(e.y-.97,-3.48)};d.mood='listen';d.wait=.36;
  },
  chase(d){d.mood='chase';d.wait=0}
 });
 const span=distance(at(plan.post),at(plan.end));
 if(!span)throw Error("Clothesline needs two distinct ends");
 const field=reactionField(bodies,rules,(_,dt,emit,t)=>{
  extension.step?.(dt,t);
  // Sample a jet in flight. Water already in the air survives closing the tap.
  while(tap.bursts.length&&tap.bursts[0][1]<t-1.12)tap.bursts.shift();
  for(let i=1;(tap.on||tap.bursts.length)&&i<=54&&sheet.wet<1;i++){
   const age=i*.02,q=spray(t,age);
   if(flowing(tap,t-age)&&Math.abs(tap.y+q.y-sheet.y)<.09&&
      Math.abs(tap.x+q.x-sheet.x)<.88&&Math.abs(q.z-sheet.z)<.78){
    const before=sheet.wet;
    sheet.wet=Math.min(1,before+dt*2.25);
    if(before<.65&&sheet.wet>=.65)emit('soaked','sheet');
    break;
   }
  }
  if(sheet.free&&sheet.travel<span){
   sheet.v+=dt*(2.4+.82*sheet.wet);
   sheet.travel=Math.min(span,sheet.travel+dt*sheet.v);
   const u=sheet.travel/span;
   sheet.x=plan.post[0]+u*(plan.end[0]-plan.post[0]);
   sheet.y=plan.post[1]+u*(plan.end[1]-plan.post[1]);
   sheet.z=1.69-.47*u-.11*sheet.wet;
   if(sheet.travel===span){emit('linen','sheet',sheet.v*(.45+1.26*sheet.wet));sheet.v=0}
  }
  if(shade.angle>0||shade.w>0){
   shade.w+=dt*(shade.angle<.39?-8:5*Math.sin(shade.angle));
   shade.angle=Math.max(0,Math.min(1.11,shade.angle+dt*shade.w));
   if(shade.angle===0||shade.angle===1.11)shade.w=0;
   shade.x=plan.shade[0]+1.68*Math.sin(shade.angle);
   shade.z=1.68*Math.cos(shade.angle);
   if(shade.angle>.76&&!shade.bumped){
    shade.bumped=true;emit('knock','shade',Math.max(2,shade.w*.79));
   }
  }
  if(cart.v>0){
   cart.x=Math.min(plan.stop,cart.x+cart.v*dt);
   if(snack.mode==='grill')snack.x=cart.x;
   if(cart.x===plan.stop||cart.brake){
    emit('stop','cart',cart.v);cart.v=0;
   }else cart.v=Math.max(0,cart.v-.32*dt);
  }
  if(snack.mode==='air'&&flight(snack,dt,.092)){
   snack.mode='grass';emit('land','snack');
  }
  dog.speed=0;dog.wait-=dt;
  if(dog.wait>0)return;
  if(dog.mood==='listen')dog.mood='inspect';
  if(dog.mood==='sniff')dog.mood='home';
  if(dog.mood==='nap')return;
  const goal=dog.mood==='chase'?snack:dog.mood==='inspect'?dog.goal:at(plan.bed);
  const d=distance(dog,goal);
  if(d>.38){
   dog.heading=Math.atan2(goal.y-dog.y,goal.x-dog.x);
   dog.speed=dog.mood==='chase'?3.65:1.95;
   dog.x+=Math.cos(dog.heading)*dt*dog.speed;
   dog.y+=Math.sin(dog.heading)*dt*dog.speed;
  }else if(dog.mood==='chase'){
   if(snack.mode==='grass'){dog.mood='carry';snack.mode='mouth';emit('fetch','dog');dog.wait=.35}
  }else if(dog.mood==='inspect'){dog.mood='sniff';dog.wait=1.52}
  else{dog.mood='nap';dog.heading=pi}
 });
 function use(id){
  if(id==='tap'){
   if(tap.on)tap.bursts.push([tap.changed,field.time]);
   tap.on=!tap.on;tap.changed=field.time;
   if(tap.on)field.emit('water','tap');
  }
  else if(id==='post'&&!sheet.free){sheet.free=true;field.emit('click','sheet')}
  else if(id==='shade'&&!shade.angle&&!shade.w){shade.folded=!shade.folded;field.emit('rustle','shade')}
  else if(id==='push'&&!cart.brake&&!cart.v&&cart.x<plan.stop){cart.v=2.15;field.emit('rattle','cart')}
  else if(id==='brake'){cart.brake=!cart.brake;field.emit('brake','cart')}
  else return false;
  field.advance(0);return true;
 }
 function nearby(x,y,z){
  if(z>.22)return;
  const choices=[
   ['tap',tap,tap.on?'Close hose':'Start sprinkler'],
   ['post',at(plan.post),sheet.free?null:'Release laundry'],
   ['shade',at(plan.shade),shade.angle?null:shade.folded?'Open umbrella':'Fold umbrella'],
   ['brake',{x:cart.x+.62,y:cart.y},cart.brake?'Unlock wheels':'Lock wheels'],
   ['push',{x:cart.x-.62,y:cart.y},!cart.v&&!cart.brake&&cart.x<plan.stop?'Push barbecue':null]
  ];
  return choices.map(([id,p,label])=>({id,label,d:distance({x,y},p)}))
   .filter(s=>s.label&&s.d<1.49).sort((a,b)=>a.d-b.d)[0];
 }
 return {field,nearby,use,plan,...bodies};
}
const pi=Math.PI;
