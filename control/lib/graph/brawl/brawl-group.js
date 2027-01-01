// The controllable world's Group pre-step owns formation, assignment, focus and token rotation.
// A street is measured in mm at 60 Hz. Group works in metres and seconds.
import { buildGroup } from '../worlds/controllable/group.js';
import { viewHalf } from './brawl-belt.js';

let step;
const engine = {
  TAU: Math.PI * 2,
  registerPreStep: (_,fn) => { step=fn; },
  mindPickTarget: (m,state) => m.ready ? state.target : null,
};
buildGroup(engine);
export const streetPatterns = engine.GROUP_PATTERNS.filter(p=>p!=='scatter');

function response(s, old, spec, net) {
  if (!spec.respond || old?.switched) return old?.switched;
  const kind=spec.respond.on;
  if (kind==='down' && s.bodies.some(b=>b.side==='crowd' && b.ko)) return s.f;
  if (kind==='double' && new Set(s.events.filter(e=>e.p===0 &&
      (e.t==='hit'||e.t==='counter')).map(e=>e.d)).size>1) return s.f;
  if (kind==='loss' && s.f && s.f%120===0 && old.base < net) return s.f;
}

function direct(s, ctx, mind) {
  const spec=ctx.streetPlan, old=mind.order, [hero,...foes]=s.bodies;
  const net=Math.max(0,hero.hp)-foes.reduce((n,b)=>n+Math.max(0,b.hp),0);
  const switched=response(s,old,spec,net);
  const config=switched ? {...spec.group,plan:[spec.respond]} : spec.group;
  const prior=old?.groups.street;
  const groups={};
  if (prior && switched===old.switched) {
    // Keep committed moves in the street, but release a fallen member's group token.
    const lost=prior.tokens?.some(id=>s.bodies[id].ko || s.bodies[id].gone);
    groups.street={...prior,assign:{...prior.assign},tokenT:lost?0:prior.tokenT};
  }
  const pos=p=>[p.x/1000,p.z/1000,0];
  const entities=foes.map((p,k)=>{
    const r=spec.roles[k];
    const home=r.lost==='return-to-post' && Math.hypot(hero.x-r.post[0],hero.z-r.post[1])>1000*r.radius;
    const ready=!home && (r.notice==='close-in' || (r.aggressiveness==='defensive' && p.hp<r.hp));
    return {id:p.id,downed:!!(p.gone||p.ko),transform:{pos:pos(p),heading:p.face<0?Math.PI:0},ready,home,
      hpMax:r.hp,body:{hp:p.hp},groupSlot:old?.orders[p.id]?.slot,
      rule:{mind:{aggressiveness:r.aggressiveness,group:config}}};
  });
  const target=hero.ko?null:{id:'hero',transform:{pos:pos(hero)}};
  step({entities,groups,target,time:s.f/60},null,1/60);
  const orders={}, half=Math.round(viewHalf(ctx.belt)*1000), [near,far]=ctx.belt.depth;
  for (const e of entities) {
    if (e.downed) continue;
    const id=e.id, p=s.bodies[id], role=spec.roles[id-1];
    const slot=e.groupSlot;
    let x=p.x,z=p.z;
    if (e.home) [x,z]=role.post;
    else if (slot) {
      const scale=['fan-out','encircle','pincer','close'].includes(e.groupPattern)?role.standoff:1;
      x=hero.x+(slot[0]*1000-hero.x)*scale;
      z=hero.z+(slot[1]*1000-hero.z)*scale;
    }
    orders[id]={slot, pattern:e.groupPattern, permit:!!(e.ready && e.groupToken), home:e.home,
      x:Math.round(Math.max(s.cam-half+350,Math.min(s.cam+half-350,x))),
      z:Math.round(Math.max(near*1000,Math.min(far*1000,z)))};
  }
  // HP exchanged over the previous complete window. Self-paid moves are counted at their actual cost.
  const base=!old || s.f%120===0 ? net : old.base;
  mind.order={groups,orders,switched,base};
  return orders;
}

export function directStreet(room, plan) {
  if (!plan) return room;
  if (room.s.f || plan.roles.length!==room.s.bodies.length-1 ||
      plan.roles.some((r,k)=>r.type!==room.mind.type[k+1])) throw Error('Use the same opening and enemy cast.');
  return {...room,ctx:{...room.ctx,streetPlan:plan,direct}};
}
