// Native fixed-wing and starfighter rules in a deterministic single-pilot exercise.
// The same builder runs headless, in a recording and during manual flight.
import { buildRulesFly } from '../worlds/controllable/rules-fly.js';
import { buildStarfighter } from '../worlds/controllable/rules-starfighter.js';
import { flyRule } from './craft.js';
import { starfighterPilot } from './starfighter.js';
import { craftOf } from './eye.js';

export function handlingCraft({name,frame,aircraft,card,max}) {
  if (aircraft) return {name,frame,rule:flyRule(aircraft,{assist:'sim'})};
  const craft={...craftOf('fighter'),...(max ? {max} : {})};
  return {name,frame,...starfighterPilot({craft},{id:'player'},{airframe:card||frame})};
}

export function flightDesk(buildFly,buildSpace) {
  const dt=1/30, clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
  let prepare,systems;
  const E={clamp,TAU:Math.PI*2,RULES:{},
    fwd3:(a,p)=>[Math.cos(a)*Math.cos(p),Math.sin(a)*Math.cos(p),Math.sin(p)],
    registerNormalize:fn=>{prepare=fn;},registerEntityTimer:(_,fn)=>{systems=fn;},
    registerPreStep:()=>{},registerWorldPass:()=>{}};
  buildFly(E); buildSpace(E);
  const powers=[null,'engines','shields','lasers','even'];
  function pack(p,space) {
    const a=space?[p.forward,p.yaw,p.pitch,p.roll]:[p.forward,p.turn,p.lift];
    const code=a.map(n=>{
      n=n??0;
      if (!Number.isFinite(n)) throw Error('Expected a finite control axis');
      return Math.round(clamp(n,-1,1)*10000);
    });
    if(space){
      const k=powers.indexOf(p.power||null);
      if(k<0)throw Error('Unknown power allocation');
      code.push(k);
    }
    return code;
  }
  function unpack(c,space){
    const [forward,a,b,roll]=c.map(v=>v/10000);
    return space?{forward,yaw:a,pitch:b,roll,power:powers[c[4]]}:{forward,turn:a,lift:b,lookDY:0};
  }
  function open({craft,targets=[],pos,speed,lever=.66,seconds=78,shared}){
    const e=structuredClone(craft),rule=e.rule,space=rule.type==='starfighter';
    if(!['fly','starfighter'].includes(rule.type)||(!shared&&!targets?.length)||
      !targets.every(g=>g.length===4 && g.every(Number.isFinite) && g[3]>0)||
      pos.length!==3||!pos.every(Number.isFinite)||!(speed>=0&&Number.isFinite(speed))||
      !(seconds>0&&seconds<=600)||!(lever>=0&&lever<=1)) throw Error('Invalid flight exercise');
    e.transform={pos:pos.slice(),heading:0,pitch:0};
    Object.assign(e,{airspeed:speed,lever,bank:0,airborne:true});
    if(space){prepare(e,craft); e.sfF=[1,0,0]; e.sfU=[0,0,1];}
    const world=shared||{ground:()=>0,entities:[e],byId:{player:e},time:0},memo={};
    const route=Object.freeze(targets.map(g=>Object.freeze(g.slice())));
    const r={finish:false,time:0,gates:0,maxBank:0,maxPitch:0,minSpeed:speed,maxSpeed:speed,endSpeed:speed,
      stalled:0,throttle:0,engineTime:0,errors:[],peakG:0,splits:[],end:null};
    let tick=0;
    function see(){
      const {pos:[x,y,z],heading,pitch}=e.transform;
      return {t:tick*dt,dt,x,y,z,heading,pitch,bank:e.bank,speed:e.airspeed,lever:e.lever,top:rule.speed??rule.maxSpeed,
        stall:rule.stallSpeed||0,bankMax:rule.bankMax??Math.PI,pitchRate:rule.pitchRate,yawRate:rule.yawRate||0,
        rollRate:rule.rollRate??rule.bankRate??1.8,enginePips:e.ship?.pow.engines||0,gate:r.gates,targets:route,memo};
    }
    function step(pad){
      if(r.end)return;
      if(space) systems(e,dt,world);
      E.RULES[rule.type](e,unpack(pad,space),dt,world);
      r.time=++tick*dt;
      if(!shared)world.time=r.time;
      const {x,y,z,speed:v,pitch,bank,lever,gate,enginePips}=see();
      if(![x,y,z,v,pitch,bank].every(Number.isFinite))throw Error('Nonfinite flight');
      r.minSpeed=Math.min(r.minSpeed,v); r.maxSpeed=Math.max(r.maxSpeed,v); r.endSpeed=v;
      r.maxBank=Math.max(r.maxBank,Math.abs(bank)); r.maxPitch=Math.max(r.maxPitch,Math.abs(pitch));
      r.stalled+=e.stalled?dt:0; r.throttle+=lever*dt; r.engineTime+=enginePips*dt;
      if(!space)r.peakG=Math.max(r.peakG,Math.abs(Math.tan(bank)));
      if(!route.length){
        if(!space&&e.touchdown)r.end='ground';
        if(!r.end&&tick>=Math.round(seconds/dt))r.end='timeout';
        return;
      }
      const [gx,gy,gz,radius]=route[gate],d=Math.hypot(gx-x,gy-y,gz-z);
      r.errors[gate]=Math.min(r.errors[gate]??Infinity,d);
      if(!space&&z<=0) r.end='ground';
      else if(d<=radius){
        r.splits.push({tick,speed:v,x,y,z,bank,enginePips});
        if(++r.gates===route.length){r.finish=true; r.end='finish';}
      }
      if(!r.end&&tick>=Math.round(seconds/dt))r.end='timeout';
    }
    return {step,see,e,r,space,pad:p=>pack(p,space),get tick(){return tick;}};
  }
  function fly(spec,play,buttons){
    const sim=open(spec),inputs=[];
    while(!sim.r.end){
      const btn=buttons?(buttons[sim.tick]??sim.pad({})):sim.pad(play(sim.see()));
      inputs.push(btn);sim.step(btn);
    }
    return {...sim.r,inputs};
  }
  return {open,fly,absorb:E.shipAbsorb};
}
export const rehearsal=flightDesk(buildRulesFly,buildStarfighter);
export const rehearsalSource=()=>`(${flightDesk})(${buildRulesFly},${buildStarfighter})`;
