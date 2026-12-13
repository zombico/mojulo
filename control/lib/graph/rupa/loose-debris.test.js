import {it,expect} from 'vitest';
import {MATTER} from './matter.js';
import {solveLooseDebris,sampleLooseDebris} from './loose-debris.js';
import {vayoEnvelope,vayoPoints} from './vayo.js';

const run=(kind='burst',opts={},material='stone')=>solveLooseDebris(
  vayoEnvelope([1,0,2],{floor:2,n:36,...opts}),vayoPoints,kind,MATTER[material],opts.colliders,5);
it('samples Vayo-driven lift in world space independently of render order',()=>{
  const tracks=run('lift'),q=tracks[0],p=sampleLooseDebris(q,.8);
  expect(tracks).toHaveLength(24);
  expect(p.z).toBeGreaterThan(2.5);
  expect(sampleLooseDebris(q,2.38).z).toBeCloseTo(2+q.radius,2);
  expect(sampleLooseDebris(q,.8)).toEqual(p);
  expect(sampleLooseDebris(q,-1)).toBeNull();
  expect(sampleLooseDebris(q,3)).toBeNull();
  expect(sampleLooseDebris(run('lift',{wind:[14,0]})[0],.8).x).toBeGreaterThan(p.x);
});
it('respects collider faces, gravity and floor clearance',()=>{
  const box={min:[1.55,-5,1],max:[1.77,5,9]};
  const tracks=run('burst',{colliders:[box]});
  expect(tracks).toHaveLength(30);
  for(const q of tracks){
    let right=-Infinity,low=Infinity;
    for(let i=0;i<q.samples.length;i+=4){
      right=Math.max(right,q.samples[i]+q.radius);
      low=Math.min(low,q.samples[i+2]-q.radius);
    }
    expect(right).toBeLessThanOrEqual(1.55001);
    expect(low).toBeGreaterThanOrEqual(1.99999);
  }
  expect(sampleLooseDebris(run('burst',{g:3})[0],.5).z)
    .toBeGreaterThan(sampleLooseDebris(run()[0],.5).z);
});
it('uses material restitution and omits loose rock underwater',()=>{
  const energy=q=>{
    let hit=false,peak=0;
    for(let i=2;i<q.samples.length;i+=4){
      const h=q.samples[i]-2-q.radius;
      if(h<.0001)hit=true;
      if(hit)peak=Math.max(peak,h);
    }
    return peak;
  };
  expect(energy(run('burst',{},'steel')[0])).toBeGreaterThan(energy(run()[0]));
  expect(run('lift',{pools:[{min:[-3,-3,0],max:[4,4,4]}]})).toHaveLength(0);
});
