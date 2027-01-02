import { validFlightTrials } from './flight-limits.js';
// FL02. Two reusable policies distilled from Ember's independently flown approaches.
// Same vertical path. Either straighten late or balance bank with rudder throughout.
import { approach, landingField } from './crosswind.js';

export const landingExample = () => ({play:{flight:{realm:'earth',landing:true},trials:[
  {wind:{speed:0}}, {wind:{speed:6},replay:0}, {technique:'late'}, {technique:'wing-low'},
  {replay:2,lockRudder:true}, {wind:{from:20,speed:5,gust:4},technique:'late'}
]}});
const clamp=(x,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,x));
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
const round=x=>+x.toFixed(3);

function pilot({technique='late',cruise=36,alignment=0}) {
  const early=technique==='wing-low';
  return o=>{
    const remaining=277-o.x,along=Math.max(15,o.vx);
    const slope=remaining>92?(71-92*.029)/(1327-92):.029;
    const path=.029*Math.min(remaining,92)+slope*Math.max(remaining-92,0);
    const sink=clamp(along*slope+.7*(o.z-path),.65,2.65);
    const pitch=-Math.asin(sink/Math.max(20,o.speed));
    const thrust=.411*o.speed**2+1090*(9.81*Math.sin(pitch)+.3*(cruise-o.speed));
    const lever=clamp(thrust/2900,.004,.5);
    const left=o.z/Math.max(.65,-o.vz);
    const nose=early?0:clamp(Math.asin(clamp(-o.windY/o.speed)),-.012,.012);
    const wind=-o.windY-o.speed*Math.sin(nose);
    const lead=early?clamp((1-left)*4,0,1):clamp((1.1-left)*5,0,1);
    const offset=(early ? .046:.053)*wind*clamp(4-left,0,1);
    const accel=-.95*(o.y+offset)-1.95*o.vy+(early ? .42:.43)*wind*lead;
    const limit=early ? .6:.52;
    const bank=clamp(-Math.atan((accel+o.speed*o.slip/1.6)/9.81),-limit,limit);
    const fade=early?clamp((left-.16)/.27,0,1):clamp((left-.18)/.26,0,1);
    if(left<alignment+.22+Math.abs(angle(o.heading-nose))/.42)o.memo.align=true;
    const yaw=early?-9.81*Math.tan(o.bank)/o.speed+2*angle(o.heading):
      o.memo.align?12*angle(o.heading-nose):0;
    return {turn:clamp((early?14:13)*(bank*fade-o.bank)/o.rollRate),forward:clamp(7*(lever-o.lever)),
      lift:clamp(8*(pitch-o.pitch)/o.pitchRate),rudder:clamp(yaw/.42)};
  };
}

// Preserve a pilot's lateral decisions. Fit descent and power to the new envelope.
// A common runway target and desired sink determine where the shallow segment begins.
export function fitLanding(field,policy,cruise=1.44*field.rule.stallSpeed,fit=true) {
  if(field.craft==='trainer'||fit===false)return policy;
  const {mass,drag,thrust}=field.rule;
  const target=field.runway.aim+2,span=target-field.start[0];
  const flare=2.8*cruise,shallow=1.04/cruise;
  const slope=(field.start[2]-flare*shallow)/(span-flare);
  return o=>{
    const original=policy(o);
    const remaining=target-o.x;
    const height=shallow*Math.min(remaining,flare)+slope*Math.max(remaining-flare,0);
    const sink=clamp(o.vx*(remaining>flare?slope:shallow)+.85*(o.z-height),.55,8);
    const pitch=-Math.asin(sink/Math.max(20,o.speed));
    const force=drag*o.speed**2+mass*(9.81*Math.sin(pitch)+.32*(cruise-o.speed));
    // Throttle has to travel to idle before the fly rule applies the air brake.
    const lever=clamp(force/thrust,0,1);
    const brake=clamp(-force/(5*drag*Math.max(1,o.speed**2)),0,1);
    const forward=force<=0?(o.lever>0?-1:-brake):clamp(9*(lever-o.lever)/.6);
    const lift=clamp(8*(pitch-o.pitch)/o.pitchRate);
    return {...original,forward:fit==='descent'?original.forward:forward,lift:fit==='power'?original.lift:lift};
  };
}

export function rehearseLandings({flight,trials}) {
  const check=(ok,key)=>{if(!ok)throw Error('play.flight landing: check '+key+' against flight-handling');};
  const keys=(obj,names)=>check(obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.keys(obj).every(k=>names.includes(k)),names.join(', '));
  keys(flight,['realm','landing']);
  check(flight.realm==='earth'&&flight.landing===true,'realm');
  check(validFlightTrials(trials),'trials');
  const tapes=[];
  const results=trials.map((p,i)=>{
    const replay=p?.replay!==undefined;
    keys(p,replay?['craft','wind','replay','lockRudder']:['craft','wind','technique','cruise','alignment','fit']);
    if(p.wind!==undefined)keys(p.wind,['from','speed','gust','start']);
    const {craft='trainer'}=p;
    const field=landingField(craft,p.wind);
    const ratio=field.rule.stallSpeed/25;
    if(replay){
      check(Number.isInteger(p.replay)&&p.replay>=0&&p.replay<i,'replay');
      check(p.lockRudder===undefined||typeof p.lockRudder==='boolean','lockRudder');
    }else{
      const {technique='late',cruise=36*ratio,alignment=0,fit=true}=p;
      check([true,false,'power','descent'].includes(fit)&&(fit===true||p.cruise===undefined),'fit');
      check(['late','wing-low'].includes(technique),'technique');
      check(Number.isFinite(cruise)&&cruise>=28*ratio&&cruise<=44*ratio,'cruise');
      check(Number.isFinite(alignment)&&alignment>=-.5&&alignment<=2&&
        (technique==='late'||p.alignment===undefined),'alignment');
    }
    const fly=replay?null:fitLanding(field,pilot(p),p.cruise,p.fit);
    const tape=replay?tapes[p.replay]:undefined;
    const r=approach.run(field,fly,p.lockRudder?tape.map(([a,b,c])=>[a,b,c,0]):tape);
    tapes.push(r.inputs);
    return {craft,outcome:r.outcome,landed:r.landed,precision:r.precision,missed:r.missed,
      seconds:round(r.seconds),along:round(r.x),offset:round(r.y),peakOffset:round(r.peak),
      sideways:round(r.vy),sink:round(r.sink),nose:round(r.nose),bank:round(r.roll),speed:round(r.speed),
      windAtContact:r.outcome==='Timeout'?null:approach.airAt(field.air,r.seconds).map(round)};
  });
  return {ok:true,saved:false,realm:'earth',landing:true,trials:results};
}
