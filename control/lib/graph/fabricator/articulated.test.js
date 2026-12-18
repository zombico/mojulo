import {it,expect} from 'vitest';
import {armTip,solveArm,armSorter,motorScreen} from './articulated.js';
import {pose} from './assembly-motion.js';
const job={pickup:-99,home:0,bins:[{id:'C',x:96,maxWidth:42}],
  items:[{id:'brick',size:[40,32,36],grams:100}]};
it('inverts reachable endpoints and keeps the tool level through the entire cycle',()=>{
 const {arm,cycles}=armSorter(job),c=cycles[0];
 for(const [i,{samples}] of c.motion.entries()){
   for(const [s,e,w] of samples)expect(s+e+w).toBeCloseTo(0,10);
   const [x,z]=armTip(arm,samples.at(-1));
   expect(x).toBeCloseTo(c.route[i][1],8);
   expect(z).toBeCloseTo(c.route[i][2],8);
 }
});
it('rejects reach, singularity and joint limit failures',()=>{
 const {arm}=armSorter(job);
 expect(()=>armSorter({...job,arm:{links:[90,90]}})).toThrow(/Unreachable/);
 expect(()=>solveArm(arm,145,75)).toThrow(/singular/);
 expect(()=>solveArm(arm,0,175,1)).toThrow(/limit/);
});
it('keeps the same mounting and rack offsets through the arm adapter',()=>{
 const {drive}=armSorter(job);
 const q=pose(drive,{shoulder:1,elbow:-1.2,wrist:.2,left:5,right:5});
 expect(q.shoulder).toBe(-1);
 expect(q.leftRack+q.leftFinger).toBe(-16);
 expect(q.rightRack+q.rightFinger).toBe(16);
 expect(q.pinion).toBeCloseTo(7.5/20);
 expect(q.carriage).toBeUndefined();
});
it('screens reductions with loss and reports exhausted stock',()=>{
 const [small,large,none]=motorScreen([.05,4.925,1000]);
 expect(small.reduction).toBe(1);
 expect(large.reduction).toBe(20);
 expect(large.motor.frame).toBe(23);
 expect(none.fail).toBeTruthy();
 expect(()=>motorScreen([1],0)).toThrow();
});
