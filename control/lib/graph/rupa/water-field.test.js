import {it,expect} from 'vitest';
import {readEnvironment} from '../era/environment.js';
import {waterField,stepWater,deformBed,impactProfiles} from './water-field.js';
import {displace,surface,launch} from './water-impact.js';
import {localWaterPlan} from '../scene/local-water.js';
import {flow} from './fluid.js';

const plan={west:-25,north:33,cell:.4,nx:26,ny:16,level:1,source:[-24,31,.8],drain:[-17,15,1]};
const make=()=>waterField(plan,new Float64Array(plan.nx*plan.ny).fill(.6),impactProfiles(.4));
it('validates the authoring vocabulary without activating a solver on legacy scenes',()=>{
  expect(readEnvironment({},true)).toMatchObject({seasonCycle:true,water:{simulation:'off'}});
  for(const bad of [null,{rain:1},{water:null},{surfaceMemory:1},{deformation:true},
    {water:{simulation:'local',spray:'max'}},{water:{simulation:'local',cohesion:false}}])
    expect(()=>readEnvironment(bad)).toThrow();
  expect(()=>readEnvironment({seasonCycle:false},true)).toThrow();
});
it('samples a translated patch and matches the immutable Rupa step before drainage',()=>{
  const s=make();
  expect(surface(s,-23,31).z).toBe(1);
  expect(surface(s,0,0)).toBe(null);
  expect(launch(s,-23,31,'stone',4).length).toBeGreaterThan(0);
  expect(displace(s,-23,31,'heavy')).toBeGreaterThan(0);
  const result=flow({...s.field,rock:[]},{seconds:.05});
  stepWater(s);
  expect(s.field.fluid.d).toEqual(result.field.fluid.d);
});
it('preserves the liquid budget through weather, displacement and excavation',()=>{
  const a=make(),b=make();
  for(const s of [a,b]){
    expect(deformBed(s,-22,31)).toBe(true);
    expect(deformBed(s,500,500)).toBe(false);
    expect(s.field.h[5*26+8]).toBeLessThan(.6);
    for(let i=0;i<80;i++)stepWater(s,{rate:1,rain:i<20});
    expect(s.initial+s.input-s.out).toBeCloseTo(s.stored,8);
    expect(s.out).toBeGreaterThan(0);
  }
  expect(a.field.fluid.d).toEqual(b.field.fluid.d);
});
it('places the outlet in plan order and rejects unconnected reaches',()=>{
  const line=[[14,30,1],[14,-30,1]],motion={mouths:[[0,12,0,1]],line};
  const field={nx:160,ny:160,x0:-40,y0:-40,dx:.5,dressing:{motion}};
  const first=localWaterPlan(field,{});
  expect(first.drain[1]).toBe(first.ny-1);
  expect(first.nx*first.ny).toBeLessThanOrEqual(4096);
  line.reverse();
  expect(localWaterPlan(field,{}).drain[1]).toBe(0);
  expect(()=>localWaterPlan({},{})).toThrow(/connected/);
});
it('falls back to the river when a seed has no welded crossing',()=>{
  const motion={line:[[2,20,0],[1,1,-1],[0,-21,-2]],half:2};
  const plan=localWaterPlan({nx:180,ny:160,x0:-40,y0:-40,dx:.5,dressing:{motion}},{});
  expect(plan.strike).toEqual([1,1]);
  expect(plan.fall).toBe(false);
  expect(plan.source[1]).toBeGreaterThan(plan.south);
  expect(plan.drain[1]).toBe(plan.ny-1);
});
it('keeps a northbound river fed from the south without adding a second spring',()=>{
  const motion={line:[[0,-12,2],[0,12,0]],half:1.5,speed:3};
  const plan=localWaterPlan({nx:80,ny:45,x0:-20,y0:-11,dx:.5,dressing:{motion}},{});
  expect(plan.river.upstream).toBe(plan.ny-1);
  expect(plan.rate).toBe(0);
  const bed=Array.from({length:plan.nx*plan.ny},(_,k)=>
    Math.abs(plan.west+k%plan.nx*plan.cell)>1.5?4:plan.river.rows[Math.floor(k/plan.nx)][1]-.5);
  const s=waterField(plan,bed,impactProfiles(plan.cell));
  expect(s.inlets.length).toBeGreaterThan(0);
  expect(s.inlets.every(p=>p.face===3)).toBe(true);
  for(let i=0;i<80;i++)stepWater(s);
  expect(s.input).toBeGreaterThan(0);
  expect(s.initial+s.input-s.out).toBeCloseTo(s.stored,8);
});
