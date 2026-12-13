import { expect, it } from 'vitest';
import { sweep } from '../../../polygonizer/station-loft-detail.js';
import { bindTails, stepTails, poseTails } from './tail-motion.js';

function fixture() {
  const triangles=[1,-1].flatMap(side=>{
    const spine=Array.from({length:7},(_,j)=>[side*(.1+j*.02),-.1-j*.06,1.5-j*.11]);
    const mesh=sweep(spine,[.06,.05,.04,.03,.02,.01],5);
    return mesh.faces.flatMap(f=>f.flatMap(key=>mesh.points[key]));
  });
  const array=new Float32Array([1,2,3,4,5,6,7,8,9,...triangles]);
  const mesh={geometry:{attributes:{position:{array}}}};
  return {mesh,array,binding:bindTails(mesh,[1,121],1)};
}
const pilot=(y,vz=0,heading=0)=>({transform:{pos:[0,y,0],heading},vel:[0,0,vz]});

it('preserves the helmet, both ties, seam copies and segment lengths across a turn',()=>{
  const {binding,array}=fixture(), before=array.slice(), state={};
  for (let f=0;f<40;f++) {
    stepTails(state,pilot(f*.1,-4,f<37?0:Math.PI),f/60,0);
    poseTails(binding,state);
  }
  expect(array.slice(0,9)).toEqual(before.slice(0,9));
  const centres=(r,a)=>[0,1,2].map(k=>r.row.reduce((sum,p)=>sum+a[p.copies[0]+k],0)/r.row.length);
  const length=(r,q,a)=>Math.hypot(...centres(r,a).map((x,k)=>x-centres(q,a)[k]));
  for (const {rings} of binding.locks) {
    const first=Math.min(...rings[0].row.flatMap(p=>p.copies));
    for (const p of rings[0].row) for (const i of p.copies) expect(array.slice(i,i+3)).toEqual(before.slice(i,i+3));
    for (let j=1;j<7;j++) {
      const r=rings[j], prev=j===1 ? {...rings[0],row:rings[0].row.filter(p=>p.copies.some(i=>i<first+90))} : rings[j-1];
      expect(length(r,prev,array)).toBeCloseTo(length(r,prev,before),5);
      for (const p of r.row) for (const i of p.copies) expect(array.slice(i,i+3)).toEqual(array.slice(p.copies[0],p.copies[0]+3));
    }
    expect(centres(rings[6],array)[1]).toBeLessThan(centres(rings[6],before)[1]);
  }
});

it('holds in hitstop, responds independently and resets on teleport',()=>{
  const state={};
  stepTails(state,pilot(0),0,0);
  stepTails(state,pilot(.5),.08,0);
  const copy=structuredClone(state);
  expect(stepTails(state,pilot(.5),.08,0)).toBe(false);
  expect(state).toEqual(copy);
  expect(state.chains[0].links[5].pitch).not.toBe(state.chains[1].links[5].pitch);
  stepTails(state,pilot(20),.1,0);
  expect(state.chains[0].links[5].pitch).toBe(0);
});

it('ignores unrelated hair geometry',()=>{
  const {mesh}=fixture();
  expect(bindTails(mesh,[1,121],7)).toBeNull();
  mesh.geometry.attributes.position.array.fill(0);
  expect(bindTails(mesh,[1,121],1)).toBeNull();
});
