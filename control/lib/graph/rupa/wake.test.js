import {it,expect} from 'vitest';
import {mountWake} from './wake.js';
import {vayoEnvelope} from './vayo.js';

const at=[0,0,0], wall={min:[-1,1,-.2],max:[1,1.1,2]};
const still={x:0,y:0,z:0};
it('tests precise probe paths without reshuffling the spray',()=>{
  const args={colliders:[wall],n:8,reach:5};
  const {paths,...same}=vayoEnvelope(at,{...args,probes:[[0,2,1],[0,-2,1],[0,6,0]]});
  expect(same).toEqual(vayoEnvelope(at,args));
  expect(paths[0]).toBeNull();
  expect(paths[1].distance).toBeGreaterThan(2);
  expect(paths[2]).toBeNull();
});
it('delays and attenuates reactions, respects shelter, and returns to rest',()=>{
  const [leaf,far,blocked]=[-1,-3,2].map(y=>({kind:'plant',pos:[0,y,.1]}));
  const f=mountWake(vayoEnvelope,[leaf,far,blocked],{colliders:[wall]});
  f.emit(at,1,0);
  expect(f.sample(leaf,.12).y).toBeLessThan(0);
  expect(f.sample(far,.12)).toEqual(still);
  expect(f.sample(blocked,.26)).toEqual(still);
  expect(Math.abs(f.sample(far,.27).y)).toBeLessThan(.25);
  expect(f.sample(leaf,3)).toEqual(still);
});
it('samples all five reactions on the world clock, including paused frames and rewinds',()=>{
  for(const kind of ['plant','cloth','water','loose','dust']) {
    const r={kind,pos:[0,.45,.16]};
    const f=mountWake(vayoEnvelope,[r]);
    f.emit(at,1,1);
    const v=f.sample(r,1.23);
    expect(v).not.toEqual(still);
    expect(f.sample(r,1.23)).toEqual(v);
    expect(f.sample(r,.2)).toEqual(still);
    expect(f.sample(r,1.23)).toEqual(still);
  }
});
it('derives direction from the source, caps overlapping waves and ignores zero',()=>{
  const r={pos:[0,-1,.1],kind:'cloth'};
  const f=mountWake(vayoEnvelope,[r]);
  f.emit(at,0,0);
  expect(f.sample(r,.01)).toEqual(still);
  for(let i=0;i<20;i++) f.emit(at,1,1);
  expect(f.sample(r,1.16).y).toBeGreaterThanOrEqual(-1);
  expect(f.sample(r,1.16).y).toBeLessThan(0);
});
