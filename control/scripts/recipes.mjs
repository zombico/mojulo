#!/usr/bin/env node
/**
 * recipes.mjs — the studio's recipes as a folder of JSON files, one per sketch, and back. The text sibling of
 * pack-data / unpack-data: a recipe is a few hundred bytes to a few KB, regenerates on every read, and diffs, so a
 * folder of them can live in a git repository (Claude Code on the web keeps nothing but the repo), be handed over as
 * files, or be uploaded to the next box.
 *
 * Usage (from control/; an install: npx mojulo script recipes):
 *   node scripts/recipes.mjs --list [--offset N]         newest first, refs and titles only
 *   node scripts/recipes.mjs --show <ref>               inspect one editable manifest without exporting or migrating
 *   node scripts/recipes.mjs --out <dir> [--ref <ref>]…   write each sketch as <dir>/<ref>.json (all, or the refs named
 *                                                           and every ref they made: `<ref>-…`, a game's levels)
 *   node scripts/recipes.mjs --in <dir> [--replace]        mint each file's recipe under its own ref; one that already
 *                                                           exists with another recipe is left and reported unless
 *                                                           --replace (a revision, as update_sketch makes)
 * Prints one JSON line.
 *
 * What a file does not carry: folders (a restored sketch lands at the root), uploads and bound meshes (pack-data names
 * them), plans, game projects and every other table (pack-data carries the whole database). Kernels are a
 * compatibility promise over minted recipes, so a recipe written by an older version restores and renders the same.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

export const RECIPE_FORMAT = 'mojulo-recipe-v1';
const REF = /^[A-Za-z0-9_-]{1,128}$/;

/** The refs to write: every ref, or each named ref and the refs it made (`<ref>-…`). Pure. */
export function selectRefs(allRefs, named = []) {
  if (!named.length) return [...allRefs];
  return allRefs.filter((r) => named.some((n) => r === n || r.startsWith(`${n}-`)));
}

/** One sketch as its file's JSON (2-space, newline-terminated, keys in a fixed order). Pure. */
export function recipeFile(sketch, version) {
  return `${JSON.stringify({
    format: RECIPE_FORMAT,
    written_by: version,
    ref: sketch.ref,
    title: sketch.title,
    minted_version: sketch.mintedVersion ?? null,
    manifest: sketch.manifest,
  }, null, 2)}\n`;
}

/** A file's recipe, or throws saying why it is not one. Pure. */
export function parseRecipeFile(text, name = 'file') {
  let doc;
  try {
    doc = JSON.parse(text);
  } catch (err) {
    throw new Error(`${name}: not JSON (${err.message})`);
  }
  if (doc?.format !== RECIPE_FORMAT) throw new Error(`${name}: not a ${RECIPE_FORMAT} file`);
  if (!REF.test(doc.ref || '')) throw new Error(`${name}: ref missing or not a ref`);
  if (typeof doc.title !== 'string' || !doc.title) throw new Error(`${name}: title missing`);
  if (!doc.manifest || typeof doc.manifest !== 'object' || Array.isArray(doc.manifest)) throw new Error(`${name}: manifest missing`);
  return { ref: doc.ref, title: doc.title, manifest: doc.manifest };
}

/** Write the selected sketches to `dir`. `repo` is SketchRepository; `allRefs` every ref in the store. */
export function exportRecipes({ dir, refs = [], allRefs, repo, version }) {
  fs.mkdirSync(dir, { recursive: true });
  const written = [];
  for (const ref of selectRefs(allRefs, refs)) {
    if (!REF.test(ref)) continue;
    const sketch = repo.getByRef(ref);
    if (!sketch) continue;
    fs.writeFileSync(path.join(dir, `${ref}.json`), recipeFile(sketch, version));
    written.push(ref);
  }
  const missing = refs.filter((n) => !written.some((r) => r === n || r.startsWith(`${n}-`)));
  return { dir, written, ...(missing.length ? { missing } : {}) };
}

/** Mint each recipe file in `dir` under its own ref. Files in name order, so a run reads the same twice. */
export function importRecipes({ dir, replace = false, repo }) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const result = { dir, created: [], updated: [], unchanged: [], conflicts: [], skipped: [] };
  for (const file of files) {
    let recipe;
    try {
      recipe = parseRecipeFile(fs.readFileSync(path.join(dir, file), 'utf8'), file);
    } catch (err) {
      result.skipped.push(err.message);
      continue;
    }
    const existing = repo.getByRef(recipe.ref);
    if (!existing) {
      repo.create(recipe);
      result.created.push(recipe.ref);
    } else if (existing.title === recipe.title && JSON.stringify(existing.manifest) === JSON.stringify(recipe.manifest)) {
      result.unchanged.push(recipe.ref);
    } else if (replace) {
      repo.update(recipe);
      result.updated.push(recipe.ref);
    } else {
      result.conflicts.push(recipe.ref);
    }
  }
  for (const key of ['updated', 'unchanged', 'conflicts', 'skipped']) if (!result[key].length) delete result[key];
  if (result.conflicts) result.says = 'these refs hold another recipe here: --replace writes the file\'s over them';
  return result;
}

// Keep discovery cheap. Opening the normal store initializes and migrates it,
// even for a workspace that has never held a sketch.
export async function listRecipes(dbPath, offset = 0) {
  if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('offset must be a nonnegative integer');
  try {
    fs.statSync(dbPath);
  } catch (error) {
    if (error.code === 'ENOENT') return { recipes: [] };
    throw error;
  }
  const { default: Database } = await import('better-sqlite3');
  const db = new Database(dbPath, { readonly: true, fileMustExist: true });
  try {
    const rows = db.prepare('SELECT ref, title FROM sketches ORDER BY id DESC LIMIT 21 OFFSET ?').all(offset);
    return { recipes: rows.slice(0, 20), ...(rows.length > 20 ? { nextOffset: offset + 20 } : {}) };
  } finally {
    db.close();
  }
}

// Local operator CLI, like --list. Use the public manifest rather than the
// compact storage representation. Never create an absent operator database.
export async function showRecipe(dbPath, ref) {
  if (typeof ref !== 'string' || !REF.test(ref)) throw new Error('Expected one recipe ref from --list');
  const { default: Database } = await import('better-sqlite3');
  const { unpackManifest } = await import('../lib/graph/sketch/manifest-store.js');
  const db = new Database(dbPath, { readonly: true, fileMustExist: true });
  try {
    const row = db.prepare('SELECT ref, title, manifest_json FROM sketches WHERE ref = ?').get(ref);
    if (!row) throw new Error('Recipe not found. Check --list in the active home.');
    return { ref: row.ref, title: row.title, manifest: unpackManifest(JSON.parse(row.manifest_json)) };
  } finally {
    db.close();
  }
}

const usage = 'Usage: recipes --list [--offset N]  |  recipes --show <ref>  |  recipes --out <dir> [--ref <ref>]…  |  recipes --in <dir> [--replace]';

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { values, tokens } = parseArgs({
    tokens: true,
    options: {
      help: { type: 'boolean', short: 'h' }, show: { type: 'string' },
      list: { type: 'boolean' }, offset: { type: 'string' },
      out: { type: 'string' }, in: { type: 'string' }, ref: { type: 'string', multiple: true }, replace: { type: 'boolean', default: false },
    },
  });
  if (values.help && process.argv.length === 3) {
    console.log(usage);
    process.exit(0);
  }
  const showing = values.show !== undefined;
  if (values.help || [values.list, showing, values.out, values.in].filter(Boolean).length !== 1 ||
      (showing && (tokens.length !== 1 || !REF.test(values.show))) ||
      (values.list && (values.ref || values.replace || values.out !== undefined || values.in !== undefined)) ||
      (values.offset !== undefined && (!values.list || !/^[0-9]+$/.test(values.offset)))) {
    process.stderr.write(usage + '\n');
    process.exit(2);
  }
  const { registerMojuloLoader } = await import('./register-loader.mjs');
  await registerMojuloLoader();
  const { resolveMojuloPaths } = await import('./mojulo-paths.mjs');
  const invokeCwd = process.env.MOJULO_INVOKE_CWD || process.cwd();
  const { dbPath } = resolveMojuloPaths();
  process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  try {
    if (values.list || showing) {
      const page = showing ? await showRecipe(dbPath, values.show) : await listRecipes(dbPath, Number(values.offset ?? 0));
      await new Promise(resolve => process.stdout.write(JSON.stringify(page) + '\n', resolve));
      process.exit(0);
    }
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    if (values.out) {
      const { getDb } = await import('@/lib/db');
      const { getServerVersion } = await import('@/lib/server-version');
      const allRefs = getDb().prepare('SELECT ref FROM sketches ORDER BY id').all().map((r) => r.ref);
      const out = exportRecipes({ dir: path.resolve(invokeCwd, values.out), refs: values.ref ?? [], allRefs, repo: SketchRepository, version: getServerVersion() });
      process.stdout.write(`${JSON.stringify(out)}\n`);
    } else {
      process.stdout.write(`${JSON.stringify(importRecipes({ dir: path.resolve(invokeCwd, values.in), replace: values.replace, repo: SketchRepository }))}\n`);
    }
    process.exit(0);
  } catch (err) {
    process.stderr.write(`recipes: ${err.message}\n`);
    process.exit(1);
  }
}
