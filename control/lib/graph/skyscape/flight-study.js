import { validFlightTrials } from './flight-limits.js';
// A bounded JSON authoring path over the same rules as the 3D handling review.
import { handlingCraft, rehearsal } from './flight-rehearsal.js';
import { landingExample, rehearseLandings } from './landing-study.js';
import { rehearsePursuit } from './pursuit-study.js';
import { rehearseFormation } from './formation-study.js';
export const worlds={
 earth:{pos:[0,0,180],speed:65,targets:[[850,70,220,95],[1810,-145,310,110],[3150,200,170,120]],craft:[
  {name:'Trainer',frame:'lightSingle',aircraft:'trainer'},{name:'Transport',frame:'tacticalTransport',aircraft:'transport'},{name:'Jet',frame:'jetFighter',aircraft:'jet'}]},
 space:{pos:[0,0,0],speed:75,targets:[[680,-230,95,80],[1290,200,315,90],[2190,130,-40,105]],craft:[
  {name:'Interceptor',frame:'arrowInterceptor'},{name:'Strike',frame:'facetRaider',card:'strikeFoil'},
  {name:'Shuttle',frame:'utilityShuttle',card:'heavyFighter'}]}
}

export function flightCard() {
  return {
    id:'flight-handling', title:'Flight · handling and approach',
    use:'Choose a route, speed and handling decision. Run run_experiment_sweep on example or compose your own gates. Compare the same pilot on two vehicles with replay of the first vehicle’s inputs.',
    units:'Metres, seconds, degrees. Start facing +X, +Y left, +Z up. Each gate is [x,y,z,radius]. Reach the spheres in order. Ground ends an Earth flight.',
    options:'For gates, flight takes realm, targets (1–12), pos, speed and seconds (1–180). Omit values to use defaults below. Use 1–8 trials. Each needs craft. Aim for cruise m/s, or supply speeds per gate. Earth accepts bank (limit in degrees) and corner (0–0.85 of radius toward next turn). Space accepts engines (2–4 pips) and arrival (desired final m/s). Instead of a pilot use replay:0 for exact controls from trial 0. Release controls after the tape, preserving lever position.',
    pursuit:{play:{flight:{realm:'space',pursuit:true},trials:[
      {blue:'lark'},{blue:'flint'},{blue:'vale'},{blue:'vale',wings:'free'},{blue:'vale',wings:'solo'}]}},
    dogfight:'Choose 1–8 pursuit trials. Blue plan lark, flint, vale, split, nearest or focus. Red split, nearest or focus. Wings team (agent), assist (lead target), free (nearest), solo (absent). Group wedge or line via shape. Spacing 48–220 m and lateral offset −320 to 320 m. Automatic fire inside reach 100–1800 m with throttle floor 0–1. Defaults lark vs split, team, wedge, 86, 65, 255, 0.42. Each side starts with a Strike and two Interceptors before removing wings. End is win, loss, draw or unresolved time at 36 s. Blue and red count survivors. Hull is damage dealt, shared is seconds matching the lead target, assists count other contributors including shield hits. Fictional bolt combat only. No terrain or body collisions.',
    formation:{play:{flight:{realm:'earth',formation:true},trials:[
      {mode:'point'},{mode:'follow'},{mode:'pace'},{mode:'pace',loss:'none'},{shape:'column',mode:'pace'},{shape:'column',mode:'yield'}]}},
    group:'Formation trials share a 40 second clock. Earth uses transport, trainer and jet. Space uses shuttle, interceptor and strike. Choose a Group shape (wedge, line, column), spacing 32–90 m (48), loss left/right/none (left), start 2–25 seconds (7) for a three-second throttle cut. Earth wind −15 to 15 m/s (6, positive from north). Modes echo lead inputs, point corrects position, follow adds station rotation, pace also lets the leader ease off, yield adds a lower lane for the third pilot when wings converge. Default pace. Rejoin requires both wings within 8 m for one second after release. Closest is swept clearance between gameplay buffers. Overlap is scored without impact response.',
    landing:landingExample(),
    fleet:{play:{flight:{realm:'earth',landing:true},trials:[
      {},{craft:'transport',replay:0},{craft:'transport',fit:false},{craft:'transport'},
      {craft:'jet',replay:0},{craft:'jet',fit:false},{craft:'jet'}]}},
    transfer:'In landing trials choose craft trainer (default), transport or jet. Start at 1.48 times stall (25, 50, 52 m/s respectively). Cruise 1.12–1.76 times stall, default 1.44. Replay copies inputs exactly. Set fit to false for the original trainer policy, or to power or descent to replace just that output. Omit cruise in these cases. Default true adapts both and keeps lateral control.',
    runway:'For a landing use landing.play or fleet.play instead of gates. Runway 09. In each trial wind defaults to {from:0,speed:6,gust:0} in degrees from north and m/s. Gust amplitude cannot exceed speed, sum at most 30. Set wind.start (0–3600 seconds into the same gusts) to vary timing. Choose technique late (default) or wing-low, trainer cruise 28–44 m/s (36), and for late, alignment −0.5 to 2 seconds earlier (0). Or replay an earlier trial index with optional lockRudder. Wind at contact is [east,north]. Positive offset, sideways and nose are left. Positive bank is right.',
    precision:'First contact 100–480 m along, within 5 m of center, sink and absolute sideways speed at most 1.5 m/s, nose within 5°, bank within 6°, speed 1–1.6 times stall. Gameplay model through first contact only.',
    limits:'Gate exercises with full route knowledge. No combat, terrain, external wind or mission save. Shuttle uses the heavy handling card. Finish and any speed objective are separate.',
    defaults:worlds,
    example:{play:{flight:{realm:'earth'},trials:[{craft:'trainer',cruise:61,bank:25,corner:.5},{craft:'jet',replay:0},{craft:'jet',cruise:65,bank:25,corner:.5}]}},
    orbital:{play:{flight:{realm:'space'},trials:[{craft:'shuttle',engines:2,arrival:12},{craft:'shuttle',engines:4,arrival:12}]}},
  };
}

const requireValue=(ok,field)=>{if(!ok)throw Error('play.flight: check '+field+' against flight-handling');};
const range=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const allowed=(o,names)=>requireValue(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>names.includes(k)),names.join(', '));
const round=n=>+n.toFixed(3);

// A starting controller for model-authored trials. Aiming inside an upcoming bend and braking
// by distance remaining are independent choices, adapted from the FL01 pilots.
function approach(space,plan,start) {
  return o=>{
    const {gate,targets,x,y,z,speed,heading,pitch,enginePips,memo}=o;
    const [gx,gy,gz,r]=targets[gate],next=targets[gate+1];
    const limit=(v,k=1)=>Math.max(-k,Math.min(k,v));
    let dx=gx-x,dy=gy-y;
    if(!space&&next&&plan.corner){
      const [px,py]=targets[gate-1]||start;
      const incoming=Math.atan2(gy-py,gx-px);
      const side=Math.sign(Math.sin(Math.atan2(next[1]-gy,next[0]-gx)-incoming));
      dx-=r*plan.corner*side*Math.sin(incoming);
      dy+=r*plan.corner*side*Math.cos(incoming);
    }
    const range=Math.hypot(dx,dy),err=Math.atan2(dy,dx)-heading;
    const angle=Math.atan2(Math.sin(err),Math.cos(err));
    const lift=(Math.atan2(gz-z,range)-pitch)/o.pitchRate;
    let want=plan.speeds?.[gate]??plan.cruise??(space?o.top*1.3:Math.max(55,o.stall*1.18));
    if(space){
      if(!next&&plan.arrival!==undefined)
        want=Math.min(want,Math.sqrt(plan.arrival**2+.52*o.top*Math.max(0,Math.hypot(range,gz-z)-r-6)));
      memo.press=enginePips<(plan.engines??2)&&!memo.press;
      return {power:memo.press?'engines':null,forward:limit(14*(want/(o.top*(.7+.15*enginePips))-o.lever)),yaw:limit(-8*angle/o.yawRate),pitch:limit(8*lift)};
    }
    const bank=limit(-Math.atan(2*speed*speed*Math.sin(angle)/(9.81*Math.max(range,10))),(plan.bank??30)*Math.PI/180);
    return {forward:limit(12*(limit((want+3.5*(want-speed))/o.top)-o.lever)),turn:limit(6*(bank-o.bank)),lift:limit(5*lift)};
  };
}

export function rehearseFlight(input){
  allowed(input,['flight','trials']);
  const {flight,trials}=input;
  if(flight?.pursuit===true)return rehearsePursuit(input,worlds.space.craft);
  if(flight?.formation===true)return rehearseFormation(input,worlds[flight.realm]?.craft);
  if(flight?.landing===true)return rehearseLandings(input);
  allowed(flight,['realm','targets','speed','pos','seconds']);
  requireValue(['earth','space'].includes(flight.realm),'realm');
  const base=worlds[flight.realm],space=flight.realm==='space';
  const {pos=base.pos,speed=base.speed,targets=base.targets,seconds=78}=flight;
  requireValue(Array.isArray(pos)&&pos.length===3&&pos.every(v=>range(v,-1e5,1e5))&&(space||pos[2]>0),'pos');
  requireValue(range(speed,1,400)&&range(seconds,1,180),'speed or seconds');
  requireValue(Array.isArray(targets)&&targets.length>=1&&targets.length<=12&&
    targets.every(g=>Array.isArray(g)&&g.length===4&&g.every(n=>range(n,-1e5,1e5))&&g[3]>0),'targets');
  requireValue(validFlightTrials(trials),'trials');
  const tapes=[];
  const results=trials.map((p,i)=>{
    const keys=['craft','cruise','speeds',...(space?['engines','arrival']:['bank','corner'])];
    allowed(p,p?.replay===undefined?keys:['craft','replay']);
    const row=base.craft.find(c=>c.name.toLowerCase()===p.craft);
    requireValue(row,'craft');
    if(p.replay!==undefined)requireValue(Number.isInteger(p.replay)&&p.replay>=0&&p.replay<i,'replay');
    if(p.cruise!==undefined)requireValue(range(p.cruise,1,400)&&p.speeds===undefined,'cruise');
    if(p.speeds!==undefined)requireValue(Array.isArray(p.speeds)&&p.speeds.length===targets.length&&p.speeds.every(v=>range(v,1,400)),'speeds');
    if(space)requireValue([2,3,4].includes(p.engines===undefined?2:p.engines)&&
      (p.arrival===undefined||range(p.arrival,1,400)),'engines or arrival');
    else requireValue((p.corner===undefined||range(p.corner,0,.85))&&(p.bank===undefined||range(p.bank,1,80)),'corner or bank');
    const craft=handlingCraft(row);
    const r=rehearsal.fly({craft,pos,speed,targets,seconds},approach(space,p,pos),tapes[p.replay]);
    tapes.push(r.inputs);
    return {craft:p.craft,end:r.end,seconds:round(r.time),reached:r.gates,of:targets.length,
      gateSeconds:r.splits.map(s=>round(s.tick/30)),endSpeed:round(r.endSpeed),peakBankDegrees:round(r.maxBank*180/Math.PI),
      ...(space?{enginePipSeconds:round(r.engineTime)}:{stallSeconds:round(r.stalled),peakLateralG:round(r.peakG)}),
      ...(r.finish?{}:{nextGate:r.gates+1,closestMetres:round(r.errors[r.gates]),radius:targets[r.gates][3]})};
  });
  return {ok:true,saved:false,realm:flight.realm,trials:results};
}
