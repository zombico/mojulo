// The course owns movement, collisions and resets. This driver supplies pad inputs only.
// A recording keeps the original timing and steering even after a rebuild.
import { createHash } from 'node:crypto';
import { crossingKey, readCrossing, updateCrossing } from './course-observation.js';

const keys = (o,names) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(k=>names.includes(k));
const axis = x => Number.isFinite(x) && Math.abs(x)<=1;
export function decisionPlan(manifest, spec) {
  if (!keys(spec,['route','omit','secondAt','recording'])) throw Error('Give decision {route,omit,secondAt?,recording?}.');
  const {route,omit,secondAt=22,recording} = spec;
  const pilot = manifest.entities?.find(e=>e.pilotable);
  const floors = manifest.faces.filter(f=>f.group==='floor').map(f=>[f.corners[0],f.corners[2]]);
  if (pilot?.rule?.type!=='platform' || !(Math.abs(pilot.transform?.heading-Math.PI/2)<1e-6) ||
      !Array.isArray(route) || route.length<2 || route.length>12 || route[0]!==1 ||
      route.some(i=>!Number.isInteger(i)||i<1||i>floors.length) || new Set(route).size!==route.length)
    throw Error('Use a built island course and 2–12 distinct floor numbers from workingEdits.built.floorBounds starting at 1.');
  if (!['jump','secondJump'].includes(omit) || !Number.isInteger(secondAt) || secondAt<2 || secondAt>180 ||
      (omit==='jump' && spec.secondAt!==undefined)) throw Error('Omit jump or secondJump. Only secondJump takes secondAt (2–180 ticks after takeoff input).');
  if (recording!==undefined) {
    if (!keys(recording,['source','runs','fork','takeoff','route','omit','secondAt']) ||
        typeof recording.source!=='string' || !/^[0-9a-f]{16}$/.test(recording.source) || !Array.isArray(recording.runs) || recording.runs.length>9000 ||
        JSON.stringify(recording.route)!==JSON.stringify(route) || recording.omit!==omit || recording.secondAt!==secondAt)
      throw Error('Keep the original route, comparison and timing with its recording.');
    let count=0, pressed=false, launches=0, launched=false, possibleAirPress=false, previous=-1;
    for (const run of recording.runs) {
      if (!Array.isArray(run)||run.length!==5) throw Error('Invalid input run.');
      const [n,f,s,j,h]=run;
      if (!Number.isInteger(n)||n<1||n>9000||!axis(f)||!axis(s)||![0,1].includes(j)||![0,1].includes(h))
        throw Error('Invalid input values.');
      if (j && (n!==1 || (count>=recording.takeoff && count!==recording.takeoff && count!==recording.fork)))
        throw Error('Unexpected press in recorded crossing.');
      // An earlier leg can itself use a second jump (the Shrine Lite return).
      // Timing alone cannot prove it was airborne. Verify that in playDecision.
      if (j && count<=recording.takeoff) {
        if (previous>=0 && count<recording.takeoff && count-previous===secondAt) possibleAirPress=true;
        previous=count;
        launches++;
      }
      if (j && count===recording.takeoff) launched=true;
      if (count===recording.fork && n===1 && j) pressed=true;
      count+=n;
    }
    const extra=launches-(route.length-1);
    if (extra<0 || extra>1 || (extra && (!possibleAirPress || omit!=='secondJump'))) throw Error('Invalid decision frame.');
    if (!pressed || !launched || count>9000 || !Number.isInteger(recording.takeoff) || recording.takeoff<30 ||
        recording.fork!==recording.takeoff+(omit==='jump'?0:secondAt)) throw Error('Invalid decision frame.');
  } else if (omit==='secondJump' && !(pilot.rule.airJumps>0 || pilot.rule.vayo?.jump)) {
    throw Error('The built pilot lacks a second jump. Choose jump or replay an earlier recording.');
  }
  const source=createHash('sha256').update(JSON.stringify(manifest)).digest('hex').slice(0,16);
  return {floors,route,omit,secondAt,source,recording,patch:manifest.earthMatter};
}

// Serialized into a clean capture page. A new line steers to the near edge.
// Both replays use the recorded axes verbatim, including after the omitted press.
export function playDecision(plan,bridge,omitPress) {
  const {floors,route,omit,secondAt,source,recording}=plan;
  const w=window.__mojCtrl.world,p=w.byId[w.pilotId],cap=window[bridge.g];
  const runs=[],trace=[],at=()=>p.transform.pos.map(n=>+n.toFixed(4));
  let frame=0,takeoff=recording?.takeoff,fork=recording?.fork,opening=null,air=false;
  let landing=null;
  const tick=({forward=0,strafe=0,jump=false,jumpHeld=false}={})=>{
    if (frame===fork) opening={position:at(),grounded:!!p.grounded};
    if (!recording) {
      const prev=runs.at(-1);
      if (prev && !jump && !prev[3] && prev[1]===forward && prev[2]===strafe && prev[4]===+jumpHeld) prev[0]++;
      else runs.push([1,forward,strafe,+jump,+jumpHeld]);
    }
    const input={forward,strafe,jump:!!jump && !(omitPress && frame===fork),jumpHeld:!!jumpHeld};
    const descending=frame>=takeoff && !landing && !p.grounded;
    const earth=plan.patch && descending ? window.__mojEarth : null;
    const before=earth?.snapshot?.();
    cap[bridge.step]({dt:1/60,input,draw:false});
    if (frame>=takeoff) {
      if (!p.grounded) air=true;
      trace.push([...at(),+!!p.grounded]);
      // One transition, not the final pose after the settling ticks. A print
      // on a previous island must never count as a print from this landing.
      if(descending && landed(floor(route.length-1))){
        let material={status:'absent'};
        if(plan.patch){
          const after=earth?.snapshot?.();
          const patch={floor:plan.patch.floor};
          material={...patch,status:'unobserved'};
          if(before && after && after.steps===before.steps+1 && typeof after.contact==='boolean' &&
            Number.isInteger(before.marks) && Number.isInteger(after.marks) && after.marks>=before.marks){
            material={...patch,status:'observed',seed:after.conditions.seed,history:after.applied,
              contact:after.contact,marks:after.marks,added:after.marks-before.marks};
          }
        }
        landing={pilot:w.pilotId,floor:route[route.length-1],sample:frame-takeoff,tick:frame,position:at(),material};
      }
    }
    frame++;
  };
  const landed=([a,b])=>p.grounded && [0,1].every(k=>p.transform.pos[k]>=a[k]&&p.transform.pos[k]<=b[k]) &&
    Math.abs(p.transform.pos[2]-a[2])<.08;
  const floor=i=>floors[route[i]-1];
  const distance=g=>Math.hypot(g[0]-p.transform.pos[0],g[1]-p.transform.pos[1]);
  function steer(g) {
    const r=Math.min(15,1/distance(g));
    const axis=k=>+Math.max(-1,Math.min(1,(g[k]-p.transform.pos[k])*r)).toFixed(6);
    return {forward:axis(1),strafe:axis(0)};
  }
  const edge=(a,b)=>[0,1].map(k=>{
    const lo=a[0][k],hi=a[1][k],l=b[0][k],h=b[1][k];
    return hi<l?hi-.085:h<lo?lo+.085:(Math.max(lo,l)+Math.min(hi,h))/2;
  });
  if (recording) {
    let from=0,lastLaunch=-1,usedAirPress=false;
    for (const [n,forward,strafe,jump,jumpHeld] of recording.runs) {
      if (jump && frame<=takeoff) {
        if (!p.grounded && frame<takeoff && lastLaunch>=0 && frame-lastLaunch===secondAt &&
            omit==='secondJump' && !usedAirPress) {
          usedAirPress=true;
        } else {
          if (from>=route.length-1 || !landed(floor(from))) return {blocked:'The recorded approach missed a required floor.'};
          if ((frame===takeoff)!==(from===route.length-2)) return {blocked:'The recorded approach lost its takeoff.'};
          lastLaunch=frame;
          from++;
        }
      }
      for (let i=0;i<n;i++) tick({forward,strafe,jump,jumpHeld});
    }
  } else {
    for (let i=0;i<30;i++) tick();
    for (let i=1;i<route.length;i++) {
      const a=floor(i-1),b=floor(i),start=edge(a,b),target=edge(b,a);
      for (let j=0;j<370 && distance(start)>.035;j++) tick(steer(start));
      if (!landed(a)||distance(start)>.08) return {blocked:'Could not line up on floor '+route[i-1]};
      const last=i===route.length-1,twice=last && omit==='secondJump';
      if (last) { takeoff=frame; fork=frame+(twice?secondAt:0); }
      air=false;
      for (let j=0;j<360;j++) {
        tick({...(distance(target)>.025?steer(target):{}),jump:j===0||(twice&&j===secondAt),jumpHeld:!(twice&&j===secondAt-1)});
        if (!p.grounded) air=true;
        if ((air&&p.grounded)||p.transform.pos[2]<-4) break;
      }
      if (p.grounded) for (let j=0;j<12;j++) tick();
      if (!last&&!landed(b)) return {blocked:'Missed approach to floor '+route[i]};
    }
  }
  if (!opening || (omit==='secondJump' && opening.grounded) || (omit==='jump' && !opening.grounded))
    return {blocked:'The original decision was unavailable at this frame.',opening};
  return {opening,landing,landed:!!(air&&landed(floor(route.length-1))),end:at(),trace,
    recording:recording?undefined:{runs,source,route,omit,secondAt,takeoff,fork}};
}

// Explicit decision studies always measure again. Only the painter can inherit
// a completed comparison, after validating the recording and compiling the scene.
export async function compareDecision(sketch,spec,{inherit=false}={}) {
  const plan=decisionPlan(sketch.manifest,spec);
  const {coursePage}=await import('./auto-audit-runner.js');
  const page=await coursePage(sketch);
  const key=()=>crossingKey(sketch,page.html,playDecision,plan.recording);
  const revision={source:plan.source,replayed:!!plan.recording,levelChanged:!!plan.recording&&plan.recording.source!==plan.source};
  let db;
  if(sketch.ref){
    const {getDb}=await import('../../db/index.js');
    db=getDb();
    if(inherit && plan.recording){
      const known=readCrossing(db,sketch.ref,key());
      if(known)return {...revision,...known,recording:plan.recording,observation:'inherited'};
    }
  }
  if(db && !inherit)updateCrossing(db,sketch.ref);
  const trial=omit=>page.visit((tab,bridge)=>tab.evaluate(playDecision,plan,bridge,omit));
  const first=await trial(false);
  if(first.blocked)return {...revision,blocked:first.blocked};
  plan.recording??=first.recording;
  const other=await trial(true);
  const {fork,takeoff}=plan.recording;
  const prefix=r=>JSON.stringify([r.opening,r.trace.slice(0,fork-takeoff)]);
  if(other.blocked || prefix(first)!==prefix(other))return {...revision,blocked:'Could not reproduce the same opening.'};
  const result=r=>({landed:r.landed,end:r.end,landing:r.landing});
  const measured={opening:first.opening,withPress:result(first),withoutPress:result(other),
    differentLanding:first.landed!==other.landed,
    traces:[first.trace,other.trace],floors:plan.route.slice(-2).map(i=>plan.floors[i-1]),
    scope:'60 ticks/s. landed checks the end. landing is the first airborne arrival on the target. Material added counts new marks on that tick only.'};
  const uncertain=[first,other].some(r=>r.landing?.material.status==='unobserved');
  if(db && !uncertain)updateCrossing(db,sketch.ref,key(),measured);
  return {...revision,...measured,observation:'measured',recording:plan.recording};
}
