import { validFlightTrials } from './flight-limits.js';
// Share Group's slots and FL01's native flight rules. The formation only issues stick inputs.
import { buildGroup } from '../worlds/controllable/group.js';
import { handlingCraft, rehearsal, rehearsalSource } from './flight-rehearsal.js';
import { flightSky } from './sky.js';

export function buildFormation(desk,groups){
  const dt=1/30,clamp=(x,a=-1,b=1)=>Math.max(a,Math.min(x,b));
  const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=a=>Math.hypot(...a);
  const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const plus=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]);
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const round=v=>+v.toFixed(3);
  let slot;
  groups({TAU:Math.PI*2,registerPreStep:(_,fn)=>{slot=fn;}});

  function open(spec){
    const {space,craft,spacing,shape,mode,loss,start,speed,seconds}=spec;
    const ids=['lead','left','right'],world={entities:[],byId:{},time:0,ground:()=>0};
    const origin=space?[0,0,0]:[0,0,190];
    const v0=craft.map(c=>space?speed/c.rule.speed:c.rule.drag*speed**2/c.rule.thrust);
    const sims=craft.map((c,i)=>{
      const pos=origin.slice();
      if(i)pos[1]+=(i===1?1:-1)*spacing;
      const s=desk.open({craft:c,pos,speed,lever:v0[i],seconds,shared:world});
      const e=s.e;
      e.id=ids[i];
      e.rule.mind={aggressiveness:'passive',group:{id:'wing',leader:'lead',spacing,travel:shape}};
      world.entities.push(e);world.byId[e.id]=e;
      return s;
    });
    // Group binds by nearest seat. A file needs an unambiguous fore/aft ordering at spawn.
    if(shape==='column')for(const i of [1,2])sims[i].e.transform.pos[0]-=i*spacing;
    const pos=()=>sims.map(s=>s.e.transform.pos.slice());
    function stations(dt){
      slot(world,null,dt);
      const lead=sims[0].e.transform.pos;
      return sims.map(({e},i)=>i?[...e.groupSlot,lead[2]+(i===1?1:-1)*spacing*.12]:lead.slice());
    }
    let marks=stations(0);
    for(const i of [1,2])sims[i].e.transform.pos=marks[i].slice();
    let tick=0,end=null,rate=0,pace=0,clearance=Infinity,slow=0,yieldTicks=0,until=0,peak=0,miss=0,best=Infinity,nearest=null,lock=0,rejoin=null,close=0;
    const length=Math.round(seconds/dt),bad=ids.indexOf(loss),begin=Math.round(start/dt),release=begin+90;
    const events=[],pads=[];
    const getErrors=()=>pos().map((p,i)=>norm(sub(marks[i],p)));
    const initial=pos();
    const elapsed=()=>tick*dt;
    function grade(){
      const errors=getErrors(),onStation=Math.max(...errors)<=8;
      return {seconds:round(elapsed()),end,peakError:round(peak),endError:round(Math.max(...errors)),onStation,
        offStationSeconds:round(miss*dt),closest:round(best),nearest,insideSeconds:round(close*dt),
        paceSeconds:round(slow*dt),yieldSeconds:round(yieldTicks*dt),rejoinSeconds:rejoin==null?null:round((rejoin-release)*dt),
        progress:round(sims[0].e.transform.pos[0]-initial[0][0]),complete:end==='time'&&onStation&&close===0};
    }
    // Resolve all commands from the same snapshot. A shared wind cancels in relative velocity.
    function fly(i,o,desired){
      const s=sims[i],r=s.e.rule;
      const dir=Math.atan2(desired[1],desired[0]);
      const pitch=Math.atan2(desired[2],Math.hypot(desired[0],desired[1]));
      const want=clamp(norm(desired),space?5:r.stallSpeed*1.08,o.top*.995);
      if(space){
        const f=s.e.sfF,u=s.e.sfU,y=[u[1]*f[2]-u[2]*f[1],u[2]*f[0]-u[0]*f[2],u[0]*f[1]-u[1]*f[0]];
        const k=1-.3*Math.abs(o.speed/o.top-1/3),ahead=dot(desired,f);
        return {forward:12*(want/o.top-o.lever),
          yaw:-5*Math.atan2(dot(desired,y),ahead)/(r.yawRate*k),
          pitch:5*Math.atan2(dot(desired,u),ahead)/(r.pitchRate*k),roll:-4*o.bank/r.rollRate};
      }
      const bank=clamp(-Math.atan((angle(dir-o.heading)*1.22+(i?rate:0))*o.speed/9.81),-r.bankMax,r.bankMax);
      const force=r.drag*o.speed**2+r.mass*(.66*(want-o.speed)+9.81*Math.sin(pitch));
      const lever=clamp(force/r.thrust,0,1);
      const forward=force<=0?(o.lever>0?-1:-clamp(-force/(5*r.drag*Math.max(1,o.speed**2)),0,1)):12*(lever-o.lever);
      return {forward,turn:9*(bank-o.bank)/o.rollRate,lift:6*(pitch-o.pitch)/o.pitchRate};
    }
    function step({manual,seat=0,tape,reverse=false}={}){
      if(end)return;
      const t=elapsed(),before=pos(),obs=sims.map(s=>s.see()),lead=obs[0];
      const c=Math.cos(lead.heading),sn=Math.sin(lead.heading),f=[c,sn,0];
      const delta=marks.map((m,i)=>sub(m,before[i]));
      const lag=Math.max(0,...delta.map(d=>dot(d,f)));
      pace=(mode==='pace'||mode==='yield')?clamp((lag-6)*.4,0,space?21:9):0;
      if(pace>.5)slow++;
      const h=.53*(smooth((t-3)/10)-smooth((t-18)/10));
      const climb=3.8*(smooth((t-4)/3)-smooth((t-13)/3));
      const reference=[(speed-pace)*Math.cos(h),(speed-pace)*Math.sin(h),climb];
      const velocity=[c*lead.speed*Math.cos(lead.pitch),sn*lead.speed*Math.cos(lead.pitch),lead.speed*Math.sin(lead.pitch)];
      // The third pilot owns the lower lane. Predict a close pass using current relative
      // motion, then aim below the upper wing until the pair is clear. No position correction.
      if(mode==='yield'){
        const v=obs.map(o=>[o.speed*Math.cos(o.heading)*Math.cos(o.pitch),o.speed*Math.sin(o.heading)*Math.cos(o.pitch),o.speed*Math.sin(o.pitch)]);
        const a=sub(before[2],before[1]),b=sub(v[2],v[1]);
        const u=clamp(-dot(a,b)/Math.max(1e-9,dot(b,b)),0,3);
        const near=plus(a,b,u);
        if(Math.hypot(near[0],near[1])<craft[1].radius+craft[2].radius+6){
          if(!yieldTicks)events.push({tick,id:'yield'});
          until=tick+30;
        }
        if(tick<until){
          delta[2][2]=Math.min(delta[2][2],before[1][2]-before[2][2]-craft[1].radius-craft[2].radius-10);
          yieldTicks++;
        }
      }
      const commands=obs.map((o,i)=>{
        if(!i)return fly(i,o,reference);
        const arm=sub(marks[i],before[0]);
        // A rotating station moves faster on the outside, slower on the inside.
        const orbital=mode==='point'?[0,0,0]:[-arm[1]*rate,arm[0]*rate,0];
        const want=plus(velocity,orbital);
        const d=delta[i],gain=space ? .72 : .35;
        for(let k=0;k<3;k++)want[k]+=clamp(gain*d[k],-24,24);
        return fly(i,o,want);
      });
      if(manual&&seat===0)commands[0]=manual;
      if(mode==='echo')for(const i of [1,2])commands[i]={...commands[0]};
      if(manual&&seat>0)commands[seat]=manual;
      if(bad>=0&&tick>=begin&&tick<release)commands[bad].forward=-1;
      const inputs=tape??sims.map((s,i)=>s.pad(commands[i]));
      pads.push(inputs);
      for(const i of reverse?[2,1,0]:[0,1,2])sims[i].step(inputs[i]);
      world.time=++tick*dt;
      rate=angle(sims[0].see().heading-lead.heading)/dt;
      marks=stations(dt);
      const after=pos(),errors=getErrors(),error=Math.max(...errors);
      peak=Math.max(peak,error);
      if(error>8)miss++;
      clearance=Infinity;
      for(const [i,j] of [[0,1],[0,2],[1,2]]){
        const a=sub(before[i],before[j]),b=sub(sub(after[i],after[j]),a);
        const u=clamp(-dot(a,b)/Math.max(1e-12,dot(b,b)),0,1);
        const gap=norm(plus(a,b,u))-craft[i].radius-craft[j].radius;
        if(gap<best){best=gap;nearest=[ids[i],ids[j]];}
        clearance=Math.min(clearance,gap);
      }
      if(clearance<0){if(!close)events.push({tick,id:'overlap'});close++;}
      if(bad>=0){
        if(tick===begin)events.push({tick,id:'loss'});
        if(tick===release)events.push({tick,id:'restore'});
        if(tick>release&&rejoin==null){
          lock=error<=8?lock+1:0;
          if(lock>=30){rejoin=tick;events.push({tick,id:'rejoin'});}
        }
      }
      if(sims.some(s=>s.r.end==='ground'))end='ground';
      else if(tick>=length)end='time';
    }
    return {world,sims,step,grade,pos,getErrors,events,pads,length,get marks(){return marks;},
      get tick(){return tick;},get end(){return end;},get yielding(){return tick<=until&&until>0;},get pace(){return pace;},get clearance(){return clearance;}};
  }
  function run(spec,buttons,reverse=false){
    const sim=open(spec);
    while(!sim.end)sim.step({tape:buttons?.[sim.tick],reverse});
    return {result:sim.grade(),events:sim.events,buttons:sim.pads,final:sim.pos()};
  }
  return {open,run};
}
export const formation=buildFormation(rehearsal,buildGroup);
export const formationSource=()=>`(${buildFormation})(${rehearsalSource()},${buildGroup})`;

export function formationSpec(realm,catalog,trial={}){
  if(!trial||typeof trial!=='object'||Array.isArray(trial))throw Error('Expected formation trial');
  const {shape='wedge',mode='pace',spacing=48,loss='left',start=7,wind=6}=trial;
  const space=realm==='space';
  if(!['earth','space'].includes(realm)||!['line','wedge','column'].includes(shape)||
     !['echo','point','follow','pace','yield'].includes(mode)||!['left','right','none'].includes(loss)||
     ![spacing,start,wind].every(Number.isFinite)||spacing<32||spacing>90||start<2||start>25||
     Math.abs(wind)>15||(space&&trial.wind!==undefined)||
     Object.keys(trial).some(k=>!['shape','mode','spacing','loss','start','wind'].includes(k)))
    throw Error('Check formation trial against flight-handling');
  const air=space?null:flightSky({kind:'fair',wind:{from:wind<0?180:0,speed:Math.abs(wind)}},{seed:9}).wind;
  // Outward-rounded half of the longer horizontal shelf dimension. These are gameplay buffers.
  const sizes=space?[5,6,9]:[21,6,8],order=space?[2,0,1]:[1,0,2];
  const craft=order.map((k,i)=>{
    const c=handlingCraft(catalog[k]);
    if(air)c.rule.air=air;
    return {...c,radius:sizes[i]};
  });
  return {space,shape,mode,spacing,loss,start,craft,speed:space?74:68,seconds:40};
}
export function rehearseFormation({flight,trials},catalog){
  if(!catalog||Object.keys(flight).some(k=>!['realm','formation'].includes(k))||
      !validFlightTrials(trials)||
      !trials.every(t=>t&&typeof t==='object'&&!Array.isArray(t)))throw Error('Expected 1–8 formation trials');
  return {ok:true,saved:false,realm:flight.realm,formation:true,
    trials:trials.map(p=>formation.run(formationSpec(flight.realm,catalog,p)).result)};
}
