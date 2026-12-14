import {it,expect} from 'vitest';
import {contactMatter,contactResponse,sampleContact} from './contact.js';

const solve=(id,closing=6,slip=0)=>contactResponse(contactMatter[id],{closing,slip});
const frame=(r,t,seed=91)=>{
  const points=[];
  sampleContact(r,t,seed,(...args)=>points.push(args));
  return points;
};
it('computes dissipated normal energy and rejects idle, separation and gas',()=>{
  expect(solve('steel',4).energy).toBeCloseTo(6);
  expect(solve('steel',0)).toBeNull();
  expect(solve('steel',-2)).toBeNull();
  expect(solve('air')).toBeNull();
  expect(solve('steel',0,-5).bias).toBeLessThan(0);
  expect(solve('steel',8).count).toBeGreaterThan(solve('steel',2).count);
});
it('maps physical families to distinct contact responses',()=>{
  expect(['steel','glass','concrete','timber','water','sand'].map(id=>solve(id).kind))
    .toEqual(['spark','glint','chip','fiber','drop','grain']);
});
it('samples finite reproducible paths outside the face for every material',()=>{
  for(const id of Object.keys(contactMatter)){
    const r=solve(id);
    if(!r) continue;
    const points=frame(r,.04);
    expect(points.length).toBeGreaterThan(0);
    expect(points.flat().every(Number.isFinite)).toBe(true);
    expect(points.every(p=>p[1]>=0)).toBe(true);
    expect(frame(r,.04)).toEqual(points);
    expect(frame(r,.04,92)).not.toEqual(points);
    expect(frame(r,r.life)).toEqual([]);
    expect(frame(r,-1)).toEqual([]);
  }
});
