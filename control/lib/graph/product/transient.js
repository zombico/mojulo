import { thermalStep } from './thermal.js';
import { solveBus } from './electrical.js';

// Averaged RC step. Hold demand current constant over dt, chosen so that
// power balances at the time-mean bus voltage. Integrate source I²R exactly
// for that current. Duration = seconds, energy = joules.
export function rcStep(source, branches, startV, farad, dt) {
  const {internalOhm:r,openV:e}=source;
  if(![r,e,startV,farad,dt,source.maxA].every(n=>Number.isFinite(n)&&n>0)) throw Error('Invalid RC state');
  const x=dt/(r*farad), span=-Math.expm1(-x), mean=span/x;
  const b=solveBus({openV:e+(startV-e)*mean,internalOhm:r*(1-mean),maxA:Number.MAX_VALUE},branches);
  if(b.status==='unresolved') return b;
  const loadA=b.sourceA, initialA=(e-startV)/r, delta=initialA-loadA;
  const endV=startV+(e-r*loadA-startV)*span;
  if(endV<=0) return {status:'unresolved',reason:'bus collapse'};
  const avgA=loadA+delta*mean;
  const peakA=Math.max(initialA,(e-endV)/r);
  const heatJ=r*dt*(avgA**2+delta**2*Math.max(0,-Math.expm1(-2*x)/(2*x)-mean**2));
  const capChangeJ=farad*(endV-startV)*(endV+startV)/2;
  const sourceJ=e*avgA*dt;
  const demandJ=b.busV*loadA*dt;
  const residualJ=sourceJ-heatJ-capChangeJ-demandJ;
  const flags=[...b.flags];
  if(peakA>source.maxA) flags.push('source:overcurrent');
  return {status:flags.length?'review':'within-model',flags,avgA,peakA,endV,heatJ,capChangeJ,
    sourceJ,demandJ,residualJ,readings:b.readings};
}

// The OCV endpoints and pack thermal constants must come from the caller.
// Depletion is coulomb counting. Stop at an exhausted source or model failure.
export function simulateProfile(power, stages, options) {
  const {capacityAh, initialSOC, emptyV, fullV, farad, ambientC, thermalJPerK,
    coolingWPerK, maxStepS=.25, edgeSteps=12}=options;
  if(![capacityAh,emptyV,fullV,farad,thermalJPerK,coolingWPerK,maxStepS,power.source.internalOhm]
    .every(n=>Number.isFinite(n)&&n>0) || fullV<emptyV || !Number.isFinite(ambientC) ||
    !(Number.isFinite(initialSOC)&&initialSOC>0&&initialSOC<=1) ||
    !Number.isInteger(edgeSteps)||edgeSteps<1||edgeSteps>1000 || !stages.length) throw Error('Invalid profile');
  let soc=initialSOC, tempC=ambientC, sourceJ=0, heatJ=0, residualJ=0, ticks=0;
  const ocv=()=>emptyV+soc*(fullV-emptyV);
  let v=ocv();
  const tau=power.source.internalOhm*farad, results=[];
  for(const stage of stages) {
    if(!Number.isFinite(stage.seconds)||stage.seconds<=0) throw Error('Invalid duration');
    const loads=power.branches.map(b=>({...b,outputW:stage.outputW[b.id]}));
    const flags=new Set(), trace=[], minV={};
    let peakA=0, elapsed=0;
    while(elapsed<stage.seconds) {
      if(++ticks>200000) throw Error('Step budget exceeded');
      const dt=Math.min(stage.seconds-elapsed,maxStepS,elapsed<tau*16?tau/edgeSteps:Infinity);
      const step=rcStep({...power.source,openV:ocv()},loads,v,farad,dt);
      if(step.status==='unresolved') return {status:'unresolved',stage:stage.name,reason:step.reason,results};
      soc-=step.avgA*dt/(3600*capacityAh);
      if(soc<=0) return {status:'unresolved',stage:stage.name,reason:'capacity exhausted',results};
      tempC=thermalStep(tempC,ambientC,step.heatJ/dt,thermalJPerK,coolingWPerK,dt);
      v=step.endV;
      sourceJ+=step.sourceJ;
      heatJ+=step.heatJ;
      residualJ+=Math.abs(step.residualJ);
      peakA=Math.max(peakA,step.peakA);
      for(const f of step.flags) flags.add(f);
      for(const b of step.readings) minV[b.id]=Math.min(Object.hasOwn(minV,b.id)?minV[b.id]:Infinity,b.volts);
      elapsed+=dt;
      if(elapsed<=16*tau || elapsed===stage.seconds) trace.push({seconds:elapsed,busV:v,soc,tempC});
    }
    results.push({name:stage.name,peakA,minV,flags:[...flags],trace,endV:v,soc,tempC});
  }
  return {status:results.some(s=>s.flags.length)?'review':'within-model',results,sourceJ,heatJ,residualJ,soc,tempC};
}
