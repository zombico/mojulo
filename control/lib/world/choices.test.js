import { describe, expect, it } from 'vitest';
import { rehearseChoices } from './choices.js';

const rules = {
  actions: '.B', initial: { x: 0, ready: false, hidden: 7 },
  next: { x: ['+', 'x', ['if', 'ready', 'action', 0]], ready: true },
  see: ['x', 'ready'], win: ['>=', 'x', 1], lose: ['and', ['>=', 'turn', 2], ['<', 'x', 1]],
};
const trial = { at: 'gate', keys: '.B.' };
const play = { rules, locations: { gate: {}, pit: { x: -1 } }, trials: [trial] };

describe('Player choices in a concept world', () => {
  it('resets per tape, reads old state and stops on the first new-state ending', () => {
    const batch = { ...play, trials: [{ ...trial, at: 'pit' }, trial, { ...trial, keys: 'B' }, trial] };
    const { results } = rehearseChoices(batch);
    expect(results.map(r => r.outcome)).toEqual(['loss', 'win', 'open', 'win']);
    expect(results[1].turn).toBe(2);
    expect(results[1].trace).toEqual([{ x: 0, ready: false }, { x: 0, ready: true }, { x: 1, ready: true }]);
    expect(results[2].trace.at(-1).x).toBe(0);
    expect(results[1]).toEqual(results[3]);
    expect(rehearseChoices(batch).results).toEqual(results);
  });
  it('allows an ending on the final decision', () => {
    const last = { ...play, rules: { ...rules, lose: false }, trials: [
      { ...trial, keys: '.'.repeat(24) }, { ...trial, keys: '.'.repeat(23) + 'B' },
    ] };
    expect(rehearseChoices(last).results.map(r => r.outcome)).toEqual(['timeout', 'win']);
  });
  it('rejects unknowns, wrong types, over-budget inputs and ambiguous outcomes', () => {
    for (const change of [{ actions: 'XX' }, { initial: { ...rules.initial, action: 1 } },
      { win: true, lose: true }, { win: 1 }, { see: ['absent'] }, { next: { turn: 2 } },
      { next: { x: ['/', 1, 0] } }, { next: { x: 'future' } }])
      expect(() => rehearseChoices({ ...play, rules: { ...rules, ...change } })).toThrow();
    for (const change of [{ locations: { gate: { ready: 1 } } }, { trials: [] }, { locations: {} },
      { trials: Array(13).fill(trial) }, { trials: [{ ...trial, keys: 'X' }] },
      { trials: [{ ...trial, keys: '.'.repeat(25) }] }, { ref: 'save' }])
      expect(() => rehearseChoices({ ...play, ...change })).toThrow();
  });
});
