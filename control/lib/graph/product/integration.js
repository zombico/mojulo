import { DRONE_ODM } from '../craft-shelf/drone-odm.js';
import { d4Pro } from './d4-pro.js';
import { studyProduct } from './product.js';
import { bindCandidates,candidates } from './candidates.js';
import { screenLayout,bestLayout } from './packaging.js';
import { simulateProfile } from './transient.js';

export function integrationStudy({resistance=.08, maxStepS=.25, edgeSteps=12}={}) {
  const {product,stages}=d4Pro();
  const bound=bindCandidates(product,candidates);
  const {pack,regulator,controller}=candidates;
  bound.power.source.internalOhm=resistance;
  const assumptions={initialSOC:.75,emptyV:12.8,fullV:16.4,ambientC:25,thermalJPerK:380,coolingWPerK:1.5};
  const options={...assumptions,capacityAh:pack.capacityAh,farad:regulator.capacitorF,maxStepS,edgeSteps};
  bound.power.source.openV=options.emptyV+options.initialSOC*(options.fullV-options.emptyV);
  const dc=studyProduct(bound,stages);
  const dynamic=simulateProfile(bound.power,stages,options);
  const checks={
    cellCountInRange:pack.cells>=regulator.minCells&&pack.cells<=regulator.maxCells,
    outputBelowInputCeiling:regulator.outputV<=controller.maxInputV,
    requestedOutputA:Math.max(...stages.map(s=>s.outputW.controller))/regulator.outputV,
    outputLimitA:regulator.outputA,
    seriesPathLimitA:Math.min(regulator.pcbContinuousA,regulator.leadContinuousA)
  };
  checks.outputCurrentInRange=checks.requestedOutputA<=checks.outputLimitA;
  const shell=DRONE_ODM['frame-shell-camera'];
  const layouts=[
    {pack:[0,-10,0],controller:[0,75,0],regulator:[0,-78,0]},
    {pack:[0,0,-7.5],controller:[0,15,21.5],regulator:[0,-30,18]}
  ].map(layout=>screenLayout(shell,candidates,layout));
  function* alternatives() {
    for(let y=-12;y<=12;y+=2) for(let z=-8;z<=-3;z+=.5) for(let top=21;top<=25;top+=.5)
      yield {pack:[0,y,z],controller:[0,10,top],regulator:[0,-35,top-2]};
  }
  const {tested,best}=bestLayout(shell,candidates,alternatives(),[2,2.25,2.5,2.75,3]);
  if(best) layouts.push(best);
  checks.leadScreen=dynamic.status==='unresolved'?null:
    dynamic.results.every(s=>s.peakA<=checks.seriesPathLimitA);
  return {tested,notice:'Simulation only. Candidate parts and assumed electrical loads. Independent physical validation required.',
    bound,stages,options,dc,dynamic,checks,layouts,
    unresolved:['Power distribution and branch protection','Controller input floor and pinout',
      'Harness, cable bends and connector clearance','Mounts, vents, frame thickness and battery removal',
      'Pack impedance, discharge curve and cooling measurements','Camera limits and ESC loads','Full mass and balance']};
}
