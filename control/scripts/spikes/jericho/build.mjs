#!/usr/bin/env node
/**
 * HIDDEN JERICHO, THE PROLOGUE'S PAGES — each level of world.json laid as a designed game lays it (gameworld/levels.js:
 * an infiltration level, its opening, its scenes, its script's radio calls) and written as one World page each. A spike:
 * the world is read and laid through the real doors; only the writing of the pages is this script's.
 *
 *   cd control
 *   node scripts/spikes/jericho/build.mjs --out /abs/dir [--hero <ref>] [--garrison name=<ref>,…] [--level <id>] [--world <file>]
 *     [--cast <file> | --no-cast] [--cdn]   (--cdn: three from its CDN, not inlined: the page an artifact host serves)
 *     [--shell [--shell-only] [--levels-at <prefix>]]
 *
 * THE GAME (--shell): the chapters played as one game, in the light shell the runner gives a designed game (runSteps's
 * `game` order, gameworld/runner.js; game/play-shell.js): its title, the chapters in order each opening the next, its
 * menu's look, its end card and its credits, read from the recipe's `credits` (gameworld/credits.js), the studio
 * stamped with the version this run is. Written as `index.html` in the out folder with its score under `assets/` (the
 * runner's cue steps, rendered as export_game renders them) and `credits.json`; each chapter's page is found at
 * `<prefix><level>.html` from it (`--levels-at play/`: the pages in a folder beside it). `--shell-only` writes the shell
 * and its score and no pages (each level is still laid, for its contract).
 *
 * THE CAST (cast.json beside the world, `--cast` another): Coral and the garrison its guards wear, each a ref and the words
 * it was made from (create_character's), and Coral's `moves`: the clips she was made with for her crouch, crawl, climb,
 * vault, roll and throw (infiltration-level.js infiltrationCast `moves`). Every build plays them: a ref the database does not hold (a fresh session,
 * another machine) is made again from its words, once, and remembered for that database (`jericho-cast.json` in its
 * data directory), so a build never falls back to the stand-ins unasked. `--hero` and `--garrison` name others over it;
 * `--no-cast`, the stand-ins. The database is the process's (MOJULO_DATA_DIR, else ~/.mojulo's, as the bins resolve it).
 */
import { register } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const await_ = createRequire(import.meta.url);
register('../../mcp-stdio-loader.mjs', import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2);
const opt = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
// (the cast: read before the database is opened, so its database is a lasting one, as the bins' is)
const castFile = argv.includes('--no-cast') ? null : path.resolve(opt('--cast') ?? path.join(here, 'cast.json'));
const CAST = castFile && fs.existsSync(castFile) ? JSON.parse(fs.readFileSync(castFile, 'utf8')) : null;
if (CAST && !process.env.MOJULO_DATA_DIR) { const { resolveMojuloPaths } = await import('../../mojulo-paths.mjs'); resolveMojuloPaths(); }
if (process.env.MOJULO_DATA_DIR) process.env.SQLITE_PATH ??= path.join(process.env.MOJULO_DATA_DIR, 'mojulo-lite.db');
process.env.SQLITE_PATH ??= ':memory:'; process.env.MOJULO_SEMANTIC_INDEX_DISABLED ??= '1';
const { readGameworld } = await import('../../../lib/graph/gameworld/world.js');
const { gameStages, stageLevelOrder } = await import('../../../lib/graph/gameworld/levels.js');
const { resolveWorldScene } = await import('../../../lib/graph/worlds/world-scene.js');
const { emitThreeWorld } = await import('../../../lib/graph/scene/scene-three.js');
const { levelSheet } = await import('../../../lib/graph/gameworld/sound-sheet.js');
const { cueSheet, levelScore, onScore } = await import('../../../lib/graph/gameworld/cue-sheet.js');
const { seedOfRef } = await import('../../../lib/graph/beats/field-cue.js');

const W = JSON.parse(fs.readFileSync(opt('--world') ? path.resolve(opt('--world')) : path.join(here, 'world.json'), 'utf8')), out = path.resolve(opt('--out', 'jericho'));
const G = readGameworld(W), only = opt('--level');
// THE CAST made sure of: each ref the database holds, else the one made for it before here, else made again now from its
// words (create_character through the bins' door), and remembered
const castRefs = (() => {
  if (!CAST || process.env.SQLITE_PATH === ':memory:') return null;
  // (looked up afresh each time: a fresh database's file is made by the first character made into it)
  const Database = await_('better-sqlite3');
  const has = (ref) => { try { const db = new Database(process.env.SQLITE_PATH, { readonly: true, fileMustExist: true }); const ok = !!db.prepare('SELECT 1 FROM sketches WHERE ref = ?').get(ref); db.close(); return ok; } catch { return false; } };
  const memo = path.join(process.env.MOJULO_DATA_DIR, 'jericho-cast.json'), local = fs.existsSync(memo) ? JSON.parse(fs.readFileSync(memo, 'utf8')) : {};
  const sure = (role, E) => {
    if (has(E.ref)) return E.ref;
    if (local[role] && has(local[role])) return local[role];
    console.log(`jericho: cast ${role} (${E.ref}) is not in ${process.env.SQLITE_PATH}: made again from its words`);
    const r = spawnSync(process.execPath, [path.join(here, '../../mcp-stdio.mjs'), 'call', 'create_character', '--json', JSON.stringify(E.mint)], { cwd: path.join(here, '../../..'), env: process.env, encoding: 'utf8', maxBuffer: 1 << 28 });
    const ref = (r.stdout ?? '').match(/"ref":\s*"([^"]+)"/)?.[1];
    if (!ref) throw new Error(`jericho: the cast's ${role} could not be made again: ${(r.stderr || r.stdout || '').slice(0, 400)}`);
    local[role] = ref; fs.writeFileSync(memo, JSON.stringify(local, null, 2) + '\n');
    return ref;
  };
  return { hero: sure('hero', CAST.hero), garrison: Object.fromEntries(Object.entries(CAST.garrison ?? {}).map(([k, E]) => [k, sure(k, E)])) };
})();
const heroRef = opt('--hero') ?? castRefs?.hero ?? null;
// (and the cast's hero's own moves, the clips it was made with for its crouch, its crawl, its climb, its vault, its roll
// and its throw (cast.json `moves`): played where the hero is the cast's, never on another named over it)
const castMoves = !opt('--hero') && castRefs?.hero && CAST?.hero?.moves ? CAST.hero.moves : null;
// (the garrison: made guards by the names a level's guards wear, `--garrison rifleman=<ref>,sentry=<ref>`)
const guardRefs = opt('--garrison') ? Object.fromEntries(opt('--garrison').split(',').map((p) => p.split('='))) : castRefs?.garrison && Object.keys(castRefs.garrison).length ? castRefs.garrison : null;
if (castRefs) console.log(`jericho: cast ${heroRef} · ${Object.entries(guardRefs ?? {}).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
fs.mkdirSync(out, { recursive: true });
const shell = argv.includes('--shell') || argv.includes('--shell-only'), shellOnly = argv.includes('--shell-only');
// (each level's laid manifest, by its ref: the shell reads its contract from it, as resolveGame reads a stored level's)
const laid = new Map();
for (const st of gameStages(W)) {
  if (only && st.level !== only && !shell) continue;
  // (its sounds and its score, as the runner's are: the world's `sound` on every level, its `music` cue for the level;
  // gameworld/runner.js sheetOf)
  const ref = `${W.id}-level-${st.level}-0`, sheet = levelSheet(G, { manifest: st.manifest ?? null });
  const score = onScore(G) && st.manifest?.audio?.soundtrack === undefined ? levelScore(W, st.level, { sheet: cueSheet(W, { game: seedOfRef(`${W.id}-game`) }) }) : null;
  const audio = sheet || score ? { ...(sheet ?? st.manifest?.audio ?? {}), ...(score ?? {}) } : null;
  const L = stageLevelOrder(G, st, { ref, ...(heroRef ? { heroRef } : {}), ...(guardRefs ? { guardRefs } : {}), ...(castMoves ? { castMoves } : {}), ...(audio ? { audio } : {}) });
  laid.set(ref, { level: st.level, manifest: L.args.manifest });
  if (shellOnly || (only && st.level !== only)) continue;
  // (a level the geocube builds, a stealth level's site, or a building its program builds: in the seventh generation, its
  // form render, its rooms lit by their own lamps and its craft drawn as the shelf draws them)
  const formEra = L.args.manifest.kind === 'geocube' || (L.args.manifest.kind === 'stage' && L.args.manifest.program);
  const { payload } = await resolveWorldScene({ ref, title: L.args.title, manifest: L.args.manifest }, { live: true, ...(formEra ? { era: 'gen-7' } : {}) });
  const html = emitThreeWorld({ ...payload, wireframe: false, walk: true, spin: false, decollide: true, hud: false, ...(argv.includes('--cdn') ? { cdn: true } : { inline: true }) });
  const file = path.join(out, `${st.level}.html`);
  fs.writeFileSync(file, html);
  console.log(`jericho: ${file} (${(html.length / 1e6).toFixed(2)} MB) · ${payload.entities.map((e) => e.id).join(', ')}${(L.laws ?? []).length ? ` · laws ${L.laws.filter((l) => !l.holds).length} advised` : ''}`);
}
if (shell) await writeShell();
process.exit(0);

// THE GAME's shell: the runner's game order (its levels, look, front and credits, its score's cues), resolved over the
// levels laid above and written as the play shell, its score rendered beside it
async function writeShell() {
  const { runSteps } = await import('../../../lib/graph/gameworld/runner.js');
  const { resolveGame } = await import('../../../lib/graph/game/game-resolve.js');
  const { emitShellFor } = await import('../../../lib/graph/game/shell-for.js');
  const { gameCredits } = await import('../../../lib/graph/game/game-credits.js');
  const { parseFieldSpec, mintFieldSpec, fieldCue } = await import('../../../lib/graph/beats/field-cue.js');
  const { renderBeatsOffline } = await import('../../../lib/graph/beats/beats-render.js');
  // (the studio that builds it stamped, as each run stamps it: credits.js `studio`)
  const version = JSON.parse(fs.readFileSync(path.join(here, '../../../package.json'), 'utf8')).version;
  const world = W.credits ? { ...W, credits: { ...W.credits, studio: version } } : W;
  const steps = runSteps(world, { ref: W.id, lookup: () => null });
  const order = steps.find((s) => s.key === 'game')?.order;
  if (!order) throw new Error('jericho: the runner gave this world no game');
  const at = opt('--levels-at', ''), beats = (ref) => `assets/${ref}.wav`;
  const src = (ref) => `${at}${laid.get(ref)?.level ?? ref}.html`;
  // (its score: each cue the runner composes, as create_beats composes it, a sketch the game's music names)
  const cues = new Map(steps.filter((x) => x.key.startsWith('cue-')).map((s) => [s.ref, { key: s.key, manifest: s.order.score ? fieldCue(mintFieldSpec(parseFieldSpec({ score: s.order.score }), { game: true })) : { kind: s.order.kind, title: s.order.title, ...s.order.composition } }]));
  const sketchOf = (ref) => (laid.has(ref) ? { ref, manifest: laid.get(ref).manifest } : cues.has(ref) ? { ref, manifest: cues.get(ref).manifest } : null);
  const resolved = resolveGame({ kind: 'game', ...order }, sketchOf, src, src, beats);
  fs.writeFileSync(path.join(out, 'index.html'), emitShellFor(resolved));
  // (rendered as export_game renders them: the menu's looped, a stinger whole)
  fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
  for (const [ref, c] of cues) fs.writeFileSync(path.join(out, beats(ref)), (await renderBeatsOffline(c.manifest, c.key === 'cue-menu' ? { loop: true } : {})).wav);
  const rolled = gameCredits(resolved.manifest);
  if (rolled) fs.writeFileSync(path.join(out, 'credits.json'), `${JSON.stringify(rolled, null, 2)}\n`);
  console.log(`jericho: ${path.join(out, 'index.html')} · ${resolved.levels.length} chapters · ${rolled ? rolled.roll.map((r) => `${r.role}: ${r.names.join(', ')}`).join(' · ') : 'no credits'}`);
}
