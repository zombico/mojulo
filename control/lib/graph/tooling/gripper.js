import {fabricationPlan} from '../fabricator/plan.js';
import {solveMechanism} from '../scad/mechanism.js';

// The carriage model in the pick composer has a single opposed drive.
// Reuse the same task dimensions for both the screen and the mechanism.
export function gripperStudy(report,model,options={}) {
  if(report?.composer!=='pick_gripper_v0'||!Array.isArray(report.ranking)||!Array.isArray(report.screened))
    throw Error('Expected pick_gripper_v0 composer report');
  const {base_size_mm:base,jaw_travel_mm:travel}=model;
  const {rackHeight=8,rackTeeth=20,face=6,wall=2,gap=.3,floor=2.4,axle=6,backlash=.24}=options;
  const m=report.assumptions.pinion_module_mm;
  if(!Array.isArray(base)||base.length!==3||![...base,travel,m,wall,gap,floor,face,axle,rackHeight].every(v=>Number.isFinite(v)&&v>0)
    || !Number.isSafeInteger(rackTeeth)||rackTeeth<2 || !Number.isFinite(backlash)||backlash<0||backlash>=m)
    throw Error('Invalid gripper envelope');
  if(Math.abs(report.requirements.per_jaw_travel_m.value*1000-travel)>1e-6)
    throw Error('Report and master jaw travel disagree');
  const rackLength=Math.PI*m*rackTeeth;
  const length=rackLength+travel+2*(gap+wall),height=floor+face;
  const rows=report.ranking.map(name=>{
    const design=report.screened.find(d=>d.name===name);
    const z=design?.teeth;
    if(design?.status!=='feasible'||!Number.isSafeInteger(z)||z<17||z%2||rackTeeth%2||rackHeight<=1.25*m)
      throw Error('Expected screened design with supported even tooth counts');
    const radius=m*z/2;
    const span=2*(radius+rackHeight),width=span+2*(gap+wall);
    const flags=[];
    if(width>base[1])flags.push('width');
    if(length>base[0])flags.push('stroke');
    if(height>base[2])flags.push('height');
    if((rackLength-travel)/2 < Math.PI*m)flags.push('end engagement');
    if(axle+2*gap>=2*(radius-1.25*m))flags.push('axle');
    const force=report.robustness?.[name]?.peak_grip_N_range;
    return {name,z,radius,span,width,length,height,sideMargin:(base[1]-width)/2,flags,peakRangeN:force??null};
  });
  return {rows,choice:rows.find(v=>!v.flags.length)?.name??null,
    settings:{base,travel,rackLength,m,rackHeight,rackTeeth,face,wall,gap,floor,axle,backlash},
    notice:'Simulation and transmission fit only. Servo, shaft interface, jaw attachments, guide friction, tolerances and loads need separate checks.'};
}

export function drivePlan(row,s) {
  if(row.flags.length)throw Error('Failed packaging screen: '+row.flags.join(', '));
  const plan=fabricationPlan({host:'printed',tags:['print-only'],needs:[
    {id:'drive',function:'transmit',tags:['twin-rack'],axes:'linear',pinionTeeth:row.z,
      module:s.m,rackTeeth:s.rackTeeth,rackHeight:s.rackHeight,face:s.face,bore:s.axle+2*s.gap,backlash:s.backlash}
  ]});
  if(plan.needs[0].strategy!=='twin-rack')throw Error('Missing opposed drive');
  return plan;
}

export function cycle(row,s) {
  const r=row.radius,deg=s.travel/2/r*180/Math.PI;
  const slide={type:'prismatic',axis:[1,0,0]};
  const mech={joints:{gear:{type:'revolute',center:[0,0,0],axis:[0,0,1]},low:slide,high:slide},
    couplings:['low','high'].map(b=>({type:'rack',a:'gear',b,r})),
    drive:{part:'gear',from:-deg,to:deg,mode:'swing'}};
  const side=y=>({min:[-1,y,-1],max:[1,y,1]});
  const samples=2*Math.max(50,Math.ceil(20*s.travel/(Math.PI*s.m)));
  const solved=solveMechanism(mech,{bounds:{low:side(-r),high:side(r)},samples});
  if(solved.lock||solved.samples.length!==samples+1)throw Error('Locked or incomplete cycle');
  const path=solved.samples.map(v=>v.q);
  const stroke=path[samples/2].low-path[0].low;
  const error=Math.max(...path.map(q=>Math.max(Math.abs(q.low+q.high),Math.abs(q.low-r*q.gear))));
  if(!Number.isFinite(error+stroke)||error>1e-6||Math.abs(stroke-s.travel)>1e-6)throw Error('Opposed travel check failed');
  return {mech,path,stroke,error};
}

// Constant-section straight teeth. The centre slice is representative through
// the working face. Check against actual reloaded meshes, not pitch circles.
export function checkStroke(row,s,{gear,rack,tray}) {
  const {mech,path,stroke,error}=cycle(row,s);
  const wheel=gear.slice(s.face/2),bar=rack.slice(s.face/2),frame=tray.slice(s.floor+s.face/2);
  let maxArea=0,contacts=0,minProbe=Infinity;
  if(![wheel,bar,frame].every(c=>c.area()>0))throw Error('Missing working section');
  const reverse=bar.rotate(180);
  for(const q of path) {
    const g=wheel.rotate(90+q.gear*180/Math.PI);
    const a=bar.translate([q.low,-row.radius-s.rackHeight]);
    const b=reverse.translate([q.high,row.radius+s.rackHeight]);
    for(const [u,v] of [[a,g],[b,g],[a,b],[a,frame],[b,frame],[g,frame]]) {
      const hit=u.intersect(v),area=hit.area();
      if(!Number.isFinite(area))throw Error('Invalid cross section');
      maxArea=Math.max(maxArea,area);
      if(area>1e-5)contacts++;
      hit.delete();
    }
    // Hold the gear still and deliberately misalign each rack in both
    // directions. Reject a free-running gap even if every collision test passes.
    for(const rail of [a,b])for(const dx of [-s.m/2,s.m/2]){
      const probe=rail.translate([dx,0]),hit=probe.intersect(g);
      minProbe=Math.min(minProbe,hit.area());
      hit.delete();probe.delete();
    }
    g.delete();a.delete();b.delete();
  }
  reverse.delete();wheel.delete();bar.delete();frame.delete();
  if(contacts)throw Error('Transmission interference at '+contacts+' pair samples, peak '+maxArea+' mm²');
  if(!(minProbe>1e-6))throw Error('Missing tooth engagement or excessive clearance');
  return {probeOffset_mm:s.m/2,minProbeArea_mm2:minProbe,mech,samples:path.length,stroke_mm:stroke,maxRelationError_mm:error,maxOverlap_mm2:maxArea};
}
