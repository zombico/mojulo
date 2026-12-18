import { it, expect } from 'vitest';
import { screenInterface, screenJoint } from './joint-fit.js';

const face={id:'drive',thread:'M5',pitchMm:36,deg:[-15,15,45],holeMm:5.5,
  headMm:8.5,plateMm:8,lengthMm:12,depthMm:6.5};
it('screens wraparound gaps and blind threads with stock clearance',()=>{
  expect(screenInterface(face)).toMatchObject({count:3,flags:[],reserveMm:2.5,engagementMm:4});
  expect(screenInterface({...face,deg:[-1,359],lengthMm:16,holeMm:5}).flags)
    .toEqual(['head-interference','check-clearance','check-length']);
  expect(()=>screenInterface({...face,deg:[NaN]})).toThrow();
});
it('keeps packaging and duty screening distinct from approval',()=>{
  const part={ratedNm:40,peakNm:120,ratedRpm:167,diameterMm:120,interfaces:[face]};
  const duty=[{peakNm:95,rmsNm:48,peakRpm:6},{peakNm:125,rmsNm:26,peakRpm:170,fallS:4}];
  const report=screenJoint(part,duty,86);
  expect(report.status).toBe('review');
  expect(report.radialGrowthMm).toBe(17);
  expect(report.trials[0].flags).toContain('rms-above-rating');
  expect(report.trials[1].flags).toEqual(['fall','peak-exceeded','check-overload-duration','check-speed']);
  expect(()=>screenJoint(part,[],86)).toThrow();
});
