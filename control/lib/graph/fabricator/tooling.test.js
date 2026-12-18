import { it, expect } from 'vitest';
import { PROBES, resolve, repertoire } from './index.js';
import { fabricationPlan, planChanges, planModules } from './plan.js';
import { bomOf } from './bom.js';
import { componentGraph, latchPlan } from './print-job.js';
import { mechanicalFit, mountHole, DROP_PINS } from './mech-tables.js';
import { partsIndex } from '../tooling/parts.js';
import { loadManifold } from '../scene/manifold-union.js';
import { quarterTurn } from '../tooling/latch.js';
import { compileMould } from '../tooling/mould-plan.js';
import { packBed } from '../tooling/print-bed.js';

const catchNeed={function:'catch',id:'lid',tags:['quarter-turn','print-only']};

it('preserves ordinary choices, honours print-only throughout the repertoire and keeps unsolved needs visible',()=>{
  expect(resolve({function:'catch'}).strategy).toBe('magnet');
  expect(resolve({function:'catch',tags:['print-only']}).strategy).toBe('snap');
  for(const n of PROBES.filter(p=>p.tags?.includes('print-only')))
    expect(repertoire(n).flatMap(r=>r.parts.filter(p=>p.route==='buy'))).toEqual([]);
  expect(resolve({...catchNeed,host:'wood'}).route).toBe('mint');
  expect(resolve({...catchNeed,loadN:500}).route).toBe('mint');
  expect(resolve({function:'retain',tags:['cross-pin','print-only']} ).route).toBe('mint');
  expect(()=>latchPlan({units:'mm',needs:[{function:'catch'}]})).toThrow(/one printable/);
});

it('preserves diameter and radial conventions and detects fit-only replans',()=>{
  expect(mechanicalFit({fit:'running'})).toEqual({diametral:.3,clearance:.15});
  expect(mechanicalFit({fit:'loose',fitAdd:.2}).clearance).toBeCloseTo(.3);
  expect(mechanicalFit({clearance:.3})).toEqual(mechanicalFit({diametral:.6}));
  expect(()=>mechanicalFit({fit:'slip',clearance:.2})).toThrow();
  expect(()=>mechanicalFit({diametral:.4,fitAdd:.2})).toThrow();
  expect(()=>mechanicalFit({fit:'invented'})).toThrow();
  const a=fabricationPlan({needs:[catchNeed]});
  const b=fabricationPlan({needs:[{...catchNeed,diametral:.8}]});
  expect(planChanges(a,b).needs).toEqual([{need:'lid',toolingChanged:true}]);
  expect(latchPlan(b.tooling[0].request).job).toEqual(b.tooling[0]);
});

it('separates made components from purchases and checks every occurrence',()=>{
  const {plan,job}=latchPlan({units:'mm',needs:[{...catchNeed,count:2}]});
  expect(plan.executors).toEqual(['tooling']);
  expect(plan.bom).toEqual([]);
  expect(planModules(plan)).toEqual([]);
  const graph=componentGraph(plan,job);
  const {lines}=bomOf({fabricate:{plan,executor:'tooling'}});
  expect(lines).toHaveLength(4);
  expect(lines.every(p=>p.kind==='print'&&p.count===2&&p.provenance==='own')).toBe(true);
  expect(partsIndex(graph).occurrences.size).toBe(8);
  graph.instances.pop();
  expect(()=>partsIndex(graph)).toThrow(/identity or count/);
});

it('uses stock hole tables, pin geometry and existing placement for mixed jobs',()=>{
  const plan=fabricationPlan({needs:[catchNeed,
    {function:'mount',tags:['clearance-mount'],size:'M4',grip:5,parts:{into:'foot'},at:[[0,0,5]]},
    {function:'retain',tags:['cross-pin'],pinD:6,grip:22,shaftD:14,parts:{into:'blank'},at:[[10,0,22]]}
  ]});
  expect(plan.executors).toEqual(['scad','tooling']);
  expect(plan.placement.block).toContain('mj_clearance_hole("M4", 5, "normal")');
  expect(plan.placement.block).toContain('mj_pin_hole(6, 22, 0.6)');
  expect(plan.cuts.at(-1).call).toBe('mj_drop_pin(6, 23)');
  expect(DROP_PINS[6].width).toBe(16);
  expect(mountHole('M4')).toBe(4.5);
  expect(plan.tooling[0].mounting.diameter).toBeCloseTo(4.6);
  expect(resolve({function:'retain',tags:['cross-pin'],grip:8,shaftD:8,pinD:8}).route).toBe('mint');
});

it('runs one parts graph through both manufacturing layouts without changing the job',async()=>{
  const {Manifold:M}=await loadManifold();
  const {plan,job}=latchPlan({units:'mm',needs:[catchNeed]});
  const graph=componentGraph(plan,job);
  const {bodies}=quarterTurn(M,job.request);
  const row=(id,at,feed)=>({id,at,ports:{feed,vents:[]}});
  graph.layouts={print:packBed(graph,bodies,{bed:[200,200,200]}),mould:{
    stock:[180,140,20],keys:[],radialGap:.2,endGap:.2,liftSamples:[0,2,15],
    placements:[row('receiver',[-36,-10,-2.5],[-27,0,1,4]),row('cover',[46,-30,1.5],[0,-16,1,-1]),
      row('knob',[45,25,0],[0,12,1,3]),row('pin',[-15,36,3],[9.5,13,1,-2])]}};
  const before=structuredClone(graph);
  const {report}=compileMould(M,graph,bodies);
  expect(report.fabrication.job).toEqual(job);
  expect(report.status).toBe('sampled-clear');
  expect(graph.layouts.print.plateCount).toBe(1);
  expect(graph).toEqual(before);
});
