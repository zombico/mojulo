import { describe, expect, it } from 'vitest';
import { simulateConcept } from './concept.js';

const model = { initial: { x: 0, y: 1 }, next: { x: 'y', y: ['+', 'x', 'y'] }, steps: 5 };

describe('pure concept worlds', () => {
  it('reads one snapshot per step, independent of rule order, and can continue from any row', () => {
    const source = structuredClone(model);
    const run = simulateConcept(source);
    expect(source).toEqual(model);
    expect(run.trace.map(({ state }) => state.x)).toEqual([0, 1, 1, 2, 3, 5]);
    expect(simulateConcept({ ...model, next: { y: model.next.y, x: 'y' } })).toEqual(run);
    const initial = run.trace[2].state;
    expect(simulateConcept({ ...model, initial, steps: 3 }).trace.at(-1).state).toEqual(run.trace.at(-1).state);
  });

  it('handles a purely logical world and evaluates only the chosen branch', () => {
    const initial = { key: true, locked: true, entered: false };
    const next = { locked: ['not', 'key'], entered: ['or', 'entered', ['not', 'locked']] };
    expect(simulateConcept({ initial, next, steps: 2 }).trace.map(r => r.state.entered)).toEqual([false, false, true]);
    const guarded = { x: ['if', ['>', 'x', 0], ['/', 1, 'x'], 1] };
    expect(simulateConcept({ ...model, next: guarded }).trace[1].state.x).toBe(1);
  });

  it('samples observations without skipping transitions or the final partial interval', () => {
    expect(simulateConcept({ ...model, steps: 0 }).trace).toEqual([{ step: 0, state: model.initial }]);
    const { trace } = simulateConcept({ ...model, every: 3 });
    expect(trace.map(r => r.step)).toEqual([0, 3, 5]);
    expect(trace.at(-1).state).toEqual({ x: 5, y: 8 });
    const large = simulateConcept({ ...model, next: { x: ['+', 'x', 1] }, steps: 10000 });
    expect(large.trace).toHaveLength(101);
    expect(large.trace.at(-1).state.x).toBe(10000);
  });

  it('rejects malformed, non-finite and oversized programs, including errors in unsampled steps', () => {
    for (const invalid of [
      { next: { x: ['constructor', 1, 2] } }, { next: { x: ['+', 1] } },
      { next: { x: ['if', true, 1, 'missing'] } }, { next: { x: true } },
      { next: { z: 1 } }, { initial: { constructor: 0 } }, { initial: { x: Infinity } },
      { steps: 1.5 }, { steps: 10001 }, { steps: 102, every: 1 }, { every: 0 },
      { step: 1 }, { next: { x: Array.from({ length: 18 }).reduce(a => ['+', a, 1], 0) } },
    ]) expect(() => simulateConcept({ ...model, ...invalid })).toThrow();
    expect(() => simulateConcept({ ...model, next: { x: ['min', 1, ['/', 1, 'x']] }, every: 5 }))
      .toThrow(/Step 1, x: Non-finite/);
  });
});
