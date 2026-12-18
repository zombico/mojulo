import {expect,it} from 'vitest';
import {rcStep,simulateProfile} from './transient.js';
import {integrationStudy} from './integration.js';
import {bindCandidates,candidates} from './candidates.js';
import {screenLayout,bestLayout} from './packaging.js';
import {DRONE_ODM} from '../craft-shelf/drone-odm.js';
import {d4Pro} from './d4-pro.js';

const source={openV:10,internalOhm:1,maxA:6};
it('matches capacitor charging from 5 V for one time constant',()=>{
  const s=rcStep(source,[],5,.001,.001);
  expect(s.endV).toBeCloseTo(10-5/Math.E,10);
  expect(s.heatJ).toBeCloseTo(.0125*(1-Math.exp(-2)),10);
  expect(s.residualJ).toBeCloseTo(0,12);
  expect(()=>rcStep(source,[],5,0,1)).toThrow();
});
it('counts charge and heats a pack under a known 1 A load',()=>{
  const b={id:'a',loopOhm:0,minV:1,maxV:11,maxA:2};
  const stages=[{name:'on',seconds:10,outputW:{a:9}}];
  const opts={initialSOC:1,capacityAh:1,fullV:10,emptyV:10,ambientC:20,
    farad:.0001,thermalJPerK:10,coolingWPerK:1};
  const run=capacityAh=>simulateProfile({source,branches:[b]},stages,{...opts,capacityAh});
  const s=run(1);
  expect(s.soc).toBeCloseTo(1-10/3600,6);
  expect(s.tempC).toBeCloseTo(21-1/Math.E,4);
  expect(run(.001).reason).toBe('capacity exhausted');
});
it('keeps missing data visible, applies catalog tolerances and preserves the original',()=>{
  const {product}=d4Pro();
  expect(()=>bindCandidates(product,{bogus:candidates.pack})).toThrow();
  const r=integrationStudy();
  expect(product.parts.find(p=>p.id==='pack').massG).toBeUndefined();
  expect(r.dc.totalMassG).toBeNull();
  expect(r.dc.knownMassG).toBeCloseTo(890.9);
  expect(r.checks.seriesPathLimitA).toBe(30);
  expect(r.layouts[0].boxes[0].size).toEqual([47,138,35.5]);
});
it('rejects overlapping and protruding volumes, finds a screened alternative',()=>{
  const {layouts,tested}=integrationStudy();
  expect(layouts[0].issues.length).toBe(2);
  expect(layouts[1].issues).toEqual(['pack:shell']);
  expect(tested).toBe(1287);
  expect(layouts[2].issues).toEqual([]);
  expect(layouts[2].gapMm).toBe(2.5);
  const shell=DRONE_ODM['frame-shell-camera'];
  expect(()=>screenLayout(shell,candidates,{})).toThrow();
  expect(bestLayout(shell,{pack:candidates.pack},[{pack:[0,300,0]}],[1]).best).toBeNull();
});
it('resolves the peak sag, checks convergence and separates the resistance hypotheses',()=>{
  const a=integrationStudy().dynamic,b=integrationStudy({edgeSteps:24,maxStepS:.125}).dynamic;
  expect(a.results[2].flags).toEqual(['camera:undervoltage']);
  expect(Math.abs(b.results[2].minV.camera-a.results[2].minV.camera)).toBeLessThan(.001);
  expect(Math.abs(a.tempC-b.tempC)).toBeLessThan(.001);
  expect(a.residualJ).toBeLessThan(1e-5);
  expect(integrationStudy({resistance:.04}).dynamic.status).toBe('within-model');
});
