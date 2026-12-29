import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { showRecipe, listRecipes, selectRefs, recipeFile, parseRecipeFile, exportRecipes, importRecipes, RECIPE_FORMAT } from './recipes.mjs';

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

describe('listRecipes', () => {
  it('does not create a database or interpret a bad offset as an empty workspace', async () => {
    const file = path.join(tmp(), 'missing.db');
    expect(await listRecipes(file)).toEqual({ recipes: [] });
    expect(fs.existsSync(file)).toBe(false);
    await expect(listRecipes(file, -1)).rejects.toThrow(/offset/);
  });

  it('pages titles and refs newest first without reading manifest data', async () => {
    const { default: Database } = await import('better-sqlite3');
    const file = path.join(tmp(), 'local.db');
    const db = new Database(file);
    db.exec('CREATE TABLE sketches(id INTEGER PRIMARY KEY, ref TEXT, title TEXT)');
    expect(await listRecipes(file)).toEqual({ recipes: [] });
    const insert = db.prepare('INSERT INTO sketches(ref,title) VALUES (?,?)');
    for (let i = 0; i < 21; i++) insert.run('ref' + i, 'Village');
    db.close();
    const before = fs.readFileSync(file);
    const page = await listRecipes(file);
    expect(page.recipes).toHaveLength(20);
    expect(page.recipes[0]).toEqual({ ref: 'ref20', title: 'Village' });
    expect(page.nextOffset).toBe(20);
    expect(await listRecipes(file, page.nextOffset)).toEqual({ recipes: [{ ref: 'ref0', title: 'Village' }] });
    expect(fs.readFileSync(file).equals(before)).toBe(true);
  });
});

describe('showRecipe', () => {
  it('opens no new store and refuses an invalid or missing reference', async () => {
    const file = path.join(tmp(), 'missing.db');
    await expect(showRecipe(file, '../a')).rejects.toThrow(/recipe ref/);
    await expect(showRecipe(file, 'absent')).rejects.toThrow();
    expect(fs.existsSync(file)).toBe(false);
  });

  it('reads only the exact recipe, expands stored parts and leaves the database unchanged', async () => {
    const { default: Database } = await import('better-sqlite3');
    const file = path.join(tmp(), 'design.db');
    const db = new Database(file);
    db.exec('CREATE TABLE sketches (ref TEXT, title TEXT, manifest_json TEXT)');
    const put = db.prepare('INSERT INTO sketches VALUES (?,?,?)');
    const parts = { arm: { length: 30 } };
    const manifest = { kind: 'layered', plan: { include: [{ name: 'rig', parts }] },
      recipe: { parts: { arm: { $include: 'rig' } } } };
    put.run('bay-2', 'Bay', '{}');
    put.run('bay', 'Bay', JSON.stringify(manifest));
    db.close();
    const before = fs.readFileSync(file);
    await expect(showRecipe(file, 'bay')).resolves.toEqual({
      ref: 'bay', title: 'Bay', manifest: { ...manifest, recipe: { parts } },
    });
    await expect(showRecipe(file, 'ba')).rejects.toThrow(/not found/);
    expect(fs.readFileSync(file)).toEqual(before);
  });
});
