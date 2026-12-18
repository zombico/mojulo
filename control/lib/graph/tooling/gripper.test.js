import {it,expect} from 'vitest';
import {gripperStudy,drivePlan,cycle,checkStroke} from './gripper.js';
import {loadManifold} from '../scene/manifold-union.js';

const screened=[40,30,20].map(teeth=>({name:'z'+teeth,teeth,status:'feasible'}));
const report={composer:'pick_gripper_v0',screened,ranking:screened.map(x=>x.name),
  assumptions:{pinion_module_mm:1},requirements:{per_jaw_travel_m:{value:.025}}};
const master={base_size_mm:[100,50,20],jaw_travel_mm:25};
it('preserves simulation rank and filters the swept envelope',()=>{
  const study=gripperStudy(report,master);
  expect(study.rows.map(r=>r.width)).toEqual([60.6,50.6,40.6]);
  expect(study.choice).toBe('z20');
  expect(gripperStudy(report,master,{rackHeight:7}).choice).toBe('z30');
  expect(gripperStudy(report,{...master,base_size_mm:[100,62,20]}).choice).toBe('z40');
  expect(gripperStudy(report,master,{rackTeeth:6}).choice).toBeNull();
  expect(()=>drivePlan(study.rows[0],study.settings)).toThrow(/width/);
});
it('requires consistent dimensions',()=>{
  expect(()=>gripperStudy(report,{...master,jaw_travel_mm:24})).toThrow(/disagree/);
  expect(()=>gripperStudy(report,master,{gap:0})).toThrow(/envelope/);
});
it('uses OEM gear and rack cuts and solves opposed travel',()=>{
  const {rows,settings}=gripperStudy(report,master);
  const plan=drivePlan(rows[2],settings);
  expect(plan.cuts.map(v=>v.part).sort()).toEqual(['rack','spur-gear']);
  for(const row of rows){
    const {path,stroke,error}=cycle(row,settings);
    expect(path.length).toBe(321);
    expect(stroke).toBeCloseTo(25);
    expect(error).toBeLessThan(1e-6);
    expect(path.at(-1).low).toBeCloseTo(path[0].low);
  }
});
it('rejects a collision-free assembly with no meshing teeth',async()=>{
  const wasm=await loadManifold();
  if(!wasm)return;
  const M=wasm.Manifold;
  const {rows,settings}=gripperStudy(report,master);
  const gear=M.cylinder(6,4,4,32),rack=M.cube([20,2,6]),tray=M.cube([1,1,9]).translate([45,0,0]);
  expect(()=>checkStroke(rows[2],settings,{gear,rack,tray})).toThrow(/engagement/);
});
