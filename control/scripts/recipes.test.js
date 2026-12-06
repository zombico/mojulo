import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { selectRefs, recipeFile, parseRecipeFile, exportRecipes, importRecipes, RECIPE_FORMAT } from './recipes.mjs';

// A stand-in for SketchRepository: the four calls recipes.mjs makes, over a Map.
function fakeRepo(rows = []) {
  const store = new Map(rows.map((r) => [r.ref, { ...r }]));
  return {
    store,
    getByRef: (ref) => (store.has(ref) ? { ...store.get(ref) } : null),
    create: ({ ref, title, manifest }) => store.set(ref, { ref, title, manifest }),
    update: ({ ref, title, manifest }) => store.set(ref, { ...store.get(ref), title, manifest }),
  };
}

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mojulo-recipes-'));

describe('selectRefs', () => {
  it('takes everything, or each named ref with the refs it made', () => {
    const all = ['g1', 'g1-game', 'g1-level-a', 'g10', 'other'];
    expect(selectRefs(all)).toEqual(all);
    expect(selectRefs(all, ['g1'])).toEqual(['g1', 'g1-game', 'g1-level-a']);
  });
});

describe('recipe files', () => {
  it('round-trip a sketch and refuse what is not one', () => {
    const text = recipeFile({ ref: 'g1', title: 'Fox', mintedVersion: '3.2.0', manifest: { kind: 'gameworld', a: 1 } }, '3.2.1');
    expect(JSON.parse(text)).toMatchObject({ format: RECIPE_FORMAT, written_by: '3.2.1', minted_version: '3.2.0' });
    expect(parseRecipeFile(text)).toEqual({ ref: 'g1', title: 'Fox', manifest: { kind: 'gameworld', a: 1 } });
    expect(() => parseRecipeFile('{', 'x.json')).toThrow(/x.json: not JSON/);
    expect(() => parseRecipeFile(JSON.stringify({ format: 'other' }))).toThrow(/not a mojulo-recipe-v1/);
    expect(() => parseRecipeFile(text.replace('"g1"', '"../up"'))).toThrow(/not a ref/);
  });
});

describe('exportRecipes / importRecipes', () => {
  it('carries a game\'s family to a fresh store, then reads unchanged, conflicts, and replaces on ask', () => {
    const dir = tmp();
    try {
      const from = fakeRepo([
        { ref: 'g1', title: 'Fox', manifest: { kind: 'gameworld' } },
        { ref: 'g1-game', title: 'Fox game', manifest: { kind: 'game' } },
        { ref: 'other', title: 'Mug', manifest: { kind: 'solid' } },
      ]);
      const out = exportRecipes({ dir, refs: ['g1', 'nope'], allRefs: [...from.store.keys()], repo: from, version: 'v' });
      expect(out.written).toEqual(['g1', 'g1-game']);
      expect(out.missing).toEqual(['nope']);
      expect(fs.readdirSync(dir).sort()).toEqual(['g1-game.json', 'g1.json']);

      const to = fakeRepo();
      expect(importRecipes({ dir, repo: to }).created).toEqual(['g1-game', 'g1']);
      expect(importRecipes({ dir, repo: to })).toMatchObject({ created: [], unchanged: ['g1-game', 'g1'] });

      to.store.get('g1').manifest = { kind: 'gameworld', edited: true };
      const conflict = importRecipes({ dir, repo: to });
      expect(conflict.conflicts).toEqual(['g1']);
      expect(to.store.get('g1').manifest.edited).toBe(true);
      expect(importRecipes({ dir, repo: to, replace: true }).updated).toEqual(['g1']);
      expect(to.store.get('g1').manifest).toEqual({ kind: 'gameworld' });

      fs.writeFileSync(path.join(dir, 'junk.json'), '{}');
      expect(importRecipes({ dir, repo: to }).skipped).toEqual(['junk.json: not a mojulo-recipe-v1 file']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
