/**
 * versus page — a versus game's playable page, as one self-contained HTML file.
 *
 * The pure modules are inlined by concatenation (they only import from each other, so stripping their import lines
 * and `export ` yields one classic script, as the pixelizer shells do), followed by the browser shell
 * (versus-play.client.js) and the game's data: its title, its roster as recipes (an intent is solved here, on the
 * server; the page compiles the recipes), its stages. Recipes, not renders: the stored game is a few words, the page
 * is regenerated on every read. No network, no CDN.
 *
 *   manifest = { kind: 'game', engine: 'versus', title?, roster?: [intent | { recipe }], stages?: [stage],
 *                arenas?: [{ ref, name?, says?, lab? }] (lab: the training ground, where training is fought), rules?: { rounds?, timer?, systems?, … (versus-core readRules) } }
 *
 * A spawned game is extended by editing this manifest (update_sketch): a roster entry's weapon, tunes, own
 * specials and slot overrides (versus-solver.js, versus-compile.js), the rules and their systems.
 * readVersusManifest is the gate: every fighter compiles and every rule reads, or it says why.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { moduleDir } from '../../module-dir.js';
import { solveFighter } from './versus-solver.js';
import { compileFighter } from './versus-compile.js';
import { readRules } from './versus-core.js';
import { FIGHT_KINDS, kindRecipe } from './versus-kinds.js';
import { lawStamp } from './versus-laws.js';
import { DEFAULT_ROSTER, DEFAULT_STAGES } from './versus-roster.js';
import { ARENA_PLANE } from './versus-arena.js';
import { readLane } from './versus-lane.js';
import { houseLook, FIGHT_HOUSE_IDS } from '../gameworld/warriors-road.js';
import { MSG_READY, MSG_INIT, MSG_OUTCOME, CONTRACT_VERSION } from '../game/level-contract.js';
import { buildControlsKernel } from '../controls/controls-kernel.js';
import { SCHEMES as CONTROL_SCHEMES } from '../controls/schemes.js';
import { buildSeatsKernel } from '../controls/seats-kernel.js';
import { DEVICES } from '../controls/devices.js';
import { FRONT_CARDS } from '../playscape/ui/front-cards/loader.js';

// the level wire a hosted arena speaks (the game shell's own handshake: ready → init → outcome)
export const VERSUS_WIRE = Object.freeze({ ready: MSG_READY, init: MSG_INIT, outcome: MSG_OUTCOME, version: CONTRACT_VERSION });

const SRC = moduleDir(import.meta.url, 'lib/graph/versus');

// the order matters: each module only uses names from the ones before it
export const VERSUS_PAGE_MODULES = Object.freeze([
  'versus-rig.js', 'versus-balance.js', 'versus-library.js', 'versus-traditions.js', 'versus-react.js', 'versus-fx.js', 'versus-compile.js', 'versus-movelist.js', 'versus-input.js', 'versus-core.js', 'versus-cpu.js',
]);

// the runtime reads its players through the controls kernel (controls/): the kernel, the families it reads, the versus
// scheme's bindings and the seats kernel (each player a controller) lead the runtime wherever it is inlined
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const versusControls = () => `const __VS_CTL = (${buildControlsKernel.toString()})();
const __VS_DEV = ${json({ keyboard: DEVICES.keyboard, gamepad: DEVICES.gamepad })};
const __VS_SCHEME = ${json(CONTROL_SCHEMES.versus)};
const __VS_BIND = __VS_CTL.resolve(__VS_SCHEME, __VS_DEV);
const __VS_SEATK = (${buildSeatsKernel.toString()})();
`;

/** A sibling module as a classic-script fragment (import lines and `export ` stripped); the runtime client comes with the
 * controls it reads (versusControls). */
export const versusSource = (file) =>
  (file === 'versus-runtime.client.js' ? versusControls() : '') +
  readFileSync(join(SRC, file), 'utf8')
    .replace(/^import[^\n]*\n/gm, '')
    .replace(/^export /gm, '');

const PALETTE = ['#e0503a', '#3a9be0', '#9a4ae0', '#e0a23a', '#3ae08a', '#e03a9a', '#c8c8c8', '#6ad0d0'];

/** A roster entry (an intent, or { recipe }) → the page's entry: id, name, color, archetype, recipe. */
export function rosterEntry(entry, k = 0) {
  // a character (versus-character.js) is measured where the game is served, before it reaches here
  if (entry.hero !== undefined) throw new Error(`versus: roster[${k}] is a character (hero.ref '${entry.hero?.ref}'): it is measured from the store where the game is served`);
  const solved = entry.recipe ?? solveFighter(entry).recipe;
  // (a character's own strikes in their slots and its own guard, versus-hero.js: laid over what the solver chose)
  const own = entry.heroNormals ? { ...solved, normals: { ...solved.normals, ...entry.heroNormals }, guard: entry.guard } : solved;
  // (a character is drawn as it was made, its legs in its stance: it pushes with them, versus-compile.js pushOf)
  const recipe = entry.character ? { ...own, bodyPush: 'legs' } : own;
  return {
    id: recipe.id, name: recipe.name, archetype: recipe.archetype ?? entry.archetype ?? null,
    color: entry.color ?? PALETTE[k % PALETTE.length], recipe,
    ...(entry.character ? { character: entry.character } : {}),
  };
}

/** The game data the page carries. */
export function versusGameData(manifest = {}) {
  const rules = rulesOf(manifest.rules);
  // (what the rules' systems need of a fighter, filled in where its recipe has none: versus-kinds.js kindRecipe)
  const roster = (manifest.roster ?? DEFAULT_ROSTER).map(rosterEntry).map((e) => ({ ...e, recipe: kindRecipe(e.recipe, rules) }));
  if (roster.length < 1) throw new Error('versus: a roster needs at least one fighter');
  const stages = manifest.stages ?? DEFAULT_STAGES;
  // a fight kind's look draws the swing trails (versus-kinds.js); no kind, no look
  const look = manifest.rules?.kind && FIGHT_KINDS[manifest.rules.kind] ? FIGHT_KINDS[manifest.rules.kind].look : null;
  // arenas: scapeshift stage worlds carrying the fight channel, hosted in a frame (`src`: their World page)
  const arenas = (manifest.arenas ?? []).map((a) => ({ ref: a.ref, name: a.name ?? a.ref, ...(a.says ? { says: a.says } : {}), ...(a.lab ? { lab: true } : {}), src: a.src ?? `/api/sketches/${encodeURIComponent(a.ref)}/world?hud=0` }));
  // a HOUSE game's skin, words and tagline (gameworld/warriors-road.js houseLook), and the roll its title shows
  const house = manifest.house ? houseLook(manifest.house) : null;
  const roll = Array.isArray(manifest.front?.credits?.roll) ? manifest.front.credits.roll.map((r) => ({ role: r.role, names: [...r.names] })) : null;
  // (the select's tiles, the roster's and the OPEN seats past it a game keeps for fighters still to come: SELECT_SLOTS)
  const slots = Number.isInteger(manifest.slots) && manifest.slots > roster.length ? Math.min(SELECT_SLOTS, manifest.slots) : 0;
  return { title: manifest.title ?? 'Versus', roster, stages, rules, ...(look ? { look } : {}), ...(arenas.length ? { arenas } : {}), ...(house ?? {}), ...(roll && roll.length ? { credits: roll } : {}), ...(slots ? { slots } : {}), wire: VERSUS_WIRE };
}

const rulesOf = (r) => readRules(r);

const MANIFEST_KEYS = ['kind', 'engine', 'title', 'house', 'roster', 'stages', 'arenas', 'rules', 'theme', 'front', 'slots'];
/** the most tiles a select draws: `slots` is how many the game keeps, its roster's first and OPEN seats after them (a
 * fighter still to come: drawn, never picked) */
export const SELECT_SLOTS = 12;

/**
 * The gate a versus manifest pays at mint and on every edit: → { ok, errors, laws }. `laws` is each fighter's stamp
 * (versus-laws.js: { id, held, of, broken }): it advises, never refuses.
 */
export function readVersusManifest(manifest = {}) {
  const errors = [];
  for (const k of Object.keys(manifest)) if (!MANIFEST_KEYS.includes(k)) errors.push(`${k}: a versus game takes ${MANIFEST_KEYS.join(', ')}`);
  if (manifest.roster !== undefined && (!Array.isArray(manifest.roster) || !manifest.roster.length)) errors.push('roster is a list of fighters (intents, or { recipe })');
  if (manifest.house !== undefined && !FIGHT_HOUSE_IDS.includes(manifest.house)) errors.push(`house is a house game: ${FIGHT_HOUSE_IDS.join(' | ')}`);
  if (manifest.front !== undefined && !(manifest.front && typeof manifest.front === 'object' && !Array.isArray(manifest.front))) errors.push('front is { credits: { roll: [{ role, names }] } }');
  if (manifest.slots !== undefined && !(Number.isInteger(manifest.slots) && manifest.slots >= 1 && manifest.slots <= SELECT_SLOTS)) errors.push(`slots is how many fighters the select keeps a tile for, 1 to ${SELECT_SLOTS}: the roster's, then open seats for fighters still to come`);
  try { readRules(manifest.rules); } catch (e) { errors.push(e.message.replace(/^versus: /, '')); }
  const ids = new Set();
  const laws = [];
  (Array.isArray(manifest.roster) ? manifest.roster : []).forEach((entry, i) => {
    try {
      const { recipe } = rosterEntry(entry, i);
      if (ids.has(recipe.id)) throw new Error(`id '${recipe.id}' is taken`);
      ids.add(recipe.id);
      laws.push({ id: recipe.id, ...lawStamp(compileFighter(recipe)) });
    } catch (e) { errors.push(`roster[${i}]: ${e.message.replace(/^versus: /, '')}`); }
  });
  return { ok: !errors.length, errors, laws };
}

/** What an arena's fight channel carries: the plane and walls (m), the floor, the roster solved, the rules, the wire, and
 * each character's own body when the roster has one (versus-character.js characterBodies; none: nothing added). */
export function versusArenaData(v = {}) {
  const rules = rulesOf(v.rules);
  const roster = (v.roster ?? DEFAULT_ROSTER).map(rosterEntry).map((e) => ({ ...e, recipe: kindRecipe(e.recipe, rules) }));
  if (roster.length < 1) throw new Error('versus: an arena needs at least one fighter');
  // (a level that names its LANE, versus-lane.js: its walls and floor the lane's, the lane carried for the runtime to fight
  // in its frame; a stored arena's plane, walls and floor as they were, its lane read from them at heading 0)
  const L = v.lane ? readLane(v.lane, 'versus.lane') : null;
  return { plane: L ? L.at[1] : v.plane ?? ARENA_PLANE, half: L ? L.half : v.half ?? 8, floor: L ? L.floor : v.floor ?? 0, ...(L ? { lane: L } : {}), roster, rules, wire: VERSUS_WIRE, ...(v.bodies ? { bodies: v.bodies } : {}), ...(v.set ? { set: v.set } : {}), ...(v.view === 'near' ? { view: 'near' } : {}),
    // (the game's register, and the level's sun to light it by: versus-levels.js)
    ...(v.register === 'anime' || v.register === 'western' ? { register: v.register, ...(Array.isArray(v.sun) && v.sun.length === 3 ? { sun: v.sun } : {}) } : {}) };
}

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The playable page. */
export function emitVersusPage(manifest = {}, { title } = {}) {
  const data = versusGameData({ ...manifest, title: title ?? manifest.title });
  const lib = [...VERSUS_PAGE_MODULES, 'versus-runtime.client.js'].map((f) => `// ── ${f} ──\n${versusSource(f)}`).join('\n');
  const shell = versusSource('versus-play.client.js');
  // the data rides as JSON; `</` is escaped so nothing in a name can close the script
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  // its title laid out by the champion front card: the card's frames and beats, the canvas draws them
  const F = FRONT_CARDS['champion'], frame = (f) => ({ subjects: f.subjects, title: { box: f.title.box }, menu: { box: f.menu.box } });
  const front = JSON.stringify({ wide: frame(F.frames.wide), tall: frame(F.frames.tall), motion: F.motion });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(data.title)}</title>
<style>
  html, body { margin: 0; height: 100%; background: #0c0a10; overflow: hidden; }
  canvas { display: block; touch-action: none; position: fixed; inset: 0; z-index: 1; }
</style>
</head>
<body>
<canvas id="versus"></canvas>
<script>
"use strict";
(function () {
const VERSUS = ${json};
const VERSUS_FRONT = ${front};
${lib}
${shell}
})();
</script>
</body>
</html>
`;
}
