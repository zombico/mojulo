import {it,expect} from 'vitest';
import {assembly,cartesianDrive,pose,sorter} from './cartesian.js';
const job={pickup:-99,home:0,bins:[{id:'B',x:50,maxWidth:42},{id:'A',x:-10,maxWidth:30}],
 items:[{id:'a',size:[26,25,30],grams:80},{id:'b',size:[40,25,30],grams:75}]};
it('sorts by smallest fitting width independently of station order',()=>{
 const result=sorter(job);
 expect(result.cycles.map(c=>c.bin)).toEqual(['A','B']);
 expect(result.walls.length).toBe(8);
 expect(result.cycles[1].route.at(-1)).toEqual(['return',0,175]);
 expect(result.drive.plan.cuts.find(c=>c.part==='rack').count).toBe(2);
});
it('rejects duplicate IDs, unreachable or overlapping stations and occupied bins',()=>{
 expect(()=>sorter({...job,items:[job.items[0],job.items[0]]})).toThrow(/duplicate/);
 expect(()=>sorter({...job,home:101})).toThrow();
 expect(()=>sorter({...job,pickup:0})).toThrow(/bin/);
 expect(()=>sorter({...job,items:[job.items[0],{...job.items[0],id:'c'}]})).toThrow(/occupied/);
});
it('rejects disconnected or ambiguous assemblies',()=>{
 expect(()=>assembly([{id:'a',joint:'fixed'},{id:'b',joint:'fixed',parent:'c'}])).toThrow();
 expect(()=>cartesianDrive({lead:0})).toThrow();
 expect(()=>pose(cartesianDrive(),{})).toThrow();
});
it('carries pitch and measured tracking error through the drive',()=>{
 for(const teeth of [20,30,40]){
  const drive=cartesianDrive({teeth});
  const q=pose(drive,{x:40,z:8,left:5,right:6});
  expect(q.pulley).toBeCloseTo(2*Math.PI);
  expect(q.screw).toBeCloseTo(-2*Math.PI);
  expect(q.pinion).toBeCloseTo(14/teeth);
  expect(q.leftRack+q.rightRack).toBe(0);
  expect(q.leftRack+q.leftFinger).toBe(-16);
  expect(q.rightRack+q.rightFinger).toBe(17);
 }
});
