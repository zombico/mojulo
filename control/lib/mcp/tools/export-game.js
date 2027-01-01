/**
 * export_game — materialize a stored game as a SELF-CONTAINED folder:
 * the sharing seam for playable artifacts.
 *
 * The served form of a game is loopback-bound by design (`/api/sketches/<ref>/game`,
 * no-store, levels iframed off live routes). This tool bakes the SAME recipes into a
 * portable folder under `data/outcomes/<game_ref>/` — shell + inline levels + WAV
 * score + the sovereign recipes + a provenance README — so the existing `/outcomes/`
 * route doubles as a local preview of exactly what ships, and the folder itself is
 * `git init && gh repo create` away from a public GitHub-Pages playable URL.
 *
 * Determinism: same rows → same folder. Levels re-emit through the identical
 * resolveWorldScene → emitThreeWorld path the /world route runs for
 * `?walk=1&hud=0&download=1` (three.js + geometry inlined as data: modules — zero
 * external fetches); WAVs come from renderBeatsOffline (byte-identical per recipe);
 * the shell is emitShellFor (the arena's emitGameShell, or the play shell) over resolvers that return folder-relative paths
 * instead of API URLs (game-resolve's injectable-src seam — no resolver changes).
 *
 * Deliberate edges (from the plan):
 *  - The `_vertex_colored.glb` world-route override is bypassed by construction —
 *    we emit from the manifest, never from the override viewer (which runtime-fetches
 *    model.glb and is not standalone).
 *  - Opening game.html via file:// may block the music fetch (browser CORS on local
 *    files); play is unaffected. The README says "serve the folder" — Pages serves https.
 *  - Pixelizer games are already single-file: their export is game.html + recipe + README.
 */

import { readEra } from '@/lib/graph/era/eras';
import { eraReading } from '@/lib/graph/era/era-marks';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

import { registerTool } from '@/lib/mcp/server';
import { pluginProfileActive, withPluginProfile } from '@/lib/mcp/plugin-profile';
import { RENDER_TOOL_TIMEOUT_MS } from '@/lib/mcp/telemetry';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { resolveStoredGame } from '@/lib/graph/game/stored-game';
import { MSG_LOADING } from '@/lib/graph/game/level-contract';
import { emitShellFor } from '@/lib/graph/game/shell-for';
import { gzipSync } from 'node:zlib';
import { skinBakes } from '@/lib/graph/gameworld/hero-wardrobe';
import { resolveWorldScene, WALK_KINDS } from '@/lib/graph/worlds/world-scene';
import { emitThreeWorld } from '@/lib/graph/scene/scene-three';
import { renderBeatsOffline } from '@/lib/graph/beats/beats-render';
import { rasterizeSketchToPng } from '@/lib/graph/sketch/sketch-png';
import { withChromiumFetch, withoutChromiumFetch } from '@/lib/graph/scene/chromium-consent';
import { outcomeDirFor, outcomeUrlFor } from '@/lib/outcomes-paths';
import { handoffForContext, fitsForContext } from '@/lib/mcp/hosts/handoff';
import { ELECTRON_TARGET, DESKTOP_GITIGNORE, desktopMainJs, desktopPackageJson, desktopReadmeLines } from '@/lib/graph/game/desktop-shell';
import { runDesktopGate, smokePages } from '@/lib/graph/game/desktop-gate';
import { findElectron } from '@/lib/workers/find';
import { gameCredits, creditsLine } from '@/lib/graph/game/game-credits.js';

// The recipe-hash style of image_render_requests.manifest_hash — short, stable,
// enough to tie a published render back to the exact recipe that minted it.
const manifestHash = (manifest) =>
  createHash('sha256').update(JSON.stringify(manifest)).digest('hex').slice(0, 16);

// engine runtime targets whose translation is retired: refused, naming the targets there are and the engine handoff
const RETIRED_GAME_TARGETS = Object.freeze({ godot: 'Godot', roblox: 'Roblox', unity: 'Unity' });

// Folder-relative src resolvers: the export twin of the /game route's API-URL
// resolvers. Whatever these return is BOTH the src baked into game.html and the
// path this tool writes — they cannot drift apart. Refs are [A-Za-z0-9_-]{1,64}
// at mint, so they are filesystem-safe as-is.
const LEVEL_SRC = (ref) => `levels/${ref}.html`;
const MENU_SRC = (ref) => `levels/menu-${ref}.html`;
const BEATS_SRC = (ref) => `assets/${ref}.wav`;
const PORTRAIT_SRC = (ref) => `assets/${ref}.png`;
const PREVIEW_SRC = (ref) => `levels/preview-${ref}.html`;

/**
 * Emit one world sketch as a self-contained page, mirroring the /world route's
 * flag logic for the three iframe roles a game shell requests:
 *   level   → ?walk=1&hud=0  (walk forced on, dev chrome off)
 *   menu    → ?hud=0         (walk per the world's own default)
 *   preview → ?spin=1&hud=0  (turntable read, orbit only)
 *
 * three.js delivery follows `cdn`. The default (false) is `inline: true`, the ?download=1
 * behavior: each page carries its own three.js and the folder contacts no third-party server.
 * `cdn: true` points the importmap at the pinned jsdelivr path, the only form a page door running
 * a CSP will execute (an artifact host refuses inline `data:` modules at ANY size), for publishing
 * a game as a page. 2.0.9 through 2.1 defaulted to the CDN; 2.2 made it opt-in.
 */
async function emitWorldPage(sketch, role, { cdn = false, era, reads = null } = {}) {
  // (an airspace level ships as the /world route serves it, live: its weather's sky and clouds, its country's cover, plan
  // and buildings under their shaders, its sea and its lights at night, all inline; else its country baked to faces and
  // no sky. Every other kind as it was)
  // (a fight's arena too, which the route serves live: its fighters' bodies are carried in its fight channel)
  const live = sketch.manifest?.kind === 'airspace' || role === 'arena';
  const { payload, kind } = await resolveWorldScene(sketch, { ...(era ? { era } : {}), ...(live ? { live: true } : {}) });
  // (what the era drew short of built, era/era-marks.js: each surface a gen-7 page draws as paint)
  if (era && reads && payload) for (const r of eraReading(payload, era).approximated) reads.set(r.input, r.how);
  if (!payload) {
    throw new Error(`'${sketch.ref}' has no traversable World form (kind '${kind ?? sketch.manifest?.kind}') — it cannot ship as a ${role} page`);
  }
  // backdrop image: a locally-bound /outcomes/… URL would leave the exported page fetching the
  // control plane — inline it as a data: URI instead so the page stays genuinely standalone.
  const bd = typeof payload.backdrop === 'string' ? payload.backdrop.match(/^\/outcomes\/([^/]+)\/(.+)$/) : null;
  if (bd) {
    const abs = path.join(outcomeDirFor(decodeURIComponent(bd[1])), decodeURIComponent(bd[2]));
    const mime = path.extname(abs).toLowerCase() === '.jpg' || path.extname(abs).toLowerCase() === '.jpeg' ? 'image/jpeg' : 'image/png';
    payload.backdrop = `data:${mime};base64,${(await fs.readFile(abs)).toString('base64')}`;
  }
  const exteriorView = sketch.manifest?.view === 'exterior';
  const walk = role === 'level'
    ? true
    : (role === 'menu' || role === 'arena') && !exteriorView && (payload.walk || WALK_KINDS.has(kind));
  return emitThreeWorld({
    ...payload,
    wireframe: false,
    walk,
    spin: role === 'preview',
    decollide: true,
    hud: false,
    inline: !cdn,
    cdn,
  });
}

// ── shared figure bank (the GitHub-Pages fix, 2026-08-09) ──────────────────────────────────────
// A suit-roster level page is ~98% `const __FIG = {…}` — the packed rigged-figure bank — and every
// level/preview page inlines its own copy, so a 35-level game exports at ~5GB with single pages
// past GitHub's hard 100MB/file limit. The recipes already abstract suits from levels; this makes
// the EXPORT match: hoist the bank out of each page into content-hashed shared files
// (`assets/figures/<name>-<hash8>.json`, deduped across every page of the export) and replace the
// literal with a fetch shim (top-level await — the emitted script is a module). Pages drop to
// world-geometry size and the bank ships once, browser-cached across levels. Trade-off, recorded
// in the README: exported levels now fetch WITHIN the folder, so file:// no longer plays — any
// static server (GitHub Pages included) does.

// The level page's loader (hoistShared): every hoisted bank fetched at once as the page's script starts, its bytes
// counted as they stream in against what the export wrote (`sizes`), the shell told how far and what it is on
// (MSG_LOADING) a percent at a time; the page's own fetches, `await __mojGet(path)`, take what has come. A level whose
// banks are all in hand says it is building its world. Bytes from 10 to 85 per cent; the build after; the first frame the
// shell's own (MSG_SHOWN).
const PAGE_MODULE = '<script type="module">';
export function pageLoader(sizes) {
  return `const __mojGet = (() => {
  const T = ${JSON.stringify(sizes)}, total = Object.values(T).reduce((a, b) => a + b, 0) || 1, got = {}, P = {};
  const say = (progress, step) => { try { window.parent.postMessage({ moj: ${JSON.stringify(MSG_LOADING)}, progress, step }, '*'); } catch (e) { /* no shell */ } };
  const mb = (b) => Math.round(b / 1048576), what = (u) => (u.indexOf('/figures/') >= 0 ? 'the people' : 'the world');
  let last = -1, left = Object.keys(T).length;
  const tell = (u) => { const done = Object.values(got).reduce((a, b) => a + b, 0), pc = Math.floor(10 + 75 * Math.min(1, done / total)); if (pc === last) return; last = pc; say(pc, 'downloading ' + what(u) + ' · ' + mb(done) + ' of ' + mb(total) + ' MB'); };
  const read = async (u) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(u + ': ' + r.status);
    if (!r.body || !r.body.getReader) { const j = await r.json(); got[u] = T[u] || 0; tell(u); return j; }
    const rd = r.body.getReader(), parts = []; let len = 0;
    for (;;) { const c = await rd.read(); if (c.done) break; parts.push(c.value); len += c.value.length; got[u] = len; tell(u); }
    const all = new Uint8Array(len); let o = 0; for (const q of parts) { all.set(q, o); o += q.length; }
    return JSON.parse(new TextDecoder().decode(all));
  };
  say(10, 'downloading the level');
  for (const u of Object.keys(T)) { P[u] = read(u); P[u].catch(() => {}); }
  return (u) => (P[u] || read(u)).then((v) => { if (--left === 0) say(88, 'building the world'); return v; });
})();`;
}

// Scan a JSON object literal from `start` (must be '{') to its balanced close, string-aware.
// Returns the end index (inclusive). The bank is safeJson output, so this is plain JSON.
function scanJsonValue(s, start) {
  let i = start, depth = 0, inStr = false;
  for (;;) {
    const c = s[i];
    if (inStr) {
      if (c === '\\') i += 1;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{' || c === '[') depth += 1;
    else if (c === '}' || c === ']') {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
    if (i > s.length) throw new Error('unbalanced JSON literal in emitted page');
  }
}

// Split the top level of a JSON object literal into [key, valueStart, valueEnd] spans without
// parsing the (hundred-MB) values — each figure's JSON ships to disk as a raw substring.
function topLevelEntries(s, objStart, objEnd) {
  const entries = [];
  let i = objStart + 1;
  while (i < objEnd) {
    while (i < objEnd && (s[i] === ',' || s[i] === ' ' || s[i] === '\n' || s[i] === '\t')) i += 1;
    if (i >= objEnd || s[i] !== '"') break;
    let k = i + 1;
    while (s[k] !== '"' || s[k - 1] === '\\') k += 1;
    const key = JSON.parse(s.slice(i, k + 1));
    i = k + 1;
    while (s[i] === ' ' || s[i] === ':') i += 1;
    const vStart = i;
    const vEnd = (s[i] === '{' || s[i] === '[') ? scanJsonValue(s, i) : (() => { throw new Error(`figure '${key}' is not an object literal`); })();
    entries.push([key, vStart, vEnd]);
    i = vEnd + 1;
  }
  return entries;
}

// The README's headline section: the game as the PLAYER meets it — the menu's mode tree
// (groups → modes with their subtitles + map labels), not the level-ref pack behind it.
// The refs stay discoverable in recipe/ for re-minting; they are provenance, not pitch.
function menuModeLines(menu) {
  if (!menu || !Array.isArray(menu.entries)) return [];
  const maps = (variants) => [...new Set((variants || []).map((v) => v && v.label).filter(Boolean))].join(' · ');
  const modeLine = (en) => {
    const m = maps(en.variants);
    return `- **${en.title}**${en.subtitle ? ` — ${en.subtitle}` : ''}${m ? ` *(maps: ${m})*` : ''}`;
  };
  const lines = [];
  for (const en of menu.entries) {
    if (!en) continue;
    if (en.kind === 'menu' && Array.isArray(en.entries)) {
      lines.push(`### ${en.title}${en.subtitle ? ` — ${en.subtitle}` : ''}`, '');
      for (const sub of en.entries) {
        if (!sub) continue;
        if (sub.kind === 'mode') lines.push(modeLine(sub));
        else if (sub.kind === 'soon') lines.push(`- **${sub.title}** — coming soon`);
        else if (sub.kind === 'world') lines.push(`- **${sub.title}**${sub.subtitle ? ` — ${sub.subtitle}` : ''}`);
      }
      lines.push('');
    } else if (en.kind === 'mode') {
      lines.push(modeLine(en), '');
    } else if (en.kind === 'world') {
      lines.push(`### ${en.title}${en.subtitle ? ` — ${en.subtitle}` : ''}`, '');
    } else if (en.kind === 'soon') {
      lines.push(`### ${en.title} — coming soon`, '');
    }
  }
  return lines;
}

// THE CREDITS, as the game carries them (game/game-credits.js): a light-shell game's roll, or an arena game's credit
function creditsReadmeLines(manifest) {
  const C = gameCredits(manifest);
  if (C) return ['## Credits', '', ...C.roll.map((r) => `- **${r.role}**: ${r.names.join(', ')}`), ...(C.thanks ? ['', `Thanks ${C.thanks}`] : []), '', 'The roll is also in `credits.json`.', ''];
  return manifest.credits?.by ? ['## Credits', '', creditsLine(manifest.credits), ''] : [];
}

function buildReadme({ manifest, ref, hash, files, engine, figureBank, geometryBank, desktop = false }) {
  const modeLines = ['pixelizer', 'versus', 'tabletop', 'table-rpg'].includes(engine) ? [] : menuModeLines(manifest.menu);
  const lines = [
    `# ${manifest.title}`,
    '',
    `A standalone playable game exported from [mojulo](https://github.com/zombico/mojulo) — recipes, not renders: \`recipe/\` is the sovereign source, everything else is its deterministic derived render.`,
    '',
    ...(manifest.menu?.tagline ? [`> ${manifest.menu.tagline}`, ''] : []),
    ...(modeLines.length ? ['## Game modes', '', ...modeLines] : []),
    ...creditsReadmeLines(manifest),
    '## Provenance',
    '',
    `- game ref: \`${ref}\``,
    `- manifest sha256/16: \`${hash}\``,
    ...(engine === 'pixelizer'
      ? [`- engine: pixelizer (single-file 2D reducer game)`]
      : engine === 'versus' ? [`- engine: versus (single-file side-view fighter; roster of ${(manifest.roster || []).length || 'the default'} fighters)`]
      : engine === 'tabletop' ? [`- engine: tabletop (single-file board game against the computer: ${typeof manifest.tabletop?.game === 'string' ? manifest.tabletop.game : 'a game written out'})`]
      : engine === 'table-rpg' ? ['- engine: table-rpg (a pen-and-paper game played in text on one page; `book.html` its game book, `characters.html` its party\'s sheets, each a PDF beside it when a browser could print one)']
      : [`- levels: ${(manifest.levels || []).length} minted level worlds (one \`recipe/<ref>.json\` each)`]),
    '',
    '## How to play',
    '',
    'Serve this folder with any static server and open `game.html`:',
    '',
    '```bash',
    'npx serve .        # or: python3 -m http.server',
    '```',
    '',
    ...(figureBank
      ? ['GitHub Pages works as-is (the folder has zero EXTERNAL dependencies — no CDN).',
        'Level pages fetch the shared rigged-figure bank from `assets/figures/` within',
        'this folder (hoisted out of each page so no file tops static hosts\' size',
        'limits, and the browser caches the suits across levels) — so the folder needs',
        'an HTTP server; opening `game.html` via `file://` will not load levels.']
      : ['GitHub Pages works as-is (the folder has zero external dependencies — no CDN, no',
        'network fetches at play time). Opening `game.html` straight from the filesystem',
        '(`file://`) also plays, though some browsers block the music track there — a',
        'static server restores it.']),
    ...(geometryBank
      ? ['', 'World geometry is likewise hoisted into shared `assets/geometry/` files (levels',
        'that play on the same map fetch its terrain once and the browser caches it).']
      : []),
    '',
    ...(desktop ? desktopReadmeLines() : []),
    '## How to re-mint',
    '',
    'On any host running mojulo, the recipes under `recipe/` reproduce this artifact:',
    'each `recipe/<ref>.json` is a world manifest (`compose_world` + its `game:`',
    'channel mints the level), and `recipe/game.json` is the game manifest',
    '(`create_game` promotes the levels back into this shell). Same recipes → the',
    'same game, byte-for-byte where it matters.',
    '',
    '## Files',
    '',
    ...(() => {
      // a per-folder summary, not the full inventory — a 35-level game writes 100+ files
      // and the reader needs the shape, not the roll call (the result payload carries per-file
      // bytes for tooling).
      const dirs = new Map();
      for (const f of files) {
        const d = f.file.includes('/') ? `${f.file.split('/')[0]}/` : f.file;
        const cur = dirs.get(d) || { n: 0, bytes: 0 };
        cur.n += 1; cur.bytes += f.bytes;
        dirs.set(d, cur);
      }
      return [...dirs.entries()].map(([d, { n, bytes }]) =>
        `- \`${d}\` — ${n > 1 ? `${n} files, ` : ''}${bytes > 1024 * 1024 ? `${(bytes / 1048576).toFixed(0)} MB` : `${(bytes / 1024).toFixed(0)} KB`}`);
    })(),
    '',
  ];
  return lines.join('\n');
}

// The desktop export's machine gate, run in the tool when this host has Electron (lib/workers/find.js, the CLI's own
// search: MOJULO_ELECTRON, the folder's node_modules/.bin/electron, `electron` on the PATH): main.js in its
// `--mojulo-smoke` mode loads the shell and the first level hidden (desktop-gate.js). Advisory: it stamps what it saw and
// never fails the export. Bounded: the app reports by DESKTOP_SMOKE_MS and is killed 15 s after. No Electron: skipped,
// and the answer says so; mojulo never installs it. `find` / `run` are injectable for tests.
export const DESKTOP_SMOKE_MS = 60_000;
export async function desktopSmoke({ dir, files, find = findElectron, run = runDesktopGate } = {}) {
  const electron = find(undefined, { dir });
  if (!electron) {
    return { ran: false, skipped: 'no Electron on this host (MOJULO_ELECTRON, the folder\'s node_modules/.bin/electron, or `electron` on the PATH): the app folder is written, the smoke did not run' };
  }
  const pages = smokePages(files);
  const t0 = Date.now();
  const gate = await run({ dir, electron, pages, timeoutMs: DESKTOP_SMOKE_MS + 15_000, env: { MOJULO_SMOKE_TIMEOUT_MS: String(DESKTOP_SMOKE_MS) } });
  const ms = Date.now() - t0;
  if (!gate.ran) return { ran: false, skipped: gate.skipped, electron };
  const { ran: _ran, ...report } = gate;
  return { ran: true, ...report, ok: report.ok === true, electron, ms, eyes_gate: 'not run: the smoke saw pages load hidden, not how the game looks or plays (npm install && npm start, then play a level)' };
}

// Every folder export says the next move on THIS host (remote-worker exports P4): the
// single-file pixelizer game is a page; a shell game is a folder that needs an HTTP server,
// so its door is the branch or the disk, never a single download.
function withHandoff(result, context, artifact) {
  result.fits = fitsForContext(context, artifact);
  result.handoff = handoffForContext(context, artifact);
  result._structured = true;
  return result;
}

// `deps.smoke`: false skips the desktop smoke (the CLI runs its own, with --electron / --no-gate); { find, run } inject it.
// `deps.printPdf`: the printer a table game's book goes through (book/book-pdf.js's by default; tests inject one);
// `deps.portraits`: its party's photographer (table-rpg-portraits.js's by default; tests inject one).
export async function exportGameHandler(input, context = {}, deps = {}) {
  if (!input || typeof input !== 'object') throw new Error('export_game requires { ref }');
  const { ref, target, cdn: cdnInput = false, era } = input;
  // The Claude plugin profile (lib/mcp/plugin-profile.js) writes only self-contained pages, and so does a desktop
  // app, which plays offline.
  const pluginBuild = pluginProfileActive();
  const desktop = target === 'desktop';
  const cdn = pluginBuild || desktop ? false : cdnInput;
  if (!ref || typeof ref !== 'string') throw new Error('`ref` is required (string)');
  // the engine runtime translations are retired: the game is the web build, and a team's engine takes a handoff
  if (Object.hasOwn(RETIRED_GAME_TARGETS, target)) {
    throw new Error(`export_game: target is 'web' | 'desktop' (the game is the web build; ${RETIRED_GAME_TARGETS[target]}'s runtime translation `
      + "is retired) — a team's engine takes the game's levels and assets through export_model { ref, engine }");
  }
  // Unreal takes the game's levels and assets, never the game: export_model's door hands them over
  if (target === 'unreal') {
    throw new Error("export_game: the game is the web build; Unreal takes its levels (an Unreal project each) and its characters "
      + "and solids (each by its own ref) through export_model { ref, engine: 'unreal' }");
  }
  // the era is the render's (era/eras.js), read by the pages
  if (era !== undefined) readEra(era);

  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  if (!sketch.manifest || sketch.manifest.kind !== 'game') {
    throw new Error(`Sketch '${ref}' is not a game (kind '${sketch.manifest?.kind ?? 'none'}') — export_game covers create_game / create_pixelizer_game artifacts. For a single world use /world?download=1; for geometry use export_model.`);
  }

  const dir = outcomeDirFor(ref);
  const files = [];
  const eraReads = new Map();   // (each surface a page drew short of built in the asked era: era/era-marks.js)
  const write = async (rel, data) => {
    const abs = path.join(dir, rel);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, data);
    files.push({ file: rel, bytes: Buffer.byteLength(data) });
  };
  const writeRecipe = async (rel, manifest) =>
    write(rel, `${JSON.stringify(manifest, null, 2)}\n`);

  // Hoist a page's inlined `__FIG` bank into shared assets/figures/ files (see the block comment
  // above scanJsonValue). Content-hashed + deduped across the whole export: identical bakes
  // (the same suit in 35 levels, a livery repeated by its preview turntable) ship exactly once.
  // Pages live in levels/, so the shim fetches ../assets/figures/….
  const figureFiles = new Map();   // rel path → true (written)
  // (what the page being hoisted fetches: each file's path as the page names it and its bytes, for its loader)
  let fetched = null;
  const hoistFigures = async (html, alts = null) => {
    // the figure-buffer POOL (channels/controllable poolFigureBuffers — packed buffers shared
    // across livery variants, referenced from __FIG by {__p:i} markers) is one big array literal
    // per page, identical across every level of a roster: hoist it like the bank, content-hashed
    // + deduped, BEFORE the __FIG hoist so both fetch shims resolve in emission order.
    const poolMarker = 'const __FIGPOOL = ';
    const poolAt = html.indexOf(poolMarker);
    if (poolAt >= 0 && html[poolAt + poolMarker.length] === '[') {
      const poolStart = poolAt + poolMarker.length;
      const poolEnd = scanJsonValue(html, poolStart);
      const body = html.slice(poolStart, poolEnd + 1);
      const h = createHash('sha256').update(body).digest('hex').slice(0, 8);
      const rel = `assets/figures/figpool-${h}.json`;
      if (!figureFiles.has(rel)) { figureFiles.set(rel, true); await write(rel, body); }
      fetched[`../${rel}`] = Buffer.byteLength(body);
      html = html.slice(0, poolStart) + `await __mojGet(${JSON.stringify(`../${rel}`)})` + html.slice(poolEnd + 1);
    }
    const marker = 'const __FIG = ';
    const at = html.indexOf(marker);
    if (at < 0) return html;
    const objStart = at + marker.length;
    if (html[objStart] !== '{') return html;
    const objEnd = scanJsonValue(html, objStart);
    const srcs = {}, worn = {};
    for (const [name, vStart, vEnd] of topLevelEntries(html, objStart, objEnd)) {
      const body = html.slice(vStart, vEnd + 1);
      const h = createHash('sha256').update(body).digest('hex').slice(0, 8);
      const rel = `assets/figures/${name.replace(/[^A-Za-z0-9_-]/g, '_')}-${h}.json`;
      if (!figureFiles.has(rel)) { figureFiles.set(rel, true); await write(rel, body); }
      // (a skin's figure, gameworld/hero-wardrobe.js: its own file, never fetched up front; the loader takes it in
      // place of the hero's own when the level is asked for in that skin)
      if (alts && name.includes('~')) { worn[name] = `../${rel}`; continue; }
      srcs[name] = `../${rel}`;
      fetched[`../${rel}`] = Buffer.byteLength(body);
    }
    // (the worn skin's files by the hero's own names, read off the level's address: ?skin=<id>; none, the hero's own)
    const byWorn = alts ? Object.fromEntries(Object.entries(alts).map(([id, m]) => [id, Object.fromEntries(Object.entries(m).filter(([, n]) => worn[n]).map(([own, n]) => [own, worn[n]]))])) : null;
    const shim = 'Object.fromEntries(await Promise.all(Object.entries('
      + (byWorn ? `Object.assign(${JSON.stringify(srcs)}, ${JSON.stringify(byWorn)}[new URLSearchParams(location.search).get('skin')] || {})` : JSON.stringify(srcs))
      + ').map(async (e) => [e[0], await __mojGet(e[1])])))';
    return html.slice(0, objStart) + shim + html.slice(objEnd + 1);
  };

  // ── shared world-geometry bank ──────────────────────────────────────
  // The figure hoist's sibling: with mapRef terrain inheritance, a map's mode-variant levels bake
  // IDENTICAL geometry literals (`const GROUPS/REPEATS/TEXTURES = …` — safeJson output, plain JSON)
  // into every page. Hoist any big one into a content-hashed `assets/geometry/` file + a fetch
  // shim; identical literals across pages (7 variants of one map) ship exactly once. Small
  // literals stay inline — a fetch roundtrip isn't worth it under the threshold (env-overridable
  // for tests).
  const HOIST_MIN = Number(process.env.MOJULO_EXPORT_GEOMETRY_HOIST_MIN || 256 * 1024);
  const geometryFiles = new Map();   // rel path → true (written)
  const hoistGeometry = async (html) => {
    for (const name of ['GROUPS', 'REPEATS', 'TEXTURES']) {
      const marker = `const ${name} = `;
      const at = html.indexOf(marker);
      if (at < 0) continue;
      const start = at + marker.length;
      if (html[start] !== '{' && html[start] !== '[') continue;
      const end = scanJsonValue(html, start);
      if (end + 1 - start < HOIST_MIN) continue;
      const body = html.slice(start, end + 1);
      const h = createHash('sha256').update(body).digest('hex').slice(0, 8);
      const rel = `assets/geometry/${name.toLowerCase()}-${h}.json`;
      if (!geometryFiles.has(rel)) { geometryFiles.set(rel, true); await write(rel, body); }
      fetched[`../${rel}`] = Buffer.byteLength(body);
      html = html.slice(0, start) + `await __mojGet(${JSON.stringify(`../${rel}`)})` + html.slice(end + 1);
    }
    return html;
  };
  // THE PAGE'S LOADER (its banks fetched at once, as soon as its script runs, rather than one after another): what
  // arrives said to the shell as it arrives (level-contract.js MSG_LOADING: how far, by the bytes the export wrote, and
  // what it is on), so the shell's loading screen moves while a big level's banks come and holds until its first frame
  const hoistShared = async (html, alts = null) => {
    fetched = {};
    const out = await hoistGeometry(await hoistFigures(html, alts)), at = out.indexOf(PAGE_MODULE);
    if (!Object.keys(fetched).length || at < 0) return out;
    return out.slice(0, at + PAGE_MODULE.length) + '\n' + pageLoader(fetched) + out.slice(at + PAGE_MODULE.length);
  };

  const manifest = sketch.manifest;
  const hash = manifestHash(manifest);

  // target 'desktop': the same folder plus the three root files that make it an Electron app (desktop-shell.js)
  const writeDesktop = async () => {
    // (the screen the game is made for sizes its window: desktop-shell.js desktopWindow)
    const app = { title: manifest.title || sketch.title, ref, ...(manifest.screen != null ? { screen: manifest.screen } : {}) };
    await write('package.json', desktopPackageJson(app));
    await write('main.js', desktopMainJs(app));
    await write('.gitignore', DESKTOP_GITIGNORE);
  };
  const desktopResult = async () => (desktop ? {
    target: 'desktop',
    desktop: {
      electron: ELECTRON_TARGET,
      play: `cd ${dir} && npm install && npm start`,
      package: 'npm run package (an unsigned app for this machine, under dist/)',
      gate: `node scripts/export-desktop.mjs --ref ${ref} runs the smoke below from a shell (--electron <path> to name the binary)`,
      ...(deps.smoke === false ? {} : { smoke: await desktopSmoke({ dir, files, ...(deps.smoke || {}) }) }),
    },
    ...(cdnInput && !pluginBuild ? { cdn_note: '`cdn: true` was ignored: a desktop app inlines three.js so it plays offline.' } : {}),
  } : {});

  // ── pixelizer branch: already single-file, the export is just the folder dressing ──
  if (era !== undefined && ['pixelizer', 'versus', 'tabletop', 'table-rpg'].includes(manifest.engine)) {
    throw new Error(`export_game: era is read by a game's World pages; a ${manifest.engine} game is drawn by its own single page, which no era changes — export it without era`);
  }
  if (manifest.engine === 'pixelizer') {
    const { emitPixelizerGame } = await import('@/lib/graph/pixelizer/pixelizer-games');
    await write('game.html', emitPixelizerGame(manifest, { title: sketch.title }));
    await writeRecipe('recipe/game.json', manifest);
    if (desktop) await writeDesktop();
    await write('README.md', buildReadme({ manifest, ref, hash, files, engine: 'pixelizer', desktop }));
    const totalBytes = files.reduce((n, f) => n + f.bytes, 0);
    return withHandoff({
      ok: true, ref, engine: 'pixelizer', dir,
      preview_url: `${outcomeUrlFor(ref)}game.html`,
      files, total_bytes: totalBytes,
      note: 'Single-file reducer game — game.html plays anywhere, file:// included.',
      ...(await desktopResult()),
    }, context, { kind: 'page', name: 'game.html', path: path.join(dir, 'game.html'), dir, bytes: totalBytes, download_url: `${outcomeUrlFor(ref)}game.html`, recipe: 'recipe/' });
  }

  // ── versus branch: a fighter's page is single-file too ──
  if (manifest.engine === 'versus') {
    const { emitVersusPage } = await import('@/lib/graph/versus/versus-page');
    const { withCharacters } = await import('@/lib/graph/versus/versus-character');
    // (each arena is a World page of its own the fight frames, served by the dashboard: baked beside the game under
    // levels/, so the folder plays with no server behind it. An arena the store has lost is left out, said in `skipped`)
    const arenas = [], lostArenas = [];
    for (const a of manifest.arenas ?? []) {
      const arena = SketchRepository.getByRef(a.ref);
      if (!arena) { lostArenas.push(a.ref); continue; }
      await write(LEVEL_SRC(a.ref), await emitWorldPage(arena, 'arena', { cdn }));
      arenas.push({ ...a, src: LEVEL_SRC(a.ref) });
    }
    const played = manifest.arenas ? { ...manifest, arenas } : manifest;
    await write('game.html', emitVersusPage(await withCharacters(played), { title: sketch.title }));
    await writeRecipe('recipe/game.json', manifest);
    // (its roll, as data beside it: game/game-credits.js)
    const rolledV = gameCredits(manifest);
    if (rolledV) await write('credits.json', `${JSON.stringify(rolledV, null, 2)}\n`);
    await write('README.md', buildReadme({ manifest, ref, hash, files, engine: 'versus' }));
    const totalBytes = files.reduce((n, f) => n + f.bytes, 0);
    return withHandoff({
      ok: true, ref, engine: 'versus', dir,
      preview_url: `${outcomeUrlFor(ref)}game.html`,
      files, total_bytes: totalBytes,
      note: arenas.length
        ? `A versus fighter: game.html and its ${arenas.length} arena page${arenas.length > 1 ? 's' : ''} under levels/ play anywhere, file:// included, two players on one keyboard or two pads.`
        : 'Single-file versus fighter: game.html plays anywhere, file:// included, two players on one keyboard or two pads.',
      ...(lostArenas.length ? { skipped: lostArenas.map((r) => `arena '${r}' is not in the store: left out`) } : {}),
    }, context, { kind: 'page', name: 'game.html', path: path.join(dir, 'game.html'), dir, bytes: totalBytes, download_url: `${outcomeUrlFor(ref)}game.html`, recipe: 'recipe/' });
  }

  // ── tabletop branch: a board game's page is single-file, the kernel and the computer inside it ──
  if (manifest.engine === 'tabletop') {
    const { emitTabletopGame } = await import('@/lib/graph/tabletop/tabletop-manifest');
    await write('game.html', emitTabletopGame(manifest, { title: sketch.title }));
    await writeRecipe('recipe/game.json', manifest);
    await write('README.md', buildReadme({ manifest, ref, hash, files, engine: 'tabletop' }));
    const totalBytes = files.reduce((n, f) => n + f.bytes, 0);
    return withHandoff({
      ok: true, ref, engine: 'tabletop', dir,
      preview_url: `${outcomeUrlFor(ref)}game.html`,
      files, total_bytes: totalBytes,
      note: 'Single-file board game: game.html plays anywhere, file:// included, against the computer.',
    }, context, { kind: 'page', name: 'game.html', path: path.join(dir, 'game.html'), dir, bytes: totalBytes, download_url: `${outcomeUrlFor(ref)}game.html`, recipe: 'recipe/' });
  }

  // ── table-rpg branch: a table game's page is single-file, the kernel inside it; its book and its characters printed ──
  if (manifest.engine === 'table-rpg') {
    const { emitTableRpgGame, tableRpgBookOf, tableRpgPaper } = await import('@/lib/graph/table-rpg/table-rpg-manifest');
    await write('game.html', emitTableRpgGame(manifest, { title: sketch.title, bookHref: 'book.html' }));
    // the party's and the cast's characters photographed for the book (a browser on the machine; none, and the sheets
    // print without: never a download, whatever scope the export runs in)
    const shoot = deps.portraits ?? (await import('./table-rpg-portraits.js')).tableRpgPortraits;
    const { portraits, foes: foePortraits, items: itemPortraits, missing } = await withoutChromiumFetch(() => shoot(manifest, { paper: tableRpgPaper(manifest) }));
    const book = tableRpgBookOf(manifest, { title: sketch.title, portraits, foePortraits, itemPortraits }).html, characters = tableRpgBookOf(manifest, { title: sketch.title, parts: ['party'], portraits }).html;
    await write('book.html', book);
    await write('characters.html', characters);
    // the PDFs need a browser: one already on the machine prints them; none, and the pages print from any browser
    let printed = null;
    try {
      const printPdf = deps.printPdf ?? (await import('@/lib/graph/book/book-pdf')).printPdf;
      await write('book.pdf', await printPdf(book, { allowFetch: false }));
      await write('characters.pdf', await printPdf(characters, { allowFetch: false }));
      printed = true;
    } catch (err) { printed = err.message.split('\n')[0]; }
    await writeRecipe('recipe/game.json', manifest);
    await write('README.md', buildReadme({ manifest, ref, hash, files, engine: 'table-rpg' }));
    const totalBytes = files.reduce((n, f) => n + f.bytes, 0);
    return withHandoff({
      ok: true, ref, engine: 'table-rpg', dir,
      preview_url: `${outcomeUrlFor(ref)}game.html`,
      book_url: `${outcomeUrlFor(ref)}${printed === true ? 'book.pdf' : 'book.html'}`,
      characters_url: `${outcomeUrlFor(ref)}${printed === true ? 'characters.pdf' : 'characters.html'}`,
      files, total_bytes: totalBytes,
      ...(missing.length ? { portraits_missing: missing } : {}),
      note: `A table game: game.html plays in text anywhere, file:// included; book.html is its game book and characters.html its party's sheets${printed === true ? ', each printed beside it as a PDF' : `. No PDF was printed (${printed}): open a page in any browser and print it, or point MOJULO_CHROMIUM at a browser and export again`}.`,
    }, context, { kind: 'page', name: 'game.html', path: path.join(dir, 'game.html'), dir, bytes: totalBytes, download_url: `${outcomeUrlFor(ref)}game.html`, recipe: 'recipe/' });
  }

  // ── world/level games: resolve once with folder-relative resolvers, then bake each part ──
  const resolved = resolveStoredGame(ref, manifest, (r) => SketchRepository.getByRef(r), LEVEL_SRC, MENU_SRC, BEATS_SRC, PORTRAIT_SRC, PREVIEW_SRC);
  const { getSketch } = resolved;
  const norm = resolved.manifest;

  // menu.art (title-card backdrop): copy a locally-bound image into assets/ and repoint the
  // SHELL's copy at the folder-relative path, so the export stays self-contained (zero network
  // fetches). Only /outcomes/… art is copied — an absolute http(s)/data: value passes
  // through untouched. The recipe keeps the SOVEREIGN serve-side value, not the assets/ path.
  let shellManifest = norm;
  for (const [key, base] of [['art', 'menu-art'], ['setupArt', 'setup-art']]) {
    const m = typeof shellManifest.menu?.[key] === 'string'
      ? shellManifest.menu[key].match(/^\/outcomes\/([^/]+)\/(.+)$/) : null;
    if (!m) continue;
    const srcAbs = path.join(outcomeDirFor(decodeURIComponent(m[1])), decodeURIComponent(m[2]));
    const ext = path.extname(srcAbs) || '.png';
    await write(`assets/${base}${ext}`, await fs.readFile(srcAbs));
    shellManifest = { ...shellManifest, menu: { ...shellManifest.menu, [key]: `assets/${base}${ext}` } };
  }

  // mode-variant map stills (`shot` on menu mode variants — the setup carousel): same treatment
  // as menu.art — locally-bound /outcomes/… images are copied into assets/maps/ and the SHELL's
  // resolved menu repointed, so the carousel works offline. Non-outcome URLs pass through; the
  // recipe keeps the sovereign serve-side values. The shell hides the carousel if an image is
  // missing, so an export baked before the stills existed still degrades to the label buttons.
  let shellMenu = resolved.menu;
  if (shellMenu) {
    const copied = new Map();   // sovereign URL → assets path (a shot shared across modes copies once)
    const repointShots = async (entries) => {
      const out = [];
      for (const en of entries) {
        if (en && en.kind === 'menu' && Array.isArray(en.entries)) { out.push({ ...en, entries: await repointShots(en.entries) }); continue; }
        if (!en || en.kind !== 'mode' || !Array.isArray(en.variants)) { out.push(en); continue; }
        const variants = [];
        for (const vr of en.variants) {
          const m = typeof vr?.shot === 'string' ? vr.shot.match(/^\/outcomes\/([^/]+)\/(.+)$/) : null;
          if (!m) { variants.push(vr); continue; }
          if (!copied.has(vr.shot)) {
            const srcAbs = path.join(outcomeDirFor(decodeURIComponent(m[1])), decodeURIComponent(m[2]));
            const rel = `assets/maps/${path.basename(srcAbs)}`;
            await write(rel, await fs.readFile(srcAbs));
            copied.set(vr.shot, rel);
          }
          variants.push({ ...vr, shot: copied.get(vr.shot) });
        }
        out.push({ ...en, variants });
      }
      return out;
    };
    shellMenu = await repointShots(shellMenu);
  }

  // front.cover (the light shell's title backdrop): a cover sketch's composite is written to assets/cover.png, a bound
  // /outcomes/… image is copied; the shell's copy points at the folder path, the recipe keeps the ref or the URL
  let frontArt = resolved.frontArt;
  if (frontArt) {
    const fc = norm.front.cover;
    if (typeof fc === 'string') {
      // loaded here, not at boot: the compositor needs sharp, which the stdio boot never loads
      const { compositeCoverForSketch } = await import('@/lib/graph/image-outcomes/cover-compositor');
      await write('assets/cover.png', await compositeCoverForSketch(getSketch(fc)));
      frontArt = { ...frontArt, src: 'assets/cover.png' };
    } else {
      const m = frontArt.src.match(/^\/outcomes\/([^/]+)\/(.+)$/);
      if (m) {
        const srcAbs = path.join(outcomeDirFor(decodeURIComponent(m[1])), decodeURIComponent(m[2]));
        const rel = `assets/front-art${path.extname(srcAbs) || '.png'}`;
        await write(rel, await fs.readFile(srcAbs));
        frontArt = { ...frontArt, src: rel };
      }
    }
  }

  // the game's cutscenes that are films (flow-films.js): each film's video copied into assets/cutscenes/ and the SHELL's
  // copy of the step pointed at it; the recipe keeps the film's ref. A film with no video yet is said, never refused
  const { flowFilms, withFlowVideos } = await import('@/lib/graph/game/flow-films.js');
  let cutscenesMissing = [];
  if (flowFilms(shellManifest.flow).length) {
    const { flowFilmVideos } = await import('@/lib/mcp/tools/film.js');
    const videos = await flowFilmVideos(shellManifest, getSketch), rels = {};
    for (const [film, V] of Object.entries(videos)) { rels[film] = `assets/cutscenes/${film}.mp4`; await write(rels[film], await fs.readFile(V.file)); }
    const W = withFlowVideos(shellManifest, (film) => rels[film] ?? null);
    shellManifest = W.manifest; cutscenesMissing = W.missing;
  }
  // the story slides painted from words (game/flow-plates.js, matte-paint/story-plate.js): each slide's plate painted
  // now and written to assets/story/, the SHELL's copy of the slide pointed at it; the recipe keeps the words
  const { flowPlates, withFlowPlates } = await import('@/lib/graph/game/flow-plates.js');
  let storyPlates = 0;
  const storySays = [];
  if (flowPlates(shellManifest.flow).length) {
    const { readPlate } = await import('@/lib/graph/matte-paint/story-plate.js');
    const { castPlatePng } = await import('@/lib/graph/matte-paint/story-plate-cast.js');
    const rels = new Map();
    for (const { step, i, plate } of flowPlates(shellManifest.flow)) {
      const { plate: P } = readPlate(plate);
      if (!P) continue;
      const rel = `assets/story/${step.replace(/[^\w-]/g, '_')}-${i + 1}.png`;
      // (the characters it names cut out of their own figures, drawn as the game draws them; else their silhouettes)
      const { png, says } = await castPlatePng(P, { W: 1280, H: 720, getSketch });
      await write(rel, png);
      storySays.push(...says);
      rels.set(`${step}:${i}`, rel);
      storyPlates++;
    }
    shellManifest = withFlowPlates(shellManifest, (step, i) => rels.get(`${step}:${i}`) ?? null);
  }
  // front.stage (game/front-stage.js, front-plates.js): the start screen's subjects pictured now, each captured on its own
  // World page, cut out and drawn in the stage's treatment in the game's colours, written to assets/front/; a subject
  // that could not be pictured (no browser, no sketch) is said, and the stage draws its name and its ground without it
  let frontStage = null, stageSays = [];
  const WARM_MAX = 30 * 1024 * 1024;
  // (the play shell's front.stage, or the arena shell's menu.stage: one stage, baked the same)
  const stageOf = norm.shell === 'play' ? norm.front?.stage : norm.menu?.stage;
  if (stageOf) {
    const { bakeFrontStage } = await import('@/lib/graph/game/front-plates');
    const T = norm.theme || {}, hex = (v, d) => (typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v) ? v : d);
    const colours = { ink: hex(T.ink, '#e8edf4'), accent: hex(T.accent, '#5fb0ff'), bg: hex(T.bg, '#0e1116') };
    // the picture the person brought (front-background.js) is the start screen on its own, with the game's name and its
    // menu: the character is never drawn over it again (the picture may well show it). One that is not there, or not a
    // picture, is said, and the character stands on the card's graphic ground instead
    let background = null;
    const early = [];
    if (stageOf.background) {
      try {
        const { backgroundBytes } = await import('@/lib/graph/game/front-background');
        const { buffer, ext } = await backgroundBytes(stageOf.background);
        background = `assets/front/background.${ext}`;
        await write(background, buffer);
      } catch (err) { early.push(`front.stage.background: ${err.message}; the character is drawn on the card's graphic ground instead`); }
    }
    const titleArt = stageOf.titleArt
      ? await (await import('@/lib/graph/game/front-background')).exportTitleArt(stageOf.titleArt, write, early)
      : null;
    const baked = background ? { plates: [null], says: [] } : await bakeFrontStage(stageOf, { getSketch, colours });
    const plates = baked.plates, says = [...early, ...baked.says];
    const srcOf = (p) => `assets/front/subject-${p.slot + 1}.png`, glbOf = (p) => `assets/front/subject-${p.slot + 1}.glb`;
    for (const p of plates) if (p) { await write(srcOf(p), p.png); if (p.live) await write(glbOf(p), p.live.glb); }
    // a live stage (mode '3d') loads three.js and its glTF loader only after the pictures show: beside the page (the
    // vendored files, offline), or from the pinned CDN when the export asks for cdn
    const live = plates.some((p) => p && p.live);
    let three = null;
    if (live && cdn) {
      const { CDN_THREE_VERSION } = await import('@/lib/graph/scene/emit-util');
      const at = `https://cdn.jsdelivr.net/npm/three@${CDN_THREE_VERSION}`;
      three = { module: `${at}/build/three.module.min.js`, loader: `${at}/examples/jsm/loaders/GLTFLoader.js` };
    } else if (live) {
      const { VENDOR_DIR: vendor } = await import('@/lib/graph/scene/emit-util');
      for (const f of ['three.module.min.js', 'three.core.min.js', 'addons/loaders/GLTFLoader.js', 'addons/utils/BufferGeometryUtils.js', 'addons/utils/SkeletonUtils.js']) await write(`assets/front/three/${f}`, await fs.readFile(path.join(vendor, f)));
      three = { module: 'assets/front/three/three.module.min.js', loader: 'assets/front/three/addons/loaders/GLTFLoader.js' };
    }
    frontStage = {
      ...(titleArt ? { titleArt } : {}),
      plates: plates.map((p) => (p ? { src: srcOf(p), width: p.width, height: p.height, frame: p.frame, ...(p.live ? { live: { glb: glbOf(p), clip: p.live.clip } } : {}) } : null)),
      ...(three ? { three } : {}),
      ...(background ? { background } : {}),
    };
    stageSays = says;
  }
  // (a staged game's shell is written once its levels are: it warms the first of them while its title is up)
  // the turns' option pictures (turn.js `art`): each sketch's still written to assets/portraits/<ref>.png, the shell's
  // options pointed at it; an image's address as it is. A sketch that cannot be drawn keeps the server's route
  let pickArt = null;
  {
    const refs = new Set();
    for (const st of Object.values(shellManifest.flow?.steps ?? {})) for (const p of Array.isArray(st?.picks) ? st.picks : []) for (const o of Array.isArray(p?.from?.options) ? p.from.options : []) if (o && typeof o.art === 'string' && !/[/.:]/.test(o.art)) refs.add(o.art);
    for (const ref of refs) {
      const sk = getSketch(ref);
      if (!sk) continue;
      try {
        const { value: png } = await withChromiumFetch(() => rasterizeSketchToPng(sk, { scale: 1 }));
        const rel = `assets/portraits/${ref}.png`;
        await write(rel, png);
        (pickArt ||= {})[ref] = rel;
      } catch { /* (no Chromium here: the option keeps the server's still) */ }
    }
  }
  const artWarnings = [];
  const uiArt = norm.shell === 'play' && norm.ui?.art
    ? await (await import('@/lib/graph/game/front-background')).exportUiArt(norm.ui.art, write, artWarnings)
    : null;
  const writeShell = () => write('game.html', emitShellFor(resolved, { manifest: shellManifest, menu: shellMenu, frontArt, ...(uiArt ? { uiArt } : {}), ...(frontStage ? { frontStage } : {}), ...(pickArt ? { pickArt } : {}), ...(shellWarm ? { warm: shellWarm, preload: true } : {}) }));
  await writeRecipe('recipe/game.json', norm);

  // levels — the ?walk=1&hud=0&download=1 bake, one page per level, figure bank hoisted shared.
  // A light level (mapRef terrain inheritance, worlds/map-ref.js) ships its MAP recipe beside it —
  // the level recipe alone can't re-mint without the map row it inherits from. Deduped: the whole
  // point of mapRef is that the map manifest exists ONCE for all its mode variants. A city's segment
  // level reads its city plan by ref (`city`) the same way, so the plan ships once beside its segments.
  let firstPage = null;
  for (const lv of resolved.levels) {
    const levelSketch = getSketch(lv.ref);
    // (a level whose hero has a wardrobe, gameworld/hero-wardrobe.js: every skin's figure baked to its own file, the
    // page fetching the worn one's in place of the hero's own)
    const SB = skinBakes(levelSketch.manifest);
    const page = await hoistShared(await emitWorldPage(SB.alts ? { ...levelSketch, manifest: SB.manifest } : levelSketch, 'level', { cdn, era, reads: eraReads }), SB.alts);
    if (firstPage === null) firstPage = page;
    await write(LEVEL_SRC(lv.ref), page);
    await writeRecipe(`recipe/${lv.ref}.json`, levelSketch.manifest);
  }
  for (const [key, recipe] of resolved.maps) {
    if (recipe) await writeRecipe(`recipe/${key}.json`, recipe);
  }

  // THE RAMP: the title warms the first level, the page and the shared files it fetches (the figure and geometry banks),
  // so play starts from the browser's cache: a staged game's by its stage (front-stage-page.js), any other play shell's by
  // its screens (play-shell.js cfg.warm). None past WARM_MAX, which a phone would pay for before the player asked, counted
  // as the files cross the wire (compressed, as a host sends a page of text and numbers: a raw count overstated one four
  // times over). A play shell OPENS that level ahead (play-shell.js cfg.preload): built, held and drawn unseen behind its
  // title, so Start reveals it, the title's music waiting for it
  let shellWarm = null;
  if (firstPage !== null && resolved.levels.length) {
    const wireOf = async (rel) => { try { return gzipSync(await fs.readFile(path.join(dir, rel))).length; } catch { return 0; } };
    // (every shared file the page names: a bank fetched outright, and the figure bank's map of names to files)
    const fetched = [...new Set([...firstPage.matchAll(/(["'])\.\.\/(assets\/[^"']+\.json)\1/g)].map((m) => m[2]))];
    const warm = [LEVEL_SRC(resolved.levels[0].ref), ...fetched];
    let total = 0;
    for (const rel of warm) total += await wireOf(rel);
    if (total <= WARM_MAX) { if (frontStage) frontStage = { ...frontStage, warm }; else shellWarm = warm; }
    else if (frontStage) stageSays.push(`front.stage: the first level is ${(total / 1048576).toFixed(1)} MB over the wire, past the ${WARM_MAX / 1048576} MB a title warms: it loads when play is pressed`);
  }
  await writeShell();

  // menu worlds (a hangar, a viewer) — resolveGame already verified the refs exist
  for (const en of norm.menu?.entries || []) {
    if (en.kind !== 'world') continue;
    const menuSketch = getSketch(en.ref);
    await write(MENU_SRC(en.ref), await hoistShared(await emitWorldPage(menuSketch, 'menu', { cdn, era, reads: eraReads })));
    await writeRecipe(`recipe/${en.ref}.json`, menuSketch.manifest);
  }

  // music — the shell's score as offline WAV renders, looped like the served beats.wav?loop=1 (game-resolve.js)
  const stingers = new Set([norm.music?.victory, norm.music?.defeat].filter(Boolean));
  const beatsRefs = [...new Set([norm.music?.menu, norm.music?.about, ...(norm.music?.battle || []), ...stingers].filter(Boolean))];
  for (const br of beatsRefs) {
    const m = getSketch(br).manifest;
    // a stinger plays once (and an sfx is a one-shot): rendered whole, no loop fold
    const rendered = await renderBeatsOffline(m, m.kind === 'beats-sfx' || stingers.has(br) ? {} : { loop: true });
    await write(BEATS_SRC(br), rendered.wav);
  }

  // setup presentation — hangar card portraits (PNG stills) + preview turntables.
  // A 3D portrait bakes in headless Chromium; this export is an explicit render, so
  // it may download Chrome for Testing on a host without a browser (browser_download).
  let browserDownload = null;
  for (const slice of Object.values(norm.setup || {})) {
    if (slice.style !== 'hangar') continue;
    for (const card of Object.values(slice.cards || {})) {
      if (card.portrait) {
        const { value: png, fetched } = await withChromiumFetch(() => rasterizeSketchToPng(getSketch(card.portrait), { scale: 2 }));
        if (fetched) browserDownload = fetched.notice;
        await write(PORTRAIT_SRC(card.portrait), png);
      }
      if (card.preview) {
        await write(PREVIEW_SRC(card.preview), await hoistShared(await emitWorldPage(getSketch(card.preview), 'preview', { cdn, era, reads: eraReads })));
      }
      // per-livery preview turntables (livery-ingame): one page per swatch so the setup carousel
      // repaints offline too. De-duped against card.preview (the default livery reuses it).
      for (const l of (card.liveries || [])) {
        if (l && l.preview && l.preview !== card.preview) {
          await write(PREVIEW_SRC(l.preview), await hoistShared(await emitWorldPage(getSketch(l.preview), 'preview', { cdn, era, reads: eraReads })));
        }
      }
    }
  }

  if (desktop) await writeDesktop();
  // the roll the game carries, as data beside it, for a team's own credits screen (game/game-credits.js)
  const rolled = gameCredits(norm);
  if (rolled) await write('credits.json', `${JSON.stringify(rolled, null, 2)}\n`);
  await write('README.md', buildReadme({ manifest: norm, ref, hash, files, figureBank: figureFiles.size > 0, geometryBank: geometryFiles.size > 0, desktop }));

  const totalBytes = files.reduce((n, f) => n + f.bytes, 0);
  const heavy = files.filter((f) => f.bytes > 25 * 1024 * 1024).map((f) => f.file);
  return withHandoff({
    ok: true, ref, engine: 'shell', gameplay: resolved.receipt, dir, ...(era !== undefined ? { era, era_marks: { approximated: Object.fromEntries([...eraReads].sort(([a], [b]) => a.localeCompare(b))) } } : {}),
    preview_url: `${outcomeUrlFor(ref)}game.html`,
    files, total_bytes: totalBytes,
    ...(storyPlates ? { story_plates: { files: storyPlates, note: 'the story slides painted from their words into assets/story/ (matte-paint/story-plate.js), the characters they name cut out of their own figures', ...(storySays.length ? { says: [...new Set(storySays)] } : {}) } } : {}),
    ...(cutscenesMissing.length ? { cutscenes_missing: cutscenesMissing.map((c) => ({ ...c, says: `the film ${c.film} has no video yet: the cutscene '${c.step}' is passed over`, try: `forge_motion({ film: { ref: '${c.film}', run: 'animatic' } }), then export again` })) } : {}),
    ...(figureFiles.size ? { figure_bank: { files: figureFiles.size, note: 'shared rigged-figure bank hoisted out of every page into assets/figures/ (deduped by content) — serve the folder over HTTP; file:// no longer loads levels' } } : {}),
    ...(geometryFiles.size ? { geometry_bank: { files: geometryFiles.size, note: 'shared world-geometry bank hoisted into assets/geometry/ (content-deduped — mode variants of one map ship its terrain once); same HTTP-server requirement as the figure bank' } } : {}),
    ...(heavy.length ? {
      note: `Files over 25MB (${heavy.join(', ')}) exceed some static hosts' per-file limits (e.g. Cloudflare Pages) — GitHub Pages allows up to 100MB/file. Level weight is geometry; a lighter world recipe shrinks it.`,
    } : {}),
    ...(norm.ui?.art ? { ui_art: { slots: Object.keys(uiArt || {}), warnings: artWarnings } } : {}),
    ...(frontStage ? { front_stage: { ...(frontStage.titleArt ? { titles: frontStage.titleArt.locales } : {}), pictured: frontStage.plates.filter(Boolean).length, of: frontStage.plates.length, ...(frontStage.background ? { background: frontStage.background } : {}), ...(frontStage.three ? { live: frontStage.plates.filter((p) => p && p.live).length } : {}), ...(frontStage.warm ? { warms: frontStage.warm.length } : {}), ...(stageSays.length ? { says: stageSays } : {}) } } : {}),
    ...(browserDownload ? { browser_download: browserDownload } : {}),
    ...(pluginBuild && cdnInput ? { cdn_note: '`cdn: true` was ignored: the Claude plugin build of mojulo writes only self-contained pages.' } : {}),
    ...(await desktopResult()),
  }, context, { kind: 'folder', name: 'game.html', path: dir, dir, bytes: totalBytes, download_url: `${outcomeUrlFor(ref)}game.html`, recipe: 'recipe/' });
}

// An independent edition. Reissuing the recipe never replaces the game or an older book.
export async function publishGameBook(input, context = {}) {
  const { gameEditions } = await import('@/lib/graph/publication/game-book');
  const manifest = input?.ref === undefined ? undefined : SketchRepository.getByRef(input.ref)?.manifest;
  const { book, html, reader, linked } = gameEditions(input, manifest);
  const ref = 'cook_' + randomUUID().replaceAll('-', '').slice(0, 12);
  const dir = outcomeDirFor(ref);
  const files = { 'book.html': html, 'reader.html': reader, 'book.json': JSON.stringify(book, null, 2),
    'recipe.json': JSON.stringify(input, null, 2) };
  await fs.mkdir(path.dirname(dir), { recursive: true });
  await fs.mkdir(dir);
  try {
    for (const [name, data] of Object.entries(files)) await fs.writeFile(path.join(dir, name), data);
  } catch (error) {
    await fs.rm(dir, { recursive: true, force: true });
    throw error;
  }
  const url = outcomeUrlFor(ref) + 'book.html';
  return withHandoff({ ok: true, ref, dir, preview_url: url, files: Object.keys(files),
    form: input.form, chapters: book.chapters.length, linked,
    ...(manifest ? { game: input.ref, game_hash: manifestHash(manifest) } : {}),
    note: 'Open book.html to print or reader.html to turn pages. Use book.json in play.library. Revise recipe.json and reissue after rule changes. Check authored text separately.',
  }, context, { kind: 'page', name: 'book.html', path: path.join(dir, 'book.html'), dir,
    bytes: Buffer.byteLength(html), download_url: url, recipe: 'recipe.json' });
}

export function registerExportGameTools() {
  registerTool({
    name: 'publish_game_book',
    description: 'Write an offline game publication, reader and editable recipe. Read get_game_vocab with id game-publications for block examples. Optional ref reads an existing game. No game changes.',
    inputSchema: {
      type: 'object', required: ['form', 'title'], additionalProperties: false,
      properties: {
        form: { type: 'string', enum: ['lore-book', 'stat-sheet', 'manual', 'bestiary', 'grimoire'] },
        title: { type: 'string', maxLength: 150 }, subtitle: { type: 'string' }, by: { type: 'string' },
        ref: { type: 'string', description: 'Game sketch with public source blocks.' },
        chapters: { type: 'array', maxItems: 32, items: { type: 'object' }, description: 'Chapters with title and blocks.' },
        cover: { type: 'array', items: { type: 'string' }, maxItems: 4 },
        parchment: { type: 'object' }, ink: { type: 'object' },
        manual: { type: 'object', description: 'Lorecube monster manual for a bestiary.' },
        tree: { type: 'object', description: 'Lorecube skill tree for a grimoire.' },
      },
    },
    handler: publishGameBook,
  });
  registerTool(withPluginProfile({
    name: 'export_game',
    // May fetch Chrome for Testing first, then bake: past the 120 s default.
    timeoutMs: RENDER_TOOL_TIMEOUT_MS,
    description:
      'Materialize a stored game as a portable folder — the game sibling of export_model / export_beats. '
      + 'Pass a game `ref` (a create_game / create_pixelizer_game sketch). The default writes `data/outcomes/<ref>/`: '
      + '`game.html` (the shell), `levels/<ref>.html` (three.js inlined; `cdn: true`: off the pinned CDN; banks hoisted '
      + 'to `assets/` — serve over HTTP, file:// does not load levels), `assets/<ref>.wav` (the score), `recipe/*.json` '
      + '(the SOVEREIGN manifests: re-mintable) + a README; `git init && gh repo create` away from a '
      + "GitHub-Pages URL. `target:'desktop'` adds `package.json` + `main.js`: the same folder is an Electron app "
      + '(`npm install && npm start`, offline). Deterministic; previews at `/outcomes/<ref>/game.html`, '
      + 'exactly what ships. Slow for big games (each level a full bake). Reach for "export this game", "make '
      + 'it playable outside mojulo", "publish it to GitHub Pages", "make it a desktop app". The web build is the '
      + "game: a team's engine takes its levels and assets, not the game, through export_model { ref, engine } "
      + "(`engine: 'godot'` on the game hands off every level).",
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string', description: 'Existing game sketch ref (`sk_…`, kind `game`). Errors on other kinds.' },
        // (a team's engine is export_model's `engine`, the engine handoff)
        target: { type: 'string', enum: ['web', 'desktop'], description: 'Optional. Default `web` (the self-contained folder). `desktop`: that folder as an Electron app.' },
        era: { type: 'string', enum: ['gen-6', 'gen-7'], description: 'Optional. The era its pages are drawn in, the cube\'s by default: the same recipe, another render. Web and desktop.' },
        cdn: { type: 'boolean', description: "web target only (a desktop app always inlines). Default false: every level/menu/preview page inlines three.js (~1 MB each) and contacts no server. `true` loads three.js from the pinned jsdelivr CDN, the only form a page door running a CSP will execute." },
      },
      required: ['ref'],
    },
    handler: exportGameHandler,
  }, {
    edits: [['; `cdn: true`: off the pinned CDN; banks hoisted', '; banks hoisted']],
    schema: (schema) => {
      delete schema.properties.cdn;
      return schema;
    },
  }));
}
