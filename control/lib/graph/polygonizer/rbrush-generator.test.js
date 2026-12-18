import {it,expect} from 'vitest';
import {expandRBrush} from './rbrush-generator.js';
import {sweepToFaces} from './sweep-faces.js';

const field={id:'wind',at:[0,0,0],height:4,radius:1,turns:.15,lift:1,seed:12};
const gen={id:'cage',form:'coil',field:'wind'};
const run=(g={},f={})=>expandRBrush({rbrush:[{...gen,...g}],taijiFields:[{...field,...f}]}).sweeps;
it('uses the declared current and mirrors centre lines without changing the original',()=>{
  const plain={sweeps:[]};
  expect(expandRBrush(plain)).toBe(plain);
  const a=run(),b=run({},{chirality:'left'});
  expect(run({field})).toEqual(a);
  for(const [i,s] of a.entries()) {
    expect(b[i].brush.hand).toBe(-1);
    expect(s.brush.hand).toBe(1);
    s.path.forEach(([x,y,z],j)=>{
      expect(b[i].path[j][0]).toBeCloseTo(x);
      expect(b[i].path[j][1]).toBeCloseTo(-y);
      expect(b[i].path[j][2]).toBe(z);
    });
  }
  expect(run({},{shear:1})).not.toEqual(a);
  expect(run({},{seed:2})[0].path).not.toEqual(a[0].path);
});
it('lands both child inlets on the parent tip, keeps ids stable and builds capped faces',()=>{
  const f={branches:[{axis:[-1,0,1],chirality:'left'},{axis:[1,0,1]}]};
  const parts=run({form:'bloom',ribs:2,brush:'fluted-glass'},f);
  expect(new Set(parts.map(p=>p.id)).size).toBe(6);
  for(let i=2;i<6;i++)expect(parts[i].path[0]).toEqual(parts[i%2].path.at(-1));
  expect(parts[2].brush.hand).toBe(-1);
  for (const p of parts) {
    const faces=sweepToFaces(p);
    expect(faces.length).toBeGreaterThan(1000);
    expect(faces.every(f=>f.corners.flat().every(Number.isFinite))).toBe(true);
  }
});
it('limits cost and rejects bad controls before mint',()=>{
  for(const bad of [{ribs:0},{form:'oops'},{thickness:-1},{typo:1},{field:'unknown'},{field:{follow:'hero'}},{field:{...field,lift:0}},{field:{...field,turns:4,height:20}},{brush:'unknown'}])
    expect(()=>run(bad)).toThrow();
  expect(()=>run({ribs:16},{branches:[{axis:[1,1,1]},{axis:[0,0,1]}]})).toThrow(/32/);
  expect(()=>expandRBrush({rbrush:[gen],taijiFields:[field],lathes:[{id:'cage-0-0'}]})).toThrow(/collision/);
});

it('uses axial pitch in recipe units without modifying the source flow',()=>{
  const a=run({pitch:2,ribs:1,variation:0});
  const b=run({pitch:20,ribs:1,variation:0},{radius:10,height:40,lift:5,turns:2,shear:.7});
  expect(a[0].path).toHaveLength(41);
  expect(a[0].path[20][0]).toBeCloseTo(a[0].path[0][0],8);
  expect(a[0].path[20][2]).toBeCloseTo(2);
  expect(b[0].path.length).toBe(a[0].path.length);
  a[0].path.forEach((p,i)=>p.forEach((x,j)=>expect(b[0].path[i][j]).toBeCloseTo(x*10,8)));
  expect(b[0].radius).toBeCloseTo(a[0].radius*10,8);
  const left=run({pitch:2},{chirality:'left'});
  expect(left[0].path[5][1]).toBeLessThan(0);
  for(const pitch of [0,-1,Infinity,.001])expect(()=>run({pitch})).toThrow(/pitch/);
});
