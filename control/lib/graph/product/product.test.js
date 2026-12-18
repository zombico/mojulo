import { expect, it } from 'vitest';
import { solveBus, coilStep, loopProbe } from './electrical.js';
import { studyProduct } from './product.js';
import { d4Pro, runD4 } from './d4-pro.js';

const source = {openV:12, internalOhm:.5, maxA:3};
const lamp = {id:'lamp',loopOhm:.5,outputW:16,efficiency:.8,minV:9,maxV:12,maxA:3};

it('balances a 2 A circuit with equal wire and source losses', () => {
  const b = solveBus(source,[lamp]);
  expect(b.status).toBe('within-model');
  expect(b.busV).toBeCloseTo(11,8);
  expect(b.sourceA).toBeCloseTo(2,8);
  expect(b.lossW).toBeCloseTo(8,8);
  expect(b.readings[0].volts).toBeCloseTo(10,8);
  expect(Math.abs(b.residualW)).toBeLessThan(1e-8);
});
it('sums parallel currents and flags limits independently', () => {
  const b = solveBus({...source,internalOhm:0},[lamp,{...lamp,id:'b',maxA:1,minV:12}]);
  expect(b.flags).toEqual(['b:undervoltage','b:overcurrent','source:overcurrent']);
  expect(b.sourceA).toBeCloseTo(2*b.readings[0].amps);
});
it('rejects malformed loads and reports infeasible demand without giving a pass', () => {
  expect(()=>solveBus(source,[lamp,lamp])).toThrow(/ID/);
  expect(()=>solveBus(source,[{...lamp,efficiency:1.01}])).toThrow();
  expect(solveBus(source,[{...lamp,outputW:200}]).status).toBe('unresolved');
});
it('preserves coil current and stored energy across split steps and discharge', () => {
  const args={volts:4,ohm:2,henry:2,seconds:1};
  const a=coilStep(args);
  expect(a.amps).toBeCloseTo(2*(1-Math.exp(-1)),10);
  const b=coilStep({...args,initialA:a.amps});
  const whole=coilStep({...args,seconds:2});
  expect(b.magneticJ).toBeCloseTo(whole.magneticJ,10);
  expect(a.heatJ+b.heatJ).toBeCloseTo(whole.heatJ,10);
  const off=coilStep({...args,volts:0,initialA:b.amps});
  expect(off.magneticJ).toBeCloseTo(b.magneticJ*Math.exp(-2),10);
  expect(off.heatJ+off.magneticJ).toBeCloseTo(b.magneticJ,10);
});
it('checks the axial field analytically and cancels opposing loops before squaring', () => {
  const loop={centerM:0,radiusM:.1,amps:2};
  const b=loopProbe([loop],0,0);
  expect(b.axialT).toBeCloseTo(4*Math.PI*1e-6,14);
  expect(b.joulesPerM3).toBeCloseTo(2*Math.PI*1e-5,12);
  expect(loopProbe([loop],.1,0).axialT).toBeCloseTo(b.axialT/Math.sqrt(8),14);
  expect(loopProbe([loop,{...loop,amps:-2}],0,0).joulesPerM3).toBeLessThan(1e-25);
  expect(()=>loopProbe([loop],0,.1)).toThrow(/filament/);
});
it('retains ODM identity, flags unknown mass and isolates downstream sag', () => {
  const {report:r}=runD4();
  expect(r.bom.find(b=>b.id==='motor-1806').quantity).toBe(4);
  expect(r.totalMassG).toBeNull();
  expect(r.knownMassG).toBe(392);
  expect(r.results.map(s=>s.flags)).toEqual([[],[],['camera:undervoltage']]);
  expect(r.results[2].sourceA).toBeLessThan(24);
  expect(r.energyWh.source).toBeCloseTo(r.energyWh.useful+r.energyWh.loss,8);
});
it('recomputes a changed source and never totals an unresolved profile', () => {
  const {product,stages}=d4Pro();
  product.power.source.internalOhm=.04;
  expect(studyProduct(product,stages).status).toBe('within-model');
  product.power.source.internalOhm=2;
  expect(studyProduct(product,stages).energyWh).toBeNull();
});
it('rejects mechanical cycles, floating loads and missing demands', () => {
  const {product:p,stages:s}=d4Pro();
  const arm=p.instances.find(x=>x.id==='front-left');
  arm.parent='motor-front-left';
  expect(()=>studyProduct(p,s)).toThrow(/assembly/);
  arm.parent='body';
  delete s[0].outputW.camera;
  expect(()=>studyProduct(p,s)).toThrow(/Missing demand/);
  p.power.branches.pop();
  expect(()=>studyProduct(p,s)).toThrow(/Disconnected/);
});
