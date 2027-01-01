// A shared final approach, in metres. Runway 09 points east. +Y is north.
// Uses the native sky, aircraft envelope, normalized stick inputs and touchdown edge.
import { buildRulesFly } from '../worlds/controllable/rules-fly.js';
import { flyRule } from './craft.js';
import { flightSky } from './sky.js';

export function approachField(wind) {
  return landingField('trainer',wind);
}

export function landingField(craft,{from=0,speed=6,gust=0,start=0}={}) {
  if (![from,speed,gust,start].every(Number.isFinite) || start<0 || start>3600 || from<0 || from>360 || gust<0 || gust>speed || speed+gust>30)
    throw Error('Use a bearing 0–360, wind speed and gust amplitude up to 30 m/s combined, start 0–3600 seconds.');
  if(!['trainer','transport','jet'].includes(craft))throw Error('Use trainer, transport or jet for landing.');
  const sky=flightSky({kind:'fair',wind:{from,speed},hour:16},{seed:9});
  return {craft,air:{...sky.wind,gust,start},sea:sky.sea,metar:sky.metar,rule:flyRule(craft,{assist:'sim'}),
    runway:{length:1500,width:45,aim:275},start:[-1050,0,71]};
}

export function buildApproach(buildFly) {
  const dt=1/30,clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
  const E={RULES:{},TAU:2*Math.PI,clamp,fwd3:(a,p)=>[Math.cos(a)*Math.cos(p),Math.sin(a)*Math.cos(p),Math.sin(p)]};
  buildFly(E);
  const pack=({turn,lift,forward,rudder})=>[turn,lift,forward,rudder].map(x=>{
    if (!Number.isFinite(x??0)) throw Error('Invalid control input');
    return Math.round(1e4*clamp(x??0,-1,1));
  });
  const unpack=pad=>({turn:pad[0]/1e4,lift:pad[1]/1e4,forward:pad[2]/1e4,rudder:pad[3]/1e4,lookDY:0});
  function open(field) {
    const {rule,air,runway}=field,world={ground:()=>0};
    const e={rule:{...rule,air},transform:{pos:[...field.start],heading:0,pitch:-.052},airspeed:rule.stallSpeed*1.48,
      airborne:true,bank:0,lever:.14,airTime:0,slip:0};
    const drift=[0,0],memo={},events=[],initial=E.airAt(air,0);
    let tick=0,result=null,vz=e.airspeed*Math.sin(e.transform.pitch),peak=0;
    e.groundVelocity=[e.airspeed*Math.cos(e.transform.pitch)+initial[0],initial[1]];
    function see(){
      const {pos:[x,y,h],heading,pitch}=e.transform;
      const [windX,windY]=E.airAt(air,e.airTime),[vx,vy]=e.groundVelocity;
      return {t:tick*dt,dt,x,y,z:h-rule.eye,heading,pitch,bank:e.bank,speed:e.airspeed,lever:e.lever,
        stall:rule.stallSpeed,bankMax:rule.bankMax,pitchRate:rule.pitchRate,rollRate:rule.bankRate??1.8,
        windX,windY,vx,vy,vz,slip:e.slip,track:Math.atan2(vy,vx),memo};
    }
    e.transform.pos[2]+=rule.eye;
    function step(pad) {
      if(result)return;
      const before=see();
      E.RULES.fly(e,unpack(pad),dt,world);
      tick++;
      drift[0]+=e.wind[0]*dt;drift[1]+=e.wind[1]*dt;
      // Like the lesson bus, judge sink on the last airborne sample, before clamping to the pad.
      if(e.airborne)vz=e.climbRate;
      const {x,y,z,heading,bank,speed,vy,vx}=see();
      peak=Math.max(peak,Math.abs(y));
      if(![x,y,z,vy,vx,bank,speed,heading].every(Number.isFinite))throw Error('Invalid approach state');
      for(const [id,test] of [['threshold',before.x<0&&x>=0],['flare height',before.z>7&&z<=7],['rudder',!!pad[3]]])
        if(test&&!events.some(r=>r.id===id))events.push({id,tick});
      if(!e.touchdown && tick<1950)return;
      const sink=Math.max(0,-vz),nose=Math.atan2(Math.sin(heading),Math.cos(heading))*180/Math.PI,roll=bank*180/Math.PI;
      const onStrip=x>=0&&x<=runway.length&&Math.abs(y)<=runway.width/2;
      const reason=!e.touchdown?'Timeout':!onStrip?'Off runway':sink>rule.sinkMax?'Hard landing':speed<rule.stallSpeed?'Below stall':null;
      const checks={zone:x>=100&&x<=480,offset:Math.abs(y)<=5,sink:sink<=1.5,drift:Math.abs(vy)<=1.5,
        nose:Math.abs(nose)<=5,bank:Math.abs(roll)<=6,speed:speed>=rule.stallSpeed&&speed<=rule.stallSpeed*1.6};
      const missed=Object.keys(checks).filter(k=>!checks[k]);
      if(e.touchdown)events.push({id:'contact',tick});
      result={tick,seconds:tick*dt,x,y,peak,sink,speed,vy,vx,nose,roll,missed,landed:!reason,
        precision:!reason&&!missed.length,outcome:reason||(missed.length?'On runway':'Precision'),events};
    }
    return {step,see,e,drift,events,get result(){return result;},get tick(){return tick;}};
  }
  function run(field,policy,tape) {
    const sim=open(field),inputs=[];
    while(!sim.result){
      const pad=tape?(tape[sim.tick]??[0,0,0,0]):pack(policy(sim.see()));
      inputs.push(pad);sim.step(pad);
    }
    return {...sim.result,inputs};
  }
  return {open,run,pack,unpack,airAt:E.airAt};
}
export const approach=buildApproach(buildRulesFly);
export const approachSource=()=>`(${buildApproach})(${buildRulesFly})`;
