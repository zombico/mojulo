import { it, expect } from 'vitest';
import { registry, score } from './registry.js';
import { OEM, inventory } from './index.js';
import { effectRequest } from './cues.js';
import { LOOKS } from '../playscape/elements/elements.js';
it('indexes each native effect once, with resolvable compositions', () => {
  const all = registry(),
    ids = new Set(all.map((x) => x.id));
  expect(ids.size).toBe(all.length);
  for (const [kind, names] of Object.entries(inventory()))
    expect(registry({ kind }).map((r) => r.name)).toEqual(names);
  for (const r of registry({ level: 'recipe' })) for (const id of r.layers) expect(ids.has(id)).toBe(true);
  expect(effectRequest({ catalog: { name: 'ward' } }).catalog.map((x) => x.kind)).toEqual(
    expect.arrayContaining(['look', 'swirl', 'sprite', 'print']),
  );
  expect(() => effectRequest({ catalog: {}, who: 'hero' })).toThrow();
  expect(() => registry({ invalid: true })).toThrow();
  expect(LOOKS.ward.refraction).toBeUndefined();
});
it('paces every beat and respects explicit lifetimes', () => {
  for (const recipe in OEM) {
    const args = { recipe, who: 'hero', ...(OEM[recipe].family === 'attack' ? { to: 'foe' } : {}) };
    const b = effectRequest(args).bindings;
    expect(b.map((x) => x.cue)).toEqual(OEM[recipe].layers.map((x) => x.cue));
    let prev = -1;
    b.forEach(({ at, then }, i) => {
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeGreaterThan(prev);
      prev = at;
      expect(then.status?.for).toEqual(score(recipe)[i].seconds);
    });
    for (const { then } of effectRequest({ ...args, duration: 1.8 }).bindings)
      if (then.status) expect(then.status.for).toBe(1.8);
  }
});

it('gives every native ID exactly one annotated home and preserves placement', () => {
  const { oem } = effectRequest({ oem: {} });
  const rows = registry();
  const ids = [];
  expect(new Set(oem.map(x => x.family)).size).toBe(oem.length);
  for (const [i, summary] of oem.entries()) {
    expect(summary.rank).toBe(i + 1);
    expect(summary.note).toBeTruthy();
    const { oem: [detail] } = effectRequest({ oem: { family: summary.family } });
    expect(detail).toMatchObject(summary);
    expect(detail.members).toHaveLength(summary.variants + 1);
    expect(detail.members.filter(m => m.role === 'base').map(m => m.id)).toEqual([summary.base]);
    for (const { role, use, ...row } of detail.members) {
      expect(use).toBeTruthy();
      expect(row).toEqual(rows.find(x => x.id === row.id));
      ids.push(row.id);
    }
  }
  expect(ids.sort()).toEqual(rows.map(x => x.id).sort());
  expect(effectRequest({ oem: { family: 'missing' } }).oem).toEqual([]);
  for (const oem of [null, [], 'ward', { anchor: 'actor' }, { family: 1 }])
    expect(() => effectRequest({ oem })).toThrow();
  expect(() => effectRequest({ oem: {}, recipe: 'ascend' })).toThrow();
});
