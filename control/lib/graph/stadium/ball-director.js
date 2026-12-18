// Camera state belongs to a viewer. Never write into the players or physics bodies.
import {fit} from '../shoot/action-camera.js';
const rad=Math.PI/180;
const profiles={realistic:[48,24],anime:[32,15],arcade:[26,42]};
export function ballShot(state,cfg,aspect,style,previous,dt){
  const [mm,rise]=profiles[style],court=cfg.court;
  const pitch=court.originY!=null;
  const offset=pitch?court.originY:court.netY;
  const {position:[x,y,z],velocity:[vx,vy]}=state.sim.bodies[0];
  const points=[[x,y+offset,z]];
  const add=(px,py,h=2)=>points.push([px,py+offset,0],[px,py+offset,h]);
  let name,side;
  if(pitch){
    // Last touch alone is not possession once the ball leaves kicking range.
    const owner=state.p.find(p=>p.id===(state.hold??state.K.ball?.lastWho));
    const held=owner&&Math.hypot(owner.x-x,owner.y-y)<=cfg.sport.kick.reach&&z<=.6;
    if(held){side=owner.side;add(owner.x,owner.y)}
    const goal=Math.abs(y)>court.halfL-10;
    name=goal?'Goal area':held?'Possession':'Open play';
    const lead=(v)=>Math.max(-4,Math.min(4,v*.32));
    const inset=(v,limit)=>Math.max(-limit,Math.min(limit,v));
    const cx=inset(x+lead(vx),court.halfW-5),cy=inset(y+lead(vy),court.halfL-7);
    // A persistent window avoids zooming on every touch or change of feet.
    for(const a of [-1,1])for(const b of [-1,1])add(cx+a*7,cy+b*10,3);
    if(goal)for(const a of [-1,1])add(a*court.goal.width/2,Math.sign(y)*court.halfL);
  }else{
    // Preserve the baseline axis through every rally, even on a lob.
    name=aspect>1.4?'Court rail':'Baseline';
    for(const p of state.p)add(p.x,p.y);
    for(const a of [-1,1])for(const b of [-1,1])add(a*court.halfW,b*court.halfL,3);
  }
  const q=fit(points,1.85,aspect,(pitch?0:aspect>1.4?-24:-90)*rad,(pitch?rise:rise+8)*rad,mm,.09,0);
  if(previous&&previous.style===style&&previous.aspect===aspect&&Math.hypot(...q.look.map((v,i)=>v-previous.look[i]))<16){
    const k=1-Math.exp(-dt*(pitch?8:20));
    for(const key of ['pos','look'])q[key]=q[key].map((v,i)=>previous[key][i]+k*(v-previous[key][i]));
  }
  return {...q,style,aspect,name,side,mm,fov:2*Math.atan(Math.tan(q.hfov*rad/2)/aspect)/rad};
}
