#!/usr/bin/env node
/**
 * STEEL SERPENTS, THE HIDDEN JERICHO PROLOGUE — each level of world.json laid as a designed game lays it (gameworld/levels.js:
 * an infiltration level, its opening, its scenes, its script's radio calls) and written as one World page each. A spike:
 * the world is read and laid through the real doors; only the writing of the pages is this script's.
 *
 *   cd control
 *   node scripts/spikes/jericho/build.mjs --out /abs/dir [--hero <ref>] [--garrison name=<ref>,…] [--level <id>] [--world <file>]
 *     [--cast <file> | --no-cast | --inline-cast] [--cdn]   (--cdn: three from its CDN, not inlined: the page an artifact host serves)
 *     [--rehearse] [--review hold-up --level engineering-lab --treatment espionage|suspense|impact --seed 1127]
 *     [--check] [--shell [--shell-only] [--levels-at <prefix>]]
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
 * it was made from (create_character's), and Coral's `moves`: the clips he was made with for his crouch, crawl, climb,
 * vault, roll and throw (infiltration-level.js infiltrationCast `moves`). Every build plays them: a ref the database does not hold (a fresh session,
 * another machine) is made again from its words, once, and remembered for that database (`jericho-cast.json` in its
 * data directory), so a build never falls back to the stand-ins unasked. `--hero` and `--garrison` name others over it;
 * `--no-cast`, the stand-ins. The database is the process's (MOJULO_DATA_DIR, else ~/.mojulo's, as the bins resolve it).
 */
import { registerMojuloLoader } from '../../register-loader.mjs';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const await_ = createRequire(import.meta.url);
await registerMojuloLoader();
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

const raw = JSON.parse(fs.readFileSync(opt('--world') ? path.resolve(opt('--world')) : path.join(here, 'world.json'), 'utf8')), out = path.resolve(opt('--out', 'jericho'));
const { compileDungeonPages } = await import('../../../lib/graph/gameworld/dungeon-pages.js');
const W = raw.id === 'hidden-jericho' ? compileDungeonPages(raw, JSON.parse(fs.readFileSync(path.join(here, 'prologue.json'), 'utf8'))) : raw;
const rehearsal = argv.includes('--rehearse');
const only = opt('--level', rehearsal ? 'engineering-lab' : null), review = opt('--review', rehearsal ? 'hold-up' : null);
if (rehearsal && (!CAST || only !== 'engineering-lab' || review !== 'hold-up' || opt('--hero') || opt('--garrison'))) throw Error('Rehearsal uses the saved cast for the engineering-lab hold-up');
if (only && !Object.hasOwn(W.levels, only)) throw Error('Unknown level ' + only);
if (review && (!only || argv.includes('--shell') || argv.includes('--shell-only'))) throw Error('Review takes one --level without a shell');
for (const level of Object.values(W.levels)) for (const scene of level.scenes ?? []) for (const beat of scene.beats) {
  if (!beat.exchange) continue;
  if (opt('--treatment')) beat.exchange.treatment = opt('--treatment');
  if (opt('--seed')) beat.exchange.seed = Number(opt('--seed'));
}
const G = readGameworld(W);
// THE CAST made sure of: each ref the database holds, else the one made for it before here, else made again now from its
// words (create_character through the bins' door), and remembered
// Bake the saved cast words straight into the level for portable reviews without a local sketch store.
const inlineCast = CAST && (rehearsal || process.env.SQLITE_PATH === ':memory:' || argv.includes('--inline-cast')) ? new Map() : null;
if (inlineCast) {
  const { packCharacterOrders } = await import('../../../lib/graph/cosmos/packs/index.js');
  for (const [role, { mint }] of Object.entries({ hero: CAST.hero, ...CAST.garrison })) {
    inlineCast.set('inline-' + role, { ...(mint.pack ? packCharacterOrders(mint.pack).mint.args.spec : {}), ...mint.spec });
  }
}
// Check every named role before spending time on a room bake. A custom
// garrison can supply a role absent from the saved cast.
const roles = new Set();
for (const [id, level] of Object.entries(W.levels)) {
  if (only && only !== id) continue;
  const room = level.infiltration;
  if (!room) continue;
  for (const actor of [...(room.guards ?? []), ...(room.lying ?? []), room.backup]) {
    if (actor?.wears) roles.add(actor.wears);
  }
}
const overrides = opt('--garrison') ? Object.fromEntries(opt('--garrison').split(',').map(p => p.split('='))) : {};
if (CAST) for (const role of roles) {
  if (!CAST.garrison?.[role] && !overrides[role]) throw Error('Missing Jericho cast role ' + role);
}
if (argv.includes('--check')) {
  const cast = { source: inlineCast ? 'inline' : CAST ? 'stored' : 'stand-ins', roles: [...roles] };
  console.log(JSON.stringify({ path: G.wcd?.path, laws: G.wcd?.laws, brief: W.gameBrief?.resolved, cast }, null, 2));
  process.exit(0);
}
const castRefs = (() => {
  if (inlineCast) return { hero: 'inline-hero', garrison: Object.fromEntries(Object.keys(CAST.garrison).map(k => [k, 'inline-' + k])) };
  if (!CAST) return null;
  // (looked up afresh each time: a fresh database's file is made by the first character made into it)
  const Database = await_('better-sqlite3');
  const has = (ref) => { try { const db = new Database(process.env.SQLITE_PATH, { readonly: true, fileMustExist: true }); const ok = !!db.prepare('SELECT 1 FROM sketches WHERE ref = ?').get(ref); db.close(); return ok; } catch { return false; } };
  const memo = path.join(process.env.MOJULO_DATA_DIR, 'jericho-cast.json'), local = fs.existsSync(memo) ? JSON.parse(fs.readFileSync(memo, 'utf8')) : {};
  const sure = (role, E) => {
    if (E.ref && has(E.ref)) return E.ref;
    // Recipe-only cast members have no stable sketch ref. Invalidate their cached look when the mint changes.
    const key = E.ref ? role : role + '-' + createHash('sha256').update(JSON.stringify(E.mint)).digest('hex');
    if (local[key] && has(local[key])) return local[key];
    console.log(`jericho: cast ${role} (${E.ref}) is not in ${process.env.SQLITE_PATH}: made again from its words`);
    const r = spawnSync(process.execPath, [path.join(here, '../../mcp-stdio.mjs'), 'call', 'create_character', '--json', JSON.stringify(E.mint)], { cwd: path.join(here, '../../..'), env: process.env, encoding: 'utf8', maxBuffer: 1 << 28 });
    const ref = (r.stdout ?? '').match(/"ref":\s*"([^"]+)"/)?.[1];
    if (!ref) throw new Error(`jericho: the cast's ${role} could not be made again: ${(r.stderr || r.stdout || '').slice(0, 400)}`);
    local[key] = ref; fs.writeFileSync(memo, JSON.stringify(local, null, 2) + '\n');
    return ref;
  };
  return { hero: sure('hero', CAST.hero), garrison: Object.fromEntries(Object.entries(CAST.garrison ?? {}).map(([k, E]) => [k, sure(k, E)])) };
})();
const heroRef = opt('--hero') ?? castRefs?.hero ?? null;
// (and the cast's hero's own moves, the clips it was made with for its crouch, its crawl, its climb, its vault, its roll
// and its throw (cast.json `moves`): played where the hero is the cast's, never on another named over it)
const castMoves = !opt('--hero') && castRefs?.hero && CAST?.hero?.moves ? CAST.hero.moves : null;
// (the garrison: made guards by the names a level's guards wear, `--garrison rifleman=<ref>,sentry=<ref>`)
const guardRefs = { ...castRefs?.garrison, ...overrides };
if (castRefs) console.log(`jericho: cast ${heroRef} · ${Object.entries(guardRefs ?? {}).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
fs.mkdirSync(out, { recursive: true });
const shell = argv.includes('--shell') || argv.includes('--shell-only'), shellOnly = argv.includes('--shell-only');
// (each level's laid manifest, by its ref: the shell reads its contract from it, as resolveGame reads a stored level's)
const laid = new Map();
// The score reads the stages we already laid. A single-level review never builds the entire island.
const stages = gameStages(G, { only: shell ? null : only });
const scoreSheet = !rehearsal && onScore(G) ? cueSheet(G, { game: seedOfRef(`${W.id}-game`), stages }) : null;
for (const st of stages) {
  if (only && st.level !== only && !shell) continue;
  // (its sounds and its score, as the runner's are: the world's `sound` on every level, its `music` cue for the level;
  // gameworld/runner.js sheetOf)
  const ref = `${W.id}-level-${st.level}-0`, sheet = levelSheet(G, { manifest: st.manifest ?? null });
  const score = !rehearsal && onScore(G) && st.manifest?.audio?.soundtrack === undefined ? levelScore(W, st.level, { sheet: scoreSheet }) : null;
  const audio = sheet || score ? { ...(sheet ?? st.manifest?.audio ?? {}), ...(score ?? {}) } : null;
  const L = stageLevelOrder(G, st, { ref, ...(heroRef ? { heroRef } : {}), ...(guardRefs ? { guardRefs } : {}), ...(castMoves ? { castMoves } : {}), ...(audio ? { audio } : {}) });
  if (inlineCast) for (const f of Object.values(L.args.manifest.figures ?? {})) {
    if (!inlineCast.has(f.heroRef)) continue;
    f.hero = inlineCast.get(f.heroRef);
    delete f.heroRef;
  }
  if (review) {
    const m = L.args.manifest, scene = m.play?.scenes?.find(s => s.id === review);
    if (!scene) throw Error('Unknown scene ' + review);
    const previous = m.play.scenes.find(s => 'scene-end:' + s.id === scene.when?.on);
    const hero = m.entities.find(e => e.id === 'hero');
    if (previous?.when.use?.at && hero) hero.transform.pos.splice(0, 2, ...previous.when.use.at.slice(0, 2));
    m.play.scenes = [{ ...scene, when: { start: true } }];
    // A standalone review starts without campaign objectives.
    m.play.scenes[0].if = raw.levels[only].scenes.find(s => s.id === review)?.if;
    delete m.game;
    delete m.calls;
  }
  laid.set(ref, { level: st.level, manifest: L.args.manifest });
  if (shellOnly || (only && st.level !== only)) continue;
  // (a level the geocube builds, a stealth level's site, or a building its program builds: in the seventh generation, its
  // form render, its rooms lit by their own lamps and its craft drawn as the shelf draws them)
  const formEra = L.args.manifest.kind === 'geocube' || (L.args.manifest.kind === 'stage' && L.args.manifest.program);
  const { payload } = rehearsal ? {payload:await (await import('./rehearse.mjs')).rehearse(L.args.manifest)} : await resolveWorldScene({ ref, title: L.args.title, manifest: L.args.manifest }, { live: true, ...(formEra ? { era: 'gen-7' } : {}) });
  const html = emitThreeWorld({ ...payload, wireframe: false, walk: true, spin: false, decollide: true, hud: false, ...(argv.includes('--cdn') ? { cdn: true } : { inline: true }) });
  const file = path.join(out, `${st.level}.html`);
  fs.writeFileSync(file, html);
  console.log(`jericho: ${file} (${(html.length / 1e6).toFixed(2)} MB) · ${payload.entities.filter(e => !rehearsal || !e.id.startsWith('set-')).map((e) => e.id).join(', ')}${(L.laws ?? []).length ? ` · laws ${L.laws.filter((l) => !l.holds).length} advised` : ''}`);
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
