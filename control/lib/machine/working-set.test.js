import { expect, it } from 'vitest';
import { workingSet } from './working-set.mjs';

const anchor = { power: 3, lock: false };
const sample = (id, recipe) => ({ id, recipe, summary: [id], raw: 'not in the opening' });
const project = {
  anchor, mutable: ['power'], intent: 'Adjust output. Preserve the lock.', source: 'study-v1',
  history: [sample('a', anchor), sample('b', { power: 3, lock: true }), sample('c', { power: 3 })],
  attempts: [sample('d', { ...anchor, power: 8 }), sample('e', { ...anchor, power: 5 })],
};

it('keeps the brief and matching evidence, with every other row recoverable', () => {
  const { view, read } = workingSet(project, { limit: 1 });
  expect(view.intent).toBe(project.intent);
  expect(view.pins.map(x => x.id)).toEqual(['a']);
  expect(view.recent.map(x => x.id)).toEqual(['e']);
  expect(view.catalog.map(x => x.label)).toEqual(['original', 'other', 'other', 'variant', 'variant']);
  expect(JSON.stringify(view)).not.toContain('not in the opening');
  expect(read('b', view.revision)).toEqual(project.history[1]);
  expect(read('d', view.revision)).toEqual(project.attempts[0]);
  expect(() => read('a', 'older')).toThrow();
  expect(() => read('../a', view.revision)).toThrow();
});

it('keeps an address even when no observations fit and checks the original evidence on return', () => {
  const { view } = workingSet(project, { limit: 0 });
  expect(view.pins).toEqual([]);
  expect(view.recent).toEqual([]);
  expect(view.catalog).toHaveLength(5);
  const options = { expected: view.revision };
  expect(workingSet({ ...project, attempts: [] }, options).view.revision).toBe(view.revision);
  for (const edit of [{ intent: 'Switch the lock' }, { source: 'study-v2' }, { mutable: [] },
    { history: project.history.slice(0, 2) }, { anchor: { ...anchor, power: 7 } }]) {
    expect(() => workingSet({ ...project, ...edit }, options)).toThrow('Source changed');
  }
});

it('rejects conflicting IDs, invalid settings and missing edit boundaries', () => {
  expect(() => workingSet({ ...project, attempts: project.history })).toThrow('duplicate');
  expect(() => workingSet({ ...project, mutable: ['missing'] })).toThrow();
  expect(() => workingSet({ ...project, anchor: { power: Infinity } })).toThrow();
  expect(() => workingSet(project, { limit: -1 })).toThrow();
});
