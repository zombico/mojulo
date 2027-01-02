#!/usr/bin/env node
// test:changed — the tests a change needs, picked off the import graph (scripts/test-graph.mjs), not the whole suite.
//
//   npm run test:changed                         the uncommitted change (staged, unstaged, untracked)
//   npm run test:changed -- --since <ref>        and every commit since <ref> (a branch: --since origin/1023-consolidated)
//   npm run test:changed -- --depth 2            reach further up the graph (default 1: the tests that import a changed
//                                                module; 2 adds those of its importers: a branch's check before a merge)
//   npm run test:changed -- --list               say what would run, run nothing
//   npm run test:changed -- --files a.js,b.js    as if these files had changed (paths relative to control/)
//
// What runs, for the changed files:
//   - every test file within `depth` import hops of a changed module (1, the default: the tests that import it; 2:
//     those that import a module that imports it), and a changed test file itself;
//   - every byte pin (*.char.test.js, *.trace.test.js) the change reaches at any depth: the emission contract;
//   - the deep sweeps (*.deep.test.js) among those, under the deep config; the e2e suites among those are named, not
//     run (CI runs that tier);
//   - a source a module reads as TEXT (inlined into a page, scanned for its keys) counts as a change to that reader
//     (TEXT_READERS); a guard test (test-changed.test.js) fails when a module starts reading files beside it and is
//     declared neither there nor in DATA_READERS;
//   - a changed data file (a card, a table, a kernel in another language) runs the tests in its folder;
//   - a changed config (package.json, a vitest config, next.config) runs the critical tier instead: the graph cannot
//     say what a config reaches.
// Prose (the changelog and its theme files, docs, a README) runs nothing. The whole suite, the deep tier and e2e run in CI.
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONTROL, importGraph, testsReaching, isTest } from './test-graph.mjs';

/** Sources read as text, and the modules (or tests) that read them: a change to one is a change to its readers. */
export const TEXT_READERS = Object.freeze([
  { reads: /^lib\/machine\/(.*\.html|execution\.json|snapshot\.br\.txt|model\.mjs|operations\.mjs|inspector\.js)$/, by: ['lib/machine/command.mjs'], why: 'the machine inspector includes its operating code and recording' },
  { reads: /^lib\/mcp\/relationships\/.*\.md$/, by: ['lib/mcp/relationships/index.js'], why: 'the relation index reads the shipped cards' },
  { reads: /^lib\/mcp\/starts\.md$/, by: ['lib/mcp/starts.js'], why: 'the orientation menu reads the shipped starts' },
  { reads: /^lib\/(prime-world\/(lineage|manual|inherit|refresh)\.mjs|graph\/(views\/science\/mechanics-view|worlds\/motion-vocabulary|polygonizer\/station-loft)\.js)$/, by: ['lib/prime-world/evidence.mjs'], why: 'preview evidence fingerprints the active implementations' },
  { reads: /^(lib\/world\/duel\/(primitives|stage|lamps|halls|fighters|play)\.mjs|lib\/world\/duel\/page\.html|public\/vendor\/three\/)/, by: ['lib/world/duel/export.mjs'], why: 'duel embeds the player and scene' },
  { reads: /^lib\/world\/duel\/counter(-view\.mjs|\.css)$/, by: ['lib/world/duel/inherit.mjs'], why: 'the counter revision injects its own view' },
  { reads: /^(lib\/world\/(journey\/((valley|play)\.mjs|page\.html)|duel\/(primitives|lamps|halls|fighters)\.mjs)|public\/vendor\/three\/)/, by: ['lib/world/journey/edition.mjs'], why: 'journey embeds the player and shared scenery' },
  { reads: /^(scripts\/webgpu-geocube\/geocube\.html|lib\/graph\/scene\/inspection\/inspection-(surface|finish)\.wgsl)$/, by: ['scripts/webgpu-geocube/page.mjs'], why: 'GeoCube embeds its viewer and inspection shaders' },
  { reads: /^lib\/graph\/jigsaw-sand\/viewer\.html$/, by: ['lib/graph/jigsaw-sand/compile.js'], why: 'the Sand compiler embeds the viewer in each standalone assembly' },
  { reads: /^lib\/graph\/face-acting\/sand\/(plates\.json|[^/]+\.txt|fitted\.html|sand-hair\.js|fitted-gpu\.js)$/, by: ['lib/graph/face-acting/sand/bake.js'], why: 'the fitted Sand compiler embeds its plate catalog, texture, viewer and shader helpers' },
  { reads: /^lib\/graph\/face-acting\/sand\/(sand-hair|hybrid-groom|guide-groom|short-groom)\.js$|^lib\/graph\/face-acting\/sand\/joined\.html$/, by: ['lib/graph/face-acting/sand/joined.js'], why: 'the joined Sand WebGPU page embeds its selected groom and viewer' },
  { reads: /^lib\/graph\/face-acting\/sand\/(jonah|lin|mira)\.json$/, by: ['lib/graph/face-acting/sand/pack.js', 'lib/graph/face-acting/sand.js'], why: 'the Sand mesh packer and portrait page load their fitted profile geometry' },
  { reads: /^lib\/graph\/face-acting\/sand\/(player\.html|atlas\.txt)$/, by: ['lib/graph/face-acting/sand.js'], why: 'the offline Sand portrait embeds its player and colour atlas' },
  // The standalone gallery and directed World share an inline browser import map.
  // The production test runs the CLI loader in a child process outside the import graph.
  {
    reads: /^(public\/vendor\/three\/three\.(core|module)\.min\.js|lib\/motion\/easing\.js|lib\/graph\/(stadium\/olympic-arena\.html|(stadium\/[^/]+|broadcast\/(commentary|session|highlights)|contest\/(meet-sim|contest-kernel)|shoot\/(action-camera|action-pose|frame|sample|lens|subjects|time|sakuga|cinema|shake)|scene\/channels\/traffic-model|city\/plan\/dice|polygonizer\/vexar|roads\/road-faces)\.js))$/,
    by: ['lib/graph/broadcast/programme-page.js', 'lib/graph/broadcast/production.test.js'],
    why: 'the arena page bundles the stadium, camera and commentary modules into the exported HTML',
  },
  { reads: /^(scripts\/check-arena-production\.mjs|lib\/graph\/broadcast\/(programme-page|world-programme|production)\.js)$/, by: ['lib/graph/broadcast/production.test.js'], why: 'the production smoke test exercises the page through the CLI loader' },
  { reads: /^lib\/graph\/scene\/handoff-godot\//, by: ['lib/graph/scene/handoff-godot.js'], why: 'the handoff\'s Godot adapter copies its GDScript into the pack' },
  { reads: /^lib\/graph\/scene\/handoff-blender\//, by: ['lib/graph/scene/handoff-blender.js'], why: 'the handoff\'s Blender adapter copies its Python into the pack' },
  { reads: /^lib\/graph\/scene\/handoff-unreal\//, by: ['lib/graph/scene/handoff-unreal.js'], why: 'the handoff\'s Unreal adapter copies its Python and HLSL into the pack' },
  { reads: /^lib\/graph\/scene\/handoff-unity\//, by: ['lib/graph/scene/handoff-unity.js'], why: 'the handoff\'s Unity adapter copies its C# and shaders into the pack' },
  { reads: /^lib\/graph\/scene\/handoff-hlsl\//, by: ['lib/graph/scene/handoff-common.js'], why: 'the handoff\'s common pack includes the shader fragments Unreal\'s and Unity\'s ports share' },
  { reads: /^scripts\/godot-humanoid-probe\.gd$/, by: ['lib/mcp/tools/export-model.godot-humanoid.test.js'], why: 'the humanoid gate runs the probe in a real Godot' },
  { reads: /^lib\/graph\/versus\/[^/]+\.js$/, by: ['lib/graph/versus/versus-page.js'], why: 'the versus page inlines its modules and clients' },
  { reads: /^lib\/graph\/(assault-frame\/(parts|assemble|body|clips|pilot|figure|hangar)|city\/plan\/dice|figures\/rig-bake|vehicle-designer\/vehicle-rig)\.js$/, by: ['lib/graph/assault-frame/kernel.js'], why: 'the frame kernel inlines the frame\'s modules and the dice\'s and the rig\'s packers, as text, for a page to build a chosen frame' },
  { reads: /^lib\/graph\/brawl\/[^/]+\.js$/, by: ['lib/graph/brawl/brawl-page.js'], why: 'the brawl page inlines its modules and its client' },
  { reads: /^lib\/graph\/broadcast\/broadcast\.client\.js$/, by: ['lib/graph/contest/meet-arena.js', 'lib/graph/contest/match-arena.js', 'lib/graph/contest/turn-arena.js', 'lib/graph/contest/team-arena.js', 'lib/graph/contest/innings-arena.js'], why: 'every contest channel inlines the broadcast graphics before its arena client' },
  { reads: /^lib\/graph\/contest\/contest-stats\.js$/, by: ['lib/graph/contest/meet-arena.js', 'lib/graph/contest/match-arena.js', 'lib/graph/contest/turn-arena.js', 'lib/graph/contest/team-arena.js', 'lib/graph/contest/innings-arena.js'], why: 'every contest channel inlines the stats fold its broadcast shows' },
  { reads: /^lib\/graph\/contest\/(contest-kernel|meet-sim|meet-arena\.client)\.js$/, by: ['lib/graph/contest/meet-arena.js'], why: 'the meet channel inlines the contest kernel, the meet sim and the arena client' },
  { reads: /^lib\/graph\/(physics\/flight|contest\/ball-card|polygonizer\/hero-swing|contest\/hit|worlds\/physics-sim|contest\/contest-kernel|contest\/contest-mind|contest\/match-sim|contest\/match-arena\.client)\.js$/, by: ['lib/graph/contest/match-arena.js'], why: 'the court channel inlines the ball\'s flight, the ball card, the swing system, the hit, the physics integrator, the kernel, the mind and the match sim' },
  { reads: /^lib\/graph\/(physics\/flight|contest\/ball-card|polygonizer\/hero-swing|contest\/hit|worlds\/physics-sim|contest\/contest-kernel|contest\/contest-mind|contest\/turn-sim|contest\/turn-arena\.client)\.js$/, by: ['lib/graph/contest/turn-arena.js'], why: 'the turns channel inlines the same physics and hit modules, the kernel, the minds, the turn sim and its arena client' },
  { reads: /^lib\/graph\/(physics\/flight|contest\/ball-card|polygonizer\/hero-swing|contest\/hit|worlds\/physics-sim|contest\/contest-kernel|contest\/contest-mind|contest\/team-sim|contest\/team-arena\.client)\.js$/, by: ['lib/graph/contest/team-arena.js'], why: 'the pitch channel inlines the same physics and hit modules, the kernel, the minds, the team sim and its arena client' },
  { reads: /^lib\/graph\/(physics\/flight|contest\/ball-card|worlds\/physics-sim|contest\/contest-kernel|contest\/bat-sim|contest\/innings-arena\.client)\.js$/, by: ['lib/graph/contest/innings-arena.js'], why: 'the field channel inlines the ball\'s flight, the ball card, the physics integrator, the kernel, the bat sim and its arena client' },
  { reads: /^lib\/graph\/(contest|versus|tabletop|match3)\/[^/]+\.client\.js$/, by: ['lib/graph/game/arena-outcomes.test.js'], why: 'the arena outcome guard reads every arena client for the envelopes it posts' },
  { reads: /^lib\/graph\/tabletop\/holo-arena\.client\.js$/, by: ['lib/graph/tabletop/holo-arena.js'], why: 'the holo channel inlines the arena\'s client' },
  { reads: /^lib\/graph\/match3\/match3\.client\.js$/, by: ['lib/graph/match3/match3-stage.js'], why: 'the match3 channel inlines the board\'s client' },
  { reads: /^lib\/graph\/campaign\/briefing(-editor)?\.client\.js$/, by: ['lib/graph/campaign/briefing-page.js'], why: 'the holo briefing (and its editor) inline their clients' },
  { reads: /^lib\/graph\/(versus\/versus-rig|versus\/versus-figure|contest\/athlete-pose|contest\/athlete\.client)\.js$/, by: ['lib/graph/scene/channels/contest.js'], why: 'a sport\'s channel inlines the figure that poses its athletes when its arena carries their bodies' },
  { reads: /^lib\/graph\/gameworld\/feel\/(cards|kernel|page\.client)\.js$/, by: ['lib/graph/gameworld/feel/page.js'], why: 'the action lab page inlines its kernel' },
  { reads: /^lib\/graph\/pixelizer\/[^/]+\.js$/, by: ['lib/graph/pixelizer/brickster-shell.js', 'lib/graph/pixelizer/philosophers-stone-shell.js'], why: 'the pixelizer shells inline their siblings' },
  { reads: /^lib\/graph\/scene\/scene-three\.js$/, by: ['lib/graph/era/era-marks.test.js'], why: 'the era marks read the World page\'s inputs from its source' },
  { reads: /^lib\/mana-ui\/[^/]+\.js$/, by: ['lib/mana-ui/boundary.test.js'], why: 'the boundary guard reads every mana-ui module for what it imports' },
  { reads: /^lib\/mcp\/apps\/preview-ui\.js$/, by: ['lib/mcp/apps/preview.js'], why: 'the app preview inlines its UI script' },
  { reads: /^lib\/mcp\/routing-cards\/[^/]+\.md$/, by: ['scripts/plugin-agents.test.js', 'scripts/plugin-skills.test.js', 'scripts/plugin-cli.test.js'], why: 'the Claude plugin\'s start skills, in both its shapes, copy their routing cards (plugin-skills.mjs, plugin-cli.mjs); these hold them current' },
  { reads: /^lib\/mcp\/(catalysts|routing-cards)\/[^/]+\.md$|^lib\/graph\/(.+\/)?[a-z-]+-vocab\/.+\.md$|^lib\/mcp\/tools\/[^/]+\.js$|^scripts\/orient-mcp\.mjs$/, by: ['lib/mcp/no-dead-pointers.test.js'], why: 'the dead-pointer guard reads the shelves, the cards and the tools\' prose for names an agent cannot call' },
]);
/** Modules that read files beside them that are DATA (cards, tables, stores, fonts, versions), not code: their own
 * data files are covered by the folder rule. */
export const DATA_READERS = Object.freeze([
  'lib/prime-world/runtime.mjs', 'lib/version/prime-entry.mjs', // installed package manifests
  'app/api/sketches/[ref]/model.glb/route.js', 'lib/app-mcp-scaffold/install.js', 'lib/graph/beats/beats-vocab/loader.js',
  'lib/graph/creature-heads/index.js', 'lib/graph/face-acting/recordings.js', 'lib/graph/game/hud-cards/loader.js', 'lib/graph/game/mechanic-cards/loader.js',
  'lib/graph/game/dispatch-art.js', 'lib/graph/game/title-carve.js', 'lib/graph/game/title-words.js', 'lib/graph/playscape/ui/theme-cards/loader.js',
  'lib/graph/playscape/ui/front-cards/loader.js',
  'lib/graph/game/slice-cards/loader.js', 'lib/graph/image-outcomes/fonts/font-shelf.js', 'lib/graph/image-outcomes/render-store.js',
  'lib/graph/image-outcomes/sheet-store.js', 'lib/graph/manji-programs/loader.js', 'lib/graph/motion-vocab/loader.js',
  'lib/graph/painted-landscape-cards/loader.js', 'lib/graph/polygonizer/humanoid-head-fit.js', 'lib/graph/polygonizer/relational-face-store.js',
  'lib/graph/polygonizer/skin-store.js',
  'lib/graph/scene/emit-util.js', 'lib/graph/scene/mesh-store.js', 'lib/graph/scene/scene-three.js', 'lib/graph/sketch-vocab/loader.js',
  'lib/graph/solid-vocab/loader.js', 'lib/graph/views/recipe-book/cards.js', 'lib/graph/views/view-vocab/loader.js',
  'lib/graph/voice/voice-sample-store.js', 'lib/graph/worlds/world-scene.js', 'lib/mcp/adapters/loader.js', 'lib/mcp/catalysts/loader.js',
  'lib/mcp/hosts/registry.js', 'lib/mcp/mcp-orbit-components/generator.js', 'lib/mcp/mcp-orbit-components/loader.js',
  'lib/mcp/routing-cards/loader.js', 'lib/mcp/seeds/mcp-capabilities-seed.js', 'lib/mcp/tools/mcp-orbit.js', 'lib/motion/glyph-carver.js',
  'lib/server-version.js', 'lib/version/local.js', 'lib/workers/find.js',
]);
const PROSE = /(^|\/)(CHANGELOG[^/]*|README[^/]*|NOTICE|LICENSE[^/]*)$|^changelog\/|^\.\.\/docs\/|^\.\.\/[^/]+\.md$/;
const CONFIG = /^(package(-lock)?\.json|vitest[^/]*\.js|next\.config\.mjs|jsconfig\.json)$/;
const PIN = /\.(char|trace)\.test\.js$/;
const NEVER = /\.(gen|spike)\.test\.js$|\.spike\.gen\.test\.js$/;

const git = (args) => execFileSync('git', args, { cwd: CONTROL, encoding: 'utf8' });
/** The changed files, relative to control/ (a file outside it keeps its ../ path). */
export function changedFiles({ since = null } = {}) {
  const top = git(['rev-parse', '--show-toplevel']).trim(), prefix = path.relative(top, CONTROL).split(path.sep).join('/');
  const toControl = (p) => (prefix && p.startsWith(`${prefix}/`) ? p.slice(prefix.length + 1) : path.posix.relative(prefix, p));
  const out = new Set();
  for (const line of git(['status', '--porcelain', '--untracked-files=all']).split('\n')) {
    if (!line.trim()) continue;
    const p = line.slice(3).split(' -> ').pop().replace(/^"|"$/g, '');
    out.add(toControl(p));
  }
  if (since) for (const p of git(['diff', '--name-only', `${since}...HEAD`]).split('\n')) if (p.trim()) out.add(toControl(p.trim()));
  return [...out].sort();
}

/** What a set of changed files needs run → { tests, deep, e2e, pins, critical, why, prose } */
export function selectTests(changed, { depth = 1, graph = importGraph(), e2eList = [] } = {}) {
  const why = [], targets = new Map(), direct = new Set(), readBy = new Map();
  const target = (f, hop) => { if (!(targets.get(f) <= hop)) targets.set(f, hop); };
  const readers = new Set(TEXT_READERS.flatMap((T) => T.by));
  let critical = false;
  const prose = changed.filter((f) => PROSE.test(f));
  for (const f of changed) {
    if (PROSE.test(f) || f.startsWith('../') || f.startsWith('node_modules/') || f.startsWith('data/') || f.startsWith('.next/')) continue;
    if (CONFIG.test(f)) { critical = true; why.push(`${f}: a config, so the critical tier`); continue; }
    // (a reader is one hop up from what it reads: its own tests count as the change's first hop)
    if (!isTest(f) && !readers.has(f)) for (const T of TEXT_READERS) if (T.reads.test(f)) for (const r of T.by) { target(r, 0); if (!readBy.has(r)) readBy.set(r, { why: T.why, n: 0 }); readBy.get(r).n++; }
    if (graph.files.has(f)) { target(f, 0); if (isTest(f)) direct.add(f); continue; }
    if (!fs.existsSync(path.join(CONTROL, f))) { why.push(`${f}: removed; its importers are named by the graph's own errors`); continue; }
    // a data file: the tests beside it
    const dir = path.posix.dirname(f);
    const here = [...graph.files].filter((t) => isTest(t) && path.posix.dirname(t) === dir);
    for (const t of here) direct.add(t);
    if (here.length) why.push(`${f}: data, so the ${here.length} test file${here.length === 1 ? '' : 's'} in ${dir}`);
  }
  for (const [r, { why: w, n }] of readBy) why.push(`${n} changed file${n === 1 ? '' : 's'} read as text by ${r} (${w})`);
  const reach = testsReaching(graph, targets);
  const picked = new Set(direct);
  for (const [t, d] of reach) if (d <= depth || PIN.test(t)) picked.add(t);
  const all = [...picked].filter((t) => !NEVER.test(t) && fs.existsSync(path.join(CONTROL, t))).sort();
  const e2e = all.filter((t) => e2eList.includes(t)), deep = all.filter((t) => /\.deep\.test\.js$/.test(t));
  const tests = all.filter((t) => !e2e.includes(t) && !deep.includes(t));
  return { tests, deep, e2e, pins: tests.filter((t) => PIN.test(t)), critical, why, prose };
}

async function main() {
  const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const depth = opt('--depth') ? Number(opt('--depth')) : 1, since = opt('--since'), list = args.includes('--list');
  const { E2E } = await import(path.join(CONTROL, 'vitest.config.js'));
  const changed = opt('--files') ? opt('--files').split(',').filter(Boolean) : changedFiles({ since });
  if (!changed.length) { console.log('test:changed: nothing changed'); return 0; }
  const t0 = Date.now(), S = selectTests(changed, { depth, e2eList: E2E });
  console.log(`test:changed: ${changed.length} changed file${changed.length === 1 ? '' : 's'}${since ? ` (with commits since ${since})` : ''}; graph and selection in ${Date.now() - t0} ms`);
  for (const w of S.why) console.log(`  ${w}`);
  console.log(`  ${S.tests.length} test file${S.tests.length === 1 ? '' : 's'} within ${depth} hop${depth === 1 ? '' : 's'} (${S.pins.length} byte pins among them), ${S.deep.length} deep sweep${S.deep.length === 1 ? '' : 's'}${S.critical ? ', and the critical tier' : ''}`);
  if (S.e2e.length) console.log(`  the e2e tier reaches it too (${S.e2e.join(', ')}): CI runs it; run \`npm run test:e2e\` yourself only for a gameworld, city, game or structure kernel change`);
  if (list) { for (const t of [...S.tests, ...S.deep]) console.log(`    ${t}`); return 0; }
  if (!S.tests.length && !S.deep.length && !S.critical) { console.log(S.prose.length === changed.length ? '  prose only: no tests' : '  no test reaches the change'); return 0; }
  const run = (cfg, files) => spawnSync('npx', ['vitest', 'run', ...(cfg ? ['--config', cfg] : []), ...files], { cwd: CONTROL, stdio: 'inherit' }).status;
  // every tier runs: a red in one must not hide what the next would say
  const statuses = [];
  if (S.critical) statuses.push(run('vitest.critical.config.js', []));
  if (S.tests.length) statuses.push(run(null, S.tests));
  if (S.deep.length) statuses.push(run('vitest.deep.config.js', S.deep));
  return statuses.find((s) => s !== 0) ?? 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main().then((s) => process.exit(s ?? 0));
