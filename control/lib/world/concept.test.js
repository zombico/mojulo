import { describe, expect, it } from 'vitest';
import { simulateConcept, inheritConcept, resumeConcept } from './concept.js';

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

describe('question-specific inheritance', () => {
  const request = {
    model: {
      initial: { flag: false, delayed: 1, answer: 0, rate: 2, noise: 7 },
      next: { flag: ['not', 'flag'], answer: ['if', 'flag', 'delayed', 0],
        delayed: ['+', 'answer', 'rate'], noise: ['+', 1, 'noise'] },
      steps: 8, every: 3,
    },
    at: 2, observe: ['answer'], stepUnit: 'day',
    units: { delayed: 'jobs', answer: 'jobs', rate: 'jobs/day' }, assumptions: ['No arrivals'],
  };
  const wire = value => JSON.parse(JSON.stringify(value));

  it('follows conditional and transitive reads through cycles even at an unsampled cut', () => {
    const input = wire(request);
    const { reads, omitted, resume } = inheritConcept(input);
    expect(reads).toEqual({ flag: ['flag'], delayed: ['answer', 'rate'], answer: ['flag', 'delayed'], rate: [] });
    expect(omitted).toEqual(['noise']);
    expect(resume.model.initial).toEqual({ flag: false, delayed: 2, answer: 2, rate: 2 });
    expect(resume.model.next).not.toHaveProperty('noise');
    expect(input).toEqual(request);
    input.model.next.flag[0] = 'bad';
    input.assumptions.length = 0;
    const actual = resumeConcept(wire(resume));
    const full = simulateConcept({ ...request.model, every: 1 });
    expect(actual.trace).toEqual([2, 3, 6, 8].map(step => ({ step, state: { answer: full.trace[step].state.answer } })));
    expect(actual.assumptions).toEqual(request.assumptions);
    expect(actual.units).toEqual({ answer: 'jobs' });
  });

  it('keeps an invariant alone, including the end of the run and its resolved sampling interval', () => {
    const { resume } = inheritConcept({ ...request, observe: ['rate'], at: 8 });
    expect(resumeConcept(resume).trace).toEqual([{ step: 8, state: { rate: 2 } }]);
    const longer = inheritConcept({ ...request, observe: ['rate'], at: 100,
      model: { ...request.model, steps: 205, every: undefined } });
    expect(longer.resume.model.every).toBe(3);
    expect(resumeConcept(longer.resume).trace.slice(0, 2).map(row => row.step)).toEqual([100, 102]);
  });

  it('checks the whole source, even a discarded update that fails after the handoff', () => {
    const bad = wire(request);
    bad.model.next.noise = ['-', 'noise', 1];
    bad.model.next.other = ['/', 1, 'noise'];
    bad.model.initial.other = 0;
    expect(() => inheritConcept(bad)).toThrow(/Step 8, other/);
  });

  it('rejects unknown names, missing meanings, impossible clocks and malformed continuations', () => {
    for (const patch of [{ observe: [] }, { observe: ['flag', 'flag'] }, { observe: ['missing'] },
      { at: 9 }, { at: -1 }, { at: 0.5 }, { units: {} }, { assumptions: [false] }, { stepUnit: '' }, { extra: 1 }])
      expect(() => inheritConcept({ ...request, ...patch })).toThrow();
    const { resume } = inheritConcept(request);
    for (const patch of [{ format: 'future' }, { at: 9999 }, { observe: ['flag'] },
      { model: { ...resume.model, every: undefined } }, { units: { rate: 'items' } }])
      expect(() => resumeConcept({ ...resume, ...patch })).toThrow();
    delete resume.model.initial.rate;
    expect(() => resumeConcept(resume)).toThrow(/Unknown state variable/);
  });
});
