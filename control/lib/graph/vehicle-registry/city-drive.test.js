import { it, expect } from 'vitest';
import { cityDrive, cabMotion } from './city-drive.js';

it('resolves a body with its brief and bounds suspension travel on a long vehicle', () => {
  const rule = cityDrive('loft:bus|city');
  expect(rule.vehicle).toBe('bus');
  expect(cityDrive('unknown').vehicle).toBe('midsize');
  const e = { mount: { hull: [1.2,6] }, speed: 24, steerAngle: .4, rule }, b = {};
  cabMotion(b,e,.05);
  e.speed = 18;
  cabMotion(b,e,.05);
  expect(b.dive).toBeLessThan(0);
  expect(b.lean).toBeGreaterThan(0);
  expect(Math.abs(b.dive)*6).toBeLessThan(.055);
  e.steerAngle = 0;
  for (let i=0;i<40;i++) cabMotion(b,e,.05);
  expect(b.lean).toBeCloseTo(0,6);
  expect(b.dive).toBeCloseTo(0,6);
});
