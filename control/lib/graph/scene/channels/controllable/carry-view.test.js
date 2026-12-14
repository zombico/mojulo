import { expect, it } from 'vitest';
import { carryNavigation, carryScript } from './carry-view.js';

const sample = { now: 0, equip: true, item: false, x: 0, y: 0, direction: 0, wheel: 0 };

it('uses the same tap boundary as the selector and leaves item releases alone', () => {
  const read = carryNavigation();
  read(sample);
  expect(read({ now: 199 }).quickCarry).toBe(true);
  read(sample);
  expect(read({ now: 200 }).quickCarry).toBe(false);
  read({ ...sample, equip: false, item: true });
  expect(read({ now: 50 }).quickCarry).toBe(false);
  expect(() => new Function(carryScript())).not.toThrow();
});

it('requires a neutral stick between steps but accepts consecutive wheel ticks', () => {
  const read = carryNavigation();
  const move = arg => read({ ...sample, ...arg }).carryStep;
  expect([move({ y: .8 }), move({ y: .7 }), move({ x: -.9 }), move({}), move({ x: -.8 })]).toEqual([1, 0, 0, 0, -1]);
  expect([move({ wheel: 1 }), move({ wheel: 1 })]).toEqual([1, 1]);
  expect([move({ direction: -1 }), move({ direction: -1 })]).toEqual([-1, 0]);
});

it('cancels on pad loss or interruption and waits for release before reopening', () => {
  const read = carryNavigation();
  read({ ...sample, fromPad: true });
  expect(read({ disconnected: true }).cancelCarry).toBe(1);
  expect(read({ ...sample, cancel: true }).cancelCarry).toBe(1);
  expect(read(sample).cancelCarry).toBe(1);
  read({});
  expect(read(sample).equipHold).toBe(1);
});
