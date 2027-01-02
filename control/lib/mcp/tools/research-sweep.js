/**
 * run_experiment_sweep — variations in one call (Workflows).
 *
 * { model } evaluates a pure concept world without reading or minting a recipe.
 * Stored forms. `{ ref, path, values }` varies any stored recipe at one JSON Pointer: a new sketch per value, all in one
 * new folder (variationSweep below). `{ ref, concept, n }` is a mangekyou order (lib/graph/mangekyou/): n visual
 * variants of the design in words, routed to the department that owns it, pass after pass (mangekyouSweep below).
 * `{ base, param, values }` is the mechanics or pulsar experiment, below.
 *
 * A parameter sweep is what every quantitative question actually is ("what happens to X as
 * I vary Y?"). The mechanics form runs that loop in one deterministic call: per swept value it
 * mints the science view and derives SI outcomes from the measure channel, then auto-plots
 * param-vs-outcome (experimentsToChartManifest, a pure derive). The runs and the plot land in
 * one new folder, and the call answers the whole experiment: N reproducible runs, their
 * outcomes, one comparative figure.
 *
 * `research_ref` is the form from before the research book retired (packs.js RETIRED_PACKS): with
 * it, each run is bound into that book as a provenance-carrying `experiment` item and the plot as
 * a `sketch` item, no folder made, exactly as a book already in use expects.
 *
 * Mechanics sweeps use DYNAMICS recipes only — the SI-honest, single-body scenarios
 * the sampler accepts. Orbit scenarios are presets with nothing numeric to sweep; the
 * non-SI views are excluded by the same honesty boundary get_exhibit's read-back enforces. Gates run
 * up front (the book when one is named, param allowlist, scenario measurable via a dry sample of
 * the base recipe) so a sweep never half-mints on a bad recipe.
 *
 * Coupling: imports research-mode's bind handler (for a book already made), the mechanics mint,
 * and the graph-side sampler/derive. Nothing here is imported
 * by plan mode or the views — the one-way discipline holds.
 */

import { flightTrials } from '../../machine/flight-limits.js';
import { registerTool } from '@/lib/mcp/server';
import { ResearchRepository } from '@/lib/db/repositories/research';
import { bindResearchItemHandler } from '@/lib/mcp/tools/research-mode';
// mintMechanicsView + the physics sampler are loaded lazily in the handler (see
// loadMechanics below) so this office/research tool carries no static dependency
// on the creative render engine.
import { mintSketch } from '@/lib/mcp/tools/sketches';
import { experimentsToChartManifest } from '@/lib/sketch-derive';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { SketchFolderRepository } from '@/lib/db/repositories/sketch-folders';
import { applyManifestPatch, parsePointer } from '@/lib/mcp/tools/manifest-patch';

// Lazy creative-side loader (P3b): mint + sample a mechanics-view. Absent creative
// install → advisory, so run_experiment_sweep neither lists nor loads render code.
async function loadMechanics() {
  try {
    const [tool, view] = await Promise.all([
      import('@/lib/mcp/tools/mechanics-view'),
      import('@/lib/graph/views/science/mechanics-view'),
    ]);
    return {
      mintMechanicsView: tool.mintMechanicsView,
      sampleMechanicsPhysics: view.sampleMechanicsPhysics,
      MEASURABLE_MECHANICS_SCENARIOS: view.MEASURABLE_MECHANICS_SCENARIOS,
    };
  } catch {
    throw new Error('run_experiment_sweep sweeps a creative mechanics-view (render engine), which is not installed on this host.');
  }
}

// the sweepable knobs — the numeric params the dynamics rules actually read (mirrors
// sampleMechanicsPhysics's P). Sweeping anything else would mint N identical worlds.
const SWEEPABLE_PARAMS = new Set(['v0', 'angle', 'g', 'mu', 'length', 'height', 'mass', 'k', 'amplitude', 'radius', 'curl', 'spin', 'diameter', 'density']);

const MIN_POINTS = 2;
const MAX_POINTS = 12;

// per-run outcomes, all derived from the SI series (never the render path). flightTime is
// the rule's T (period for looping scenarios); range is horizontal displacement.
const OUTCOMES = {
  flightTime: (m) => +m.T.toFixed(6),
  range: (m) => {
    const first = m.samples[0].pos, last = m.samples[m.samples.length - 1].pos;
    return +Math.hypot(last[0] - first[0], last[1] - first[1]).toFixed(6);
  },
  maxHeight: (m) => +Math.max(...m.samples.map((s) => s.pos[2])).toFixed(6),
  maxSpeed: (m) => +Math.max(...m.samples.map((s) => s.speed)).toFixed(6),
  // lateral bend off the aim line (flight: the Magnus curl; planar scenarios read 0).
  curl: (m) => +Math.max(...m.samples.map((s) => Math.abs(s.pos[1]))).toFixed(6),
};
const OUTCOME_UNITS = { flightTime: 's', range: 'm', maxHeight: 'm', maxSpeed: 'm/s', curl: 'm' };

/** The value at a JSON Pointer in `doc`, or undefined. */
function valueAt(doc, segments) {
  let node = doc;
  for (const seg of segments) {
    if (node === null || typeof node !== 'object') return undefined;
    node = node[Array.isArray(node) ? Number(seg) : seg];
  }
  return node;
}

/**
 * Variations: one stored recipe varied over one value. Per value the stored manifest is copied, the value is set at the
 * JSON Pointer `path`, and the copy is minted through create_sketch's own gates as a new sketch; the variants land in one
 * new folder, which the gallery shows together. The source sketch is never written. A kind gates in its own mint, so
 * the sweep stops at the first variant its gate refuses and answers what it minted and what was refused.
 */
async function variationSweep({ ref, path, values, title }) {
  const base = SketchRepository.getByRef(ref);
  if (!base) throw new Error(`No sketch exists at ref '${ref}'`);
  const manifest = base.manifest;
  if (!manifest || typeof manifest !== 'object') throw new Error(`'${ref}' has no stored manifest to vary`);
  // loaded here, not at the top: this office file carries no static creative import (pack-boundary.test.js)
  const [{ isBeatsKind }, { isVoiceRegisterKind }] = await Promise.all([import('@/lib/graph/beats/beats-manifest'), import('@/lib/graph/voice/voice-register')]);
  if (isBeatsKind(manifest.kind) || isVoiceRegisterKind(manifest.kind)) {
    throw new Error(`'${ref}' is a ${manifest.kind}; vary it with its own tool (update_beats / create_voice), which validates it`);
  }
  const segments = parsePointer(path, 'run_experiment_sweep');
  const was = valueAt(manifest, segments);
  if (was === undefined) throw new Error(`'${ref}' has nothing at '${path}': a sweep varies a value the recipe already sets`);
  if (!Array.isArray(values) || values.length < MIN_POINTS || values.length > MAX_POINTS) {
    throw new Error(`values must be ${MIN_POINTS}–${MAX_POINTS} values (got ${Array.isArray(values) ? values.length : 'none'})`);
  }
  const keys = values.map((v) => JSON.stringify(v));
  if (new Set(keys).size !== keys.length) throw new Error('values repeat: each value mints one variant');
  const { createSketchHandler } = await import('@/lib/mcp/tools/sketch-mint');
  const name = title ?? `${base.title} · ${path}`;
  const folder = SketchFolderRepository.create({ name: name.slice(0, 120) });
  const variants = [];
  for (const [i, value] of values.entries()) {
    const next = applyManifestPatch(manifest, [{ op: 'set', path, value }]).manifest;
    try {
      const made = await createSketchHandler({ title: `${base.title} · ${path} = ${keys[i]}`.slice(0, 200), manifest: next, folder_ref: folder.ref });
      variants.push({ value, ref: made.ref, url: made.url });
    } catch (err) {
      return { ok: false, from: ref, path, was, folder_ref: folder.ref, variants, refused: { value, error: err.message },
        note: `Minted ${variants.length} of ${values.length}; the variant at ${keys[i]} was refused by its kind's gate. Nothing after it was minted.` };
    }
  }
  return { ok: true, from: ref, path, was, folder_ref: folder.ref, variants,
    note: `${variants.length} variants of '${ref}' in folder ${folder.ref}; '${ref}' is unchanged. Keep one with update_sketch on its ref.` };
}

/** The folders a design's variations are filed in start with this, so a later order finds what was shown. */
const folderPrefix = (ref) => `mk-${ref}-`;

/** The stored manifest at a ref, or a refusal that names the role it was given for. */
function storedManifest(ref, role) {
  if (typeof ref !== 'string' || !ref) throw new Error(`\`${role}\` holds sketch refs`);
  const row = SketchRepository.getByRef(ref);
  if (!row) throw new Error(`No sketch exists at ref '${ref}' (${role})`);
  if (!row.manifest || typeof row.manifest !== 'object') throw new Error(`'${ref}' has no stored manifest (${role})`);
  return row;
}

/**
 * A MANGEKYOU ORDER through the variations door: the design at `ref` (narrowed by `at`), a concept in words, n, and
 * optionally its principles, kept and rejected variants of a pass before. The order is rolled here, when it is
 * authored (never in the library), and answered with its roll, its team and its context. `mint` (default) mints each
 * variant through create_sketch's gates into one new folder, the gallery being the contact sheet, and stands a reserve
 * variant in for one its kind refuses; `mint: false` answers the patches alone, for a department to hold. The design
 * is never written.
 */
async function mangekyouSweep(input) {
  const { ref, concept, n, at, principles, keep = [], reject = [], spread, roll, mint = true, title, by = 'user' } = input;
  const base = storedManifest(ref, 'ref');
  const [{ isBeatsKind }, { isVoiceRegisterKind }, { turnMangekyou, rollOrder }] = await Promise.all([
    import('@/lib/graph/beats/beats-manifest'), import('@/lib/graph/voice/voice-register'), import('@/lib/graph/mangekyou/index.js')]);
  if (isBeatsKind(base.manifest.kind) || isVoiceRegisterKind(base.manifest.kind)) {
    throw new Error(`'${ref}' is a ${base.manifest.kind}; vary it with its own tool (update_beats / create_voice), which validates it`);
  }
  if (concept !== undefined && typeof concept !== 'string') throw new Error('`concept` is the variation asked for, in words');
  if (!Array.isArray(keep) || !Array.isArray(reject)) throw new Error('`keep` and `reject` are lists of variant refs from a pass before');
  if (roll !== undefined && (!Number.isInteger(roll) || roll < 1)) throw new Error('`roll` replays an order: the roll a pass answered');
  if (typeof by !== 'string' || !by) throw new Error("`by` is who asks: 'user', or the department working its chapter");
  const kept = keep.map((r) => storedManifest(r, 'keep').manifest);
  const rejected = reject.map((r) => storedManifest(r, 'reject').manifest);
  // what this design's earlier orders showed (their folders are named for it), but what is kept or rejected now; a
  // replay (`roll` given) is the order it replays, so it looks away from nothing new
  const named = new Set([...keep, ...reject]);
  const seen = roll !== undefined ? [] : SketchRepository.inFoldersStartingWith(folderPrefix(ref)).filter((row) => !named.has(row.ref)).map((row) => row.manifest).filter(Boolean);
  // a shape asked of a made thing is picked again by its outline (drawn, not guessed): the pool drawn wider for it
  const steer = mint && OUTLINED_KINDS.has(base.manifest.kind);
  const turned = turnMangekyou({ manifest: base.manifest, concept, n, at, principles, kept, rejected, seen, spread, roll: roll ?? rollOrder(), by,
    ...(steer ? { reserve: 2 * (n ?? 4) } : {}) });
  const order = { ...turned.order, from: { ref, title: base.title, kind: base.manifest.kind ?? null }, keep, reject };
  const keepVia = order.team.keep === 'design_game' ? `design_game({ ref: '${ref}', patch })` : `update_sketch({ ref: '${ref}', patch })`;
  const next = `Next pass: run_experiment_sweep({ ref: '${ref}', concept, keep: [refs you like], reject: [refs you do not] }). `
    + `Take one onto the design: ${keepVia} with its patch. Same order again: pass back roll ${order.roll}.`;
  const said = (v) => ({ id: v.id, says: v.says, moves: v.moves, patch: v.patch, distance: v.distance });
  if (!mint) return { ok: true, from: ref, order, variants: turned.variants.map(said), spread: turned.spread, next };

  const { createSketchHandler } = await import('@/lib/mcp/tools/sketch-mint');
  const name = (title ?? `${base.title} · ${concept ?? 'variations'}`).slice(0, 120);
  const folder = SketchFolderRepository.create({ name, ref: `${folderPrefix(ref)}${rollOrder().toString(36)}` });
  const variants = [], refused = [];
  const shapes = steer && turned.order.concept.weights.silhouette >= 0.5 ? await outlineStore(base) : null;
  let queue = [...turned.variants], reserve = [...turned.reserve];
  if (shapes) {
    // the outline picks among all the candidates: the n farthest apart in shape first, the rest standing by in order
    const all = [...queue, ...reserve], byId = new Map(all.map((v) => [v.id, v]));
    for (const v of all) await shapes.add(v.id, v.manifest);
    const ranked = shapes.pick(all.map((v) => v.id), queue.length).map((id) => byId.get(id));
    queue = ranked.slice(0, queue.length); reserve = ranked.slice(queue.length);
  } else reserve = reserve.slice(0, turned.variants.length);
  while (queue.length && variants.length < turned.variants.length) {
    const v = queue.shift();
    try {
      const made = await createSketchHandler({ title: `${base.title} · ${v.id} · ${v.says}`.slice(0, 200), manifest: v.manifest, folder_ref: folder.ref });
      variants.push({ ...said(v), ref: made.ref, url: made.url });
    } catch (err) {
      refused.push({ id: v.id, says: v.says, error: err.message });
      if (reserve.length) queue.push(reserve.shift());
    }
  }
  const outlines = await outlinesOf(base, variants, shapes);
  return { ok: variants.length > 0, from: ref, order, folder_ref: folder.ref, variants, ...(refused.length ? { refused } : {}), spread: turned.spread,
    ...(outlines ? { outlines } : {}),
    note: `${variants.length} variants of '${ref}' in folder ${folder.ref}, routed to ${order.team.name.toLowerCase()} (${order.team.why}); '${ref}' is unchanged. The eyes gate is the gallery's: look before you keep.`,
    next };
}

// the kinds whose outline the gate reads: a made thing the World draws whole and quickly (a prop, a layered body, a
// scad part), never a place, whose outline is its ground
const OUTLINED_KINDS = new Set(['workbench', 'layered', 'scad']);
const SAME_OUTLINE = 0.95;

/** The outline gate over the variants minted (lib/graph/mangekyou/outline.js): each drawn as the World draws it and
 * compared flat from three sides; advisory, and absent for a kind it does not read or a scene that does not resolve. */
/** Outlines drawn once each: the design's at once, a candidate's when it is added; `pick` the ids farthest apart in
 * shape, `masks` what was drawn. Null when the scene does not resolve (the pick falls back to the parameters'). */
async function outlineStore(base) {
  try {
    const [{ resolveWorldScene }, { meshOfFaces, outlineMasks, pickByOutline }] = await Promise.all([import('@/lib/graph/worlds/world-scene.js'), import('@/lib/graph/mangekyou/outline.js')]);
    const draw = async (ref, manifest) => { const mesh = meshOfFaces((await resolveWorldScene({ ref, kind: manifest.kind, manifest })).payload?.faces); return mesh.faces.length ? outlineMasks(mesh) : null; };
    const masks = { design: await draw(base.ref, base.manifest) };
    if (!masks.design) return null;
    return {
      masks,
      async add(id, manifest) { try { const m = await draw(id, manifest); if (m) masks[id] = m; } catch { /* a candidate its scene refuses: no outline, picked last */ } },
      pick: (ids, n) => pickByOutline(masks, ids, n, masks.design),
    };
  } catch { return null; }
}

async function outlinesOf(base, variants, shapes = null) {
  if (!OUTLINED_KINDS.has(base.manifest.kind) || variants.length < 1) return null;
  try {
    const store = shapes ?? await outlineStore(base);
    if (!store) return null;
    for (const v of variants) if (!store.masks[v.id]) await store.add(v.id, SketchRepository.getByRef(v.ref).manifest);
    const { outlinesApart } = await import('@/lib/graph/mangekyou/outline.js');
    const ids = ['design', ...variants.map((v) => v.id)].filter((id) => store.masks[id]);
    const gate = { ...outlinesApart(Object.fromEntries(ids.map((id) => [id, {}])), { masks: store.masks }), ...(shapes ? { steered: true } : {}) };
    // a variant whose outline is the design's all but exactly: another coat, not another shape
    const shared = Object.entries(gate.from ?? {}).filter(([, iou]) => iou >= SAME_OUTLINE).map(([id]) => id);
    return { ...gate, pairs: gate.pairs.slice(0, 3),
      says: gate.ok ? (shared.length ? `the variants' outlines differ from each other; ${shared.join(', ')} keep the design's outline (another coat, not another shape)` : 'every variant a shape of its own')
        : `${gate.mostAlike.a} and ${gate.mostAlike.b} read as one outline (${gate.mostAlike.iou}): a silhouette pass may want \`spread: 'wild'\` or a concept that names shape` };
  } catch { return null; }
}

const MANGEKYOU_KEYS = ['concept', 'n', 'at', 'principles', 'keep', 'reject', 'spread', 'roll', 'mint', 'by'];

async function prepareSlits(base, param, vals, plotOutcome = 'fringeSpacing') {
  if (base.scenario !== 'double-slit' || Object.keys(base).some(k => !['kind', 'scenario'].includes(k)) ||
      param !== 'separation' || plotOutcome !== 'fringeSpacing')
    throw Error('Use {kind:"quantum-view",scenario:"double-slit"} with separation in nm and fringeSpacing in sin θ.');
  if (!Array.isArray(vals) || vals.length < MIN_POINTS || vals.length > MAX_POINTS || new Set(vals).size !== vals.length)
    throw Error('Supply 2–12 distinct slit separations.');
  const { slitModel } = await import('@/lib/graph/science-worlds/quantum/interference.js');
  const { solveQuantum } = await import('@/lib/graph/science-worlds/quantum/solve');
  const { mintQuantumView } = await import('@/lib/mcp/tools/quantum-view');
  const models = new Map(vals.map(value => [value, slitModel(value)]));
  for (const [value, model] of models) {
    const check = solveQuantum({ model });
    if (!check.held || !Number.isFinite(check.observed.fringes?.spacing))
      throw Error(`Unresolved fringe spacing at ${value} nm. No runs saved.`);
  }
  return { scenario: base.scenario, vals, plotOutcome, unitX: 'nm', unitY: 'Δ sin θ',
    reading: 'observed.fringes.spacing in sin θ', run(value, title, folderRef) {
      const minted = mintQuantumView({ model: models.get(value), title, folderRef });
      return { minted, outcomes: { fringeSpacing: minted.observed.fringes.spacing } };
    } };
}

async function prepareLens(base, param, vals, plotOutcome = 'imageSeparation') {
  if (base.scenario !== 'lens-pair' || Object.keys(base).some(k => !['kind', 'scenario'].includes(k)) ||
      param !== 'mass' || plotOutcome !== 'imageSeparation')
    throw Error('Use {kind:"relativistic-view",scenario:"lens-pair"} with mass and imageSeparation. Observer at 900 km, source at 6 degrees.');
  if (!Array.isArray(vals) || vals.length < MIN_POINTS || vals.length > MAX_POINTS ||
      !vals.every(v => Number.isFinite(v) && v >= 5 && v <= 20) || new Set(vals).size !== vals.length)
    throw Error('Supply 2–12 distinct masses from 5 to 20 solar masses.');
  const { mintRelativisticView } = await import('@/lib/mcp/tools/relativistic-view');
  const { lensModel } = await import('@/lib/graph/science-worlds/relativistic/lens-pair.js');
  const { solveRelativistic } = await import('@/lib/graph/science-worlds/relativistic/solve');
  const models = new Map(vals.map(value => {
    const model = lensModel(value);
    if (!solveRelativistic({ model }).held) throw Error('Lens model checks failed before minting.');
    return [value, model];
  }));
  return { scenario: base.scenario, vals, plotOutcome, unitX: 'M☉', unitY: 'deg', reading: 'observed.imageSeparation in degrees', run(value, title, folderRef) {
    const minted = mintRelativisticView({ model: models.get(value), dress: { compareSky: true, sky: 'stars' }, title, folderRef });
    return { minted, outcomes: { imageSeparation: minted.observed.imageSeparation.value } };
  } };
}

async function preparePulsar(base, param, vals, plotOutcome = 'peakAlignment') {
  const { mintPulsarView } = await import('@/lib/mcp/tools/pulsar-view');
  const { PULSAR_SCENARIOS } = await import('@/lib/graph/views/science/pulsar-view');
  const { samplePulsar } = await import('@/lib/graph/science-worlds/stellar/pulse-samples.js');
  const { scenario = 'oblique', exposure } = base;
  if (!PULSAR_SCENARIOS.includes(scenario)) throw new Error('Unknown pulsar scenario.');
  if (param !== 'inclination' || plotOutcome !== 'peakAlignment')
    throw new Error('Pulsars support inclination and peakAlignment only (geometry, no flux).');
  if (!Array.isArray(vals) || vals.length < MIN_POINTS || vals.length > MAX_POINTS ||
      !vals.every(v => Number.isFinite(v) && v >= 0 && v <= 88) || new Set(vals).size !== vals.length)
    throw new Error('Supply 2–12 distinct pulsar inclinations in degrees, from 0 to 88.');
  if (exposure !== undefined && !(Number.isFinite(exposure) && exposure >= 0.4 && exposure <= 4))
    throw new Error('Pulsar exposure must be in [0.4, 4].');
  return { scenario, vals, plotOutcome, unitX: 'deg', unitY: 'dimensionless', reading: 'geometric alignment by phase (no flux)', run(inclination, title, folderRef) {
    const minted = mintPulsarView({ scenario, exposure, scene: base.scene, viewBox: base.viewBox, inclination, title, folderRef });
    const { peakAlignment } = samplePulsar(minted.recipe, 90);
    return { minted, outcomes: { peakAlignment } };
  } };
}

async function prepareMechanics(base, param, values, outcome) {
  if (base.kind !== undefined && base.kind !== 'mechanics-view') {
    throw new Error(`Expected a mechanics-view or pulsar-view recipe (got kind '${base.kind}').`);
  }
  if (!SWEEPABLE_PARAMS.has(param)) {
    throw new Error(`param '${param}' is not sweepable. Sweepable params: ${[...SWEEPABLE_PARAMS].join(', ')}.`);
  }
  const vals = Array.isArray(values) ? values.filter((v) => Number.isFinite(+v)).map(Number) : [];
  if (vals.length < MIN_POINTS || vals.length > MAX_POINTS) {
    throw new Error(`values must be ${MIN_POINTS}–${MAX_POINTS} finite numbers (got ${vals.length}).`);
  }
  const plotOutcome = outcome === undefined ? 'flightTime' : outcome;
  if (!OUTCOMES[plotOutcome]) {
    throw new Error(`outcome '${outcome}' is unknown. Outcomes: ${Object.keys(OUTCOMES).join(', ')}.`);
  }

  const { mintMechanicsView, sampleMechanicsPhysics, MEASURABLE_MECHANICS_SCENARIOS } = await loadMechanics();

  // dry gate: the base recipe must be measurable BEFORE anything is minted or bound (rejects machines /
  // engines / compare here, with the sampler's own message).
  sampleMechanicsPhysics({ ...base, [param]: vals[0] });

  const scenario = MEASURABLE_MECHANICS_SCENARIOS.includes(base.scenario) ? base.scenario : 'projectile';
  return { scenario, vals, plotOutcome, unitY: OUTCOME_UNITS[plotOutcome], reading: 'SI series', run(value, title, folderRef) {
    const minted = mintMechanicsView({ ...base, [param]: value, title, folderRef });
    const measured = sampleMechanicsPhysics(minted.recipe);
    const outcomes = Object.fromEntries(Object.entries(OUTCOMES).map(([k, fn]) => [k, fn(measured)]));
    return { minted, outcomes };
  } };
}

export async function runExperimentSweepHandler(input, _ctx) {
  if (!input || typeof input !== 'object') {
    throw new Error('run_experiment_sweep requires { model } (simulation), { ref, concept, n } (variations in words), { ref, path, values } (one value swept) or { base, param, values } (a quantitative experiment)');
  }
  if (input.work !== undefined) {
    const {modelWork}=await import('../../machine/model-work.mjs');
    return modelWork(input,_ctx);
  }
  if (input.gameplay !== undefined) {
    if (Object.keys(input).length !== 1) throw Error('Pass gameplay alone.');
    const { rehearseSwordGame } = await import('../../world/sword-game.js');
    return rehearseSwordGame(input.gameplay);
  }
  if (input.play !== undefined) {
    if (Object.keys(input).length !== 1) throw Error('Pass play alone.');
    if (input.play?.flight !== undefined) {
      const { rehearseFlight } = await import('../../graph/skyscape/flight-study.js');
      return rehearseFlight(input.play);
    }
    if (input.play?.versus !== undefined) {
      const { rehearseExchange } = await import('../../graph/versus/exchange.js');
      return rehearseExchange(input.play);
    }
    if (input.play?.tabletop !== undefined) {
      const { rehearseTabletop } = await import('../../graph/tabletop/tabletop-rehearsal.js');
      return rehearseTabletop(input.play);
    }
    const { rehearseChoices } = await import('../../world/choices.js');
    return rehearseChoices(input.play);
  }
  if (input.inherit !== undefined || input.resume !== undefined) {
    if (Object.keys(input).length !== 1) throw Error('Pass inherit or resume alone.');
    const { inheritConcept, resumeConcept } = await import('../../world/concept.js');
    return input.inherit !== undefined ? inheritConcept(input.inherit) : resumeConcept(input.resume);
  }
  if (input.inquiry !== undefined) {
    if (Object.keys(input).length !== 1) throw Error('Pass inquiry alone.');
    const { inquire } = await import('../../world/inquiry.js');
    return inquire(input.inquiry);
  }
  if (input.model !== undefined) {
    if (Object.keys(input).length !== 1) throw Error('Pass model alone.');
    const { simulateConcept } = await import('../../world/concept.js');
    return simulateConcept(input.model);
  }
  if (input.design !== undefined) {
    if (Object.keys(input).length !== 1) throw Error('Pass design alone.');
    if(input.design?.lab==='biology'){
      const {biologyLesson}=await import('./biology-lesson.js');
      return biologyLesson(input.design);
    }
    const { buildNotebook } = await import('./experiment-notebook.js');
    const { archive, ...summary } = await buildNotebook(input.design);
    if(summary.plan?.catalog)summary.biology={design:{lab:'biology'}};
    return summary;
  }
  if (input.ref !== undefined) {
    if (typeof input.ref !== 'string' || !input.ref) throw new Error('`ref` is a sketch ref');
    if (input.research_ref !== undefined || input.base !== undefined) throw new Error('`ref` varies a stored recipe; `base` + `param` run a quantitative experiment. Pass one form.');
    if (input.path === undefined && input.values === undefined) return mangekyouSweep(input);
    const stray = MANGEKYOU_KEYS.filter((k) => input[k] !== undefined);
    if (stray.length) throw new Error(`{ ref, path, values } sweeps one value; ${stray.join(', ')} belong to { ref, concept, n } (variations in words). Pass one form.`);
    return variationSweep(input);
  }
  const { research_ref, base, param, values, outcome } = input;
  // a research book already made (the retired form): the runs bind into it. Without one they land in a folder.
  if (research_ref !== undefined && (!research_ref || typeof research_ref !== 'string')) throw new Error('`research_ref` names a research book already made; omit it and the runs land in one new folder');
  const session = research_ref ? ResearchRepository.getSession(research_ref) : null;
  if (research_ref && !session) throw new Error(`Research session '${research_ref}' not found.`);
  if (!base || typeof base !== 'object') throw new Error('base is required — a science recipe object ({ scenario, … })');
  const prepare = new Map([
    ['pulsar-view', preparePulsar], ['relativistic-view', prepareLens], ['quantum-view', prepareSlits],
  ]).get(base.kind) ?? prepareMechanics;
  const { scenario, vals, plotOutcome, run, unitX, unitY, reading } = await prepare(base, param, values, outcome);
  const chartTitle = (prepare === preparePulsar ? 'Pulsar · ' : '') + `${scenario}: ${plotOutcome} vs ${param}`;
  const folder = session ? null : SketchFolderRepository.create({ name: (input.title ?? chartTitle).slice(0, 120) });
  const table = [];
  for (let index = 0; index < vals.length; index++) {
    const value = vals[index];
    const { minted, outcomes } = run(value, `${scenario} — ${param}=${value}`, folder?.ref);
    if (!session) { table.push({ value, ref: minted.ref, outcomes }); continue; }
    const bound = await bindResearchItemHandler({
      research_ref,
      kind: 'experiment',
      title: `${scenario} — ${param}=${value}`,
      media_ref: minted.ref,
      metadata: { recipe: minted.recipe, stats: minted.stats, series: { param, value, index }, outcomes },
    });
    table.push({ value, ref: minted.ref, item_id: bound.item_id, outcomes });
  }

  // auto-plot: param vs the chosen outcome, minted and bound as the sweep's figure.
  const manifest = experimentsToChartManifest({
    title: chartTitle,
    param,
    outcome: plotOutcome,
    unitX, unitY,
    points: table.map((row) => ({ x: row.value, y: row.outcomes[plotOutcome] })),
  });
  const { ref: chartRef } = mintSketch({ title: chartTitle, manifest, ...(folder ? { folderRef: folder.ref } : {}) });
  const chart = { sketch_ref: chartRef, sketch_url: `/sketches/${encodeURIComponent(chartRef)}` };
  if (!session) {
    return {
      ok: true,
      folder_ref: folder.ref,
      scenario,
      param,
      outcome: plotOutcome,
      table,
      chart,
      message: `Swept ${param} over ${vals.length} points: ${vals.length} runs and their plot in folder ${folder.ref}, each run reproducible from its recipe. Read a run's ${reading} with get_exhibit({ ref }); keep the finding by gathering the plot and your analysis into a stash.`,
    };
  }
  const chartBound = await bindResearchItemHandler({
    research_ref,
    kind: 'sketch',
    title: chartTitle,
    media_ref: chartRef,
    metadata: { series: { param, outcome: plotOutcome, points: table.length } },
  });

  return {
    ok: true,
    research_ref,
    scenario,
    param,
    outcome: plotOutcome,
    table,
    chart: { ...chart, item_id: chartBound.item_id },
    message: `Swept ${param} over ${vals.length} points — ${vals.length} experiment items + 1 figure bound to '${session.title}'.`,
  };
}

export function registerResearchSweepTools() {
  const concept = {
    type: 'object', required: ['initial', 'next', 'steps'], additionalProperties: false,
    properties: {
      initial: { type: 'object', description: 'Numbers or booleans.' },
      next: { type: 'object', description: 'E.g. {"x":["+","x",1]}.' },
      steps: { type: 'integer', minimum: 0, maximum: 10000 },
      every: { type: 'integer', minimum: 1 },
    },
  };
  const handoff = {
    model: concept, at: { type: 'integer', minimum: 0, maximum: 10000 },
    observe: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 32 },
    stepUnit: { type: 'string' }, units: { type: 'object' },
    assumptions: { type: 'array', items: { type: 'string' }, maxItems: 16 },
  };
  registerTool({
    name: 'run_experiment_sweep',
    manual: {
      fields: {play: {
        type:'object', description:'Rehearse choices. See forward_context with the game intent. For flight use play alone with flight and trials.',
        properties:{
          flight:{type:'object',description:`Fly gates, land, keep formation or rehearse pursuit. Use ${flightTrials.minItems}–${flightTrials.maxItems} play.trials for flight only.`,
            guide:{tool:'get_game_vocab',args:{id:'flight-handling'}},
            properties:{realm:{enum:['earth','space']},landing:{const:true},formation:{const:true},pursuit:{const:true}}},
          trials:{type:'array',description:'For flight, choose the trial shape in the flight-handling card.'},
          versus:{guide:{tool:'get_game_vocab',args:{id:'fighter-exchange'}}},
          tabletop:{guide:{tool:'get_game_vocab',args:{id:'tabletop'}}}
        }
      }},
      handoffs: {
        work:{
          knowledge:'Local concept comparison. Start with work:{start:{model},observe:[...names]}.',
          changes:'Use work:{from,read:"changes"} for eligible constants, preview:{set:{NAME:VALUE}} for dependencies, or set to run. Use work:{from,seek:{}} to target an observed result while protecting others.',
          preserve:'All other inputs, simultaneous rules, sampling and horizon stay fixed. Rule targets are protected.',
          outcome:'Compare first observed changes with the earliest possible steps. Null first means no observed change.',
          inherit:'Keep from. Read recipe or full for the portable model and ordinary trace. Work {from} reopens evidence. Use work:{from,ask:{need:"why",outputs:["NAME"],bytes:1600}} for measured effects and supporting rules. Needs: final, difference, why, full. Omit outputs for full. For successive answers use ask.carry:true first, then ask.since with the last ticket only while you retain the whole answer. Omit since to recover. For sibling revisions set ask.rounds including now, optional remaining bytes or quote:true. If given an anchor use against:ANCHOR on later asks with that original answer.'
        },
        'play.flight': {
          knowledge:'Start, gate order and vehicle handling come from the chosen scenario. Each trial restarts.',
          limits:{'play.trials':flightTrials},
          changes:'For gates vary craft, speed plan or steering. Use replay with an earlier trial index to hold controls fixed.',
          preserve:'Keep the same course and start for a handling comparison. Replay indices refer to this call only.',
          outcome:'For gates check reached against of, gateSeconds and end. Other exercises have their own measures.',
          inherit:'Flights are unsaved. Keep the complete play request, including the source trial, with the returned measurements.'
        },
        inherit: {
          knowledge:'Supply the model, observation step, variable names, units and assumptions.',
          changes:'Choose which observations to carry forward.',
          preserve:'Keep step units and assumptions with the retained rules and values.',
          outcome:'Check retained values against the source model at the handoff step.',
          inherit:'Carry the returned model and its observation context together.'
        }
      }
    },
    description:
      '{model} simulates rules. {inquiry:{}} explains comparisons. See forward_context({path:"simulation"}). '
      + 'design:{lab:"biology"} lists routes. Add route and preview:true to plan. '
      + '{ref,concept,n} makes visual variants. mint:false for patches. '
      + '{ref,path,values} varies a JSON Pointer. {base,param,values} plots mechanics SI, pulsar-view peakAlignment by inclination, lens-pair imageSeparation by mass (5–20 M☉), double-slit fringeSpacing by separation (3–6.75 nm).',
    inputSchema: {
      type: 'object',
      properties: {
        inquiry: { type: 'object' },
        gameplay: {
          type: 'object', required: ['preset'], additionalProperties: false,
          description: 'Rehearse gameplay defaults alone. Each trial restarts. WASD move, F strike, R roll, J jump, dot wait.',
          properties: {
            preset: { type: 'string', enum: ['third-person-sword'] },
            distance: { type: 'number', minimum: 1, maximum: 8 },
            health: { type: 'integer', minimum: 1, maximum: 100 },
            enemyHealth: { type: 'integer', minimum: 1, maximum: 100 },
            lock: { type: 'boolean' }, dodge: { type: 'boolean' },
            trials: { type: 'array', minItems: 1, maxItems: 12,
              items: { type: 'string', minLength: 1, maxLength: 24, pattern: '^[WSADFRJ.]+$' } },
          },
        },
        play: { type: 'object', description: 'Rehearse choices. See forward_context with the game intent.' },
        work:{type:'object',description:'Local model comparison alone. {start:{model},observe:[...names]} or {from} with read:"guide", "changes", "recipe" or "full", preview or set. See manual audit. Read {from,ask:{need,outputs?,bytes?}} for final, difference, why or full. Omit outputs for full. Except full, reuse via ask.carry:true then ask.since:TICKET. For siblings ask.rounds includes now, then ask.against uses the original anchor.'},
        model: concept,
        inherit: {
          type: 'object', required: Object.keys(handoff), additionalProperties: false, properties: handoff,
          description: 'Keep the rules and values needed for observe at a handoff step. Declare units by variable.',
        },
        resume: {
          type: 'object', required: ['format', ...Object.keys(handoff)], additionalProperties: false,
          properties: { ...handoff, format: { type: 'string', enum: ['mojulo-concept-1'] } },
          description: 'The resume object returned by inherit. Steps are numbered from the original start.',
        },
        design: { type: 'object', description: 'Biology route or steps+question+minutes. {} lists labs. {lab,values?,baseline?,question?,prediction?,preview?,lesson?:{band,minutes,objective,className}}' },
        ref: { type: 'string' },
        concept: { type: 'string', description: 'Variation.' },
        n: { type: 'integer', description: '1–12 (4).' },
        at: { type: 'string', description: 'Scope pointer.' },
        principles: { type: 'object', description: '{ lock, palette, bounds, axes, words, notes }.' },
        keep: { type: 'array', items: { type: 'string' }, description: 'Variant refs to turn from.' },
        reject: { type: 'array', items: { type: 'string' }, description: 'Variant refs to move from.' },
        spread: { type: ['string', 'number'], description: 'near | wide | wild, or 0–3.' },
        roll: { type: 'integer', description: 'Replays an order.' },
        mint: { type: 'boolean', description: 'false: patches only.' },
        by: { type: 'string', description: "'user' or a department." },
        path: { type: 'string', description: 'Existing JSON Pointer.' },
        title: { type: 'string', description: 'Folder name.' },
        base: { type: 'object', description: "Recipe or {kind,scenario}: quantum-view/double-slit, relativistic-view/lens-pair, pulsar-view/oblique." },
        param: { type: 'string', enum: [...SWEEPABLE_PARAMS, 'inclination', 'separation'], description: 'Pulsar angles 0–88°.' },
        values: { type: 'array', description: '2–12 values.' },
        outcome: { type: 'string', enum: [...Object.keys(OUTCOMES), 'peakAlignment', 'imageSeparation', 'fringeSpacing'], description: "Defaults by model." },
      },
    },
    handler: runExperimentSweepHandler,
  });
}
