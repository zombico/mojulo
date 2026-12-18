import { it, expect } from 'vitest';
import { loadManifold } from '../scene/manifold-union.js';
import { compileMould, compilePowderDie } from './mould-plan.js';
import { readMaster, toolingStl } from './mould-io.js';
import { partsIndex, placements } from './parts.js';

const design = {
  version:1, units:'mm',
  parts:[{id:'pad'}],
  instances:[{id:'A',part:'pad'},{id:'B',part:'pad'}],
  layouts:{
    assembly:{placements:[{id:'A',at:[0,0,0]},{id:'B',at:[0,0,5]}]},
    mould:{
      stock:[70,50,12], keys:[[26,18,2,-1,3]], radialGap:.2, endGap:.25, liftSamples:[0,.5,2,4],
      placements:[{id:'B',at:[15,0,0],yaw:90},{id:'A',at:[-15,0,0],yaw:-90}],
      ports:[{part:'pad',feed:[4,0,1,1],vents:[[-3,0,.5,1]]}],
    },
  },
};
it('derives counts independently of layout order and does not mutate the design',async()=>{
  const original=structuredClone(design);
  const wasm=await loadManifold(), M=wasm.Manifold;
  const body=readMaster(wasm,toolingStl(M.cube([14,8,4],true)));
  const {report}=compileMould(M,design,new Map([['pad',body]]));
  expect(report.bom).toEqual([{part:'pad',quantity:2}]);
  expect(report.status).toBe('sampled-clear');
  expect(report.ports.map(p=>[p.owner,p.cut[1]])).toEqual([['B',4],['B',-3],['A',-4],['A',3]]);
  expect(placements(partsIndex(design), design.layouts.assembly.placements)[1].at).toEqual([0,0,5]);
  expect(design).toEqual(original);
  expect(body.volume()).toBeCloseTo(448);
});
it('supports a single instance and instance-local port overrides',async()=>{
  const d=structuredClone(design);
  d.instances.shift();
  d.layouts.mould.placements.pop();
  d.layouts.mould.placements[0].ports={feed:[0,0,1,1],vents:[]};
  const {Manifold:M}=await loadManifold();
  const {report}=compileMould(M,d,new Map([['pad',M.cylinder(6,7,7,48,true)]]));
  expect(report.ports).toHaveLength(1);
  expect(report.audit.cavities).toBe(1);
});
it('rejects ambiguous units, unresolved instances and incomplete placements',()=>{
  expect(()=>partsIndex({...design,units:'in'})).toThrow(/mm/);
  expect(()=>partsIndex({...design,instances:[{id:'C',part:'bad'}]})).toThrow(/unknown part/);
  const index=partsIndex(design);
  const [p]=design.layouts.mould.placements;
  expect(()=>placements(index,[p,p])).toThrow(/duplicate/);
  expect(()=>placements(index,[p])).toThrow(/Missing placement/);
  expect(()=>placements(index,[{...p,yaw:NaN}])).toThrow(/finite/);
});
it('rejects a broken split, a buried key socket and an unbound body',async()=>{
  const {Manifold:M}=await loadManifold();
  const b=new Map([['pad',M.cube([14,8,4],true)]]);
  expect(()=>compileMould(M,design,new Map())).toThrow(/Invalid master/);
  const d=structuredClone(design);
  d.layouts.mould.placements[0].at[2]=4;
  expect(()=>compileMould(M,d,b)).toThrow(/split/);
  d.layouts.mould.keys=[[26,18,2,-1,12]];
  expect(()=>compileMould(M,d,b)).toThrow(/stock/);
});
it('rejects invalid files and multiple disconnected parts in one definition',async()=>{
  const wasm=await loadManifold(), cube=wasm.Manifold.cube([5,5,5]);
  expect(()=>readMaster(wasm,Buffer.from('bad'))).toThrow(/STL/);
  expect(()=>readMaster(wasm,toolingStl(cube.add(cube.translate([10,0,0]))))).toThrow(/connected/);
});
it('compiles the powder layout from the same parts list and leaves the design alone',async()=>{
  const d=structuredClone(design);
  d.layouts.powder={die:[80,50,30],clearance:.02,liftSamples:[0,.5,2,8],powder:{apparent:3,green:6.9,pressure:600},
    placements:[{id:'A',at:[-18,0,0]},{id:'B',at:[18,4,0],yaw:90}]};
  const original=structuredClone(d);
  const {Manifold:M}=await loadManifold();
  const bodies=new Map([['pad',M.cube([14,8,4],true)]]);
  const {report,tool}=compilePowderDie(M,d,bodies);
  expect(report).toMatchObject({process:'powder compaction',status:'sampled-clear',bom:[{part:'pad',quantity:2}],physical_validation:'untested'});
  expect(report.punches.map(p=>[p.file,p.owner])).toEqual([['upper-1','A'],['lower-1','A'],['upper-2','B'],['lower-2','B']]);
  expect(report.punches[0]).not.toHaveProperty('body');
  expect(tool.punches[0].body.volume()).toBeGreaterThan(0);
  expect(report.audit.cavities[1]).toMatchObject({centre_mm:[expect.closeTo(18),expect.closeTo(4)],fill_mm:expect.closeTo(9.2)});
  expect(report.audit.load_centre_mm).toEqual([expect.closeTo(0),expect.closeTo(2)]);
  expect(report.audit.press_kN).toBeCloseTo(2*14*8*.6);
  expect(d).toEqual(original);
  const bad=change=>{const c=structuredClone(d);change(c.layouts.powder);return ()=>compilePowderDie(M,c,bodies);};
  expect(bad(p=>{p.placements[0].at[2]=1;})).toThrow(/use z 0/);
  expect(bad(p=>{p.powder.green=2;})).toThrow(/green above apparent/);
  expect(bad(p=>{p.sizeChange={sinter:-3};})).toThrow(/fractions/);
  expect(bad(p=>{p.die=[80,50];})).toThrow(/die/);
  expect(()=>compilePowderDie(M,design,bodies)).toThrow(/Missing powder layout/);
});
