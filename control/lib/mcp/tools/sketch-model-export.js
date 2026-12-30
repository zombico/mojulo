/**
 * Split out of tools/sketches.js: sketches.js hosted six unrelated tool families in one 2038-line file; each
 * now owns its own module and sketches.js is the registration surface.
 */
// Model EXPORT (GLB, the print-purposed STL / 3MF, OpenUSD usda / usdz, OpenSCAD, IFC, and the
// self-contained world.html) and the mesh-render bind.


import path from 'node:path';
import { stlWarnings } from '@/lib/graph/scene/stl-warnings';
import { promises as fs } from 'node:fs';
import { createHash } from 'node:crypto';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { getServerVersion } from '@/lib/server-version';
import { outcomeDirFor, outcomeUrlFor } from '@/lib/outcomes-paths';
import { isPersonaKind, personaReads } from '@/lib/graph/persona/persona.js';
import { actsOf } from '@/lib/graph/actor/act.js';
import { personaFiles, personaHasFace } from '@/lib/graph/persona/bundle.js';
import { resolveWorldScene, WALK_KINDS } from '@/lib/graph/worlds/world-scene';
import { emitThreeWorld } from '@/lib/graph/scene/scene-three';
import { facesToGlb } from '@/lib/graph/scene/scene-gltf';
import { tposeRig, withProfileJoints } from '@/lib/graph/figures/rig-tpose';
import { isHumanoidRig, humanoidBonesFor } from '@/lib/graph/polygonizer/figure-humanoid-map';
import { godotBoneMapTres, godotBoneMapFile, godotHumanoidImport, GODOT_POST_IMPORT_FILE, GODOT_POST_IMPORT_GD } from '@/lib/graph/scene/godot-humanoid';
import { facesToStl, isPrintableFace } from '@/lib/graph/scene/scene-stl';
import { preparePrint } from '@/lib/graph/scene/prepare-print';
import { fieldGrid } from '@/lib/graph/polygonizer/field-faces';
import { EXPR_GRAMMAR_VERSION } from '@/lib/graph/polygonizer/field-expr';
import { FIELD_DOMAIN_OPS } from '@/lib/graph/polygonizer/field-terms';
import { expandWorkbenchProgram, hasCodeProgram } from '@/lib/graph/worlds/workbench-program';
import { withEquipment } from '@/lib/graph/equipment/expand';
import { expandRBrush } from '@/lib/graph/polygonizer/rbrush-generator';
import { lowerCuts } from '@/lib/graph/polygonizer/workbench-cuts';
import { facesTo3mf } from '@/lib/graph/scene/scene-3mf';
import { facesToUsda, facesToUsdz } from '@/lib/graph/scene/scene-usd';
import { scadExport } from '@/lib/graph/scene/scene-scad';
import { renderScad2d, SCAD_2D_FORMATS } from '@/lib/graph/scad/scad-render';
import { manifestToIfc } from '@/lib/graph/construction/ifc';
import { readStructure } from '@/lib/graph/structure/read';
import { occupancyOf } from '@/lib/graph/structure/programs';
import { scheduleFiles, sheetFiles, allTables } from '@/lib/graph/structure/tables';
import { buildBlenderPack } from '@/lib/graph/scene/blender-pack';
import { buildUnrealAssetPack } from '@/lib/graph/scene/unreal-pack';
import { resolveHandoff, HANDOFF_WHATS, HANDOFF_COPIES, HANDOFF_STONES, HANDOFF_BUDGET_MOST } from '@/lib/graph/scene/handoff';
import { HANDOFF_LANDS } from '@/lib/graph/scene/land-field';
import { writeHandoffGodot } from '@/lib/graph/scene/handoff-godot';
import { writeHandoffBlender } from '@/lib/graph/scene/handoff-blender';
import { writeHandoffUnreal, handoffUnrealCommands, HANDOFF_UNREAL_PATHS, HANDOFF_UNREAL_LOOKS } from '@/lib/graph/scene/handoff-unreal';
import { writeHandoffUnity, handoffUnityCommands, HANDOFF_UNITY_PATHS } from '@/lib/graph/scene/handoff-unity';
import { findUnreal, findUnity } from '@/lib/workers/find';
import { ENGINES } from '@/lib/graph/scene/engines/registry';
import { normalizeGameManifest } from '@/lib/graph/game/game-manifest';
import { meshFileToFaces } from '@/lib/graph/scene/mesh-read';
import { glbToScene } from '@/lib/graph/scene/scene-gltf-read';
import { facesBox } from '@/lib/graph/scene/mesh-fit';
import { nextMeshPath } from '@/lib/graph/scene/mesh-store';
import { bomOf, bomCsv, bomMarkdown } from '@/lib/graph/fabricator/bom';
import { glbNodeInventory, compareReturnContract } from '@/lib/graph/scene/blender-gate';
import { existsSync } from 'node:fs';
import { auditClosure } from '@/lib/graph/polygonizer/face-closure';
import { printAdvisories, advisoryLines, resolvePrinter } from '@/lib/graph/scene/print-advisory';
import { printSoup, measurePrintability, measureLine } from '@/lib/graph/scene/print-measure';
import { readingKey, lastReading, keepReading } from '@/lib/mcp/print-readings';
import { unitMillimetres, declaredUnits } from '@/lib/graph/scene/world-units';
import { assessWorldTier } from '@/lib/graph/worlds/world-contract';
import { WALKABLE_WORLD_KINDS } from '@/lib/graph/sketch/sketch-manifest';
import { lazyDependency } from '@/lib/lazy-deps';
import { handoffForContext, fitsForContext, resolveHandoffHost } from '@/lib/mcp/hosts/handoff';
import { getHostProfile, hostHandoff } from '@/lib/mcp/hosts/registry';
import { pluginProfileActive } from '@/lib/mcp/plugin-profile';
import { attachRecordings } from '@/lib/graph/face-acting/recordings';

/**
 * export_model — serialize a stored sketch's traversable World as a .glb or .stl.
 *
 * Resolves the SAME baked geometry the /world route renders (via the shared
 * world-scene seam), so the exported mesh matches the live World. `format: 'glb'`
 * (default) is the faithful depiction capture (vertex colours, named group nodes);
 * `format: 'stl'` is the 3D-printing handoff — bare binary triangle soup for
 * slicers, colour and grouping deliberately dropped, `scale` mapping world units
 * to millimetres; `format: '3mf'` is the same printable set as a 3MF package —
 * millimetres declared IN the file, baked colours as basematerials, instanced
 * repeats as one object + build items;
 * `format: 'usda' | 'usdz'` is the OpenUSD interchange (seam 2) — z-up verbatim,
 * `metersPerUnit` from the recipe's declared units (true scale in AR Quick Look),
 * displayColor + PointInstancer + cameras + entity Xforms; usda writes its texture
 * sidecars beside it, usdz packs them into the one aligned file. Returns the download URL plus, when `write` is true (default),
 * an on-disk path the host agent can open or move. Sketches with no World form
 * return { ok:false, eligible:false }.
 *
 * Provenance parity with export_game: the written file
 * lands in the sketch's OUTCOME folder (`data/outcomes/<ref>/model.<format>`)
 * beside `recipe.json` (the sovereign manifest, export_game's exact pattern)
 * and a short `README.md` (refs, manifest sha256/16, re-mint + import notes).
 * Re-exporting the same ref overwrites all three — the model file has always
 * been an overwrite-in-place derived snapshot, and its provenance pair tracks
 * it; bound artifacts in the same folder (mesh-<n>.glb etc.) stay append-only.
 */

// Declared-unit label → millimetre factor, for deriving the STL `scale` when
// the caller omits it. Only labels a manifest actually declares participate
// (workbench `units`); an unknown/absent label falls back to scale 1 with an
// in-band nudge — "true scale" should be structural, never agent arithmetic.
/** facesBounds(payload) → [w, d, h] over every face corner the GLB will carry, or null. */
export function facesBounds(payload = {}) {
  const faces = Array.isArray(payload.faces) ? payload.faces : [];
  let lo = [Infinity, Infinity, Infinity]; let hi = [-Infinity, -Infinity, -Infinity];
  for (const f of faces) {
    const corners = f && Array.isArray(f.corners) ? f.corners : [];
    for (const c of corners) {
      if (!Array.isArray(c) || c.length < 3) continue;
      for (let i = 0; i < 3; i += 1) { if (c[i] < lo[i]) lo[i] = c[i]; if (c[i] > hi[i]) hi[i] = c[i]; }
    }
  }
  return Number.isFinite(lo[0]) ? hi.map((h, i) => h - lo[i]) : null;
}

export function deriveStlScale(units) {
  return unitMillimetres(units);   // ONE table: scene/world-units.js (world-contract-tiers D1)
}

// Print profiles — what an STL of each kind honestly IS, driving the scale
// strategy and the in-band note. Advisory discrimination, never a gate: any
// kind with geometry still exports (suitability belongs to the operator).
//   literal  — a true-scale part: `units` derivation applies.
//   maquette — a miniature of a world-scale artifact: fit-to-size, never units.
//   study    — open surface shells by construction (figurine via a DCC
//              solidify pass): fit-to-size, closure audit skipped.
//   ornament — an abstract depiction as a desk object (the science/math
//              views, the fallback for unknown kinds): fit-to-size; scale is
//              MEANINGLESS, not merely unknown. Behaves like maquette except
//              in the note, so a misclassified future kind is cosmetic only.
const PRINT_PROFILES = {
  literal: new Set(['workbench', 'scad', 'assembler', 'layered', 'carved-solid', 'css3d-turntable', 'vehicle-instance']),
  study: new Set(['figure', 'manji-tree']),
  maquette: new Set([
    'fractal-city', 'condo-complex', 'school-complex', 'edifice', 'dungeon',
    'transportation-hub', 'subway-station', 'subway-building', 'airport', 'floorplan',
    'restaurant', 'store', 'mall', 'painted-landscape', 'planetary', 'controllable',
    'koenigsberg', 'math-structure',
  ]),
};
export function printProfileFor(kind) {
  for (const [profile, kinds] of Object.entries(PRINT_PROFILES)) {
    if (kinds.has(kind)) return profile;
  }
  return 'ornament';
}

// Fit-to-size default: when a non-literal export names no `scale` and no
// `target_mm`, the longest printed dimension lands here — a palm-size print.
const DEFAULT_TARGET_MM = 120;

// The export-time machine gate (advisory, never refusing): whole-object
// watertightness over the SAME printable set the STL ships — base faces plus
// each repeat template (holes in a template repeat once per instance). The
// mint-time lint (workbench.js) checks monomers one at a time and its verdict
// evaporates; this one travels with the artifact, in the result and README.
export function auditStlClosure(payload) {
  const base = (Array.isArray(payload.faces) ? payload.faces : []).filter(isPrintableFace);
  let holes = [];
  let boundaryEdges = 0;
  if (base.length) {
    const a = auditClosure(base);
    holes = a.holes.map((h) => ({ diameter: h.diameter, center: h.center }));
    boundaryEdges = a.boundaryEdgeCount;
  }
  for (const r of Array.isArray(payload.repeats) ? payload.repeats : []) {
    const tpl = (Array.isArray(r.template) ? r.template : []).filter(isPrintableFace);
    if (!tpl.length) continue;
    const a = auditClosure(tpl);
    const instances = Array.isArray(r.transforms) ? r.transforms.length : 0;
    for (let i = 0; i < instances; i += 1) holes.push(...a.holes.map((h) => ({ diameter: h.diameter, center: h.center })));
    boundaryEdges += a.boundaryEdgeCount * instances;
  }
  holes.sort((a, b) => b.diameter - a.diameter);
  return { audited: true, closed: holes.length === 0, holes: holes.length, widest: holes[0] ? Math.round(holes[0].diameter * 10) / 10 : null, boundary_edges: boundaryEdges };
}

// The on-disk name per format: `model.<format>` for every mesh/program leg; the html leg is the
// World page and is named for what it is.
// The two html builds are DIFFERENT pages and never overwrite each other. `world.html` is the
// default: the self-contained page, three.js inline, which opens from file:// and contacts no
// server. `world.cdn.html` (`cdn: true`) loads three.js from the pinned jsdelivr path, the one
// form an artifact host's page CSP runs. The bundle zips the default build.
const modelFileName = (format, { cdn = false } = {}) => (format === 'html' ? (cdn ? 'world.cdn.html' : 'world.html') : `model.${format}`);

// `format: 'html'` — the remote eyes gate (grok-headless-affordances P4). A host with no
// browser of its own (a chat agent in a Linux sandbox) can only hand the operator a FILE, and a
// hand-written viewer that fetches `./model.glb` dies on file:// (CORS, origin null). This is the
// page /world serves for `?download=1`: the baked scene is inline, walk mode + HUD are in the
// page. Pure function of the resolved payload — same row, same bytes. `walk` follows the /world
// route's rule (the payload's flag or the kind's default). Only three.js delivery varies, on
// `cdn` below. The default is the self-contained build (three.js inlined from the vendored copy),
// byte-identical to 2.0.7: an exported page contacts no third-party server unless asked to.
// `cdn: true` points the importmap at the pinned jsdelivr path the emitter carries (emit-util.js
// CDN_IMPORTMAP) instead of ~1 MB of inline `data:` modules. That build exists for an artifact
// host, whose page CSP refuses `data:` scripts at any size, so the inline page renders black
// there; the handoff note tells the agent on that host to ask for it. 2.0.9 through 2.1 made the
// CDN build the default; 2.2 restored the self-contained one, so a page fetches from a third
// party only when that was asked for.
/** The exported page's walk: the scene's own when it tunes one (its spawn, eye and speed), as the /world route keeps
 *  it; else on for a walk kind. A bare `true` takes the walk's defaults off the whole scene's bounds: over a meadow
 *  whose sky and hills are wide, an eye of 15 m. */
export const htmlWalk = (payload, kind) => (payload.walk && typeof payload.walk === 'object' ? payload.walk : Boolean(payload.walk || WALK_KINDS.has(kind)));
function htmlExport(payload, { kind, cdn = false }) {
  const walk = htmlWalk(payload, kind);
  const html = emitThreeWorld({ ...payload, walk, inline: !cdn, cdn });
  const bytes = Buffer.from(html, 'utf8');
  return { bytes, byteLength: bytes.length, vertexCount: null, triangleCount: null, walk, cdn };
}
export const HTML_FILE_NOTE = 'Open it straight from the filesystem (file://) — no server, no network: three.js and the '
  + 'scene are inline. Orbit with the mouse; walk where the HUD offers it. A soundtrack is the one channel some '
  + 'browsers block from file://; a static server (`npx serve .`) restores it.';
export const HTML_CDN_NOTE = 'three.js loads from cdn.jsdelivr.net (pinned) — the form a page door that refuses inline '
  + '`data:` scripts (an artifact host\'s CSP) will actually run; the scene itself is inline. The page needs network and '
  + 'will NOT open from file://. Orbit with the mouse; walk where the HUD offers it. '
  + 'The default (`cdn: false`) writes `world.html`, the self-contained page that opens from disk.';

// ── format: 'ifc' — a house as a building model (IFC4) ─────────────────────────────────────────────────────────
// The BIM leg: storeys, spaces, walls with their openings, doors and windows, slabs and the roof; a framed house's
// every member, lining, box, cable and circuit; its gutters and drains. Houses only (the floorplan kind with
// `storeys` or `levels`); anything else is not eligible, and says so. Same recipe, same bytes.
async function ifcExport(input, context) {
  const { ref, write = true } = input;
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  if (!sketch.manifest) throw new Error(`Sketch '${ref}' has no manifest`);
  const kind = sketch.manifest.kind;
  const title = sketch.title || sketch.manifest.title || ref;
  const built = kind === 'floorplan' ? manifestToIfc(sketch.manifest, { ref, title }) : null;
  if (!built) {
    // a level with no rooms is generated from the seed, so a plan that authors its rooms carries them into the level
    const authored = Array.isArray(sketch.manifest.rooms) && sketch.manifest.rooms.length > 0;
    return {
      ok: false, eligible: false, ref, kind: kind ?? null, format: 'ifc',
      reason: kind !== 'floorplan'
        ? `IFC export covers houses (the floorplan kind with \`storeys\` or \`levels\`); '${kind}' is not one. For a mesh, \`format: 'glb'\` or \`'usdz'\`.`
        : authored
          ? "IFC export covers houses built in storeys: move this plan's `rooms`, `halls` and `doors` into a one-level stack, `levels: [{ role: 'ground', rooms, halls, doors }]`, to keep its one floor, and export again."
          : "IFC export covers houses built in storeys: give this plan `levels: [{ role: 'ground' }]` to keep its one floor (or `storeys: 2` or more) and export again.",
    };
  }
  const bytes = Buffer.from(built.text, 'utf8');
  const result = {
    ok: true, ref, kind, format: 'ifc', bytes: bytes.byteLength, entities: built.entities, elements: built.counts,
    framed: built.framed,
    note: `IFC4 (STEP), metres, z up: ${built.framed ? "the house's building model — every member as its section along its centreline, linings, boxes and cable as their boxes, circuits as IfcDistributionCircuit" : 'the plan — walls voided by their openings, doors and windows in them, floor slabs, the roof as one slab per plane'}${built.rainwater ? ', the rainwater system' : ''}, rooms as IfcSpace, every element with its catalog material and a Mojulo_Element property set naming its key. GlobalIds are stable across re-exports. Opens in Bonsai (Blender), Revit, ArchiCAD and IfcOpenShell; mojulo does not read IFC back.`,
  };
  if (write) {
    const dir = outcomeDirFor(ref);
    await fs.mkdir(dir, { recursive: true });
    const fileName = modelFileName('ifc');
    const file = path.join(dir, fileName);
    await fs.writeFile(file, bytes);
    const hash = createHash('sha256').update(JSON.stringify(sketch.manifest)).digest('hex').slice(0, 16);
    await fs.writeFile(path.join(dir, 'recipe.json'), `${JSON.stringify(sketch.manifest, null, 2)}\n`);
    await fs.writeFile(path.join(dir, 'README.md'), buildModelReadme({ sketch, ref, kind, format: 'ifc', hash, exported: { byteLength: bytes.byteLength }, clips: null, fileName }));
    result.path = file;
    result.dir = dir;
    result.download_url = `${outcomeUrlFor(ref)}${fileName}`;
    attachHandoff(result, context, { kind: 'file', name: fileName, path: file, dir, bytes: bytes.byteLength, download_url: result.download_url, recipe: 'recipe.json' });
  }
  return result;
}

// ── formats: 'sheets' and 'schedules' — a building as its drawing set and its schedules (lib/graph/structure) ──────
// The 2D legs of the building: the set an architect hands on (sheets/<id>.svg per sheet, in NCS order, and an index)
// and the tables a spreadsheet or a takeoff reads (schedules/<id>.csv per table and schedules.json). Any floorplan row,
// one floor or a stack, or a store, restaurant or mall; framed, the S-, E- and P-sheets and the trades' tables join. Same recipe, same bytes. SVG only:
// nothing in the export stack writes PDF.
async function structureExport(input, context, format) {
  const { ref, write = true } = input;
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  if (!sketch.manifest) throw new Error(`Sketch '${ref}' has no manifest`);
  const kind = sketch.manifest.kind;
  const read = occupancyOf(sketch.manifest) ? readStructure(sketch.manifest) : null;
  if (!read || !read.footprint) {
    return {
      ok: false, eligible: false, ref, kind: kind ?? null, format,
      reason: `The ${format === 'sheets' ? 'drawing set' : 'schedules'} cover buildings minted by mint_building (a house, store, restaurant or mall); '${kind}' is not one. For a mesh, \`format: 'glb'\`.`,
    };
  }
  const title = sketch.title || sketch.manifest.title || ref;
  const named = { ...read, title };
  let files, result;
  if (format === 'sheets') {
    const set = sheetFiles(named);
    files = set.files;
    result = {
      ok: true, ref, kind, format, sheets: set.index, framed: !!read.construction,
      note: `${set.index.length} sheets as SVG at ANSI B (17 x 11 in), NCS sheet ids, bound by discipline (${[['C', 'civil'], ['S', 'structural'], ['A', 'architectural'], ['P', 'plumbing'], ['E', 'electrical']].filter(([d]) => set.index.some((x) => x.id.startsWith(`${d}-`))).map(([, w]) => w).join(', ')}); sheets/INDEX.md lists them. A sheet appears when the recipe has what it draws (framing adds S-, wiring E-, drainage P-sheets). Print at 100%. PDF is not written.`,
    };
  } else {
    files = scheduleFiles(named);
    const tables = allTables(named);
    result = {
      ok: true, ref, kind, format, tables: tables.map((t) => ({ id: t.id, title: t.title, rows: t.rows.length })), framed: !!read.construction,
      note: 'One CSV per schedule (RFC 4180) under schedules/, and schedules.json with every table. Tags are the drawing set\'s: a door 101A here is 101A on A-101. Checks advise; none refuses.',
    };
  }
  if (write) {
    const dir = outcomeDirFor(ref);
    for (const f of files) {
      await fs.mkdir(path.dirname(path.join(dir, f.name)), { recursive: true });
      await fs.writeFile(path.join(dir, f.name), f.text);
    }
    await fs.writeFile(path.join(dir, 'recipe.json'), `${JSON.stringify(sketch.manifest, null, 2)}\n`);
    const main = format === 'sheets' ? 'sheets/INDEX.md' : 'schedules/schedules.json';
    result.path = path.join(dir, main);
    result.dir = dir;
    result.files = files.map((f) => f.name);
    result.download_url = `${outcomeUrlFor(ref)}${main}`;
    attachHandoff(result, context, { kind: 'file', name: main, path: result.path, dir, bytes: files.reduce((a, f) => a + Buffer.byteLength(f.text), 0), download_url: result.download_url, recipe: 'recipe.json' });
  } else {
    result.files = files.map((f) => f.name);
    if (format === 'schedules') result.json = JSON.parse(files[files.length - 1].text);
  }
  return result;
}

// ── format: 'bom' — what to buy, print and cut (lib/graph/fabricator/bom.js) ─────────────────────────────────────────
// A fabricated row's plan (a frames row recounted through its frames) or a furniture row's hardware, as bom.csv for a
// spreadsheet or a supplier's quick order and bom.md to read. Nothing to buy is not eligible, and says how to get a list.
async function bomExport(input, context) {
  const { ref, write = true } = input;
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  if (!sketch.manifest) throw new Error(`Sketch '${ref}' has no manifest`);
  const kind = sketch.manifest.kind;
  const bom = bomOf(sketch.manifest);
  if (!bom) {
    return {
      ok: false, eligible: false, ref, kind: kind ?? null, format: 'bom',
      reason: "A bill of materials is read from a fabricated row (minted by fabricate_solid) or a furniture workbench row (frames with fittings); this row is neither. Say what its parts do with fabricate_solid({ needs }) and mint it there to get one.",
    };
  }
  const title = sketch.title || sketch.manifest.title || ref;
  const csv = bomCsv(bom);
  const page = bomMarkdown(bom, { title, ref });
  const result = {
    ok: true, ref, kind, format: 'bom', source: bom.source, lines: bom.lines.length,
    buy: bom.lines.filter((l) => l.kind === 'buy').length, print: bom.lines.filter((l) => l.kind === 'print').length, sheets: bom.lines.filter((l) => l.kind === 'sheet').length,
    tools: bom.tools, notices: bom.notices, ...(bom.unplaced.length ? { unplaced: bom.unplaced, warning: `the source no longer calls ${bom.unplaced.join(', ')}: re-plan with fabricate_solid({ ref: '${ref}' }) and export again` } : {}),
    note: 'bom.csv (one row per line, RFC 4180) and bom.md (buy, print, cut, tools, notices). Sizes are from typical tables; the supplier\'s datasheet rules.',
  };
  if (write) {
    const dir = outcomeDirFor(ref);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'bom.csv'), csv);
    await fs.writeFile(path.join(dir, 'bom.md'), page);
    result.path = path.join(dir, 'bom.csv');
    result.dir = dir;
    result.files = ['bom.csv', 'bom.md'];
    result.download_url = `${outcomeUrlFor(ref)}bom.csv`;
    attachHandoff(result, context, { kind: 'file', name: 'bom.csv', path: result.path, dir, bytes: Buffer.byteLength(csv), download_url: result.download_url });
  } else {
    result.csv = csv;
  }
  return result;
}

// ── format: 'blender' — the Blender pack (blender-pack.js), the same folder `scripts/export-blender.mjs` writes ────
// model.glb + pack.json + the import / return scripts + the art-pass guide; a world with `fire` adds its fire at
// `fire_t` seconds (fire/fire-shot.js), which import_mojulo.py builds as Cycles volumes, lights and props. Blender
// is a worker, never a dependency: this writes the pack and hands back the commands; it launches nothing.
// ── format: 'dxf' | 'svg' — a flat part as a drawing (a scad row) ──────────────────────────────────────────────────
// The laser / CNC / waterjet leg: OpenSCAD's own 2D export of a scad row, exact and in its units. A 2D program
// (a sheet's flat pattern) draws as written; `slice_z` cuts the solid at a height; otherwise its outline from above.
async function scad2dExport(input, context) {
  const { ref, write = true, format, slice_z: sliceZ, part } = input;
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  if (!sketch.manifest) throw new Error(`Sketch '${ref}' has no manifest`);
  const kind = sketch.manifest.kind;
  // Charts use the same SVG emitter as the dashboard download. Keep
  // section cuts, part selection and units exclusive to the CAD path.
  const diagram = (kind == null || ['diagram', 'sequence', 'gantt', 'swimlanes'].includes(kind))
    && (Array.isArray(sketch.manifest.stations) || Array.isArray(sketch.manifest.marks));
  if (diagram && format === 'svg') {
    if (sliceZ != null || part != null) throw new Error('slice_z and part require a scad row');
    const { renderStoredSketchSvg } = await import('@/lib/graph/sketch/stored-sketch-svg');
    const svg = await renderStoredSketchSvg(sketch, { backdrop: true });
    const bytes = Buffer.byteLength(svg);
    const result = { ok: true, eligible: true, ref, kind: kind ?? 'diagram', format, bytes };
    if (write) {
      const dir = outcomeDirFor(ref), name = 'diagram.svg';
      await fs.mkdir(dir, { recursive: true });
      result.dir = dir;
      result.path = path.join(dir, name);
      result.download_url = outcomeUrlFor(ref) + name;
      await fs.writeFile(result.path, svg);
      await fs.writeFile(path.join(dir, 'recipe.json'), JSON.stringify(sketch.manifest, null, 2) + '\n');
      attachHandoff(result, context, { kind: 'file', name, path: result.path, dir, bytes, download_url: result.download_url, recipe: 'recipe.json' });
    }
    return result;
  }
  if (kind !== 'scad') {
    return {
      ok: false, eligible: false, ref, kind: kind ?? null, format,
      reason: `A ${format.toUpperCase()} drawing is cut from a \`scad\` row (a plate, a flat pattern, a gasket); '${kind}' is not one. \`format: 'scad'\` transpiles a workbench recipe into one you can mint and draw.`,
    };
  }
  if (sliceZ != null && !Number.isFinite(sliceZ)) throw new Error('`slice_z` must be a number (a height in the row\'s units)');
  const drawn = await renderScad2d(sketch.manifest, { format, slice_z: sliceZ, part });
  const how = { 'as-written': 'the program is 2D, drawn as written', slice: `the solid cut at z = ${sliceZ}`, outline: "the solid's outline seen from above (pass `slice_z` to cut it at a height instead)" }[drawn.mode];
  const result = {
    ok: true, ref, kind, format, mode: drawn.mode, bytes: drawn.bytes.byteLength, entities: drawn.entities, units: drawn.units,
    ...(drawn.size ? { size: drawn.size } : {}), ...(part != null ? { part } : {}),
    note: `${format.toUpperCase()} from OpenSCAD's exact 2D export: ${how}. ${drawn.entities} closed ${format === 'dxf' ? 'polyline' : 'path'}${drawn.entities === 1 ? '' : 's'}, in ${drawn.units} (DXF carries no unit: set the importer to ${drawn.units}).`,
  };
  if (write) {
    const dir = outcomeDirFor(ref);
    await fs.mkdir(dir, { recursive: true });
    const fileName = `drawing${part != null ? `-${part}` : ''}.${format}`;
    const file = path.join(dir, fileName);
    await fs.writeFile(file, drawn.bytes);
    await fs.writeFile(path.join(dir, 'recipe.json'), `${JSON.stringify(sketch.manifest, null, 2)}\n`);
    result.path = file;
    result.dir = dir;
    result.download_url = `${outcomeUrlFor(ref)}${fileName}`;
    attachHandoff(result, context, { kind: 'file', name: fileName, path: file, dir, bytes: drawn.bytes.byteLength, download_url: result.download_url, recipe: 'recipe.json' });
  }
  return result;
}

// ── format: 'html' on a gallery (exhibit/gallery.js) ─────────────────────────────────────────
// A gallery is its rooms: the export is a FOLDER, not one page. index.html is the gallery page with each room's src a
// sibling file; rooms/<ref>.html is each room's World page, self-contained (three.js inline), as `world.html` is. The
// folder opens from file:// with no server and no network: the kiosk's offline form. Same rows, same folder.
// One state's World page, self-contained, framed by a states page: it keeps the camera across a switch (channels/sync.js).
async function statePage(ref, { cdn = false } = {}) {
  const s = SketchRepository.getByRef(ref);
  if (!s) throw new Error(`state '${ref}' is no longer in the store; take it out with update_sketch`);
  const { payload, kind } = await resolveWorldScene(s);
  return emitThreeWorld({ ...payload, walk: htmlWalk(payload, kind), inline: !cdn, cdn, sync: true });
}

// Prepared states' pages under `dir`: the states page at `index` and each state at `<sub>/<ref>.html`, its src relative.
async function writeStates(m, title, dir, index, sub, { cdn = false } = {}) {
  const { statesHtml } = await import('@/lib/graph/exhibit/states');
  const files = [];
  let bytes = 0;
  await fs.mkdir(path.join(dir, sub), { recursive: true });
  for (const st of m.states) {
    const html = await statePage(st.ref, { cdn });
    const file = `${sub}/${st.ref}.html`;
    await fs.writeFile(path.join(dir, file), html);
    files.push(file); bytes += Buffer.byteLength(html, 'utf8');
  }
  const base = path.posix.basename(sub);
  const page = statesHtml({ title, label: m.label, control: m.control, states: m.states, start: m.start, kiosk: m.kiosk },
    { src: (st) => `${encodeURIComponent(base)}/${encodeURIComponent(st.ref)}.html` });
  await fs.writeFile(path.join(dir, index), page);
  files.unshift(index); bytes += Buffer.byteLength(page, 'utf8');
  return { files, bytes };
}

// ── format: 'html' on prepared states (exhibit/states.js): a folder, index.html and states/<ref>.html, offline ─────────
async function statesExport(sketch, { cdn = false } = {}) {
  const ref = sketch.ref, folder = cdn ? 'states-cdn' : 'states';
  const dir = path.join(outcomeDirFor(ref), folder);
  await fs.mkdir(dir, { recursive: true });
  const { files, bytes } = await writeStates(sketch.manifest, sketch.manifest.title || sketch.title, dir, 'index.html', 'states', { cdn });
  return {
    ok: true, ref, kind: 'exhibit-states', format: 'html', dir, files, bytes, ...(cdn ? { cdn: true } : {}),
    url: `${outcomeUrlFor(ref)}${folder}/index.html`,
    note: `A prepared-states folder in ${dir}: open index.html${cdn ? ' on a host' : ' straight from the filesystem (file://)'}; each state is a ${cdn ? 'page beside it that loads three.js from cdn.jsdelivr.net' : 'self-contained page beside it'}, and switching keeps the camera. Add ?kiosk=1 for the attract loop.`,
  };
}

async function galleryExport(sketch, { cdn = false } = {}) {
  const { galleryHtml, galleryRooms } = await import('@/lib/graph/exhibit/gallery');
  const { exhibitLabel } = await import('@/lib/mcp/tools/create-exhibit');
  const ref = sketch.ref;
  const folder = cdn ? 'gallery-cdn' : 'gallery', dir = path.join(outcomeDirFor(ref), folder);
  await fs.mkdir(path.join(dir, 'rooms'), { recursive: true });
  const getSketch = (r) => SketchRepository.getByRef(r);
  const rooms = galleryRooms(sketch.manifest, getSketch, { describe: exhibitLabel });
  const files = [];
  let bytes = 0;
  for (const room of rooms) {
    const roomSketch = getSketch(room.ref);
    if (!roomSketch) throw new Error(`gallery '${ref}': room '${room.ref}' is no longer in the store; take it out with update_sketch`);
    if (room.states) {
      // a room of prepared states: its page at rooms/<ref>.html, its states beside it in rooms/<ref>/
      const w = await writeStates(roomSketch.manifest, roomSketch.manifest.title || roomSketch.title, path.join(dir, 'rooms'), `${room.ref}.html`, room.ref, { cdn });
      files.push(...w.files.map((f) => `rooms/${f}`)); bytes += w.bytes;
      continue;
    }
    const { payload, kind } = await resolveWorldScene(roomSketch);
    const html = emitThreeWorld({ ...payload, walk: htmlWalk(payload, kind), inline: !cdn, cdn });
    const file = `rooms/${room.ref}.html`;
    await fs.writeFile(path.join(dir, file), html);
    files.push(file); bytes += Buffer.byteLength(html, 'utf8');
  }
  const index = galleryHtml({ title: sketch.manifest.title || sketch.title, intro: sketch.manifest.intro, rooms, kiosk: sketch.manifest.kiosk },
    { src: (room) => `rooms/${encodeURIComponent(room.ref)}.html` });
  await fs.writeFile(path.join(dir, 'index.html'), index);
  files.unshift('index.html'); bytes += Buffer.byteLength(index, 'utf8');
  return {
    ok: true, ref, kind: 'gallery', format: 'html', dir, files, bytes, ...(cdn ? { cdn: true } : {}),
    url: `${outcomeUrlFor(ref)}${folder}/index.html`,
    note: cdn
      ? `A gallery folder in ${dir} whose rooms load three.js from cdn.jsdelivr.net: the form an artifact host's page rules run (they refuse an inlined module). Publish index.html with the rooms beside it.`
      : `A gallery folder in ${dir}: open index.html straight from the filesystem (file://) — every room is a self-contained page beside it, so it needs no server and no network. Add ?kiosk=1 to the address (or give the gallery \`kiosk\`) for the attract loop. \`cdn: true\` writes the host's form (gallery-cdn/).`,
  };
}

// Which form an exhibit's folder is seen in (exhibit/where.js): the download is always written; the web form beside it
// when every page fits a web page host and the build may fetch from the CDN, and it is then the one to show. The result
// says which, in words to pass on, so nobody opens the download on a web host and thinks the exhibit is broken.
async function pagesIn(dir, files) {
  return Promise.all(files.filter((f) => f.endsWith('.html')).map(async (f) => ({ file: f, bytes: (await fs.stat(path.join(dir, f))).size })));
}
async function exhibitFolderWhere(out, { run, sketch, cdn, plugin, context }) {
  const { exhibitWhere } = await import('@/lib/graph/exhibit/where');
  const pages = await pagesIn(out.dir, out.files);
  const webOut = !cdn && !plugin ? await run(sketch, { cdn: true }) : null;
  const web = cdn ? pages : webOut ? await pagesIn(webOut.dir, webOut.files) : null;
  const largest = (web ?? pages).reduce((m, pg) => Math.max(m, pg.bytes), 0);
  const fit = fitsForContext(context, { kind: 'page', bytes: largest });
  const at = (o) => `${path.basename(o.dir)}/index.html`;
  const where = exhibitWhere({ pages, web, budget: fit.budget, against: fit.against, plugin,
    entry: cdn ? null : at(out), webEntry: cdn ? at(out) : webOut ? at(webOut) : null });
  if (webOut && where.form !== 'web') await fs.rm(webOut.dir, { recursive: true, force: true });
  return { ...out, where, ...(webOut && where.form === 'web' ? { web: { dir: webOut.dir, files: webOut.files, url: webOut.url } } : {}) };
}

async function blenderExport(input) {
  const { ref, fire_t: fireT = null, fire_detail: fireDetail = 1 } = input;
  if (fireT != null && !(Number.isFinite(fireT) && fireT >= 0)) throw new Error('`fire_t` must be a time in seconds (≥ 0)');
  if (!(Number.isFinite(fireDetail) && fireDetail > 0 && fireDetail <= 4)) throw new Error('`fire_detail` must be a number in (0, 4]');
  const dir = path.join(outcomeDirFor(ref), 'blender');
  await fs.mkdir(dir, { recursive: true });
  const out = await buildBlenderPack({ ref, outDir: dir, fireT, fireDetail });
  const run = `cd '${dir}' && <blender> -b --python import_mojulo.py -- --mode`;
  return {
    ok: true, ref, kind: out.pack.kind, format: 'blender', dir, files: out.written.map((w) => w.file).filter((f) => !/^fire\/g\d+\.bin$/.test(f)),
    ...(out.pack.fire ? { fire: out.pack.fire } : {}),
    commands: {
      blend: `${run} run`,
      ...(out.pack.fire ? { render: `${run} render --res 3840x2160 --samples 512`, render_camera: `${run} render --camera <name> --out still.png` } : {}),
      gate: `node scripts/export-blender.mjs --ref ${ref}${out.pack.fire && fireT != null ? ` --fire-t ${fireT}` : ''}`,
    },
    note: `A Blender pack (${out.pack.base} base) in ${dir}: open it with import_mojulo.py (ARTPASS-GUIDE.md walks the art pass; the README has the dials).${out.pack.fire ? ` It carries the fire at t = ${out.pack.fire.t} s: the render command makes a Cycles still of it.` : ''} Blender runs on the operator's machine; mojulo did not launch it.`,
  };
}

// ── format: 'unreal' (the Unreal asset pack) ──────────────────────────────────────────────────
// Unreal's ASSET pack: one thing (a character, a prop, a building, a robot, anything assembled) by its ref: the GLB, the
// recipe and an editor Python importer under <ref>/unreal/ (unreal-pack.js). A game is refused with the move (its levels
// are `engine: 'unreal'`'s level handoff, below).
async function unrealExport(input) {
  const { ref, lit = false } = input;
  if (typeof lit !== 'boolean') throw new Error('`lit` must be a boolean if provided');
  if ('humanoid' in input && typeof input.humanoid !== 'boolean') throw new Error('`humanoid` must be a boolean if provided');
  const humanoid = input.humanoid !== false;   // a humanoid figure ships as the engine skeleton unless asked otherwise
  const dir = path.join(outcomeDirFor(ref), 'unreal');
  const pack = await buildUnrealAssetPack({ ref, outDir: dir, lit, humanoid });
  const flags = `${lit ? ' --lit' : ''}${humanoid ? '' : ' --no-humanoid'}`;
  return {
    ok: true, ref, kind: pack.kind, format: 'unreal', dir, files: pack.written.map((w) => w.file), glb: pack.glbStats,
    ...(pack.figure ? { figure: pack.figure } : {}),
    commands: {
      import: 'copy the folder into the project beside the .uproject, then in the Output Log (Python): py <its path>/import_mojulo.py',
      gate: `node scripts/export-unreal.mjs --ref ${ref}${flags}`,
    },
    note: `An Unreal asset pack in ${dir} (IMPORT-GUIDE.md walks the import). Its geometry and colours travel${pack.figure ? ', and its figure\'s skeleton, clips and face morphs' : ''}; `
      + 'every slot takes one vertex-colour material, and the look the web build draws stays mojulo\'s. Unreal runs on the operator\'s machine; mojulo did not launch it.',
  };
}

// ── engine (the engine handoff) ────────────────────────────────────────────────────────────────────────────────────
// A team's engine gets the world's assets, animation and level (scene/handoff.js), never its game: the web build is the
// game. Godot's adapter (scene/handoff-godot.js) writes a Godot 4 project under <ref>/godot-handoff/: mojulo/ replaced
// whole every time, the developer's project.godot and level.tscn written once and kept, so a re-handoff of a changed
// recipe reimports under their wiring. Blender's (scene/handoff-blender.js) writes the same handoff under
// <ref>/blender-handoff/: mojulo/ replaced whole, its importer building level.blend in mojulo's own collections and
// keeping the artist's; a world's `fire` rides along at `fire_t` (the art pack's own fire). Unreal's
// (scene/handoff-unreal.js) writes it as a UE5 project under <ref>/unreal-handoff/: mojulo/ replaced whole, its importer
// rebuilding /Game/Mojulo/ and keeping the developer's /Game/Level and project files. Unity's (scene/handoff-unity.js)
// writes it as a Unity 6 project (URP, glTFast) under <ref>/unity-handoff/: Assets/Mojulo/ replaced whole, its importer
// rebuilding mojulo's scene there and keeping the developer's Assets/Scenes/Level.unity, packages and settings. A game's levels each their own,
// under the game's folder. Unreal's `what: 'asset'` is its asset pack (unreal-pack.js, <ref>/unreal/, lit: the
// handoff's materials are the engine's to light), and its default for a thing that is no world (not a game, not a
// walkable world kind), so a character or a solid by its ref lands as it always did. `format: 'unreal'` is the same
// asset pack; `format: 'blender'` stays the Blender art pack (blender-pack.js, <ref>/blender/), kept for the calls and
// plan steps that name them.
export const MODEL_ENGINES = Object.freeze(['godot', 'unreal', 'blender', 'unity']);
const isWorld = (m) => m.kind === 'game' || WALKABLE_WORLD_KINDS.includes(m.kind);
async function engineExport(input) {
  const { ref, engine } = input;
  if (!MODEL_ENGINES.includes(engine)) throw new Error(`\`engine\` must be one of ${MODEL_ENGINES.map((e) => `'${e}'`).join(', ')} if provided`);
  if ('format' in input) throw new Error('`engine` is its own export: omit `format`');
  if ('what' in input && !HANDOFF_WHATS.includes(input.what)) throw new Error(`\`what\` must be one of ${HANDOFF_WHATS.map((w) => `'${w}'`).join(', ')}`);
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  if (!sketch.manifest) throw new Error(`Sketch '${ref}' has no manifest`);
  const asEngine = ({ format: _format, ...r }) => ({ ...r, engine });
  if (engine === 'unreal' && (input.what ?? (isWorld(sketch.manifest) ? 'level' : 'asset')) === 'asset') {
    return { ...asEngine(await unrealExport({ ...input, lit: input.lit ?? true })), what: 'asset' };
  }
  const what = input.what ?? 'level', E = HANDOFF_ENGINES[engine], opts = E.opts ? E.opts(input) : {};
  if (sketch.manifest.kind === 'game') return gameHandoff(sketch, what, engine, opts);
  const one = await handoffTo(engine, sketch, what, path.join(outcomeDirFor(ref), ENGINES[engine].handoff), opts);
  return { ok: true, ref, engine, what, ...one, note: E.note(one, opts) };
}

// one world handed to an engine into `dir`, by its adapter: what it carried, wrote and kept, the adapter's own fields, the
// commands that import, probe and render it, and the visual gate's
async function handoffTo(engine, sketch, what, dir, opts) {
  const E = HANDOFF_ENGINES[engine], h = await resolveHandoff(sketch, { what, ...(opts?.land ? { land: opts.land } : {}), ...(opts?.look === 'engine' ? { clouds: false } : {}), ...(opts?.copies ? { copies: opts.copies } : {}), ...(opts?.stones ? { stones: opts.stones } : {}), ...(opts?.budget ? { budget: opts.budget } : {}) });
  const w = await E.write(h, dir, { title: sketch.title ?? null, sketch, ...opts });
  const next = E.next ? E.next(h, opts ?? {}) : null;
  return { ...handoffSummary(h, dir, w.written, w.kept), ...(E.fields ? E.fields(w) : {}), commands: { ...E.commands(dir, w), ...visualGate(sketch, h, engine) }, ...(next ? { next } : {}) };
}

// (the visual gate on a level's handoff, scripts/visual-gate.mjs: its shots on the World page and in this engine, scored,
// stamped in the level's outcome folder's visual-gate/; advisory, run by the operator, never by the export)
const visualGate = (sketch, h, engine) => (h.level && sketch.ref ? { visual: `mojulo script visual-gate --ref '${sketch.ref}' --engines ${engine}` } : {});

// (what a handoff carried, wrote and kept, for any engine's result)
function handoffSummary(h, dir, written, kept) {
  const L = h.level;
  const shaded = [(h.instances ?? []).some((x) => x.terrain) && 'the layered ground', (h.instances ?? []).some((x) => x.sea) && 'the sea'].filter(Boolean);
  return {
    kind: h.kind, dir, files: written, kept, bytes: h.exported.bytes.length, carried: h.ledger?.carried ?? {}, stays: h.ledger?.stays ?? [], shaded,
    ...(L ? { level: { markers: L.markers.length, seats: L.seats ? L.seats.rows.length : 0, contract: !!L.contract, environment: Object.keys(L.environment ?? {}), reference: L.reference ?? null } } : {}),
  };
}

// a world's fire for the Blender handoff: the art pack's own dials, checked as its `format` checks them
function fireOf(input) {
  const { fire_t: fireT = null, fire_detail: fireDetail = 1 } = input;
  if (fireT != null && !(Number.isFinite(fireT) && fireT >= 0)) throw new Error('`fire_t` must be a time in seconds (≥ 0)');
  if (!(Number.isFinite(fireDetail) && fireDetail > 0 && fireDetail <= 4)) throw new Error('`fire_detail` must be a number in (0, 4]');
  return { fireT, fireDetail };
}

// EVERY ENGINE'S ADAPTER, one row each: `opts` (the engine's own dials off the input, checked), `write` (its pack into
// `dir`, handoff-<engine>.js), `fields` (its own result fields), `commands` (what imports, probes, opens and renders it),
// `note` (one world's), `each` (a game's levels')
const HANDOFF_ENGINES = Object.freeze({
  godot: {
    write: (h, dir, { title }) => writeHandoffGodot(h, dir, { title }),
    commands: (dir) => ({
      open: `godot --editor --path '${dir}'`,
      gate: `godot --headless --path '${dir}' --import && godot --headless --path '${dir}' --script res://mojulo/handoff_probe.gd`,
    }),
    note: (one) => `A Godot 4 project in ${one.dir}: open it and play level.tscn, which instances mojulo/level.glb. Its importer gives the materials, `
      + `${one.shaded.length ? `${one.shaded.join(' and ')} ${one.shaded.length > 1 ? 'their' : 'its'} shader${one.shaded.length > 1 ? 's' : ''} (ported from the page), ` : ''}`
      + 'the static meshes collision, the level its environment and sun, and stands every marker and seat as a node carrying its record. '
      + `${one.kept.length ? `Kept as the developer left them: ${one.kept.join(', ')}. ` : ''}What stayed the web's is in \`stays\`; the web build is the game. Godot runs on the operator's machine; mojulo did not launch it.`,
    each: (root) => `each a Godot 4 project under ${root}/<level>/ (open one and play its level.tscn). `,
  },
  unreal: {
    // (`land`: 'mesh', the default, or 'field': the land as heights and grounds for Unreal's own Landscape, scene/land-field.js)
    // (`look`: 'page', the default, or 'engine': Unreal's own light, sky and tone in place of the page's, scene/handoff-unreal.js)
    // (the engine's look leaves the painted clouds out of the handoff: Unreal draws its own; the page's look keeps them)
    // (`copies`: 'nodes', the default, or 'list': the plants' and stones' copies as a list beside the GLB, instanced by
    // the importer. `stones`: 'placed', the default, or 'scatter': the stones Unreal's to scatter by the field's stone
    // maps, so a field's: asked on a mesh land it is refused here, with what to pass)
    opts: (input) => {
      if (input.look != null && !HANDOFF_UNREAL_LOOKS.includes(input.look)) throw new Error(`\`look\` is one of ${HANDOFF_UNREAL_LOOKS.join(', ')}`);
      if (input.land != null && !HANDOFF_LANDS.includes(input.land)) throw new Error(`\`land\` is one of ${HANDOFF_LANDS.join(', ')}`);
      if (input.copies != null && !HANDOFF_COPIES.includes(input.copies)) throw new Error(`\`copies\` is one of ${HANDOFF_COPIES.join(', ')}`);
      if (input.stones != null && !HANDOFF_STONES.includes(input.stones)) throw new Error(`\`stones\` is one of ${HANDOFF_STONES.join(', ')}`);
      // (`leaf_budget`: the plants' budget a whole number of times over, scene/handoff.js `budget`: an engine draws more)
      if (input.leaf_budget != null && !(Number.isInteger(input.leaf_budget) && input.leaf_budget >= 1 && input.leaf_budget <= HANDOFF_BUDGET_MOST)) throw new Error(`\`leaf_budget\` is a whole number, 1 to ${HANDOFF_BUDGET_MOST}`);
      if (input.stones === 'scatter' && input.land !== 'field') throw new Error("`stones: 'scatter'` is by Unreal's own terrain: pass `land: 'field'` with it");
      return { ...(input.look ? { look: input.look } : {}), ...(input.land ? { land: input.land } : {}), ...(input.copies ? { copies: input.copies } : {}), ...(input.stones ? { stones: input.stones } : {}), ...(input.leaf_budget > 1 ? { budget: input.leaf_budget } : {}) };
    },
    write: (h, dir, { title, look }) => writeHandoffUnreal(h, dir, { title, ...(look ? { look } : {}) }),
    fields: () => ({ map: HANDOFF_UNREAL_PATHS.map }),
    // (a level with land: what to run after the import when it left as a field, and the words to Unreal's own way when
    // it did not; a level with no land says nothing)
    next: (h, opts) => (h.field
      ? `Run commands.import, then commands.land: it lays the land on Unreal's Landscape${h.field.grass ? ', grows the grass' : ''}${h.field.stones ? ' and scatters the stones' : ''}.`
      : h.payload?.form?.land && !opts.land
        ? "This level has land. Unreal's own way: export again with land: 'field' (its Landscape and PCG grass), look: 'engine' (its sun, sky and tone), copies: 'list' (plants and stones instanced) and, where the land has scree, stones: 'scatter'."
        : null),
    commands: (dir, w) => handoffUnrealCommands(dir, findUnreal() ?? undefined, { field: (w?.written ?? []).includes('mojulo/handoff_land.py') }),
    note: (one, opts) => `An Unreal Engine 5 project in ${one.dir}: its importer (commands.import, headless, or from the editor's Output Log) builds `
      + `${one.map}, streaming mojulo's sublevel in: the materials, ${one.shaded.length ? `${one.shaded.join(' and ')} as HLSL ported from the page, ` : ''}`
      + `collision, ${opts?.look === 'engine' ? 'Unreal\'s own sun, sky, clouds, fog and tone in place of the page\'s, the lamps' : 'the sun, lamps, sky light and dome, the page\'s tone and haze as a post-process'}, a camera per camera marker, and every marker and seat as a tagged TargetPoint. `
      + `A re-handoff replaces mojulo/ and /Game/Mojulo/ only${one.kept.length ? `; kept: ${one.kept.join(', ')}` : ''}, and ${one.map} keeps what the developer added. What stayed the web's is in \`stays\`. Unreal runs on the operator's machine; mojulo did not launch it.`,
    each: (root) => `each an Unreal project under ${root}/<level>/ (run its importer to build its ${HANDOFF_UNREAL_PATHS.map}). `,
  },
  blender: {
    opts: fireOf,
    write: (h, dir, { title, sketch, fireT, fireDetail }) => writeHandoffBlender(h, dir, { title, sketch, fireT, fireDetail }),
    fields: (w) => (w.fire ? { fire: w.fire } : {}),
    commands: (dir, w) => {
      const imp = `blender -b --python '${dir}/mojulo/import_handoff.py'`;
      return {
        import: imp,
        open: `blender '${dir}/level.blend'`,
        gate: `${imp} && blender -b '${dir}/level.blend' --python '${dir}/mojulo/handoff_probe.py'`,
        render: w.fire ? `${imp} -- --render '${dir}/fire.png' --camera Fire --engine cycles --res 3840x2160 --samples 512` : `${imp} -- --render '${dir}/still.png'`,
      };
    },
    note: (one) => `A Blender handoff in ${one.dir}: its importer (commands.import) builds level.blend from mojulo/, in mojulo's own collections: the materials, `
      + `${one.shaded.length ? `${one.shaded.join(' and ')} as node trees ported from the page, ` : ''}`
      + 'the World, haze and sun as the page lights it, a camera, and every marker and seat as an Empty carrying its record. '
      + `${one.fire ? `It carries the fire at t = ${one.fire.t} s (commands.render makes a Cycles still). ` : ''}`
      + `A re-handoff replaces mojulo/ and rebuilds only mojulo's collections${one.kept.length ? `; kept: ${one.kept.join(', ')}` : ''}. What stayed the web's is in \`stays\`. Blender runs on the operator's machine; mojulo did not launch it.`,
    each: (root) => `each a Blender handoff under ${root}/<level>/ (run its importer to build its level.blend). `,
  },
  unity: {
    write: (h, dir, { title }) => writeHandoffUnity(h, dir, { title }),
    fields: () => ({ scene: HANDOFF_UNITY_PATHS.level }),
    commands: (dir) => handoffUnityCommands(dir, findUnity() ?? undefined),
    note: (one) => `A Unity 6 project (URP, glTFast) in ${one.dir}: its importer (commands.import, batchmode, or the editor's Mojulo menu) builds `
      + `mojulo's scene and ${one.scene}, which loads it: the materials, ${one.shaded.length ? `${one.shaded.join(' and ')} as shaders ported from the page, ` : ''}`
      + 'collision, the sun, lamps, ambient and sky dome, the page\'s tone and haze as a full-screen pass, a camera per camera marker, and every marker and seat as a GameObject carrying its record. '
      + `A re-handoff replaces Assets/Mojulo/ only${one.kept.length ? `; kept: ${one.kept.join(', ')}` : ''}, and ${one.scene} keeps what the developer added. What stayed the web's is in \`stays\`. Unity runs on the operator's machine; mojulo did not launch it.`,
    each: (root) => `each a Unity project under ${root}/<level>/ (run its importer to build its ${HANDOFF_UNITY_PATHS.level}). `,
  },
});

// a game's levels, each handed to the engine as its own folder under the game's (<game>/<engine handoff>/<level>/): the
// game itself, its rules, menu and score, stays the web's
async function gameHandoff(game, what, engine, opts) {
  const refs = [...new Set((normalizeGameManifest(game.manifest).levels ?? []).map((lv) => lv.ref).filter((r) => typeof r === 'string'))];
  if (!refs.length) throw new Error(`Game '${game.ref}' names no levels to hand off`);
  const root = path.join(outcomeDirFor(game.ref), ENGINES[engine].handoff), levels = [];
  for (const r of refs) {
    const lv = SketchRepository.getByRef(r);
    if (!lv || !lv.manifest) throw new Error(`Game '${game.ref}': its level '${r}' has no sketch`);
    levels.push({ ref: r, ...(await handoffTo(engine, lv, what, path.join(root, r), opts)) });
  }
  return {
    ok: true, ref: game.ref, kind: 'game', engine, what, dir: root, levels,
    note: `${levels.length} level${levels.length > 1 ? 's' : ''} of the game, ${HANDOFF_ENGINES[engine].each(root)}`
      + `The game itself (its rules, menu, score and flow between levels) is the web build's: \`export_game\` writes it. ${ENGINES[engine].name} runs on the operator's machine; mojulo did not launch it.`,
  };
}

// ── format: 'bundle' (remote-worker exports P3) ───────────────────────────────────────────────
// The one file every host's door accepts: a zip — the self-contained page, the mesh, the STL
// when the kind prints at literal scale (print advisories ride the README), the sovereign
// recipe and the README. Claude's artifact download allowlist carries `zip` and not `glb`;
// a file card and a PR carry one binary. Deterministic: fixed entry mtime, sorted names, one
// zlib level — the same rows zip byte-identical.
const ZIP_EPOCH = new Date('1980-01-01T00:00:00Z'); // the DOS-time floor zip can represent
// archiver loads on the first bundle, not at boot (lib/lazy-deps.js).
const loadArchiver = lazyDependency('archiver', () => import('archiver'), 'writes the export bundle zip');
async function zipEntries(entries) {
  const { ZipArchive } = await loadArchiver();
  const archive = new ZipArchive({ zlib: { level: 9 } });
  const chunks = [];
  const done = new Promise((resolve, reject) => {
    archive.on('end', resolve);
    archive.on('error', reject);
    archive.on('warning', reject);
  });
  archive.on('data', (c) => chunks.push(c));
  for (const e of [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    archive.append(e.bytes, { name: e.name, date: ZIP_EPOCH, mode: 0o644 });
  }
  archive.finalize();
  await done;
  return Buffer.concat(chunks);
}
const bundleFileName = (ref) => `${ref}.zip`;
const courierFileName = (ref) => `${ref}.courier.html`;

// The courier page (remote-worker exports P3, field finding 2026-09-22): on Claude Code on the
// web the only file door is a PAGE — the artifact host serves no archive or model as a
// supporting file and blocks page-initiated downloads, but a published page may offer a file
// it generated through the viewer's `downloads` capability (allowlist carries zip, not glb).
// So the zip rides inside a page. Opened from file:// (no viewer) every Save falls back to a
// plain download link. Single-theme dark, the world page's own palette, no external resources.
// Deterministic: a function of the zip bytes and the ref.
//
// It is also the export's FOLDER page (muse-carpet P5): Meta Muse's Library shows only `.html`,
// so the page lists the export's files under `outcomes/<ref>/` with one Save each, unpacked in
// the page from the zip it already carries, beside Save-all for the zip itself. Inside the Library's
// own viewer a page cannot start a download (operator, 2026-09-28), so a static notice says to
// download the page and open it on the device; the script hides it when opened from file://.

// The page's zip reader, embedded verbatim and exported so a test runs these exact bytes. It
// reads the central directory, because archiver streams entries whose local headers carry no
// sizes; method 8 is inflated by DecompressionStream, method 0 is verbatim.
export const COURIER_ZIP_READER = `function u16(b, o) { return b[o] | (b[o + 1] << 8); }
function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
function zipEntries(z) {
  var e = z.length - 22;
  while (e >= 0 && u32(z, e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('no zip end record');
  var n = u16(z, e + 10), p = u32(z, e + 16), out = {}, dec = new TextDecoder();
  for (var i = 0; i < n; i++) {
    if (u32(z, p) !== 0x02014b50) throw new Error('bad zip directory');
    var nl = u16(z, p + 28), xl = u16(z, p + 30), cl = u16(z, p + 32), off = u32(z, p + 42);
    var name = dec.decode(z.subarray(p + 46, p + 46 + nl));
    out[name] = { method: u16(z, p + 10), csize: u32(z, p + 20), size: u32(z, p + 24), data: off + 30 + u16(z, off + 26) + u16(z, off + 28) };
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function zipRead(z, entry) {
  var raw = z.subarray(entry.data, entry.data + entry.csize);
  if (entry.method === 0) return raw;
  if (entry.method !== 8) throw new Error('unsupported zip method ' + entry.method);
  var stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}`;

// The types a page viewer whose downloads capability runs the courier's Save saves (the Artifact door's allowlist,
// hosts/claude-code.json): there, a file of any other type is offered only inside the zip. Read once, as data.
const VIEWER_SAVE_TYPES = Object.freeze([...(getHostProfile('claude-code')?.handoff?.box?.downloadExtensions || ['zip'])]);

function courierPage({ ref, title, zipName, zip, entries }) {
  const b64 = zip.toString('base64');
  const kb = (n) => `${(n / 1024).toFixed(n >= 1024 * 100 ? 0 : 1)} KB`;
  const rows = entries.map((e) => {
    const name = escapeHtmlText(e.name);
    return `<li><span>${name}</span><span class="n">${kb(e.bytes)}</span><button type="button" data-save="${name}" aria-label="Save ${name}">Save</button></li>`;
  }).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtmlText(title)}</title>
<style>
  :root{color-scheme:dark;--bg:#0b1220;--panel:#121c30;--line:#24324a;--fg:#cfe3ff;--mute:#6f86ad;--ok:#7ee2a6;--warn:#ff9b80;--btn:#1b2740}
  html,body{height:100%}
  body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;justify-content:center;padding-block:32px;padding-inline:16px;box-sizing:border-box}
  main{width:100%;max-width:560px}
  h1{font-size:20px;font-weight:600;margin:0 0 4px;text-wrap:balance}
  p{margin:0 0 16px;color:var(--mute)}
  .folder{margin:0 0 6px;color:var(--mute);overflow-wrap:anywhere}
  ul{list-style:none;margin:0 0 20px;padding:0;border:1px solid var(--line);border-radius:8px;background:var(--panel)}
  li{display:flex;align-items:center;gap:12px;padding:8px 12px;border-top:1px solid var(--line)}
  li:first-child{border-top:0}
  li span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}
  li .n{color:var(--mute);font-variant-numeric:tabular-nums}
  button{font:inherit;font-weight:600;color:#fff;background:var(--btn);border:1px solid var(--line);border-radius:6px;padding:10px 16px;cursor:pointer}
  li button{font-weight:500;padding:4px 12px}
  button:hover{border-color:var(--fg)}
  button:focus-visible{outline:2px solid var(--ok);outline-offset:2px}
  button:disabled{opacity:.6;cursor:progress}
  #status{margin-top:12px;min-height:1.5em;color:var(--mute)}
  #status.ok{color:var(--ok)} #status.warn{color:var(--warn)}
  small{display:block;margin-top:24px;color:var(--mute)}
  .local{margin:0 0 16px;padding:10px 12px;border:1px solid var(--line);border-left:3px solid var(--warn);border-radius:6px;background:var(--panel);color:var(--fg)}
</style></head><body><main>
  <h1>${escapeHtmlText(title)}</h1>
  <p>The files of one mojulo export, as they sit in its outcome folder: the self-contained world page, the mesh, the recipe that re-mints it, and a README. Save any one, or all of them as one zip. <code>world.html</code> opens from disk with no server and no network.</p>
  <p class="local" id="local">If Save does nothing here, this viewer does not let a page start a download: download this page, open the copy on your device, and save from there.</p>
  <div class="folder"><code>outcomes/${escapeHtmlText(ref)}/</code></div>
  <ul>${rows}</ul>
  <button id="save" type="button" data-save="${escapeHtmlText(zipName)}">Save ${escapeHtmlText(zipName)} (${kb(zip.length)})</button>
  <div id="status" aria-live="polite"></div>
  <small>Recipe ref <code>${escapeHtmlText(ref)}</code>. The zip is deterministic: the same recipe zips to the same bytes on any host running mojulo.</small>
</main>
<script id="zip" type="application/octet-stream">${b64}</script>
<script>
(function () {
  var NAME = ${JSON.stringify(zipName)};
  var MIME = { html: 'text/html', json: 'application/json', md: 'text/markdown', glb: 'model/gltf-binary', stl: 'model/stl', zip: 'application/zip' };
  var status = document.getElementById('status');
  var zipBytes = null;
  // Opened from the device itself, Save works: the notice is for in-app viewers, which may not run this at all.
  if (location.protocol === 'file:') document.getElementById('local').hidden = true;
  // A viewer with a downloads capability saves through its own prompt, so the notice is not for it; that prompt takes
  // only the types it lists, and a file of any other type (the mesh) rides in the zip, so its row points there.
  var SAVES = ${JSON.stringify(VIEWER_SAVE_TYPES)};
  if (window.claude && typeof window.claude.use === 'function') {
    document.getElementById('local').hidden = true;
    Array.prototype.forEach.call(document.querySelectorAll('li button[data-save]'), function (b) {
      var m = /\.([a-z0-9]+)$/i.exec(b.getAttribute('data-save'));
      if (m && SAVES.indexOf(m[1].toLowerCase()) < 0) { b.disabled = true; b.textContent = 'In the zip'; b.title = 'This viewer saves no .' + m[1] + ' file: save ' + NAME + ' below'; }
    });
  }
  function say(text, cls) { status.textContent = text; status.className = cls || ''; }
  function bytes() {
    if (zipBytes) return zipBytes;
    var bin = atob(document.getElementById('zip').textContent.trim());
    var u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return (zipBytes = u);
  }
  function mime(name) { var m = /\\.([a-z0-9]+)$/i.exec(name); return (m && MIME[m[1].toLowerCase()]) || 'application/octet-stream'; }
${COURIER_ZIP_READER}
  function fallback(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    say('Download started — check your downloads folder for ' + name + '.', 'ok');
  }
  async function save(name, data) {
    var blob = new Blob([data], { type: mime(name) });
    var dl = (window.claude && typeof window.claude.use === 'function') ? await window.claude.use('downloads') : null;
    if (!dl) return fallback(name, blob);
    try {
      await dl.save({ filename: name, data: blob });
      say('Saved ' + name + '.', 'ok');
    } catch (e) {
      if (e && e.code === 'declined') say('Not saved — you declined the prompt.');
      else say('Could not save ' + name + ': ' + ((e && (e.code + ' ' + e.message)) || e), 'warn');
    }
  }
  document.addEventListener('click', async function (ev) {
    var btn = ev.target.closest && ev.target.closest('button[data-save]');
    if (!btn) return;
    var name = btn.getAttribute('data-save');
    btn.disabled = true; say('Preparing ' + name + '…');
    try {
      if (name === NAME) return await save(NAME, bytes());
      if (typeof DecompressionStream !== 'function') return say('This browser cannot unpack a single file: save ' + NAME + ' instead.', 'warn');
      var entry = zipEntries(bytes())[name];
      if (!entry) throw new Error('not in ' + NAME);
      await save(name, await zipRead(bytes(), entry));
    } catch (e) {
      say('Could not save ' + name + ': ' + ((e && e.message) || e), 'warn');
    } finally { btn.disabled = false; }
  });
})();
</script>
</body></html>
`;
}
const escapeHtmlText = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function bundleExport(input, context) {
  const { ref } = input;
  // The legs write into the same outcome folder the zip lands in, so the folder itself is
  // complete beside the archive (recipe.json + README.md come from the legs).
  // `cdn: false` is LOAD-BEARING even though it is the default: the zip is a download the
  // operator unzips and opens from disk, so its page must carry its own three.js whatever the
  // handler's default is. A test asserts the zipped page references no CDN. Dropping it would let
  // a future default turn the README's "save it, unzip it, open world.html from disk" into a lie.
  const page = await exportModelHandler({ ref, format: 'html', cdn: false }, context);
  if (!page.ok) return page; // ineligible answers the same { ok:false, eligible:false }
  const glb = await exportModelHandler({ ref, format: 'glb' }, context);
  const kind = page.kind;
  const literal = printProfileFor(kind) === 'literal';
  const stl = literal ? await exportModelHandler({ ref, format: 'stl' }, context) : null;
  const dir = page.dir;
  // The page is `world.html` on disk and in the zip — the name the README and the courier promise.
  const ZIP_PAGE = modelFileName('html', { cdn: false });
  const names = ['README.md', 'recipe.json', ZIP_PAGE, modelFileName('glb'), ...(stl ? [modelFileName('stl')] : [])].sort();
  // README: the last leg's README plus the bundle's own section (what is in the zip, and why
  // the STL is or is not).
  const readmePath = path.join(dir, 'README.md');
  // The legs' README stamps `exported:` with the clock; the bundle's copy drops it so the zip
  // is reproducible — the manifest hash on the line above is the provenance that matters.
  const readme = (await fs.readFile(readmePath, 'utf8'))
    .replace(/^- exported: .*$/m, '- exported: (no timestamp — the bundle zips byte-identical; the manifest hash is the provenance)')
    .trimEnd() + '\n\n' + [
    '## Bundle',
    '',
    `\`${bundleFileName(ref)}\` carries this folder as one file: ${names.map((n) => `\`${n}\``).join(', ')}.`,
    `- \`world.html\` opens from file:// with no server and no network; \`model.glb\` opens in Blender, three.js or Quick Look.`,
    stl
      ? `- \`model.stl\` is the print file at literal scale (${stl.size_mm ? stl.size_mm.join(' × ') + ' mm' : 'mm'}); the print advisories above apply to it.`
      : `- No \`model.stl\`: \`${kind}\` prints as a miniature, not at literal scale — \`export_model({ ref: '${ref}', format: 'stl', target_mm })\` when you want one.`,
    '- The zip is deterministic: the same recipe zips to the same bytes on any host.',
    '',
  ].join('\n');
  await fs.writeFile(readmePath, readme);
  const entries = [];
  for (const name of names) entries.push({ name, bytes: await fs.readFile(path.join(dir, name)) });
  const zip = await zipEntries(entries);
  const file = path.join(dir, bundleFileName(ref));
  await fs.writeFile(file, zip);
  const download_url = `${outcomeUrlFor(ref)}${bundleFileName(ref)}`;
  const sketch = SketchRepository.getByRef(ref);
  const courierHtml = courierPage({ ref, title: sketch?.title || sketch?.manifest?.title || ref, zipName: bundleFileName(ref), zip, entries: entries.map((e) => ({ name: e.name, bytes: e.bytes.length })) });
  const courierPath = path.join(dir, courierFileName(ref));
  await fs.writeFile(courierPath, courierHtml);
  const courier = {
    path: courierPath,
    bytes: Buffer.byteLength(courierHtml),
    download_url: `${outcomeUrlFor(ref)}${courierFileName(ref)}`,
    note: courierNote(ref, context, names),
  };
  const result = {
    ok: true,
    ref,
    kind,
    format: 'bundle',
    path: file,
    dir,
    bytes: zip.length,
    download_url,
    files: entries.map((e) => ({ name: e.name, bytes: e.bytes.length })),
    courier,
    ...(stl ? { print: { size_mm: stl.size_mm ?? null, closure: stl.closure ?? null, advisories: stl.print_advisories ?? [] } } : {}),
    note: `${bundleFileName(ref)} (${zip.length} bytes) is the one-file handoff: the self-contained page, the mesh${stl ? ', the print STL' : ''}, the recipe and the README. Deterministic bytes.`,
  };
  attachHandoff(result, context, { kind: 'file', name: bundleFileName(ref), path: file, dir, bytes: zip.length, download_url, courier: courierFileName(ref) });
  return result;
}

// The courier's note names THIS host's door and no other host's: generic, plus the resolved host's own words when its
// file door is a page viewer's downloads prompt or a folder the host carries to the operator.
function courierNote(ref, context, names) {
  const box = hostHandoff(resolveHandoffHost(context))?.box || null;
  const allowed = Array.isArray(box?.downloadExtensions) ? box.downloadExtensions : null;
  const inZip = allowed ? names.filter((n) => !allowed.includes(n.split('.').pop().toLowerCase())) : [];
  const here = box?.file === 'artifact-download'
    ? ` Here: publish it with ${box.pageTool || 'your artifact tool'} declaring capabilities { downloads: true }${inZip.length ? `; that viewer saves no ${inZip.join(' or ')} on its own, so the page offers ${inZip.length > 1 ? 'them' : 'it'} inside the zip` : ''}.`
    : box?.file === 'drop-folder' && box.dropDir
      ? ` Here: copy it into ${String(box.dropDir).replace(/\/+$/, '')}/${box.dropLabel ? `, and it lands in ${box.dropLabel}` : ''}.`
      : '';
  return `${courierFileName(ref)} carries the zip inside one page, listing each file with its own Save beside Save-all, for a host whose file door is a page; from file:// every Save is a plain download.${here}`;
}

// Every written export says the next move on THIS host (remote-worker exports P4) and whether
// it fits the host's byte limit. `_structured: true` asks server.js toMcpToolResult to ship the
// whole body as `structuredContent` beside the text block (Claude Code renders that field in
// place of the text, so it must be the whole body, never a subset).
function attachHandoff(result, context, artifact) {
  result.fits = fitsForContext(context, artifact);
  result.handoff = handoffForContext(context, artifact);
  result._structured = true;
}

// The export folder's README — refs + manifest hash + how to re-mint + how to
// import (axis convention, clip timing, extras namespace). Deliberately short:
// the recipe is the artifact of record, the README is the courier's note.
function buildModelReadme({ sketch, ref, kind, format, hash, exported, clips, print, fileName = null }) {
  const title = sketch.title || sketch.manifest?.title || ref;
  const file = fileName || modelFileName(format);
  return [
    `# ${title}`,
    '',
    'A 3D model exported from [mojulo](https://github.com/zombico/mojulo) — recipes, not renders:',
    '`recipe.json` is the sovereign manifest; `' + file + '` is its deterministic derived snapshot.',
    '',
    '## Provenance',
    '',
    `- sketch ref: \`${ref}\``,
    `- kind: \`${kind}\``,
    `- manifest sha256/16: \`${hash}\``,
    `- format: ${format}${format === 'glb' && clips ? ` (animated — clips: ${clips === '_all' ? 'all' : clips.join(', ')})` : ''}${exported.quantized ? ' (KHR_mesh_quantization — int16 positions under dequantizing nodes; the extension is required)' : ''}${exported.lit ? ' (LIT — real pbrMetallicRoughness materials over an unshaded base; the importer\'s light is the only light)' : ''}`,
    `- exported: ${new Date().toISOString()}`,
    ...(print
      ? [
        '',
        ...(format === 'stl' && print.warnings?.length
          ? ['## STL warnings', '', ...print.warnings.map(w => '- ' + w), '', 'Geometry checks only. Verify in your slicer.', '']
          : []),
        '## Print notes',
        '',
        `- profile: ${print.profile} — ${{
          literal: 'a true-scale part',
          maquette: 'a miniature of a world-scale artifact, not true scale',
          study: 'a surface study printed as a figurine (solidify in a DCC first)',
          ornament: 'a desk object of an abstract depiction; scale has no physical meaning',
        }[print.profile]}`,
        `- scale: ×${print.scale} (${print.scaleNote}) — prints ${print.sizeMm.join(' × ')} mm${format === '3mf' ? ' (millimetres are declared in the file)' : ' (STL carries no units; slicers assume mm)'}`,
        `- closure: ${print.closure.audited
          ? (print.closure.closed
            ? 'closed — no significant open rims in the printable set'
            : `${print.closure.holes} open rim${print.closure.holes === 1 ? '' : 's'}, widest ≈${print.closure.widest}${print.units ? ` ${print.units}` : ' world units'} — the slicer's mesh repair must union these`)
          : `not audited (${print.closure.reason})`}`,
        print.union?.applied ? `- union output: ${print.union.components} connected surface component(s).`
          : print.union ? `- union not applied: ${print.union.reason}.`
          : '- the audit is advisory: overlapping shells may need slicer repair.',
        ...(print.ledger
          ? [`- ledger at last mint/edit: ${print.ledger.faces} faces, recipe ${print.ledger.recipe_bytes} bytes, per-monomer lint ${print.ledger.closed ? 'closed' : 'open'}${print.ledger.closed && print.closure.audited && !print.closure.closed ? ' — the whole-object audit above finds open rims the per-monomer lint excused (a declared-open monomer: caps:false / openFace, or an overlap seam)' : ''}`]
          : []),
        `- ${measureLine(print.measure)}`,
        ...advisoryLines(print.advisories, print.printer).map((l, i) => (i === 0 ? `- ${l}` : l)),
        '- advisories are two rungs against the printer profile: declared-feature arithmetic (walls, tube and neck diameters the recipe states) and the measurement above (overhang vs the self-support angle; walls SAMPLED by inward ray, not a true medial thickness; support volume is a column-to-bed bound) — the slicer measures the rest.',
      ]
      : []),
    '',
    '## How to re-mint',
    '',
    'On any host running mojulo, `recipe.json` is the world manifest: store it as a',
    `sketch (its \`kind\` names the minting tool) and \`export_model({ ref })\``,
    'regenerates this file deterministically — byte for byte on the same platform (OS, CPU and',
    'Node version), the same geometry to within floating-point rounding on any other, and an',
    'embedded texture PNG can differ in its compressed bytes, never in its pixels.',
    '',
    ...(format === 'ifc' ? [
      '## Opening this file (BIM)',
      '',
      '- IFC4 in the STEP text form, metres, z up. Bonsai (the Blender BIM add-on), Revit, ArchiCAD and IfcOpenShell open it.',
      '- The spatial tree is project → site → building → one storey per level; rooms are IfcSpace with their floor area.',
      '- A framed house carries its building model: members as their sections extruded along their centrelines (steel as its rolled profile), linings, boxes and cable as boxes, circuits as IfcDistributionCircuit grouping what they feed. An unframed house carries its plan: walls voided by their openings, doors and windows filling them, slabs, the roof as one slab per plane.',
      '- Every element is associated with its catalog material (with a colour) and carries a `Mojulo_Element` property set whose `Key` names it in the recipe\'s model; GlobalIds come from those keys, so a re-export keeps them.',
      '- Round-trip warning: mojulo does not read IFC back. Edit the recipe and export again.',
      '',
    ] : [
    '## Importing this file (Blender / Godot)',
    '',
    ...(format === 'html' ? [`- HTML: \`${fileName}\` is the live World page itself, not a mesh. ${exported?.cdn ? HTML_CDN_NOTE : HTML_FILE_NOTE} For a mesh, \`export_model({ ref, format: 'glb' })\`.`] : []),
    '- Axes and scale: mojulo worlds are z-up; the GLB parents everything under a y-up-rotated `mojulo` root, so it imports upright with no axis settings, and when the recipe declares a unit (`units:\'cm\'`, or a kind\'s own authoring unit) the root is scaled by it (`moj:metersPerUnit`) so importers receive metres at true size. (STL and 3MF stay raw z-up, units as millimetres — 3MF declares them, STL assumes them. USD declares `upAxis = "Z"` and `metersPerUnit` from the recipe, so it too imports upright at true scale.)',
    ...(format === 'usda' || format === 'usdz' ? ['- USD: one Mesh per render group with per-vertex `displayColor` (untextured meshes bind no material — viewers show the colour directly); textured groups bind a UsdPreviewSurface + UsdUVTexture; repeats are PointInstancers; entities are Xforms whose `moj:` extras ride customData; spawn / colliders / game ride the layer customLayerData. Rig clips are not in USD yet (UsdSkel is roadmap).'] : []),
    ...(format === '3mf' ? ['- 3MF: one object per shell (the base geometry, then each instanced repeat) placed by build items; baked colours ride `basematerials` — map them to filaments on a multi-material printer, ignore them otherwise.'] : []),
    ...(format === 'scad' ? [
      '- OpenSCAD: this one is a PROGRAM, not a mesh. Open it in OpenSCAD, press F5 to preview and F6 to render, then export STL from there. Its booleans are EXACT, so a bore has a sharp lip the recipe itself cannot express — that is the whole reason this format exists.',
      '- The variables at the head of the file are live dials for the exactly-transpiled geometry (OpenSCAD\'s Customizer will show them). A `polyhedron()` block is a FROZEN bake of a term with no OpenSCAD equivalent and ignores them; the comment above each one names the term that forced it.',
      '- `$fn` sets the facet count for curved primitives — raise it for a smoother print. `mm_per_unit` wraps the assembly so the part lands at real millimetres.',
      '- Round-trip warning: mojulo does NOT read `.scad` back. This is a derived snapshot; edit the recipe with `update_sketch`, or take this file as a starting point and own it from there. `color()` is preview-only and will not appear in an STL OpenSCAD renders.',
    ] : []),
    // a clip carrying its designed duration (the anime hero's, hero-gesture.js heroClipSeconds) says it; else the old line
    exported.clipSeconds
      ? `- Animations: rig clips play at their designed durations (${Object.entries(exported.clipSeconds).map(([c, s]) => `${c.slice(c.indexOf(':') + 1)} ${s} s`).join(', ')}; looping clips repeat key 0 as a wrap key), the same the World page's clip preview plays — retime freely in the NLA/AnimationPlayer.${exported.faceFigures ? ' Each clip\'s face is a STEP `weights` channel on the skinned mesh (a drawing per frame at 30 fps, keyed half a frame early: play at 30 fps or more — at 24, Blender\'s default scene rate, a one-frame drawing can fall between two samples, so set the scene to 30); the face-only clip named by `mesh.extras.face.ambientClip` (null when the blink is off) holds the authored face with its blinks, to layer over the clips in `ambientOver` through a filter on the blink targets.' : ''}`
      : `- Animations: rig clips are baked at 1 second per cycle (looping clips repeat key 0 as a wrap key) — retime freely in the NLA/AnimationPlayer.${exported.faceFigures ? ' Each clip\'s face is a STEP `weights` channel on the skinned mesh (a drawing per frame at 30 fps, keyed half a frame early: play at 30 fps or more); the face-only clip named by `mesh.extras.face.ambientClip` (null when the blink is off) holds the authored face with its blinks, to layer over the clips in `ambientOver` through a filter on the blink targets.' : ''}`,
    // the landmark (western) head's face (western-face-rig.js): one target per channel end, linear; else the anime head's
    ...(exported.faceFigures && (sketch.manifest?.hero?.head ?? 'landmark') === 'landmark' && sketch.manifest?.hero ? ['- Face: the skinned mesh carries the western head\'s expression as blend shapes — POSITION morph targets on the neutral head, one per expression channel end (their names in `mesh.extras.targetNames`: blink, blinkLeft, blinkRight, eyeWide, eyeSquint, smile, frown, browRaise, browLower, browAngry, browWorried); the channels are linear, so a channel\'s weight is its value over its end (`mesh.extras.face.about`). `mesh.weights` is the authored face (an engine that ignores it, as Godot does, sets it from `mesh.extras.face.words.authored`), and `mesh.extras.face.words` holds every expression word\'s weights. The jaw opens by the jaw bone, not a target.']
    : exported.faceFigures ? ['- Face: the skinned mesh carries the anime head\'s expression as blend shapes — POSITION morph targets on the neutral head, one per expression channel and per lid corrective (their names in `mesh.extras.targetNames`); `mesh.weights` is the authored face (an engine that ignores it, as Godot does, sets it from `mesh.extras.face.words.authored`), and `mesh.extras.face.words` holds every expression word\'s weights. Eye closure is drawn at the knots (`extras.face.eyeKnots`, the hero\'s own closure among them when it sits between the others; each with its corrective at weight 1), never tweened. A painterly hero\'s face is drawings on its texture instead, each a target at 0 or 1 (`mesh.extras.face.about`).'] : []),
    '- Level semantics ride glTF `extras` under the `moj:` namespace: `entity:<id>` nodes carry `moj:entity`/`moj:rule`/`moj:body`; the scene carries `moj:spawn`, `moj:colliders` (AABB boxes), and `moj:game` (contract summary). Cameras are mojulo\'s own framings.',
    '- Colours are baked vertex colours on unlit materials — the depiction is the asset; no lighting setup needed.',
    '',
    ]),
  ].join('\n');
}
/**
 * resolvePrintScale({ payload, profile, units, scaleInput, targetMm }) → { scale, scaleNote } —
 * the world-units → mm dial, ONE answer shared by export_model and measure_solid
 * (the number the agent reads is the number the print would be). Precedence: explicit `scale` > `target_mm` fit > the profile default (literal: `units`
 * derivation — true scale is structural, not agent arithmetic; everything else: fit to
 * DEFAULT_TARGET_MM, because a city or a galaxy has no true millimetre and deriving from a stray
 * `units` label would print a building at building scale).
 */
export function resolvePrintScale({ payload, profile, units, scaleInput = null, targetMm = null } = {}) {
  let scale = 1;
  let scaleNote = 'default 1 — coordinates read as millimetres';
  if (payload) {
    const fitTo = (target, why) => {
      const probe = facesToStl(payload, { scale: 1 });
      const longest = probe ? Math.max(...probe.bounds.size) : 0;
      if (longest > 0) {
        scale = target / longest;
        scaleNote = `${why}: longest dimension ${Math.round(longest * 10) / 10} world units fit to ${target}mm (×${Math.round(scale * 1000) / 1000})`;
      }
    };
    if (scaleInput != null) {
      scale = scaleInput;
      scaleNote = `explicit \`scale\` ${scaleInput}`;
    } else if (targetMm != null) {
      fitTo(targetMm, 'fit to `target_mm`');
    } else if (profile === 'literal') {
      const derived = deriveStlScale(units);
      if (derived != null) {
        scale = derived;
        scaleNote = `derived from the manifest's units:'${units}' (1 ${units} = ${derived}mm)`;
      } else if (units) {
        scaleNote = `units:'${units}' has no known mm mapping — pass \`scale\` for a true-scale print`;
      } else {
        scaleNote = 'no units declared on the manifest — declare `units` or pass `scale` for a true-scale print';
      }
    } else {
      fitTo(DEFAULT_TARGET_MM, `${profile} default (pass \`target_mm\` or \`scale\` to choose)`);
    }
  }
  return { scale, scaleNote };
}

// Which mojulo wrote the recipe and which one rendered this export (3.1.0). `minted` / `revised` are
// null for a recipe written before 3.1.0; `rendered` is always this install. A differing `rendered`
// is the cue that the export may not match one made at the recipe's own version — re-render under
// `npx -y mojulo@<minted or revised>` to reproduce it exactly.
export function recipeVersions(sketch) {
  return {
    minted: sketch?.mintedVersion ?? null,
    revised: sketch?.revisedVersion ?? null,
    rendered: getServerVersion(),
  };
}

export async function exportModelHandler(input, context = {}) {
  if (input?.observe !== undefined && typeof input.observe !== 'boolean') throw new Error('observe must be a boolean');
  if (input?.observe && (!['html', 'webgpu'].includes(input.format) || input.cdn || 'engine' in input))
    throw new Error('observe requires standalone html or webgpu without CDN or engine options');
  let page;
  const result = await exportModel(input, context, input?.observe ? bytes => { page = bytes; } : undefined);
  if (!result || typeof result !== 'object' || result.ok !== true || typeof input?.ref !== 'string') return result;
  const sketch = SketchRepository.getByRef(input.ref);
  const receipt = { ...result, versions: recipeVersions(sketch) };
  if (!input.observe) return receipt;
  if (sketch?.manifest?.kind === 'geocube' && sketch.manifest.brief) receipt.brief = sketch.manifest.brief;
  const { withObservation } = await import('./visual-observation.js');
  return withObservation(receipt, page);
}

async function exportModel(input, context = {}, collectPage) {
  if (!input || typeof input !== 'object') {
    throw new Error('export_model requires { ref }');
  }
  const { ref, write = true, format = 'glb', scale: scaleInput, target_mm: targetMm, clips = null, skinned = false, quantize = false, humanoid = false, rest = 'authored', union = false, lit = false, printer: printerInput = null, strict = false, cdn: cdnInput = false } = input;
  // The Claude plugin profile (lib/mcp/plugin-profile.js) writes only the self-contained page: a page
  // it exports never loads anything from a third-party host. `cdn: true` is ignored there, and said so.
  const pluginBuild = pluginProfileActive();
  const cdn = pluginBuild ? false : cdnInput;
  if (!ref || typeof ref !== 'string') {
    throw new Error('`ref` is required (string)');
  }
  if (typeof write !== 'boolean') {
    throw new Error('`write` must be a boolean if provided');
  }
  const FORMATS = ['glb', 'stl', '3mf', 'usda', 'usdz', 'scad', 'html', 'webgpu', 'bundle', 'ifc', 'sheets', 'schedules', 'blender', 'unreal', ...SCAD_2D_FORMATS, 'bom'];
  if (!FORMATS.includes(format)) {
    throw new Error("`format` must be one of 'glb', 'stl', '3mf', 'usda', 'usdz', 'scad', 'html', 'webgpu', 'bundle', 'ifc', 'sheets', 'schedules', 'blender', 'unreal', 'dxf', 'svg', 'bom' if provided");
  }
  if (('slice_z' in input || 'part' in input) && !SCAD_2D_FORMATS.includes(format)) throw new Error("`slice_z` and `part` apply to `format: 'dxf' | 'svg'` only");
  // Only an EXPLICIT `cdn` on a non-html format is a mistake worth throwing on — the default must
  // stay silent for every mesh leg.
  if ('cdn' in input && format !== 'html') throw new Error("`cdn` applies to `format: 'html'` only");
  if ('sand' in input) {
    if (format !== 'html' || 'engine' in input || cdnInput || clips != null || skinned || lit || scaleInput != null || targetMm != null || quantize || humanoid || union || strict || printerInput != null || rest !== 'authored')
      throw new Error("sand requires standalone format 'html' without mesh, engine or CDN options");
    const sketch = SketchRepository.getByRef(ref);
    if (!sketch?.manifest) throw new Error(`No manifest for sketch '${ref}'`);
    const { sandPage } = await import('../../graph/face-acting/sand.js');
    const fitted = input.sand?.portrait === 'fitted';
    if (!fitted && (input.sand?.body || input.sand?.scene || input.sand?.actor))
      throw Error('A Sand rehearsal requires portrait fitted');
    const { html, sand } = fitted
      ? await (await import('../../graph/face-acting/sand/export.js')).exportFitted(sketch.manifest, input.sand, id => SketchRepository.getByRef(id)?.manifest)
      : sandPage(sketch.manifest, input.sand);
    collectPage?.(html);
    const bytes = Buffer.byteLength(html);
    const result = { ok: true, eligible: true, ref, kind: sketch.manifest.kind, format, bytes, sand };
    if (write) {
      const dir = outcomeDirFor(ref), name = `sand-${sand.portrait}-${sand.take}${sand.body ? '-body' : ''}.html`;
      await fs.mkdir(dir, { recursive: true });
      result.path = path.join(dir, name);
      await fs.writeFile(result.path, html);
      result.dir = dir;
      result.download_url = outcomeUrlFor(ref) + name;
      attachHandoff(result, context, { kind: 'page', name, path: result.path, dir, bytes, download_url: result.download_url, inlineScripts: true });
      result.where = { form: 'download', largest: bytes, fits: result.fits.fits, budget: result.fits.budget,
        against: result.fits.against, tell: `Open ${name} in a WebGL 2 browser. The portrait plays offline.` };
    }
    return result;
  }
  // an engine is the handoff of a world (its assets, animation and level), not a format of its faces: dispatched before
  // every format's leg, so a `format` beside it (any, the bundle's and the building's among them) is refused there
  if ('engine' in input) return engineExport(input);
  if (format === 'webgpu') {
    const sketch = SketchRepository.getByRef(ref);
    if (!sketch?.manifest) throw new Error('A saved scene recipe is required for WebGPU export');
    const { webgpuPage } = await import('../../graph/scene/webgpu-page.js');
    const { bytes, kind, stats } = await webgpuPage(sketch);
    collectPage?.(bytes);
    const result = { ok: true, ref, kind, format, bytes: bytes.length, stats };
    if (write) {
      const dir = outcomeDirFor(ref), name = 'world.webgpu.html', file = path.join(dir, name);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(file, bytes);
      await fs.writeFile(path.join(dir, 'recipe.json'), JSON.stringify(sketch.manifest, null, 2) + '\n');
      Object.assign(result, { path: file, dir, download_url: outcomeUrlFor(ref) + name });
      attachHandoff(result, context, {kind:'page', name, path:file, dir, bytes:bytes.length, download_url:result.download_url, recipe:'recipe.json', inlineScripts:true});
    }
    return result;
  }
  // bundle is the legs zipped: it always writes (a folder product, like export_game).
  if (format === 'bundle') return bundleExport(input, context);
  // ifc is the building model, not the World's faces: it reads the house the recipe builds.
  if (format === 'ifc') return ifcExport(input, context);
  // the drawing set and the schedules are the building read as 2D: they read the house, not the World's faces
  if (format === 'sheets' || format === 'schedules') return structureExport(input, context, format);
  if (format === 'blender') return blenderExport(input);
  // a gallery's html is its folder of rooms
  if (format === 'html') {
    const g = SketchRepository.getByRef(input.ref);
    const run = g?.manifest?.kind === 'gallery' ? galleryExport : g?.manifest?.kind === 'exhibit-states' ? statesExport : null;
    if (run) return exhibitFolderWhere(await run(g, { cdn }), { run, sketch: g, cdn, plugin: pluginBuild, context });
  }
  if (format === 'unreal') return unrealExport(input);
  // bom is what to buy: read off the plan and the frames, not the faces.
  if (format === 'bom') return bomExport(input, context);
  // dxf / svg are a flat part's drawing, cut by OpenSCAD from a scad row — not the World's faces.
  if (SCAD_2D_FORMATS.includes(format)) return scad2dExport(input, context);
  // html is the World PAGE, not a mesh: no print seams, no ledger of triangles, the same resolve.
  const isHtml = format === 'html';
  const isUsd = format === 'usda' || format === 'usdz';
  // The two print formats share every print seam (profile, scale, closure, README notes).
  const isPrint = format === 'stl' || format === '3mf';
  // scad is a PROGRAM, not a mesh: it shares the print leg's SCALE strategy (it becomes a
  // physical part) and none of its mesh seams — no closure audit, no Manifold union, no
  // printer advisories, because OpenSCAD computes all of that itself from exact solids.
  const isScad = format === 'scad';
  if (scaleInput != null && (!Number.isFinite(scaleInput) || scaleInput <= 0)) {
    throw new Error('`scale` must be a positive number if provided');
  }
  if (targetMm != null && (!Number.isFinite(targetMm) || targetMm <= 0)) {
    throw new Error('`target_mm` must be a positive number if provided');
  }
  // animated GLB: opt-in clip selection. Absent ⇒ byte-identical
  // static export (the char-safety line). glb-only — STL is a shape handoff.
  if (clips != null && clips !== '_all' && !(Array.isArray(clips) && clips.every((c) => typeof c === 'string'))) {
    throw new Error("`clips` must be an array of clip names, or '_all', if provided");
  }
  // skinned export: one SkinnedMesh + skins/IBM
  // per rig figure — the ENGINE deforms smooth flesh; mojulo's runtime keeps
  // rigid FK. Rides the clips path (a skin without joints animating is inert).
  if (skinned !== false && skinned !== true) throw new Error('`skinned` must be a boolean if provided');
  if (skinned && (clips == null || format !== 'glb')) {
    throw new Error("`skinned: true` needs `format: 'glb'` and a `clips` selection — the skin binds the animated joints");
  }
  // quantized GLB: KHR_mesh_quantization on the static mesh
  // paths — about half the geometry bytes, no dependency. Off ⇒ byte-identical float export.
  if (quantize !== false && quantize !== true) throw new Error('`quantize` must be a boolean if provided');
  if (quantize && format !== 'glb') throw new Error("`quantize: true` applies to `format: 'glb'` only");
  // lit handoff: real PBR materials over an UNSHADED base
  if (lit !== false && lit !== true) throw new Error('`lit` must be a boolean if provided');
  if (lit && format !== 'glb') throw new Error("`lit: true` applies to `format: 'glb'` only");
  // humanoid: VRM bone names on the skinned joints + the
  // VRMC_vrm extension. Rides the skinned path (names belong to skin joints).
  if (humanoid !== false && humanoid !== true) throw new Error('`humanoid` must be a boolean if provided');
  if (humanoid && !skinned) throw new Error("`humanoid: true` needs `skinned: true` (and a `clips` selection) — the VRM names belong to the skin joints");
  // the T-pose mold (docs/emote-bridge.md §3.6): re-rest each humanoid figure in the VRM T-pose the engines retarget from
  if (rest !== 'authored' && rest !== 'tpose') throw new Error("`rest` is 'authored' (the figure's own stand, the default) or 'tpose'");
  if (rest === 'tpose' && !humanoid) throw new Error("`rest: 'tpose'` needs `humanoid: true` (and `skinned: true`) — the T-pose is the VRM humanoid's rest");
  // union: a true CSG union of the printable shells via
  // Manifold before the print file is written — a measured set of components instead of
  // overlapping shells the slicer must repair. Opt-in; absent the package it reports and ships plain.
  if (union !== false && union !== true) throw new Error('`union` must be a boolean if provided');
  if (union && !isPrint) throw new Error("`union: true` applies to the print formats ('stl' | '3mf') only");
  // the printer profile words the advisories; `strict` is
  // the operator ASKING for a hard stop (opt-in — the default stays advisory, cad-aid doctrine).
  if (strict !== false && strict !== true) throw new Error('`strict` must be a boolean if provided');
  if (strict && !isPrint) throw new Error("`strict: true` applies to the print formats ('stl' | '3mf') only");
  const printer = resolvePrinter(printerInput);
  if (printerInput != null && !isPrint) throw new Error("`printer` applies to the print formats ('stl' | '3mf') only");
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) {
    throw new Error(`No sketch exists at ref '${ref}'`);
  }
  if (!sketch.manifest) {
    throw new Error(`Sketch '${ref}' has no manifest`);
  }

  // a lit export sources the UNSHADED payload (flat albedo, no mojulo Lambert / AO / material
  // darkening) so the importer's light is the only light on the geometry
  // a skinned export also asks for the anime hero's FACE (its expression channels as morph targets on the skinned mesh;
  // world-kinds layered, anime-face-rig.js) — every other kind and hero resolves exactly as without it
  const { payload: resolvedPayload, kind } = await resolveWorldScene(sketch, { ...(lit ? { unshaded: true } : {}), ...(skinned ? { face: true } : {}), ...(rest === 'tpose' ? { tpose: true } : {}) });
  let payload = resolvedPayload;
  // a realistic hero's PERFORMANCES carry their lines' recordings (face-acting/recordings.js): each one this machine holds
  // rides the GLB embedded (scene-gltf.js), the take whole with its sound; one it does not hold is named as missing
  attachRecordings(payload);
  let tposed = null;
  if (rest === 'tpose' && payload?.figures) {
    tposed = { figures: [], skipped: [] };
    const figures = {};
    for (const [name, fig] of Object.entries(payload.figures)) {
      // a flat figure arrives rebuilt in T (figure-world); any other humanoid pack takes the mold
      if (fig?.rig === true && fig.tpose) { figures[name] = fig; tposed.figures.push(name); }
      else if (fig?.rig === true && Array.isArray(fig.bones) && isHumanoidRig(fig.bones)) { figures[name] = tposeRig(fig); tposed.figures.push(name); }
      else { figures[name] = fig; if (fig?.rig === true) tposed.skipped.push(name); }
    }
    payload = { ...payload, figures };
  }
  let unionResult = null;
  let printSeen = null;   // the session's reading of this same recipe and params, when it has one (print-readings.js)
  if (union && payload) {
    ({ payload, result: unionResult } = await preparePrint(payload, { union }));
  }

  // Scale strategy by print profile — see resolvePrintScale (shared with measure_solid).
  const profile = printProfileFor(kind ?? sketch.manifest.kind);
  // The label the manifest carries, else the kind family's authoring unit (the floorplan family
  // is feet and never says so itself) — world-units.js, the one table every leg reads.
  const declared = declaredUnits(sketch.manifest);
  const units = declared ? declared.units : null;
  let scale = 1;
  let scaleNote = 'default 1 — coordinates read as millimetres';
  if ((isPrint || isScad) && payload) ({ scale, scaleNote } = resolvePrintScale({ payload, profile, units, scaleInput, targetMm }));

  // USD declares its scale IN the layer: the recipe's declared units → metersPerUnit (1 = the
  // pinned MOJULO_UNITS when nothing is declared). Print-style fit/scale knobs do not apply.
  const unitMm = deriveStlScale(units);
  const metersPerUnit = unitMm != null ? unitMm / 1000 : 1;
  const usdOpts = { generator: `mojulo ${ref}`, title: sketch.title || sketch.manifest.title || ref, metersPerUnit };
  const exported = payload
    ? (format === 'stl'
      ? facesToStl(payload, { scale, generator: `mojulo ${ref}` })
      : format === '3mf'
        ? facesTo3mf(payload, { scale, generator: `mojulo ${ref}`, title: sketch.title || sketch.manifest.title || ref })
        : format === 'usda'
          ? facesToUsda(payload, usdOpts)
          : format === 'usdz'
            ? facesToUsdz(payload, usdOpts)
            : format === 'html'
              ? htmlExport(payload, { kind: kind ?? sketch.manifest.kind, cdn })
            : format === 'scad'
              // the RECIPE is the input here, not the payload — a `code` kind hands over the
              // monomers its program returned (the ones that actually shipped), and `cuts`
              // lower inside the transpiler. The payload is the fallback for a kind that has
              // no workbench manifest to read (decision 6: nothing refuses the format).
              ? scadExport({
                manifest: hasCodeProgram(sketch.manifest) ? expandWorkbenchProgram(sketch.manifest).manifest : expandRBrush(withEquipment(sketch.manifest)),
                payload,
                title: sketch.title || sketch.manifest.title || ref,
                ref,
                kind: kind ?? sketch.manifest.kind,
                units,
                mmPerUnit: scale,
                scaleNote,
                why: `'${kind ?? sketch.manifest.kind}' carries no workbench manifest to transpile term by term`,
              })
            : facesToGlb(payload, { generator: `mojulo ${ref}`, ...(clips != null ? { clips } : {}), ...(skinned ? { skinned } : {}), ...(quantize ? { quantize } : {}), ...(humanoid ? { humanoid } : {}), ...(lit ? { lit: true } : {}) }))
    : null;
  // html has no model.<format> route: the same page is /world?download=1 (out of scope to add one;
  // the file path is the contract for the host class that needs this format).
  const url = isHtml
    ? `/api/sketches/${encodeURIComponent(ref)}/world?download=1`
    : `/api/sketches/${encodeURIComponent(ref)}/model.${format}`;
  if (!exported) {
    return {
      ok: false,
      eligible: false,
      ref,
      kind: kind ?? null,
      reason:
        'This sketch has no traversable World geometry to export. Model export covers the World '
        + 'kinds (cities, transportation hubs, subway interiors, painted-landscape terrain, '
        + 'workbench/assembler studies, vehicle instances, the science views, furnished rooms, '
        + 'posed figures, carved solids, and turntable solids). '
        + 'Flat diagrams and charts are not exportable.',
      scene_url: `/api/sketches/${encodeURIComponent(ref)}/scene`,
      svg_url: `/api/sketches/${encodeURIComponent(ref)}/svg`,
    };
  }

  const result = {
    ok: true,
    ref,
    kind: kind ?? null,
    format,
    url,
    bytes: exported.byteLength,
    ...(isHtml ? { walk: exported.walk } : { vertices: exported.vertexCount, triangles: exported.triangleCount }),
  };
  if (isHtml && pluginBuild) {
    result.note = `world.html is self-contained (${exported.byteLength} bytes). ${HTML_FILE_NOTE}`
      + (cdnInput ? ' `cdn: true` was ignored: the Claude plugin build of mojulo writes only this self-contained page.' : '');
  } else if (isHtml) result.note = cdn
    ? `world.cdn.html is ${exported.byteLength} bytes with three.js on the CDN. ${HTML_CDN_NOTE}`
    : `world.html is self-contained (${exported.byteLength} bytes). ${HTML_FILE_NOTE} \`cdn: true\` writes world.cdn.html, which loads three.js from cdn.jsdelivr.net instead: the form an artifact host's page CSP runs.`;
  result.cdn = isHtml ? Boolean(cdn) : false;
  // field solids: the honest ledger says in numbers what the recipe could
  // not express sharply — every field edge rounds to about one grid cell. mm on the print formats.
  // the code kind: the ledger reads the EXPANDED manifest (the
  // program's monomers are the ones that shipped) and says what ran, in numbers
  let ledgerManifest = withEquipment(sketch.manifest);
  if (hasCodeProgram(sketch.manifest)) {
    const ex = expandWorkbenchProgram(sketch.manifest);
    ledgerManifest = ex.manifest;
    result.code = {
      source_hash: ex.program.source_hash,
      realm_version: ex.program.realm_version,
      budget_ms: ex.program.budget_ms,
      returned: ex.program.returned,
      ...(ex.program.monomers ? { monomers: ex.program.monomers } : {}),
      ...(ex.program.faces ? { faces: ex.program.faces } : {}),
      note: 'A program generated this part; the recipe stores the source (a param), not the faces. Same source + params + seed → the same faces, on any host running the same realm version.',
    };
  }
  // parts-booleans B1: a `cuts[]` recipe ships as the field it lowers to — the ledger reads the
  // lowered manifest, so the cut part is counted, and names each cut (`field_solids.cuts`).
  ledgerManifest = lowerCuts(sketch.manifest.kind === 'workbench' ? expandRBrush(ledgerManifest) : ledgerManifest);
  const fieldSpecs = Array.isArray(ledgerManifest.fields) ? ledgerManifest.fields : [];
  if (fieldSpecs.length) {
    // field-exact: an `exact: true` entry composed through Manifold has no grid and no rounding —
    // it reads out as exact (a recipe without one is byte-identical to before)
    const gridOf = fieldSpecs.map((f) => { if (f && f.exact === true) return null; try { return fieldGrid(f); } catch { return null; } });
    const grids = gridOf.filter(Boolean);
    const exactCount = fieldSpecs.filter((f) => f && f.exact === true).length;
    const cellsList = grids.map((g) => g.cells);
    const coarsest = grids.length ? Math.max(...grids.map((g) => g.cell)) : null;
    const cutRows = fieldSpecs.map((f, i) => {
      if (!f || !f.cut) return null;
      if (f.exact === true) return { ...f.cut, exact: true, edge_rounding: 0 };
      return { ...f.cut, ...(gridOf[i] ? { edge_rounding: Math.round(gridOf[i].cell * (isPrint ? scale : 1) * 1000) / 1000 } : {}) };
    }).filter(Boolean);
    result.field_solids = {
      count: fieldSpecs.length,
      ...(exactCount ? { exact: exactCount } : {}),
      ...(cellsList.length ? { cells: cellsList.length === 1 ? cellsList[0] : cellsList } : {}),
      ...(coarsest != null ? {
        edge_rounding: Math.round(coarsest * (isPrint ? scale : 1) * 1000) / 1000,
        edge_rounding_unit: isPrint ? 'mm' : (units || 'world units'),
      } : {}),
      ...(cutRows.length ? { cuts: cutRows } : {}),
      note: !exactCount
        ? 'Field solids (the `fields` monomer) round every edge to about one grid cell — raise `cells` (≤128) for a finer edge; a machined sharp edge is `union: true` (Manifold, print formats) or the DCC.'
        : exactCount === fieldSpecs.length
          ? 'Every field solid here is `exact: true` — composed by Manifold, so its edges are sharp and its size is the declared one (curved primitives are faceted by `segments`).'
          : `${exactCount} of ${fieldSpecs.length} field solids are \`exact: true\` (Manifold: sharp edges, declared size); the rest round every edge to about one grid cell — raise \`cells\` (≤128) for a finer edge, or set \`exact: true\` on the entry when its terms allow it.`,
    };
    // expression terms ride a versioned grammar, warps make the
    // field a bound rather than a distance — both are said here, in numbers.
    const walk = (terms, acc) => {
      for (const t of Array.isArray(terms) ? terms : []) {
        if (t && t.shape && t.shape.kind === 'expr') acc.expr += 1;
        if (t && FIELD_DOMAIN_OPS.includes(t.op)) { acc.ops.add(t.op); if (['twist', 'bend', 'taper'].includes(t.op)) acc.warps += 1; }
        if (t && Array.isArray(t.terms)) walk(t.terms, acc);
      }
      return acc;
    };
    const tally = fieldSpecs.reduce((acc, f) => walk(f.terms, acc), { expr: 0, ops: new Set(), warps: 0 });
    if (tally.expr) {
      result.field_solids.expr_terms = tally.expr;
      result.field_solids.expr_grammar_version = EXPR_GRAMMAR_VERSION;
      result.field_solids.expr_note = 'An `expr` term is a field with the right sign, an exact distance only if authored as one — round / shell / blend over it are approximate by the same amount.';
    }
    if (tally.ops.size) {
      result.field_solids.domain_ops = [...tally.ops];
      if (tally.warps) result.field_solids.warp_note = 'After twist / bend / taper the field is a bound, not an exact distance — vertices sit a hair off; closure is unaffected.';
    }
  }
  if (format === 'glb') {
    result.nodes = exported.nodeCount;
    // The root carries the recipe's unit (scene-gltf rootScale, from resolveWorldScene's
    // metersPerUnit): report it, with the world-unit bounds, so the Blender verify gate
    // (usd-gate.js compareUsdGate) can check the imported size in metres — it read `null`
    // here and passed a 9 m mug. Absent a unit ⇒ no fields.
    if (Number.isFinite(exported.metersPerUnit) && exported.metersPerUnit > 0) {
      result.meters_per_unit = exported.metersPerUnit;
      // bounds of what the GLB actually carries (every face, studio grid included — the reader
      // measures the whole file), not the printable set the STL probe filters to
      const fb = facesBounds(payload);
      if (fb) result.size_units = fb.map((v) => Math.round(v * 1000) / 1000);
      result.units_note = `the \`mojulo\` root is scaled ×${exported.metersPerUnit} (moj:metersPerUnit, from ${declared ? (declared.source === 'kind' ? `the ${sketch.manifest.kind} family's authoring unit '${units}'` : `units:'${units}'`) : 'the recipe'}) so importers receive metres — a ${units ?? 'unit'}-authored part lands at true size in Blender, Godot, Unity and Unreal.`;
    }
    // level-as-layout semantics (I4) — reported when the payload carried them
    if (exported.cameraCount) result.cameras = exported.cameraCount;
    if (exported.entityCount) result.entity_nodes = exported.entityCount;
    if (clips != null) {
      result.animations = exported.animationCount ?? 0;
      result.animated_figures = exported.animatedFigures ?? [];
      if (exported.skinnedFigures) result.skinned_figures = exported.skinnedFigures;
      if (exported.faceFigures) result.face_figures = exported.faceFigures;
      const faceSkipped = skinned && payload?.figures ? Object.values(payload.figures).map((f) => f?.faceSkipped).find(Boolean) : null;
      if (faceSkipped) result.face_skipped = faceSkipped;
      if (exported.humanoidFigures) {
        result.humanoid_figures = exported.humanoidFigures;
        result.humanoid_note = 'VRM 1.0 bone names on the skin joints (hips / spine / head / left+rightUpperArm…Foot; weightless leaf joints at the wrists and ankles stand in for hands / feet) + the VRMC_vrm extension on the first figure. '
          + (tposed
            ? 'The rest pose is the VRM T-pose (rest: \'tpose\'): arms straight out, palms down, legs straight, the feet, trunk and head as authored, fingers in their rest curl; every clip is re-expressed on it and plays the same motion. The skeleton is an ENGINE skeleton: joints nested on the VRM humanoid tree (the wrist / ankle leaves weightless bones), parent-local, in the VRM space (y up, facing +z, the figure\'s left on +x), every rest rotation the identity; Godot sidecars beside the GLB (see `godot`).'
            : 'Honest limits: the skeleton is FLAT (absolute rotations, no parent chain) and the rest pose is the figure\'s stand, not a T-pose (rest: \'tpose\' re-rests it) — VRM-aware tools address the bones by name today; a strict validator or Unity Humanoid auto-config wants the parent-local hierarchy (seam 3a-ii).');
        if (tposed) { result.tpose_figures = tposed.figures; if (tposed.skipped.length) result.tpose_skipped = tposed.skipped; }
      }
    }
    if (exported.lit) {
      result.lit = true;
      result.lit_note = 'Real pbrMetallicRoughness materials (metallic 0, roughness 0.85; no KHR_materials_unlit) over the UNSHADED payload — '
        + 'Blender, Godot, Unity and three.js light it on import; an Unreal asset pack pairs it with the M_MojuloLit master (format: \'unreal\', lit: true). '
        + 'The web runtime stays unlit; this is a handoff mode.';
    }
    if (exported.quantized) {
      result.quantized = true;
      result.quantize_step = Math.round(exported.quantizeStep * 1e6) / 1e6;
      result.note = `KHR_mesh_quantization: positions as int16 under per-mesh dequantizing nodes (coarsest step ${result.quantize_step}${units ? ` ${units}` : ' world units'}), colours uint16, normals int8. `
        + 'Importers that support the extension (Blender, glTFast/Unity, Unreal, Godot, three.js) read it; the extension is REQUIRED, so a reader without it refuses the file — re-export without `quantize` for those.';
    }
  } else if (isUsd) {
    result.nodes = exported.nodeCount;
    result.meters_per_unit = metersPerUnit;
    if (exported.bounds) result.size_units = exported.bounds.size.map((v) => Math.round(v * 1000) / 1000);
    if (exported.cameraCount) result.cameras = exported.cameraCount;
    if (exported.entityCount) result.entity_nodes = exported.entityCount;
    if (exported.instancerCount) result.instancers = exported.instancerCount;
    if (exported.textureCount) result.textures = exported.textureCount;
    if (format === 'usdz') result.files = exported.files;
    result.note =
      `OpenUSD ${format === 'usdz' ? 'package (uncompressed, 64-byte aligned — AR Quick Look opens it on iOS / visionOS)' : 'text layer'}: z-up verbatim (upAxis Z), `
      + `metersPerUnit ${metersPerUnit}${unitMm != null ? ` (from ${declared.source === 'kind' ? `the ${sketch.manifest.kind} family's authoring unit '${units}'` : `units:'${units}'`})` : ' (no units declared — 1 unit = 1 m)'}, `
      + 'baked colours as per-vertex displayColor (viewers LIGHT it — the depiction reads as albedo, not the unlit web look), '
      + 'instanced repeats as PointInstancers, level cameras as Camera prims, entities as Xforms with moj: customData. '
      + 'Not exported in v1: rig figures / clips (UsdSkel waits on the humanoid map), per-instance tints.'
      + (format === 'usda' && exported.sidecars.length ? ` Texture sidecars: ${exported.sidecars.map((s) => s.name).join(', ')} (written beside the file).` : '');
  } else if (isScad) {
    // The ledger is the whole honesty surface here: the file
    // claims sharp edges only for the terms that actually transpiled, and names every term
    // that did not. Nothing refuses the format (decision 6) — a kind with no manifest to
    // read arrives fully baked and the note says `stl` is the better file.
    const cov = exported.coverage;
    result.print_profile = profile;
    result.scale = scale;
    // What the part should measure once OpenSCAD has rendered it — the number
    // `scripts/scad-gate.mjs` checks its render against. It reads the PRINTABLE soup, not
    // every face: a workbench payload carries the studio floor and measuring grid, which are
    // not monomers and so never reach the .scad at all. (Measured, before this used
    // printSoup: a 120 mm disc declared 302 mm, which is the grid.) Still mojulo's MESH
    // bounds, so a field-composed part reads up to about half a grid cell under the ideal
    // solid OpenSCAD computes — that is what the gate's `tolerance_mm` is for.
    const soupForSize = printSoup(payload, { scale });
    if (soupForSize && soupForSize.length >= 3) {
      const mn = [Infinity, Infinity, Infinity];
      const mx = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < soupForSize.length; i += 3) {
        for (let k = 0; k < 3; k += 1) {
          const v = soupForSize[i + k];
          if (v < mn[k]) mn[k] = v;
          if (v > mx[k]) mx[k] = v;
        }
      }
      if (Number.isFinite(mn[0])) result.size_mm = [0, 1, 2].map((k) => Math.round((mx[k] - mn[k]) * 10) / 10);
    }
    result.scad = {
      exact: cov.exact,
      baked: cov.baked,
      terms: cov.terms,
      variables: exported.variables,
      parts: exported.parts,
      mm_per_unit: exported.mmPerUnit,
      frozen: { points: exported.vertexCount, faces: exported.triangleCount },
    };
    const allExact = cov.baked === 0 && cov.terms.length > 0;
    const noneExact = cov.exact === 0;
    result.note = 'An OpenSCAD PROGRAM, not a mesh — the recipe transpiled term by term, so OpenSCAD recomputes the solids and '
      + 'its booleans are EXACT: a bore arrives with a sharp lip, where the recipe itself rounds every edge to about one grid cell. '
      + '(Curved primitives are still faceted by `$fn` at the top of the file; it is the boolean that is exact, not the sphere.) '
      + `Coverage: ${cov.exact} term${cov.exact === 1 ? '' : 's'} exact, ${cov.baked} baked`
      + (cov.baked
        ? ` — ${cov.terms.filter((t) => t.status !== 'exact').map((t) => `${t.at} (${t.what})`).join(', ')} had no OpenSCAD equivalent and ${cov.baked === 1 ? 'is' : 'are'} frozen as polyhedron() that does NOT respond to the file's variables. `
        : '. ')
      + (allExact ? 'Nothing in this file is a frozen mesh, so `vertices` / `triangles` read 0 by construction — OpenSCAD tessellates it. ' : '')
      + (noneExact
        ? `This kind has no workbench manifest to transpile, so the whole part is ONE frozen polyhedron — \`format: 'stl'\` is the better file for it, and \`mint_solid\` a workbench if you want editable solids. `
        : `${exported.variables} variable${exported.variables === 1 ? '' : 's'} at the head of the file drive the exact geometry; a baked polyhedron ignores them. `)
      + `Scale: the assembly is wrapped in \`mm_per_unit = ${exported.mmPerUnit}\` (${scaleNote})`
      + (result.size_mm ? `; mojulo's mesh measures ${result.size_mm.join(' × ')} mm, and OpenSCAD's exact solid should land within about half a grid cell of that. ` : '. ')
      + 'Not carried across: `color()` is preview-only and OpenSCAD drops it from any STL it renders, and label `wrap` images have no OpenSCAD counterpart. '
      + 'Mojulo never reads this file back — it is a derived snapshot; `update_sketch` is the sovereign dial.';
  } else if (isPrint) {
    // The print handoff: profile + scale + size + closure travel with the file.
    if (format === '3mf') {
      result.objects = exported.objectCount;
      result.items = exported.itemCount;
      result.colors = exported.colorCount;
      if (exported.colorBits < 8) result.color_bits = exported.colorBits;
    }
    result.print_profile = profile;
    result.scale = scale;
    if (unionResult) {
      result.union = unionResult;
      if (unionResult.applied && Number.isFinite(unionResult.volume)) result.union.volume_mm3 = Math.round(unionResult.volume * scale * scale * scale * 100) / 100;
    }
    result.size_mm = exported.bounds.size.map((v) => Math.round(v * 10) / 10);
    result.closure = profile === 'study'
      ? { audited: false, reason: `'${kind ?? sketch.manifest.kind}' is a surface study — open shells by construction; run a DCC solidify pass (Blender) for a printable figurine` }
      : auditStlClosure(payload);
    const closureLine = result.closure.audited
      ? (result.closure.closed
        ? 'Closure audit: closed — no significant open rims.'
        : `Closure audit: ${result.closure.holes} open rim${result.closure.holes === 1 ? '' : 's'}, widest ≈${result.closure.widest}${units ? ` ${units}` : ' world units'} — the slicer's mesh repair must union these.`)
      : `Closure audit skipped: ${result.closure.reason}.`;
    const profileLine = {
      literal: 'A true-scale part.',
      maquette: 'A MINIATURE of a world-scale artifact — not true scale.',
      study: 'A surface study printed as a figurine — not a solid part.',
      ornament: 'A desk-object print of an abstract depiction — scale has no physical meaning.',
    }[profile];
    const unionLine = !unionResult ? ''
      : unionResult.applied
        ? ` Manifold union: ${unionResult.unioned} shell${unionResult.unioned === 1 ? '' : 's'} → ${unionResult.components} connected surface component${unionResult.components === 1 ? '' : 's'}, volume ${result.union.volume_mm3} mm³, genus ${unionResult.genus}.`
        : ` Union NOT applied: ${unionResult.reason}.`;
    result.printer = printer;
    if (sketch.manifest.ledger && typeof sketch.manifest.ledger === 'object') result.ledger = sketch.manifest.ledger; // G6: what the last mint/edit measured
    // Rung 2 (text-to-cad-seam T2): overhang / support / sampled walls over the very soup the
    // file carries (post-union when `union: true`), at the printed scale.
    const soup = printSoup(payload, { scale });
    result.print_measure = soup ? measurePrintability({ positions: soup, printer }) : null;
    result.print_advisories = printAdvisories({ manifest: sketch.manifest, scale, sizeMm: result.size_mm, printer, measure: result.print_measure });
    // A measure_solid (or print export) of this same recipe, scale, printer and union this session: name it instead of
    // reading the numbers out again. The README beside the file keeps the full measure either way.
    const readKey = readingKey(ref, sketch.manifest, { scale, printer, union: !!unionResult?.applied });
    printSeen = lastReading(context?.mcpSessionId, readKey);
    keepReading(context?.mcpSessionId, readKey, { tool: `export_model (${format})`, size_mm: result.size_mm, scale, closure: closureLine, advisories: result.print_advisories.map((a) => `${a.kind} — ${a.detail}`) });
    const measureNote = printSeen
      ? ` Overhang, walls and advisories: as your ${printSeen.tool} at ${printSeen.at} read them (same recipe, scale and printer; ${result.print_advisories.length} advisor${result.print_advisories.length === 1 ? 'y' : 'ies'}, listed in \`print_advisories\`).`
      : ` ${measureLine(result.print_measure)[0].toUpperCase()}${measureLine(result.print_measure).slice(1)}.`;
    const advisoryNote = printSeen ? measureNote : measureNote + (result.print_advisories.length
      ? ` Print advisories (${result.print_advisories.length}): ${result.print_advisories.map((r) => `${r.kind} — ${r.detail}`).join('; ')}.`
      : ' Print advisories: none — declared features clear the wall floor, the sampled walls and overhang clear the profile, and the part fits the bed.');
    result.note = (format === '3mf'
      ? `${profileLine} 3MF for slicers (PrusaSlicer / Bambu / Orca / Cura): millimetres declared in the file, baked colours as `
        + `${result.colors} basematerial${result.colors === 1 ? '' : 's'}${result.color_bits ? ` (palette quantized to ${result.color_bits} bits/channel)` : ''}, `
        + `${result.objects} object${result.objects === 1 ? '' : 's'} placed by ${result.items} build item${result.items === 1 ? '' : 's'} ${unionResult?.applied ? '(union baked)' : '(repeats stay instanced)'}, `
        + `water/decals/studio grid omitted, z-up (scale ${scaleNote}; prints ${result.size_mm.join(' × ')} mm). `
        + (unionResult?.applied ? '' : 'Overlapping shells may need slicer repair. ')
        + closureLine
      : `${profileLine} STL is bare triangle soup for slicers: colour/groups dropped, water/decals/studio grid omitted, `
        + `repeats expanded, z-up, units read as mm (scale ${scaleNote}; prints ${result.size_mm.join(' × ')} mm). `
        + (unionResult?.applied ? '' : 'Overlapping shells may need slicer repair. ')
        + closureLine) + unionLine + advisoryNote;
    if (format === 'stl') {
      const warnings = stlWarnings(result);
      if (warnings.length) {
        result.stl_warnings = warnings;
        result.note = 'STL warnings (geometry only) — ' + warnings.join(' ') + ' ' + result.note;
      }
    }
    if (strict) {
      const reasons = [];
      if (result.closure.audited && !result.closure.closed) reasons.push(`closure: ${result.closure.holes} open rim${result.closure.holes === 1 ? '' : 's'}, widest ≈${result.closure.widest}`);
      if (unionResult && !unionResult.applied) reasons.push(`union not applied: ${unionResult.reason}`);
      for (const r of result.print_advisories) reasons.push(`${r.kind}: ${r.detail}`);
      if (reasons.length) {
        throw new Error(`strict: refusing to write model.${format} for '${ref}' — ${reasons.join('; ')}. Re-run without \`strict\` to ship anyway (the default is advisory; suitability is yours).`);
      }
    }
  }
  if (write) {
    // Provenance parity with export_game: the model file lands in
    // the sketch's outcome folder beside its sovereign recipe + README. Overwrite-in-place
    // on re-export (the model has always been a regenerated snapshot, and its provenance
    // pair tracks it); the folder's append-only convention applies to BOUND artifacts
    // (mesh-<n>.glb, render-<n>.png), which these filenames never collide with.
    const dir = outcomeDirFor(ref);
    await fs.mkdir(dir, { recursive: true });
    const fileName = modelFileName(format, { cdn });
    const file = path.join(dir, fileName);
    await fs.writeFile(file, exported.bytes);
    // usda references its textures by relative path — write them beside it (usdz carries them inside).
    for (const sc of (format === 'usda' ? exported.sidecars : [])) {
      const scPath = path.join(dir, sc.name);
      await fs.mkdir(path.dirname(scPath), { recursive: true });
      await fs.writeFile(scPath, sc.bytes);
    }
    // the T-pose humanoid's Godot side (godot-humanoid.js): a BoneMap per figure and the GLB's `.import` naming them, so
    // Godot's retargeter maps the skeleton onto its humanoid profile on import. They name each other by res:// path.
    if (format === 'glb' && tposed?.figures.length && payload?.figures) {
      const godotDir = `mojulo/${ref}`, written = [];
      for (const f of tposed.figures) {
        const { names, leaves } = humanoidBonesFor(withProfileJoints(payload.figures[f]).bones);   // the engine skeleton's bones, its inserted joints among them
        await fs.writeFile(path.join(dir, godotBoneMapFile(f)), godotBoneMapTres(f, [...names.values(), ...leaves.map((l) => l.vrm)]));
        written.push(godotBoneMapFile(f));
      }
      await fs.writeFile(path.join(dir, GODOT_POST_IMPORT_FILE), GODOT_POST_IMPORT_GD);
      await fs.writeFile(path.join(dir, `${fileName}.import`), godotHumanoidImport(tposed.figures, godotDir));
      written.push(GODOT_POST_IMPORT_FILE, `${fileName}.import`);
      result.godot = { files: written, place_at: `res://${godotDir}/`, note: `Copy this folder into a Godot 4 project at res://${godotDir}/ (the .import names its BoneMap there). On import Godot renames the bones to its humanoid profile and the skeleton becomes %GeneralSkeleton, so any humanoid animation the project owns plays on it, and its clips on any humanoid; mojulo_import.gd gives its surfaces their vertex colour (Godot imports a vertex-coloured GLB white otherwise).` };
    }
    const hash = createHash('sha256').update(JSON.stringify(sketch.manifest)).digest('hex').slice(0, 16);
    await fs.writeFile(path.join(dir, 'recipe.json'), `${JSON.stringify(sketch.manifest, null, 2)}\n`);
    // a PERSONA's reads (persona/bundle.js): each read's captions and cue sheet beside the model, on the clock of its
    // face:<read> clip where the hero has the realistic face, else of its audio and the body's gestures
    if (isPersonaKind(sketch.manifest.kind)) {
      const hero = SketchRepository.getByRef(sketch.manifest.persona.hero), files = personaFiles(sketch.manifest.persona, hero.manifest);
      for (const f of files) {
        await fs.mkdir(path.dirname(path.join(dir, f.name)), { recursive: true });
        await fs.writeFile(path.join(dir, f.name), f.text);
      }
      // (and its ACTS, actor/act.js: the reads played in a style, each the body's take `act:<read>` in a skinned export)
      const acted = skinned ? Object.keys(actsOf(sketch.manifest.persona, personaReads(sketch.manifest.persona))) : [];
      result.persona = { files: files.map((f) => f.name), face: personaHasFace(hero.manifest) ? Object.keys(sketch.manifest.persona.reads).map((id) => `face:${id}`) : 'none: the hero is not the realistic head; the captions and cue sheets carry the reads', ...(acted.length ? { acts: acted.map((id) => `act:${id}`) } : {}) };
    }
    await fs.writeFile(
      path.join(dir, 'README.md'),
      buildModelReadme({
        sketch, ref, kind: kind ?? sketch.manifest.kind, format, hash, exported, clips, fileName,
        ...(isPrint ? { print: { profile, scale, scaleNote, union: unionResult, sizeMm: result.size_mm, closure: result.closure, units, advisories: result.print_advisories, warnings: result.stl_warnings, measure: result.print_measure, printer, ledger: result.ledger ?? null } } : {}),
      }),
    );
    result.path = file;
    result.dir = dir;
    result.download_url = `${outcomeUrlFor(ref)}${fileName}`;
    // `inlineScripts` is what lets the artifact door raise its CSP caveat: the self-contained
    // page carries three.js as `data:` modules, which that door refuses at any size. `bundled`: the
    // bundle zips this same file (bundleExport: the page, the mesh, a literal kind's STL), so a door
    // may send the operator to its courier; `recipe` is the recipe.json written beside it.
    const bundled = (isHtml && !cdn) || format === 'glb' || (format === 'stl' && profile === 'literal');
    attachHandoff(result, context, { kind: isHtml ? 'page' : 'file', name: fileName, path: file, dir, bytes: exported.byteLength, download_url: result.download_url, recipe: 'recipe.json', ...(isHtml && !cdn ? { inlineScripts: true } : {}), ...(bundled ? { bundled: true } : {}) });
    // an exhibit's page (a tour or a brief on it) says where it is seen (exhibit/where.js): the web twin is written beside
    // the download when it fits a web page host, and the result says which to show
    if (isHtml && (sketch.manifest.tour || sketch.manifest.curation)) {
      const { exhibitWhere } = await import('@/lib/graph/exhibit/where');
      const twin = !cdn && !pluginBuild ? htmlExport(payload, { kind: kind ?? sketch.manifest.kind, cdn: true }) : null;
      const webBytes = cdn ? exported.byteLength : twin ? twin.byteLength : null;
      const fit = fitsForContext(context, { kind: 'page', bytes: webBytes ?? exported.byteLength });
      result.where = exhibitWhere({ pages: [{ file: fileName, bytes: exported.byteLength }], web: webBytes === null ? null : [{ file: 'world.cdn.html', bytes: webBytes }],
        budget: fit.budget, against: fit.against, plugin: pluginBuild, entry: cdn ? null : fileName, webEntry: 'world.cdn.html' });
      if (twin && result.where.form === 'web') {
        await fs.writeFile(path.join(dir, 'world.cdn.html'), twin.bytes);
        result.web = { path: path.join(dir, 'world.cdn.html'), bytes: twin.byteLength, download_url: `${outcomeUrlFor(ref)}world.cdn.html` };
      }
    }
    // "Where did my export land?" (grok-headless-affordances P3). The bins now seed
    // MOJULO_OUTCOMES_DIR, so this fires only when a bin ran WITHOUT the resolver's default and
    // the cwd fallback put the file inside the installed package (MOJULO_CONTROL_DIR is the
    // package root every bin exports; repo-dev `next dev` sets neither and keeps control/data/).
    const packageDir = process.env.MOJULO_CONTROL_DIR;
    if (!process.env.MOJULO_OUTCOMES_DIR && packageDir && file.startsWith(packageDir + path.sep)) {
      result.home = `this file landed inside the installed package directory (${packageDir}) because `
        + 'MOJULO_OUTCOMES_DIR was not set — a reinstall or an npx cache sweep removes it. Copy it out, '
        + 'or set MOJULO_DATA_DIR (or MOJULO_OUTCOMES_DIR) so exports land under your mojulo home.';
    }
  }
  if (isHtml) collectPage?.(exported.bytes);
  // the measure the session already read is named, not repeated (the README carries it whole)
  if (printSeen) result.print_measure = { same_as: { tool: printSeen.tool, at: printSeen.at } };
  // The world contract (world-contract-tiers W1): a walkable world's export echoes the tier its
  // payload declares and what the next tier needs — the same row the engine packs carry.
  if (payload && WALKABLE_WORLD_KINDS.includes(kind ?? sketch.manifest.kind)) {
    const a = assessWorldTier(payload, { walkable: true });
    result.contract = { tier: a.tier, next: a.next, missing_for_next: a.missing_for_next, ...(a.advisories.length ? { advisories: a.advisories } : {}) };
  }
  return result;
}


/**
 * bind_mesh_render — the bind-back door for INBOUND derived geometry
 *. The operator's agent exports a world/figure via
 * export_model, refines the .glb externally (Blender, typically driven over
 * blender-mcp), and hands the refined file back here: snapshotted append-only
 * into the sketch's outcome folder (`data/outcomes/<ref>/mesh-<n>.glb`) with a
 * provenance sidecar beside it. The GLB is structurally validated AND fully
 * decoded at the door (scene-gltf-read.js — the machine gate), so a non-GLB or
 * a compressed/empty file is refused loudly before anything lands on disk.
 * The mesh is DERIVED, never the artifact: no geometry enters the manifest;
 * worlds place it by ref via a figures-map `meshRef` entry (world-scene.js).
 */
const manifestHashOf = (manifest) => createHash('sha256').update(JSON.stringify(manifest)).digest('hex').slice(0, 16);

/**
 * bindMeshBytes(sketch, bytes, { sourcePath, source, note }) → { slot, sha256, faces,
 *   textures, ledger, manifestHash, contract }
 * — the shared bind-back door: strict GLB validation + a full decode (the
 * machine gate, BEFORE anything lands on disk), then the append-only mesh slot
 * + its provenance sidecar. bind_mesh_render (manual) and the mesh handoff's
 * submit (durable) both go through here.
 *
 * The sidecar carries the HEAD manifest hash at bind time
 * (`describeBoundMeshes` derives staleness from it later) and the decode
 * ledger (seam 6b: albedo textures carried, other maps counted). When a Blender
 * pack exists for the sketch (`<outcomes>/<ref>/blender/pack.json`), the return is
 * measured against its greybox contract (compareReturnContract) and the
 * `contract_drift` rows ride the sidecar + the result — advisory, never a refusal
 * (D4: a HAND return's drift is a finding; the handoff's own size gate is where a
 * WORKER return that came back re-scaled is refused at accept).
 */
export async function bindMeshBytes(sketch, bytes, { sourcePath = null, source = null, note = null, scale = null, sourceUnits = null } = {}) {
  const scene = glbToScene(bytes);
  const { faces, textures, ledger } = scene;
  if (!faces.length) {
    throw new Error('the submitted GLB carries no triangle geometry — bind the refined mesh, not an empty scene');
  }
  // a CAD tool's GLB is exactly right in ITS unit (millimetres, by
  // construction); the conversion into the sketch's world units rides the SIDECAR, never the
  // bytes — the meshRef lowering composes `scale_applied` into the placement transform.
  const scaleApplied = Number.isFinite(scale) && scale > 0 && scale !== 1 ? scale : null;
  const manifestHash = manifestHashOf(sketch.manifest);
  let contract = null;
  const packPath = path.join(outcomeDirFor(sketch.ref), 'blender', 'pack.json');
  if (existsSync(packPath)) {
    try {
      const pack = JSON.parse(await fs.readFile(packPath, 'utf8'));
      const cmp = compareReturnContract({ pack, inventory: glbNodeInventory(bytes) });
      contract = { pack_manifest_hash: pack.manifestHash ?? null, pack_stale: !!pack.manifestHash && pack.manifestHash !== manifestHash, ...cmp };
    } catch (e) {
      contract = { error: `pack.json unreadable — contract not measured (${e?.message ?? e})` };
    }
  }
  const slot = nextMeshPath(sketch.ref);
  await fs.writeFile(slot.path, bytes);
  // Provenance rides a sidecar next to the slot (the recipe stays clean).
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  await fs.writeFile(
    slot.sidecarPath,
    JSON.stringify(
      // `source` is the structured which-tool tag (parity with the image seam's
      // source column); `note` stays the free-text what-changed line.
      {
        source_path: sourcePath, source: typeof source === 'string' && source ? source : null, bound_at: new Date().toISOString(), sha256, bytes: bytes.length, note: note || null, n: slot.n,
        manifest_hash: manifestHash,
        ...(scaleApplied ? { source_units: sourceUnits || null, scale_applied: scaleApplied } : {}),
        textures: ledger.textures_carried.map((t) => t.key),
        ...(ledger.textures_dropped.length ? { textures_dropped: ledger.textures_dropped } : {}),
        ...(Object.values(ledger.maps_dropped).some(Boolean) ? { maps_dropped: ledger.maps_dropped } : {}),
        ...(contract ? { contract } : {}),
      },
      null,
      2,
    ),
  );
  return { slot, sha256, faces, textures, ledger, manifestHash, contract, scaleApplied };
}

// The unit → world-units factor for a bound GLB (T4). `units` names the FILE's unit; the sketch's
// own declared unit (manifest `units`, else the kind's authoring unit) is the target. A bare
// numeric `scale` wins. Null when nothing was asked (world units assumed, as always).
function boundMeshScale(sketch, { units = null, scale = null } = {}) {
  if (scale != null) {
    if (!(Number.isFinite(scale) && scale > 0)) throw new Error('`scale` must be a positive number (file units → world units)');
    return { scale, sourceUnits: units || null };
  }
  if (units == null) return { scale: null, sourceUnits: null };
  const fileMm = unitMillimetres(units);
  if (fileMm == null) throw new Error(`\`units\` must be one of mm | cm | m | in | ft (got '${units}')`);
  const declared = declaredUnits(sketch.manifest);
  const worldMm = declared ? unitMillimetres(declared.units) : null;
  if (worldMm == null) {
    throw new Error(`sketch '${sketch.ref}' declares no unit (no manifest \`units\` and its kind has no authoring unit), so \`units: '${units}'\` has nothing to convert into — pass a numeric \`scale\` instead`);
  }
  return { scale: fileMm / worldMm, sourceUnits: units };
}

export async function bindMeshRenderHandler(input) {
  const { ref, glb_path: glbPath, note, source, units = null, scale: scaleInput = null, expected_box: expectedBox = null } = input || {};
  if (!ref || typeof ref !== 'string') throw new Error('bind_mesh_render requires { ref }');
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`Sketch '${ref}' not found`);
  if (!glbPath || typeof glbPath !== 'string') throw new Error('bind_mesh_render requires { glb_path }');
  const { scale, sourceUnits } = boundMeshScale(sketch, { units, scale: scaleInput });
  if (expectedBox != null && !(expectedBox && Array.isArray(expectedBox.min) && Array.isArray(expectedBox.max) && expectedBox.min.length === 3 && expectedBox.max.length === 3)) {
    throw new Error('`expected_box` must be { min: [x,y,z], max: [x,y,z] } in the FILE\'s units');
  }
  let bytes = await fs.readFile(glbPath);
  // An STL or a 3MF (what OpenSCAD and the slicers' neighbours write) is converted to a GLB AT
  // THE DOOR — mesh-read.js reads it into the standard face list (3MF colour kept, STL grey) and
  // facesToGlb writes the bytes the bind stores, so the artifact on disk is the same GLB every
  // other producer hands over and the provenance sidecar names the original file.
  let convertedFrom = null;
  if (/\.(stl|3mf)$/i.test(glbPath)) {
    const faces = meshFileToFaces(bytes, glbPath);
    if (!faces || !faces.length) throw new Error(`${glbPath}: no triangle geometry could be read from the file`);
    const glb = facesToGlb({ faces }, { generator: `mojulo bind ${sketch.ref}` });
    if (!glb) throw new Error(`${glbPath}: the mesh could not be written as a GLB`);
    convertedFrom = { format: glbPath.toLowerCase().endsWith('.3mf') ? '3mf' : 'stl', triangles: faces.length, bytes: bytes.length };
    bytes = glb.bytes;
  }
  const { slot, sha256, faces, ledger, manifestHash, contract, scaleApplied } = await bindMeshBytes(sketch, bytes, { sourcePath: glbPath, source, note, scale, sourceUnits });
  // The size gate the worker path runs against the greybox, here against the CAD tool's OWN box
  // (both in file units, before the scale): 0.5×–2× per axis catches a ×10 / ×25.4 slip.
  let machine = null;
  if (expectedBox) {
    const got = facesBox(faces);
    const gotSize = [0, 1, 2].map((k) => got.max[k] - got.min[k]);
    const expSize = [0, 1, 2].map((k) => Number(expectedBox.max[k]) - Number(expectedBox.min[k]));
    const sizeAgrees = [0, 1, 2].every((k) => (expSize[k] < 1e-6 ? true : gotSize[k] >= expSize[k] * 0.5 && gotSize[k] <= expSize[k] * 2));
    machine = { size_file_units: gotSize.map((v) => Math.round(v * 1000) / 1000), expected_size: expSize.map((v) => Math.round(v * 1000) / 1000), size_agrees: sizeAgrees };
  }
  const driftLine = contract?.contract_drift
    ? (contract.contract_drift.length
      ? ` CONTRACT DRIFT (advisory, measured against the Blender pack): ${contract.contract_drift.length} row${contract.contract_drift.length === 1 ? '' : 's'} — ${contract.contract_drift.slice(0, 4).map((d) => `${d.node} ${d.kind}`).join(', ')}${contract.contract_drift.length > 4 ? ', …' : ''}; form changes belong upstream in the recipe.`
      : ' Contract check against the Blender pack: no drift — the form came back as shipped.')
    + (contract.pack_stale ? ' The pack itself predates the current recipe (re-pack before the next pass).' : '')
    : '';
  const texLine = ledger.textures_carried.length
    ? ` ${ledger.textures_carried.length} albedo texture${ledger.textures_carried.length === 1 ? '' : 's'} carried (${ledger.textures_carried.map((t) => t.key).join(', ')}).`
    : '';
  const dropLine = ledger.textures_dropped.length || Object.values(ledger.maps_dropped).some(Boolean)
    ? ` Not carried: ${[...ledger.textures_dropped.map((t) => `${t.key} (${t.reason})`), ...Object.entries(ledger.maps_dropped).filter(([, n]) => n).map(([k, n]) => `${n} ${k} map${n === 1 ? '' : 's'}`)].join(', ')}.`
    : '';
  return {
    ok: true,
    ref: sketch.ref,
    n: slot.n,
    path: slot.path,
    bytes: bytes.length,
    sha256,
    triangles: faces.length,
    manifest_hash: manifestHash,
    textures: ledger.textures_carried.map((t) => t.key),
    ...(ledger.textures_dropped.length ? { textures_dropped: ledger.textures_dropped } : {}),
    ...(Object.values(ledger.maps_dropped).some(Boolean) ? { maps_dropped: ledger.maps_dropped } : {}),
    ...(contract ? { contract } : {}),
    ...(scaleApplied ? { source_units: sourceUnits, scale_applied: Math.round(scaleApplied * 1e6) / 1e6 } : {}),
    ...(machine ? { machine } : {}),
    ...(convertedFrom ? { converted_from: convertedFrom } : {}),
    next:
      `Mesh bound (append-only slot ${slot.n}; latest wins).${convertedFrom ? ` Converted from ${convertedFrom.format.toUpperCase()} at the door (${convertedFrom.triangles} triangles; ${convertedFrom.format === 'stl' ? 'no colour in an STL, so a neutral grey' : 'basematerials colour kept'}).` : ''}${driftLine}${texLine}${dropLine}`
      + (scaleApplied ? ` Units: the file's ${sourceUnits || 'declared'} units land in the sketch's world units at ×${Math.round(scaleApplied * 1e6) / 1e6} (recorded on the sidecar; the bytes are untouched; every meshRef placement inherits it).` : '')
      + (machine ? (machine.size_agrees ? ` Size gate: the decoded box agrees with expected_box (${machine.size_file_units.join(' × ')} vs ${machine.expected_size.join(' × ')}).` : ` SIZE GATE FAILED: decoded ${machine.size_file_units.join(' × ')} vs expected ${machine.expected_size.join(' × ')} — a unit slip or a re-centred export; check \`units\` before placing it.`) : '')
      + (source && /cad|freecad|onshape|fusion|step/i.test(String(source)) ? ' Ledger for a CAD-born part: B-rep exactness does not travel (this is a tessellation at the tool\'s deflection), nor do assembly joints / mates or materials beyond a base colour; keep the .step beside your recipe — it is the source there. The Blender `contract` block, if present, is the art-pass return\'s check and reads informational for any other producer.' : '')
      + ' Place it in any world as static scenery via a '
      + `figures-map entry: figures: { <name>: { meshRef: '${sketch.ref}', transform?: { pos:[x,y,z], rotZ, scale } } } — `
      + 'it is lowered server-side to the standard face list, so /world, the stills, and export_model all render it. '
      + 'The decode keeps vertex colours / baseColor, node transforms and albedo textures (TEXCOORD_0 + embedded PNG/JPEG); normal / roughness / metallic maps, animations and skins are dropped and counted.',
  };
}
