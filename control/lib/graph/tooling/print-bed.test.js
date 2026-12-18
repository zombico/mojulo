import {it,expect} from 'vitest';
import {loadManifold} from '../scene/manifold-union.js';
import {packBed,composeParts} from './print-bed.js';
import {splitPlate,chooseCuts} from './split-plate.js';

const {Manifold:M}=await loadManifold();
const opts={bed:[200,200,200]};
const stock=M.cube([432,54,3]);
const sheet=stock.subtract(M.union([144,288].map(x=>M.cylinder(5,17,17,48).translate([x,27,-1]))));

it('avoids both equal cuts, accounts for the tabs and preserves the solid except for joint clearance',()=>{
  const {design,joints,check}=splitPlate(M,sheet,opts);
  expect(joints).toHaveLength(2);
  expect(joints[0].station).toBeLessThan(joints[1].station);
  for(const {station:x} of joints)for(const c of [144,288])expect(x+9.22<c-17||x-2>c+17).toBe(true);
  expect(joints[1].between).toEqual(['part-02','part-03']);
  expect(check.overlap_mm3).toBeCloseTo(0);
  expect(check.outside_mm3).toBeCloseTo(0);
  expect(check.removed_mm3).toBeCloseTo(check.intended_clearance_mm3);
  expect(check.removed_mm3).toBeGreaterThan(0);
  expect(design.layouts.print.plateCount).toBe(1);
});
it('restores translated Y-oriented sources and spills to another plate',()=>{
  const job=splitPlate(M,sheet.rotate([0,0,90]).translate([-4,35,7]),{bed:[190,140,150]});
  expect(job.axis).toBe('Y');
  expect(job.check.outside_mm3).toBeCloseTo(0);
  expect(job.design.layouts.print.plateCount).toBe(2);
});
it('leaves fitting parts intact and respects reserved intervals',()=>{
  expect(splitPlate(M,M.cube([32,12,6]),opts).joints).toEqual([]);
  const {joints}=splitPlate(M,stock,{...opts,keepOut:[[100,160]]});
  expect(joints.every(j=>j.station<91||j.station>162)).toBe(true);
});
it('rejects impossible dimensions and blocked cuts',()=>{
  expect(()=>splitPlate(M,stock,{...opts,keepOut:[[0,432]]})).toThrow(/seam/);
  expect(()=>splitPlate(M,stock,{bed:[100,100,2]})).toThrow(/height/);
  expect(()=>splitPlate(M,M.cube([432,15,4]),opts)).toThrow(/narrow/);
  expect(()=>chooseCuts(400,150,[],{step:0,reach:7,land:2})).toThrow();
});
it('rotates repeated, off-centre parts and enforces the requested separation',()=>{
  const design={version:1,units:'mm',parts:[{id:'bar'}],instances:['a','b'].map(id=>({id,part:'bar'}))};
  const bodies=new Map([['bar',M.cube([100,20,6]).translate([-22,36,5])]]);
  const layout=packBed(design,bodies,{bed:[60,110,8],gap:10});
  expect(layout.plateCount).toBe(1);
  expect(layout.placements.map(p=>p.yaw)).toEqual([90,90]);
  const parts=composeParts(design,bodies,layout);
  expect(parts.map(p=>p.body.boundingBox().min)).toEqual([[5,5,0],[35,5,0]]);
});
