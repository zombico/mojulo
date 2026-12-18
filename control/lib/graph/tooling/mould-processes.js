import { pressProbe } from './powder-die.js';

export const notice = 'Simulation and design recommendations only. No physical validation. Independently review the tooling and test your materials, process and prototype before use.';
export function mouldProcesses(M,part,plan,audit){
  const [x,y,h]=plan.stock, face=part.boundingBox().max[2];
  const open=M.cube([x,y,h+face],true).translate([0,0,(face-h)/2]).subtract(part);
  if(open.isEmpty()||open.status()!=='NoError')throw Error('Invalid open mould');
  const interference=plan.liftSamples.map(z=>Math.max(0,open.intersect(part.translate([0,0,z])).volume()));
  const peak=Math.max(...interference);
  let press;
  try{press=pressProbe(M,part);}catch(error){press={findings:[error.message]};}
  const profiles=[
    {id:'open',name:'Open-face casting',geometry:['Open.stl'],
      evidence:{lift_mm:plan.liftSamples,rigid_overlap_mm3:interference},
      observation:peak>1e-5?`Rigid pull collides with the lip. Peak sampled overlap is ${peak.toFixed(2)} mm³. Flexible release is unmodelled.`:'No overlap at sampled rigid lifts. Flexible release is unmodelled.',
      recommendation:'Consider this if the flat reverse can be a free surface. Review the widest edge and mould flexibility.',
      test:'Check release, tearing at the lip, detail reproduction and reverse-face flatness.'},
    {id:'split',name:'Two-part gravity casting',geometry:['Lower.stl','Upper.stl'],
      evidence:{sampled_clear:audit.sampled_clear,plate_overlap_mm3:audit.plate_overlap_mm3},
      observation:audit.sampled_clear?'Both plates clear the bare master at the sampled lifts. Cavity flow is unmodelled.':'Interference or disconnected tooling detected.',
      recommendation:'First candidate for this medallion when both faces must be defined. Review feed marks and vent positions.',
      test:'Check alignment, leakage, trapped air, release with attached stems and measured shrinkage.'},
    {id:'compression',name:'Compression moulding',geometry:[],
      observation:'No compression tool or load model was generated.',
      recommendation:'Develop a separate closing tool and review the parting line, charge and flash allowance.',
      test:'Have a specialist review the press and tool design. Validate flash, fill uniformity and final dimensions.'},
    {id:'powder',name:'Powder compaction, press and sinter',geometry:[],
      evidence:press,
      observation:press.findings.length?'Pressing along Z raises shape findings. '+press.findings.join('. ')+'.':'No shape findings for pressing along Z at the sampled lifts. Density, press load and sintering are unmodelled.',
      recommendation:'Add a powder layout to a parts plan to derive the die, punches and core rods. Review side walls, level steps and thin sections first.',
      test:'Have a specialist review the tool set and press. Validate green density, ejection, sintered dimensions and strength on trial parts.'},
    {id:'injection',name:'Injection moulding',geometry:[],
      observation:'No injection tool, pressure rating or coupled thermal and flow model was generated.',
      recommendation:'Develop gating, venting, cooling, ejection and material compensation for the selected process.',
      test:'Obtain independent tooling and machine review. Validate filling, release, distortion and dimensions on trial parts.'}
  ].map(p=>({...p,stage:p.geometry.length?'Geometry study':'Planning only',master:plan.master,notice,physical_validation:'untested'}));
  return {open,profiles};
}
