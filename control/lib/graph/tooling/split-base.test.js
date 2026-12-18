import {it,expect} from 'vitest';
import {loadManifold} from '../scene/manifold-union.js';
import {splitBase,dropOrder} from './split-base.js';
import {composeParts} from './print-bed.js';
import {readMaster,toolingStl} from './mould-io.js';

const wasm=await loadManifold(),M=wasm.Manifold;
const opts={bed:[200,200,200],floor:3};
const pad=M.cube([300,240,3]);
const boss=M.cube([48,40,60]).translate([115,90,0]);
const panel=pad.add(boss);

it('moves both cuts off a raised feature and checks the serialized assembly in world space',()=>{
  const source=panel.translate([-56,8,18]);
  const {design,bodies,order,joints,cuts,check}=splitBase(M,source,opts);
  expect(cuts).toEqual([[166],[133]]);
  expect(design.layouts.print.plateCount).toBe(4);
  expect(new Set(joints.map(j=>j.kind))).toEqual(new Set(['puzzle','dovetail']));
  expect(order).toHaveLength(4);
  for(const {between:[a,b]} of joints)expect(order.indexOf(b)).toBeLessThan(order.indexOf(a));
  const decoded=new Map([...bodies].map(([id,b])=>[id,readMaster(wasm,toolingStl(b))]));
  const rows=composeParts(design,decoded,design.layouts.assembly);
  expect(dropOrder(rows,joints).order).toEqual(order);
  const union=M.union(rows.map(p=>p.body));
  expect(union.subtract(source).volume()).toBeCloseTo(0);
  expect(source.subtract(union).volume()).toBeCloseTo(check.intended_clearance_mm3,1);
});
it('handles an uncut part and swaps joint families for a single seam',()=>{
  expect(splitBase(M,panel,{...opts,bed:[340,260,100]}).joints).toEqual([]);
  const job=splitBase(M,panel,{...opts,bed:[260,200,100],connectors:['puzzle','dovetail']});
  expect(job.joints.map(j=>j.kind)).toEqual(['puzzle']);
});
it('rejects a blocked feature corridor, a hollow tab site and excess height',()=>{
  expect(()=>splitBase(M,panel,{...opts,keepOutXY:[[[0,300]],[]]})).toThrow(/clear grid/);
  const hole=M.cube([5,8,9]).translate([166,33,-1]);
  expect(()=>splitBase(M,panel.subtract(hole),opts)).toThrow(/floor/);
  expect(()=>splitBase(M,panel,{...opts,bed:[200,200,55]})).toThrow(/Height/);
});
it('rejects a cycle and an overhang even when final solids do not intersect',()=>{
  const rows=[{id:'a',body:pad},{id:'b',body:pad.translate([0,0,7])}];
  expect(()=>dropOrder(rows,[{between:['a','b']},{between:['b','a']}])).toThrow(/Cyclic/);
  expect(()=>dropOrder(rows,[])).toThrow(/Blocked/);
});
