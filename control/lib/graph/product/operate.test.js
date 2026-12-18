import {it,expect} from 'vitest';
import {drill} from './d18.js';
import {operate} from './operate.js';
import {thermalStep} from './thermal.js';

it.each([
  [{},'through'],[{charge:0},'empty'],[{trigger:0},'idle'],[{forceN:0},'free'],
  [{clutchNm:.3},'slip'],[{gear:2,wood:'oak',forceN:80},'stall'],[{forceN:1},'partial'],
])('accounts for pack work in %j', (settings,state)=>{
  const r=drill(settings), d=r.drive;
  expect(r.state).toBe(state);
  expect(r.report.results[0].sourceW).toBeCloseTo(d.sourceW,7);
  expect(d.sourceW).toBeCloseTo(d.outputW+d.slipW+d.gearW+d.copperW+d.lineW,8);
  expect(r.cutJ).toBeCloseTo(d.outputW*r.seconds,7);
  expect(d.windingA).toBeLessThanOrEqual(22.000001);
  if(state==='slip') expect(d.slipW).toBeGreaterThan(0);
  if(state==='stall') expect(d.gearRadS).toBe(0);
  if(state!=='partial'&&state!=='through') expect(r.depthMm).toBe(0);
});
it('couples gear, material and charge to the operating point',()=>{
  expect(drill({gear:2}).seconds).toBeLessThan(drill().seconds);
  expect(drill({wood:'oak'}).loadNm).toBeGreaterThan(drill().loadNm);
  expect(drill({charge:.3}).rpm).toBeLessThan(drill().rpm);
  expect(thermalStep(20,20,10,5,0,2)).toBe(24);
});
it('routes three bounded studies and rejects cross-family and invalid settings',async()=>{
  expect((await operate({product:'drone'})).stages).toHaveLength(3);
  expect((await operate({product:'rice-cooker'})).samples).toHaveLength(2);
  expect((await operate({product:'cordless-drill'})).state).toBe('through');
  for(const settings of [{open:1},{gear:0},{charge:NaN},{wood:'steel'},{trigger:2}])
    await expect(operate({product:'cordless-drill',settings})).rejects.toThrow();
  await expect(operate({product:'rice-cooker',settings:{gear:1}})).rejects.toThrow();
});
