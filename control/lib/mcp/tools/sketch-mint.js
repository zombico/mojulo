/**
 * Split out of tools/sketches.js — see
 * lite-template/integration/_0828/mojulo-2.0-pure-creative.plan.md (Phase 1c).
 * sketches.js hosted six unrelated tool families in one 2038-line file; each
 * now owns its own module and sketches.js is the registration surface.
 */
// The MINT core — authored manifest → stored sketch. mintSketch is the one
// place input becomes truth, and its three branches (motion-comic /
// image-outcomes / the default recipe→diagram→expansion pipeline) are pinned
// byte-for-byte by sketches.mint-golden.test.js.


import { purposeAtMint, allowanceOf } from '@/lib/graph/era/compose-purpose';
import { compassOf } from '@/lib/graph/polygonizer/home-windows';
import { composedFurnishingErrors } from '@/lib/graph/polygonizer/floorplan-structure';
import { readForm, formErrors, stairWidthOf, FORM_FOOTPRINT, FORM_MAX_RISE } from '@/lib/graph/polygonizer/house-forms';
import { stampSolid } from '@/lib/graph/era/solid';
import { stampSceneEra, stampMapEra } from '@/lib/graph/era/geocube';
import { draftSection } from '@/lib/graph/interior/section';
import { compileInterior } from '@/lib/graph/interior/compile';
import { readStructure } from '@/lib/graph/structure/read';
import { resolveArt } from '../../graph/era/art-direction.js';
import { resolveCompose } from '../../graph/era/compose.js';
import { resolveProps } from '../../graph/era/compose-lay.js';
import { resolvePlayUi, playErrors } from '../../graph/playscape/ui/direction.js';
import { asksLevel, levelErrors } from '../../graph/structure/level.js';
import { anchorErrors, anchorsSaid } from '../../graph/structure/anchors.js';
import { bindSceneVoices } from '../../graph/face-acting/recordings.js';
import path from 'node:path';
import { randomInt } from 'node:crypto';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { SketchFolderRepository } from '@/lib/db/repositories/sketch-folders';
import { pluginProfileActive, pluginProfileNotice, PLUGIN_PROFILE_HIDDEN_SKETCH_KINDS } from '@/lib/mcp/plugin-profile';
import { isBeatsKind } from '@/lib/graph/beats/beats-manifest';
import { isVoiceRegisterKind } from '@/lib/graph/voice/voice-register';
import { isPersonaKind, personaManifest } from '@/lib/graph/persona/persona.js';
import { validateGameManifest, normalizeGameManifest } from '@/lib/graph/game/game-manifest';
import { withProgram } from '@/lib/graph/era/programs';
import { resolveGame } from '@/lib/graph/game/game-resolve';
import { auditLevel } from '@/lib/graph/game/game-audit';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { readWorldTaiji } from '@/lib/graph/effects/world-taiji.js';
import { WORLD_KINDS } from '@/lib/graph/worlds/world-kinds';
import { planWorkbench, persistedLedger } from '@/lib/graph/worlds/workbench';
import { SketchRevisionRepository, REVISIONED_KINDS } from '@/lib/db/repositories/sketch-revisions';
import { applyManifestPatch } from './manifest-patch.js';
import { MONOMER_KIND_OF_KEY } from '@/lib/graph/polygonizer/workbench-cuts';
import {
  validateSketchManifest,
  expandGridLayout,
  expandBoundaries,
  lowerDiagramKinds,
  loweredDiagramKinds,
  STATION_KINDS,
  EDGE_VIA_VALUES,
  MARK_KINDS,
} from '@/lib/graph/sketch/sketch-manifest';
import { expandNeoRembrandt } from '@/lib/graph/neo-rembrandt/index.js';
import {
  isImageOutcomesKind,
  normalizeImageOutcomesManifest,
  renderTargets,
  parseKeyframeTarget,
  KIND_IMAGE_OUTCOME,
  KIND_SEQUENTIAL_ART,
  KIND_CHARACTER_SHEET,
  KIND_KEYFRAME_ANIMATION,
  KIND_SCENE_MOTION,
  KIND_SPRITE_SHEET,
} from '@/lib/graph/image-outcomes/manifest';
import {
  isMotionComicKind,
  normalizeMotionComicManifest,
  resolveMotionComicLayout,
  validateMotionComicRefs,
} from '@/lib/graph/motion-comic/motion-comic-manifest';
import { isGalleryKind, galleryManifest } from '@/lib/graph/exhibit/gallery';
import { isStatesKind, statesManifest } from '@/lib/graph/exhibit/states';
import { stampSignoff } from '@/lib/graph/exhibit/brief';
import { stampNarration } from '@/lib/graph/exhibit/narration';
// an exhibit's brief, its `curation` (exhibit/brief.js): a sign-off of `claims: 'all'` is stamped at write with a copy of each claim, the
// record of what the expert signed. Any other manifest passes as it is.
const stampBrief = (m) => (m && typeof m === 'object' && m.curation && typeof m.curation === 'object' ? { ...m, curation: stampSignoff(m.curation) } : m);
import { improveFloorplanManifest, assessHouseManifest } from '@/lib/graph/polygonizer/floorplan-bim.js';
import { validateStoreManifest } from '@/lib/graph/retail/store-world.js';
import { isGameworldKind, normalizeGameworldManifest, gameworldOf } from '@/lib/graph/gameworld/gameworld-kind.js';
import { readGameworld, heroOrders } from '@/lib/graph/gameworld/index';
import './palette-ledger.js';
import { stampGameBrief } from '@/lib/graph/gameworld/gmn.js';
import { stampMegaworld } from '@/lib/graph/gameworld/megaworld.js';
import { withCards } from '@/lib/graph/gameworld/routing.js';
import { stampWorldPalette, stampGeocubes, stampInteriorPalette, resolveArtPalette, resolveTonePalette, stampLookPalette, stampTerrainPalette, resolveStagePalette } from '@/lib/graph/color-theorist/stamp.js';
import { validateHouseConstruction } from '@/lib/graph/construction/house-frame.js';
import { buildingNext, buildingRead, buildingClearance, buildingSays } from '@/lib/mcp/tools/building-next';
import { solidNext, checkedAsk } from '@/lib/mcp/tools/solid-next';
import { expandPartManifest } from '@/lib/mcp/tools/scad-part';
import { houseStyleOpts, houseStyleKey, readLook, homeLook } from '@/lib/graph/polygonizer/floorplan-styles.js';
import { drawNewHouse } from '@/lib/graph/polygonizer/floorplan-draw.js';
import { roofMetalError } from '@/lib/graph/architecture/roof.js';
import { metalSurfaceError } from '@/lib/graph/materials/metal-surface.js';
import { warmScenePng } from '@/lib/graph/scene/scene-png-warm';
import { ensureExactKernel } from '@/lib/graph/polygonizer/field-exact';
import { stampAuthoredMotion } from '@/lib/graph/polygonizer/motion-stamp.js';
import { planScad, persistedScadLedger } from '@/lib/graph/scad/scad-render';
import { planLayered, expandLayeredManifest, heroPlanOf, heroReadout, validateHeroSpec, assertHeroNameFree } from '@/lib/mcp/tools/layered';
import { rollStored } from '@/lib/graph/egocube/kind.js';
import { splitSolveOps, prepareStrokes, applySolves, strokesLedger, carryStrokeWork } from '@/lib/mcp/tools/layered-strokes';
import { persistedLayeredLedger } from '@/lib/graph/polygonizer/station-loft-faces';
import { toonLightErrors } from '@/lib/graph/polygonizer/vexar';
import { validateBake } from '@/lib/graph/polygonizer/surface-bake';
import { validateFieldPaint } from '@/lib/graph/polygonizer/field-paint';
import { manifestWantsExact } from '@/lib/graph/polygonizer/field-exact-reach';
import { strengthSpecErrors } from '@/lib/graph/strength/index';
import { bodyTypeErrors } from '@/lib/graph/worlds/controllable/body-types';
import { inferHouse } from '@/lib/graph/structure/infer';
import { sceneOfWords } from '@/lib/graph/gameworld/scene-words';
import {
  classifyPromptForCards,
  polygonizePrompt,
  resolvePolygonizerModelConfig,
  withConstellationGrid,
  lowerRecipeManifest,
  recipeFamilyAllowlist,
  buildPolygonizerSystemPrompt,
  buildPolygonizerUserPrompt,
  buildPolygonizerPlanningSystemPrompt,
  buildPolygonizerSkinSystemPrompt,
  buildSkinTurnUserPrompt,
  POLYGONIZER_SCHEMA,
  POLYGONIZER_PLANNING_SCHEMA,
  finalizeAgentManifest,
  finalizePlanningManifest,
} from '@/lib/graph/polygonizer/index.js';

export const PRELOAD_MAX_ITEMS = 8;

/**
 * Resolve a preload input → an array of prior sketches the new turn should
 * compose against, or `null` if nothing was passed. Used by `create_sketch`
 * and `create_polygonized_sketch` to let an agent seed a new scene with one
 * or more priors as advisory context (carrying something — character,
 * setting, palette, composition — across pages of a picture book, across
 * turns of an iterative exploration).
 *
 * Two input shapes are accepted; both resolve to the same internal array:
 *   - `string` → single ref, unlabeled (the original picture-book spike
 *     shape; left intact for backwards compat).
 *   - `Array<string | { ref, as?, note? }>` → multiple priors, optionally
 *     labeled with a free-form role tag (`as`) that becomes the heading text
 *     in the prior-context prefix the model sees, plus an optional
 *     per-item `note` round-tripped in the response. Capped at
 *     PRELOAD_MAX_ITEMS items.
 *
 * Portability uses the existing `sk_<ref>` handle — no hashing, no new
 * identity layer; the substrate's content-hash discipline is for bot turn
 * rows, not artifacts. Preload is advisory only: the new turn may extend,
 * modify, or ignore each prior as the new prompt requires.
 *
 * Returns `null` if no preload was provided, else an array of
 * `{ ref, title, manifest, as: string|null, note: string|null }` entries
 * (preserving caller order). Throws on bad input, unresolved refs, duplicate
 * refs, or over-cap arrays.
 */
export function resolvePreloads(preloadInput) {
  if (preloadInput === undefined || preloadInput === null) return null;

  const rawItems = Array.isArray(preloadInput) ? preloadInput : [preloadInput];
  if (rawItems.length === 0) return null;
  if (rawItems.length > PRELOAD_MAX_ITEMS) {
    throw new Error(
      `\`preload\` accepts at most ${PRELOAD_MAX_ITEMS} priors (got ${rawItems.length}). Consolidate roles or split the sequence into multiple calls.`,
    );
  }

  const normalized = rawItems.map((item, idx) => {
    if (typeof item === 'string') {
      if (!item.trim()) {
        throw new Error(
          `\`preload[${idx}]\` must be a non-empty string sketch ref (e.g. "sk_abc123def0")`,
        );
      }
      return { ref: item, as: null, note: null };
    }
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(
        `\`preload[${idx}]\` must be a string ref or an object { ref, as?, note? } (got ${typeof item})`,
      );
    }
    const { ref, as, note } = item;
    if (typeof ref !== 'string' || !ref.trim()) {
      throw new Error(
        `\`preload[${idx}].ref\` must be a non-empty string sketch ref (e.g. "sk_abc123def0")`,
      );
    }
    if (as !== undefined && as !== null && (typeof as !== 'string' || !as.trim())) {
      throw new Error(
        `\`preload[${idx}].as\` must be a non-empty string if provided (free-form role label, e.g. "character", "setting")`,
      );
    }
    if (note !== undefined && note !== null && typeof note !== 'string') {
      throw new Error(`\`preload[${idx}].note\` must be a string if provided`);
    }
    return {
      ref,
      as: as && as.trim() ? as.trim() : null,
      note: note ?? null,
    };
  });

  const seen = new Set();
  for (const { ref } of normalized) {
    if (seen.has(ref)) {
      throw new Error(
        `\`preload\` contains duplicate ref '${ref}' — each prior may appear at most once`,
      );
    }
    seen.add(ref);
  }

  return normalized.map(({ ref, as, note }) => {
    const prior = SketchRepository.getByRef(ref);
    if (!prior) {
      throw new Error(
        // The Claude plugin profile has no create_polygonized_sketch (the prompt door's old alias).
        `preload sketch '${ref}' not found — mint it via create_sketch${pluginProfileActive() ? '' : " / mint_solid({ kind: 'manji-tree', via: 'prompt' })"} first, or pass a known sk_ ref`,
      );
    }
    return { ref: prior.ref, title: prior.title, manifest: prior.manifest, as, note };
  });
}

/**
 * Back-compat alias: single-ref resolver returning the prior sketch object
 * or `null`. Internal callers should prefer `resolvePreloads` directly.
 */
export function resolvePreloadSketch(preloadRef) {
  const list = resolvePreloads(preloadRef);
  if (!list) return null;
  if (list.length !== 1) {
    throw new Error('resolvePreloadSketch only accepts a single ref; use resolvePreloads for arrays');
  }
  const [only] = list;
  return { ref: only.ref, title: only.title, manifest: only.manifest };
}

/**
 * Resolve `characters: [{ ref: 'sk_…' }]` entries on a sequential-art or
 * image-outcome manifest against stored character-sheet sketches — the
 * reuse seam: a character minted once (its own `sk_` ref, its own bound
 * sheet render) can be pulled into any comic page or single shot by ref.
 * The referenced sheet's character block is inlined (so the stored
 * manifest stays self-contained and deterministic) and the ref is kept
 * for provenance + bound-PNG lookup. Inline fields on the entry override
 * the sheet's (rename an id locally, trim outfits); pure-inline entries
 * pass through untouched.
 */
export function resolveCharacterRefs(manifest) {
  const castsCharacters = manifest?.kind === KIND_SEQUENTIAL_ART || manifest?.kind === KIND_IMAGE_OUTCOME;
  if (!castsCharacters || !Array.isArray(manifest.characters)) return manifest;
  const characters = manifest.characters.map((entry, i) => {
    if (!entry || typeof entry !== 'object' || !entry.ref || entry.description) return entry;
    const sheet = SketchRepository.getByRef(entry.ref);
    if (!sheet) {
      throw new Error(`characters[${i}]: character-sheet '${entry.ref}' not found — mint it via create_sketch { kind: 'character-sheet' } first`);
    }
    if (sheet.manifest?.kind !== KIND_CHARACTER_SHEET) {
      throw new Error(`characters[${i}]: '${entry.ref}' is kind '${sheet.manifest?.kind}', not a character-sheet`);
    }
    return { ...sheet.manifest.character, ...entry };
  });
  return { ...manifest, characters };
}

function validateSketchIdentity({ title, ref, folderRef, bucket }) {
  if (!title || typeof title !== 'string') {
    throw new Error('`title` is required (string)');
  }
  // Concern bucket override. Omit it and the bucket is derived from
  // `manifest.kind` (diagrams/flows → diagram → Sketches; perspective/css3d/
  // painterly → illustration → Maker). Pin it only to override an edge case —
  // it's the same sketch primitive either way.
  if (bucket !== undefined && bucket !== null && bucket !== 'diagram' && bucket !== 'illustration') {
    throw new Error("`bucket` must be 'diagram', 'illustration', or null if provided");
  }
  if (ref !== undefined) {
    if (typeof ref !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(ref)) {
      throw new Error('`ref` must be 1-64 chars of [A-Za-z0-9_-] if provided');
    }
  }
  if (folderRef !== undefined && folderRef !== null) {
    if (typeof folderRef !== 'string' || !folderRef) {
      throw new Error('`folderRef` must be a non-empty string or null if provided');
    }
    const folder = SketchFolderRepository.getByRef(folderRef);
    if (!folder) {
      throw new Error(`Folder '${folderRef}' not found`);
    }
  }
}

/**
 * The diagram half of the sketch pipeline, shared by mintSketch and update_sketch so
 * the two can't drift: lower the diagram kinds (sequence / gantt / swimlanes / auto
 * layout — the SAME kernel lowering mint_diagram runs), resolve grid `cell`
 * placements to concrete x/y/w/h, wrap boundaries, then Rendrant. A lowering whose
 * marks the manifest already carries (a stored row sent back, or patched) is skipped
 * rather than stacked twice.
 */
function expandDiagramManifest(manifest) {
  const skip = loweredDiagramKinds(manifest);
  let working;
  try {
    working = lowerDiagramKinds(manifest, { skip });
  } catch (err) {
    throw new Error(`Invalid manifest: ${err.message} — manifest manual: semantic_search({ kinds: ['sketch_vocab'], query: '<your kind or ask>' }); read a card in full via get_sketch_vocab({ id }).`);
  }
  try {
    // expandBoundaries runs after grid resolution (it wraps stations by their
    // resolved coords) and before Rendrant (boundary marks are inert to it).
    const gridded = expandGridLayout(working);
    return expandNeoRembrandt(withConstellationGrid(skip.has('boundaries') ? gridded : expandBoundaries(gridded)));
  } catch (err) {
    throw new Error(`Rendrant expansion error: ${err.message}`);
  }
}

/**
 * Validate + persist a sketch, returning { ok, ref, url }. Shared by the
 * create_sketch MCP tool AND the plan-mode / research-mode auto-mint path
 * (which derives a manifest deterministically, then persists it here). Keeping
 * the "how a sketch is stored" logic in one place means the derived-sketch
 * callers get the same validation + ref + URL shape as a hand-authored one.
 */
function newHouseSeed(m, ref) {
  if (m?.kind !== 'floorplan' || m.seed !== undefined) return m;
  return { ...m, seed: newSeedOf(ref) };
}

/** A new row's own seed: from its ref when the caller names one (the same ref, the same seed), else at random. */
function newSeedOf(ref) {
  if (typeof ref === 'string' && ref) {
    let h = 0x811c9dc5;
    for (let i = 0; i < ref.length; i += 1) { h ^= ref.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return (h % 2147483646) + 1;
  }
  return randomInt(1, 2147483647);
}

/** A geocube's trail (or micro-town, or micro-city) draws its own seed as a new house does, so no two mints lay the same island or
 * street (era/geocube.js). A seed written is kept, and a row already one keeps what it renders from. */
const SEEDED_SHOWS = ['trail', 'path', 'town', 'city'];
function newTrailSeed(m, ref, existing) {
  if (m?.kind !== 'geocube' || !SEEDED_SHOWS.includes(m.show) || m.seed !== undefined) return m;
  if (existing?.kind === 'geocube' && existing.show === m.show) return m;
  return { ...m, seed: newSeedOf(ref) };
}

/** A scene asked in words (the geocube kind's `words`): read into its keys (gameworld/scene-words.js), each one the
 * recipe does not write itself. On an edit, new words read again: a key the edit left as the words had written it is
 * the new words', one the edit changed is the edit's. The same words are not read again: the keys stand as edited. */
const SCENE_KEYS = ['cube', 'show', 'hour', 'clouds', 'trail', 'camera'];
function expandSceneWords(m, existing) {
  if (m?.kind !== 'geocube' || m.words === undefined) return m;
  if (existing?.kind === 'geocube' && existing.words === m.words) return m;
  let S;
  try { S = sceneOfWords(m.words, { seed: Number.isInteger(m.seed) ? m.seed : 1 }); } catch (err) { throw new Error(`Invalid world manifest (kind 'geocube'): ${err.message}`); }
  const prior = existing?.kind === 'geocube' && existing.words !== undefined ? existing : null;
  const out = { ...m, brief: S.brief };
  // Re-read only a word-derived treatment. Keep hand-edited role maps,
  // portraits and explicit opt-outs across changes of place or time.
  const previous = prior?.vexar && sceneOfWords(prior.words).vexar;
  if (m.vexar === undefined || (previous && JSON.stringify(previous) === JSON.stringify(m.vexar))) {
    if (S.vexar) out.vexar = S.vexar;
    else delete out.vexar;
  }
  for (const k of SCENE_KEYS) {
    const edited = m[k] !== undefined && !(prior && JSON.stringify(prior[k]) === JSON.stringify(m[k]));
    if (edited) continue;
    if (S[k] !== undefined) out[k] = S[k]; else delete out[k];
  }
  // (the same cube read again keeps the colours it was stamped with: a word that changes the land does not re-roll them)
  const fromOf = (c) => (typeof c === 'string' ? c : c?.from);
  if (prior?.cube?.palette !== undefined && out.cube === S.cube && fromOf(S.cube) === fromOf(prior.cube)) out.cube = { ...(typeof S.cube === 'string' ? { from: S.cube } : S.cube), palette: prior.cube.palette };
  return out;
}

/** A HOUSE'S GATE (kind 'floorplan'): its stamps and its refusals, at mint and on every update_sketch of its manifest.
 * At mint (`was` null) each stamp fills what the recipe leaves out. On an update a stamp fills only what the stored row
 * carried (`was`), so a row minted before a stamp keeps its bytes, and a purpose the row's level derived is derived
 * again from the new recipe (a level added makes it a game's, taken away a show's); a purpose the edit names stands. */
function houseGate(m0, was = null) {
  let m = m0;
  const stamps = (k) => !was || was[k] !== undefined;
  if (was && m.purpose !== undefined && m.purpose === was.purpose && was.purpose === purposeAtMint({ ...was, purpose: undefined })) {
    const { purpose: _p, ...rest } = m; m = rest;
  }
  if (m.style === undefined && stamps('style')) m = { ...m, style: 'auto' };
  else houseStyleOpts(m.style, '', undefined);   // an unknown style refuses, naming the families
  // and varied: each room arranged from the house seed (`layout: 'varied'`), its furniture composed in the style's
  // language once it is furnished (`furnishing: 'composed'`). `layout: null` / `furnishing: null` opt out.
  if (m.layout === undefined && stamps('layout')) m = { ...m, layout: 'varied' };
  // and for something (era/compose-purpose.js): a level is a game's, built readable within its allowance; a house a
  // show's, every piece at its best. Stamped, so a row minted before purposes is built as it was
  if (m.purpose !== undefined || stamps('purpose')) m = { ...m, purpose: purposeAtMint(m) };
  allowanceOf(m);   // a malformed allowance refuses here, naming what it is
  // and a home's look (floorplan-styles.js HOME_WINDOWS): its windows from its tradition, never a workshop's steel
  // grid; stamped, so every house minted before keeps its windows
  if (m.houseLook === undefined && stamps('houseLook')) m = { ...m, houseLook: 2 };
  readLook(m.houseLook);
  // a house's own north (home-windows.js): a malformed compass refuses here, naming what it is
  if (m.compass !== undefined) compassOf({ compass: m.compass });
  // and its form (house-forms.js): a townhouse or a block, its party walls, and a footprint that holds its stair and
  // rooms (at the tallest storey a house style raises); a bad one refuses here, not first at /world
  const form = readForm(m);
  if (form !== 'detached') {
    const fp = FORM_FOOTPRINT[form], rise = FORM_MAX_RISE;
    const errs = formErrors(form, { width: m.width ?? fp.width, height: m.height ?? fp.height, rise, stairWidth: stairWidthOf(m.stairs) });
    if (errs.length) throw new Error(`Invalid manifest: form: ${errs.join('; ')}`);
  }
  if (m.furnishing === undefined && stamps('furnishing')) m = { ...m, furnishing: 'composed' };
  // A composed room takes role overrides. Check them before either write, as the renderer does.
  if (m.furnishing === 'composed' || m.furnishing === 'fitted') {
    const rooms = Array.isArray(m.rooms) ? m.rooms : [];
    if (m.furnitureLanguage != null || m.furniture != null || rooms.some(r => r?.furniture != null)) {
      const style = houseStyleOpts(m.style, houseStyleKey(m), m.view, homeLook(m));
      const errors = composedFurnishingErrors({ ...style, ...m }, rooms);
      if (errors.length) throw new Error(`Invalid manifest: composed furnishing:\n- ${errors.join('\n- ')}\nFor freely placed blocks use create_sketch with kind "greybox".`);
    }
  }
  // and finished: its doors, windows, floors and walls drawn by the style's roll with its other picks
  // (`finishes: 'auto'`, floorplan-styles.js); `finishes: null` opts out
  if (m.finishes === undefined && stamps('finishes') && m.style != null && m.style !== false) m = { ...m, finishes: 'auto' };
  // metal cladding and roof sheet (metal-surfaces S5): a bad spec refuses here, naming the metals, not first at /world
  const roofMetal = m.roof && typeof m.roof === 'object' ? m.roof.metal : null;
  for (const [k, v] of [['facadeMetal', m.facadeMetal], ['roofMetal', m.roofMetal], ['roof.metal', roofMetal]]) {
    if (v == null) continue; const e = metalSurfaceError(v); if (e) throw new Error(`Invalid manifest: ${k}: ${e}`);
  }
  // a metal roof sheet needs a roof that wears one: the manifest's own roof, else the one its house style draws for
  // the exterior, its family by the house's look, tradition and form as the render rolls it (floorplan-styles.js homeLook;
  // floorplan-structure's roofSpec reads them the same way); a flat deck, or no roof, would drop it
  if (m.roofMetal != null || roofMetal != null) {
    const r = m.roof, obj = r && typeof r === 'object';
    const style = obj ? r.style || 'bungalow' : typeof r === 'string' ? r : r === true ? 'bungalow' : r === undefined ? houseStyleOpts(m.style, houseStyleKey(m), 'exterior', homeLook(m)).roof : null;
    const e = style == null ? 'this house has no roof to wear it (roof is off, and its style draws none) — set roof to a pitched style' : roofMetalError(style, { form: obj ? r.form : null });
    if (e) throw new Error(`Invalid manifest: ${m.roofMetal != null ? 'roofMetal' : 'roof.metal'}: ${e}`);
  }
  return m;
}

/** A gameworld manifest read and returned as written, or the reader's refusal. The hero its pages compose (and its
 * motion) is judged by the hero door here, so a page the door would refuse is refused when it is written, not first
 * when a run makes the hero. */
/** Would a gameworld manifest be written as it stands? Throws the reader's refusal (a proposal's gate: design_game vary). */
export function checkGameworldManifest(manifest) { gameworldManifest(manifest); }

function gameworldManifest(manifest) {
  let out;
  try {
    // (the Game Brief read once, at authoring: its mix resolved, its orders laid; gameworld/gmn.js)
    out = normalizeGameworldManifest(stampMegaworld(stampGameBrief(manifest)));
  } catch (err) {
    // (a refusal ends with the card its page is written from: gameworld/routing.js)
    throw new Error(`Invalid manifest: ${withCards(err.message)}`);
  }
  const O = heroOrders(readGameworld(gameworldOf(out)));
  if (O) {
    const spec = O.motion ? applyManifestPatch({ hero: O.mint.args.spec }, O.motion.args.patch).manifest.hero : O.mint.args.spec;
    const errs = validateHeroSpec(spec);
    if (errs.length) throw new Error(`Invalid manifest: the hero the looks and motion pages compose is refused by the hero door:\n - ${errs.join('\n - ')}\n— the pages: characters.hero.looks (body, head, hair, colour, underlayer) and characters.hero.motion; the door's words: get_solid_vocab({ id: 'layered' }) (its hero-* sections).`);
  }
  return out;
}

// a play block, a building's level and the anchors its cues name, checked where they are written (playscape/ui/direction.js
// playErrors, structure/level.js levelErrors, structure/anchors.js anchorErrors): refused at the write in their readers' words, never first at the read or at export
function writeErrors(m) {
  const play = playErrors(m), named = !play.length && m && m.play && typeof m.play === 'object' && !Array.isArray(m.play);
  // (one structure read for both: the level's goal, and the anchors a play block's cues name)
  const read = asksLevel(m) || named ? buildingRead(m) : null;
  return [...play, ...(asksLevel(m) ? levelErrors(m, read) : []), ...(named ? anchorErrors(m, read) : [])];
}

export function mintSketch({ title, manifest: given, ref, folderRef, bucket } = {}) {
  validateSketchIdentity({ title, ref, folderRef, bucket });
  // a tour's narration (exhibit/narration.js): each WAV's path saved as a recording before any gate reads the recipe
  const manifest = stampNarration(given);
  let finalized;
  if (isGameworldKind(manifest?.kind)) {
    // A gameworld (the game book's recipe) bypasses the diagram pipeline: the stored manifest is the recipe as
    // written, read by the gameworld reader, whose teaching errors are the refusal. Its palette is settled here, at
    // authoring time (color-theorist/stamp.js): a new world that names no kit or look gets one rolled for it.
    finalized = gameworldManifest(stampWorldPalette(stampGeocubes(manifest)));
  } else if (isStatesKind(manifest?.kind)) {
    // Prepared states (exhibit/states.js): one exhibit's versions, by ref, checked against the store at mint.
    try {
      finalized = statesManifest(manifest, (r) => SketchRepository.getByRef(r));
    } catch (err) {
      throw new Error(`Invalid manifest: ${err.message} — make them with create_exhibit({ id, states }); manual: get_view_vocab({ id: 'tour' }).`);
    }
  } else if (isGalleryKind(manifest?.kind)) {
    // A gallery (exhibit/gallery.js): exhibits joined as rooms, by ref. Its rooms are checked against the store at
    // mint, so a gallery never names a room that is not there.
    try {
      finalized = galleryManifest(manifest, (r) => SketchRepository.getByRef(r));
    } catch (err) {
      throw new Error(`Invalid manifest: ${err.message} — make one with create_exhibit({ rooms }); manual: get_view_vocab({ id: 'tour' }).`);
    }
  } else if (isMotionComicKind(manifest?.kind)) {
    // Motion comics (the click-gated presentation, motion-comic.plan.md)
    // bypass the diagram pipeline like image-outcomes kinds: the stored
    // manifest is the normalized fold document. Refs and page bubbleZones are
    // resolved against the store at mint — a dangling source or empty zone is
    // a mint error, never a play-time one.
    try {
      finalized = normalizeMotionComicManifest(manifest);
      // Slot placements get concrete rects here (layout × source aspect),
      // pinned into the stored manifest like every other mint-time default.
      finalized = resolveMotionComicLayout(finalized, (r) => SketchRepository.getByRef(r));
      validateMotionComicRefs(finalized, (r) => SketchRepository.getByRef(r));
    } catch (err) {
      // Error-as-drawer: a failed mint points at the kind's manifest manual.
      throw new Error(`Invalid manifest: ${err.message} — manifest manual: get_sketch_vocab({ id: 'motion-comic' }).`);
    }
  } else if (isImageOutcomesKind(manifest?.kind)) {
    // Image-outcomes kinds (director scaffolds for external image
    // generation) bypass the diagram pipeline — no recipe lowering, no
    // Rendrant expansion. The stored manifest is the normalized form so
    // the contract version, depth sort, and defaults are pinned at mint.
    try {
      finalized = normalizeImageOutcomesManifest(resolveCharacterRefs(manifest));
    } catch (err) {
      // Error-as-drawer: the card id IS the kind for the image-outcomes family.
      throw new Error(`Invalid manifest: ${err.message} — manifest manual: get_sketch_vocab({ id: '${manifest?.kind}' }).`);
    }
    // Scene cohesion (load-bearing shared source): when a scene declares no
    // explicit plate style, the plate INHERITS the lead cast clip's style at
    // mint, so the background is painted in the same look as the characters —
    // "background watercolor = character watercolor" by construction, no check.
    if (finalized.kind === KIND_SCENE_MOTION && !finalized.renderBrief) {
      const lead = finalized.cast?.[0];
      // clipRef may be a keyframe SKETCH ref (sk_ or a custom ref) or a forged
      // motion (mo_, not in the sketch store). Look up the sketch; inherit its
      // style when present. A mo_ ref simply resolves to null and is skipped.
      if (lead && !/^mo_/i.test(lead.clipRef)) {
        const clipBrief = SketchRepository.getByRef(lead.clipRef)?.manifest?.renderBrief;
        if (clipBrief) {
          finalized = { ...finalized, renderBrief: clipBrief, plateStyleInheritedFrom: lead.clipRef };
        }
      }
    }
  } else {
  // Lower a recipe-shaped manifest into a drawable one. Recipe shape means
  // `manifest.recipe = { kind: 'architecturalConstruction', style: 'victorian',
  // … }` — typically the terminal call from a `sketch_what_possible` knob-
  // resolution loop. `lowerRecipeManifest` is a no-op for manifests with no
  // `recipe` field, so chart/flow callers are unaffected.
  let working;
  try {
    working = lowerRecipeManifest(manifest);
  } catch (err) {
    throw new Error(`Recipe lowering error: ${err.message}`);
  }
  // A NEW house draws its own seed, so two houses minted from one manifest are two houses. Drawn here at mint and
  // written into the recipe (never at render, which stays pure), before the grader so its best-of-N runs from it:
  // from the ref when the caller names one, else at random. An explicit seed, or a row minted before, keeps its own.
  const seeded = newHouseSeed(expandDiagramManifest(working), ref);
  // ...and, when it leaves its plan to the generator, its program, storeys, footprint and front, drawn from that seed
  // (floorplan-draw.js) and stamped as ordinary knobs, so the program generator builds it and the grader leaves it be
  const drawn = seeded?.kind === 'floorplan' ? drawNewHouse(seeded) : {};
  const drawnHouse = Object.keys(drawn).length ? { ...seeded, ...drawn } : seeded;
  // ...and given the laws a new house is built by (structure/infer.js): a stair to every floor, the livability pass on a
  // stack, a stack for a framed floor. Each fills only a field left out, written as an ordinary value with its reason in
  // `notes.inferred`, so the creator revises it like any other; before the grader, so the grade judges the house built.
  const expanded = drawnHouse?.kind === 'floorplan' ? inferHouse(drawnHouse).manifest : drawnHouse;
  // House plans are graded + auto-improved at authoring time (a no-op for every other kind):
  // pick the best-scoring seed / cut a door into a stranded room. The grade itself is NOT
  // stored: it is derived, `gradeFloorplanManifest` recomputes it from the recipe on demand,
  // and storing it made the manifest hash move when the grader did (the lounge carried two
  // hashes for one room, 2026-09-08). The render path stays pure (it just regenerates this
  // manifest). Grading must never block minting, so fall back on any error.
  finalized = expanded;
  try {
    const { quality: _grade, ...improved } = improveFloorplanManifest(expanded);   // grade computed for selection, never stored
    finalized = improved;
  } catch {
    finalized = expanded;
  }
  // A NEW house is styled: `style: 'auto'` draws a seeded family and variant (siding / brick /
  // modern / tofu / mission — floorplan-styles.js). Stamped here at mint, never at render, so
  // every row minted before styles keeps its bytes; `style: null` opts a new house out.
  if (finalized?.kind === 'floorplan') finalized = houseGate(finalized);

  const { ok, errors } = validateSketchManifest(finalized);
  // a store's card is graded at the door too (the validator's named errors), not first at /world
  if (ok && finalized?.kind === 'store') errors.push(...validateStoreManifest(finalized));
  // a house's framing, drainage, roof covering and furnishing likewise (the render falls back on a bad name silently)
  if (ok) errors.push(...validateHouseConstruction(finalized));
  if (ok) errors.push(...writeErrors(finalized));
  if (!ok || errors.length) {
    // Error-as-drawer (pointer discipline): a bare validator string leaves the
    // agent guessing which drawer resolves it — name the read explicitly.
    throw new Error(
      `Invalid manifest:\n - ${errors.join('\n - ')}\n`
      + `— manifest manual: semantic_search({ kinds: ['sketch_vocab'], query: '<your kind or ask>' }); read a card in full via get_sketch_vocab({ id }).`,
    );
  }
  }

  return persistSketch({ title, manifest: finalized, ref, folderRef, bucket });
}

function persistSketch({ title, manifest: given, ref, folderRef, bucket }) {
  // every mint passes here (a world restored by create_sketch too): an exhibit's sign-off is stamped as it is stored
  const manifest = stampBrief(given);
  const sketch = SketchRepository.create({ title, manifest, ref, folderRef: folderRef ?? null, bucket: bucket ?? null });
  // a house reads out from the recipe as stored (after the mint's draw and laws): its design, the steps open from here,
  // and the fields the mint inferred (their reasons ride notes.inferred)
  const read = buildingRead(manifest);
  const design = houseDesignReadout(manifest, read);
  const next = buildingNext(manifest, read);
  const inferred = read && Array.isArray(manifest.notes?.inferred) ? manifest.notes.inferred.map((x) => x.field) : null;

  // Most sketches minted here are diagrams/illustrations (cheap on-demand SVG),
  // but a world/scene-kind manifest can arrive via create_sketch / the POST API
  // / "save as new". warmScenePng no-ops unless the kind renders heavy 3D.
  warmScenePng(sketch);

  return {
    ok: true,
    ref: sketch.ref,
    url: `/sketches/${encodeURIComponent(sketch.ref)}`,
    // a room (one space) or a house, said in every reply; a house says what it lacks to be a home; a store, restaurant
    // or mall says its occupancy and its program's grade
    ...buildingSays(read),
    // a building that is a level or plays: the rooms, doorways and pieces its cues may name (structure/anchors.js)
    ...(() => { const a = anchorsSaid(manifest, read); return a ? { anchors: a } : {}; })(),
    ...programSays(sketch.manifest),
    // a historic scene's field guide: what the solver chose, the record behind it, the `form` knob for each
    ...(sketch.manifest?.kind === 'historic' ? { guideUrl: `/api/sketches/${encodeURIComponent(sketch.ref)}/bible` } : {}),
    ...(design ? { design } : {}),
    ...(inferred?.length ? { inferred } : {}),
    ...(next ? { next } : {}),
  };
}

/**
 * A stage laid from a program (era/programs.js) says what it laid: the use, its rooms, the way in, the goal, the
 * language that set the heights, and its findings (advisory). Any other recipe says nothing. Never throws.
 */
function programSays(m) {
  if (m?.kind !== 'stage' || m.program === undefined) return {};
  try {
    const P = withProgram(m)._program;
    return { program: { use: P.use, rooms: P.rooms, ...(P.storeys ? { storeys: P.storeys } : {}), entry: P.entry, goal: P.goal, language: `${P.language.id} (storey ${P.language.storeyH} m)`, ...(P.findings.length ? { findings: P.findings.map((f) => f.says) } : {}) } };
  } catch { return {}; }
}

/**
 * A house's design considerations, measured (floorplan-design.js) and read out for the agent: advisory, never a
 * refusal (the house is the operator's). Only the findings travel, with the rules they were measured against and the
 * next move; a single-floor plan or any other kind reads nothing. Never throws.
 */
function houseDesignReadout(manifest, read = null) {
  let d;
  try { d = assessHouseManifest(manifest); } catch { return null; }
  if (!d) return null;
  // the stair clearance beside the walkway: furniture within it of a flight, its landing or the well (structure/open.js)
  const clearance = buildingClearance(read);
  const clearanceNext = clearance && !clearance.ok
    ? (manifest.design && manifest.design.clearance
      ? "the clearance could not be kept in this room: move the piece (rooms[].items), widen the house, or accept it with design.waive: ['stair-clearance:<room>']"
      : `design.clearance: true keeps furniture ${clearance.clearIn} in off the flight, landing and well — update_sketch({ ref, patch: [{ op: 'set', path: '/design/clearance', value: true }] })`)
    : null;
  const repairing = manifest.design && manifest.design.repair;
  // the repair joins the design the house already names (its tradition, a passage), never replaces it
  const repairPatch = manifest.design && typeof manifest.design === 'object'
    ? "{ op: 'set', path: '/design/repair', value: true }"
    : "{ op: 'set', path: '/design', value: { repair: true } }";
  // a house that is not a home (no kitchen, bathroom or bedroom) is never ok, whatever its walkways
  const home = read?.dwelling ? { ok: !read.dwelling.missing.length, ...(read.dwelling.missing.length ? { missing: read.dwelling.missing } : {}) } : null;
  return {
    ok: d.ok && (!home || home.ok) && (!clearance || clearance.ok),
    ...(home ? { home } : {}),
    tradition: d.tradition,
    rules: d.rules,
    ...(d.findings.length ? { findings: d.findings.slice(0, 8), ...(d.findings.length > 8 ? { more: d.findings.length - 8 } : {}) } : {}),
    ...(clearance ? { clearance: clearanceNext ? { ...clearance, next: clearanceNext } : clearance } : {}),
    ...(!d.ok ? { next: repairing
      ? 'repair could not make the room within this footprint: widen the house (width/height), try another seed, or author the storey with levels[i].rooms and place the stair with stairs[].'
      : `design: { repair: true } sizes the upstairs hall and the stair's core to keep the passage — update_sketch({ ref, patch: [${repairPatch}] }); or author the storey with levels[i].rooms.` } : {}),
  };
}

// The painted kinds (image-outcome, sequential-art, …) are finished by an image generator through
// the render handoff; the Claude plugin profile leaves them out (lib/mcp/plugin-profile.js).
function refusePaintedKind(tool, manifest) {
  const kind = manifest?.kind;
  if (PLUGIN_PROFILE_HIDDEN_SKETCH_KINDS.includes(kind) && pluginProfileActive()) {
    throw new Error(pluginProfileNotice(`${tool} kind '${kind}'`));
  }
}

function isWorldRecipe(manifest) {
  return typeof manifest?.kind === 'string' && Object.hasOwn(WORLD_KINDS, manifest.kind)
    && manifest.kind !== 'floorplan' && manifest.kind !== 'restaurant';
}

// Creation from an exported world recipe pays the same gates as a whole-manifest edit.
// This does not reinterpret it as authoring knobs or import assets from another filesystem.
// An interior over a room described in words: the floor plan first. Its house section is drafted (interior/section.js),
// the interior compiled against the draft (so a bad recipe mints nothing), the house minted as a house row of its own,
// and the interior pointed at it and at its room.
function mintInteriorSection(manifest, title) {
  const drafted = draftSection(manifest.house.section);
  compileInterior({ ...manifest, house: drafted.house, room: manifest.room ?? drafted.glyph }, drafted.house);
  const minted = mintSketch({ title: `${title || 'room'} · house`, manifest: drafted.house });
  const stored = SketchRepository.getByRef(minted.ref)?.manifest || drafted.house;
  const r = drafted.rect;
  const card = readStructure(stored).rooms.find((x) => Math.abs(x.rect.x - r.x) < 0.05 && Math.abs(x.rect.y - r.y) < 0.05 && Math.abs(x.rect.w - r.w) < 0.05 && Math.abs(x.rect.h - r.h) < 0.05);
  return { ...manifest, house: minted.ref, room: card ? card.tag : (manifest.room ?? drafted.glyph) };
}

async function prepareWorldRecipe({ manifest, ref, title, existingSketch, patch, touched = new Set(), readout = 'full', restore = false, solveOps = [] }) {
  if (manifest.kind === 'interior' && manifest.house && typeof manifest.house === 'object' && manifest.house.section) {
    try { manifest = mintInteriorSection(manifest, title ?? existingSketch?.title); } catch (err) { throw new Error(`Invalid world manifest (kind 'interior'): ${err.message}`); }
  }
  // a room stage's art direction (era/art-direction.js): 'propose' / 'auto' and any item sent back ('reroll') are
  // rolled here, at authoring time, and stored as numbers; the build only ever reads numbers
  // (an art palette or a tone given a palette spec, `{ from }`, solved into their ramps first: color-theorist)
  manifest = resolveArt(resolveArtPalette(resolveTonePalette(resolveStagePalette(manifest))));
  // a composed interior's intent (era/compose.js): read into its axes here and stored; the build reads the axes; its
  // things laid as the default the operator then patches by id (compose-lay.js)
  manifest = resolveProps(resolveCompose(manifest));
  // an interior's palette (color-theorist/stamp.js): rolled for a new room that names no style, kept by an edit
  manifest = stampTerrainPalette(stampLookPalette(stampInteriorPalette(manifest, existingSketch?.manifest ?? null)));
  // a scene asked in words (gameworld/scene-words.js): its words read into the geocube kind's keys here, at authoring
  // time, before its cube's palette is stamped; the build reads the keys
  manifest = expandSceneWords(manifest, existingSketch?.manifest ?? null);
  // every geocube it names given its palette's seed: the color theorist decides a cube's colours; a cube an edit
  // leaves as it was is left (color-theorist/stamp.js)
  manifest = stampGeocubes(manifest, existingSketch?.manifest ?? null);
  // a new world that builds is solid (era/solid.js: no flat building polygons); an edit or a restore keeps the row's own
  if (!existingSketch && !restore) manifest = stampSolid(manifest);
  // a new geocube scene is drawn in the form render, gen-7 (era/geocube.js stampSceneEra: new is no seed yet, so a scene
  // restored from its export keeps its era); an edit keeps the row's
  if (!existingSketch) manifest = stampSceneEra(manifest);
  // and a new glyph map, its cube read in gen-7 as a new scene's is (era/geocube.js stampMapEra); an edit keeps the row's
  if (!existingSketch) manifest = stampMapEra(manifest);
  // a geocube's trail its own seed, a new island
  manifest = newTrailSeed(manifest, ref ?? existingSketch?.ref, existingSketch?.manifest ?? null);
  // a world's UI direction (playscape/ui/direction.js): the same gate for its play block's UI, filled here and stored
  if (manifest?.taijiFields !== undefined) readWorldTaiji(manifest.taijiFields);
  manifest = resolvePlayUi(manifest);
  // a scene's recorded lines (playscape/ui/scenes.js `voice`): each WAV saved where mojulo keeps its outcomes and timed,
  // so the line's face says it and its page plays it (face-acting/recordings.js bindSceneVoices); none, the same manifest
  manifest = bindSceneVoices(manifest);
  // the gaits an edit authors (a figure's walk, a hero's, a world figure's) are stored by value as they are minted now;
  // a motion the edit left as stored keeps its bytes, and a restore comes back as it was exported (motion-stamp.js)
  if (!restore) manifest = stampAuthoredMotion(manifest, existingSketch?.manifest ?? null);
  // an egocube's sheet (egocube/kind.js) is rolled where it is written and stored by value; a roll left as stored keeps it
  if (manifest?.kind === 'egocube') manifest = rollStored(manifest, existingSketch?.manifest ?? null);
  // a new cast stands its preview's members in the showcases their roles pick (egocube/kind.js LINEUPS); an edit keeps the
  // row's own, so a cast written before stands as it did
  if (!existingSketch && !restore && manifest?.kind === 'egocube' && manifest.cast !== undefined && manifest.lineup === undefined) manifest = { ...manifest, lineup: 'showcase' };
  let nextManifest, workbenchStats, prevWorkbenchStats, scadStats, prevScadStats, layeredStats;
  // World recipes are not stations/marks diagrams (0813 persona sims: the diagram
  // validator demanded viewBox/stations from a world manifest, so iterating a world
  // meant minting near-duplicate refs). Validate by RESOLVING through the world
  // registry — the render contract itself, including the fog/audio/game channels —
  // so an update can't store a world whose /world link then fails. floorplan/
  // restaurant stay on the diagram path: validateSketchManifest kind-dispatches
  // them and improveFloorplanManifest is their established update grader.
  // continuous-guardrails.plan.md G1: the workbench kind (including the code door, which
  // stores kind:'workbench' + program) pays the SAME gates on an edit it paid at mint — the
  // monomer validators, the material whitelist, the closure lint (advisory, rides
  // stats.warnings), the ledger. Before this the checks ran once: the edit path only asked
  // "does it lower", so a bad material or a malformed spec slipped through on iteration.
  if (manifest.kind === 'workbench') {
    // field-exact: an `exact: true` field or cut composes through Manifold, which loads
    // asynchronously; the plan gate below is synchronous, so the kernel is readied here first
    // (the mint handlers do the same). Without it the first edit of an exact row after a
    // restart refused with "the exact kernel is not loaded".
    if (manifestWantsExact(manifest)) await ensureExactKernel();
    try {
      workbenchStats = planWorkbench(manifest).stats;
    } catch (err) {
      throw new Error(`Invalid world manifest (kind 'workbench'): ${err.message}`);
    }
    // A slim readout diffs against the stored recipe's readout: the last edit's stats when
    // this process made it, else one extra plan (it showed in wall_ms — ~2 s at 128 cells).
    if (readout !== 'full' && existingSketch?.manifest?.kind === 'workbench') {
      prevWorkbenchStats = await previousStats(ref, existingSketch.manifest);
    }
  }
  // The rigidity sensor's stored spec (`strength`) is shape-checked on the way in, so measure_solid never meets
  // a malformed one later. Geometry is not needed for this; the reading itself runs in measure_solid.
  if (manifest.strength !== undefined) {
    const errs = strengthSpecErrors(manifest.strength);
    if (errs.length) throw new Error(`strength refused:\n - ${errs.join('\n - ')}`);
  }
  // The scad kind pays planScad's gates on an edit as at mint (the fence, the parts contract,
  // the embedded fields' audit, OpenSCAD's own errors) and hands back its readout; before this
  // an edited scad row re-resolved through the registry but answered with no stats at all.
  if (manifest.kind === 'scad') {
    // A recipe-book part re-writes its program from `/params` (./scad-part.js); a hand edit under `/source` detaches it.
    if (manifest.part !== undefined && !restore) {
      try {
        ({ manifest } = await expandPartManifest(manifest, { touched, patch }));
      } catch (err) {
        throw new Error(`Invalid world manifest (kind 'scad'): ${err.message}`);
      }
    }
    try {
      scadStats = (await planScad(manifest)).stats;
    } catch (err) {
      throw new Error(`Invalid world manifest (kind 'scad'): ${err.message}`);
    }
    if (readout !== 'full' && existingSketch?.manifest?.kind === 'scad') {
      prevScadStats = await previousStats(ref, existingSketch.manifest);
    }
  }
  // The layered kind pays planLayered's gates on an edit as at mint (compile, per-part closure, the rig
  // gates) and re-stamps its ledger. A row minted through the PLAN door carries `plan` beside `recipe`:
  // a whole-manifest replacement or a patch under `/plan` re-expands the recipe from the plan (the plan
  // is the authoring record); a patch under `/dials` or `/recipe` leaves the plan alone.
  // A row minted through the HERO door carries `hero` one level above: a patch under `/hero` (or a whole replacement
  // carrying `hero`) regenerates the PLAN from it, then the recipe — and says in the readout when that replaced hand
  // edits made under `/plan` since the last regeneration. A `/plan` patch keeps `hero` as the record of origin.
  // A restore (create_sketch with an exported recipe) keeps the most-derived layer it carries and regenerates
  // only what is missing, so hand edits under `/plan` or `/recipe` come back as they were exported.
  if (manifest.kind === 'layered') {
    const under = (root) => patch === undefined || [...touched].some((t) => String(t) === root || String(t).startsWith(`${root}/`));
    const heroTouched = !!manifest.hero && (restore ? !manifest.plan : under('/hero'));
    // a creature's level (`/geocube`) dresses its recipe as its plan does: either re-expands it
    const planTouched = restore ? !!manifest.plan && !manifest.recipe : under('/plan') || (!manifest.hero && !!manifest.plan && under('/geocube'));
    const heroWarnings = [];
    let strokeWarnings = [];
    try {
      const unexpanded = manifest;
      if (heroTouched) {
        // the door's own form check on the patched record (a word the generator never reads, a palette colour, would
        // otherwise pass silently)
        const heroErrs = validateHeroSpec(manifest.hero); if (heroErrs.length) throw new Error(`hero refused:\n - ${heroErrs.join('\n - ')}`);
        const prev = existingSketch?.manifest;
        // a named hero's name is its own on this machine: an edit that names it, or renames it, is held to that
        if (manifest.hero.name && manifest.hero.name !== prev?.hero?.name) assertHeroNameFree(manifest.hero.name, existingSketch?.ref ?? ref);
        if (prev?.hero && prev.plan && JSON.stringify(prev.plan) !== JSON.stringify(heroPlanOf(prev.hero))) heroWarnings.push('the stored plan differs from what the hero generates now (hand-edited under /plan, or the hero\'s generator changed since it was stored); this /hero edit regenerated the plan and replaced it (a layered row keeps no revisions, so the old plan is not archived)');
        manifest = expandLayeredManifest(manifest, { from: 'hero' });
      } else if (manifest.plan && planTouched) manifest = expandLayeredManifest(manifest, { from: 'plan' });
      // a regeneration rebuilds the recipe whole: the strips and brush dials drawn strokes made ride over where they land
      if (manifest !== unexpanded) ({ manifest, warnings: strokeWarnings } = carryStrokeWork(unexpanded, manifest));
      // the character light (`toon.light`) refuses by field on an edit as at mint, instead of being dropped at read
      const lightErrs = under('/toon') && manifest.toon && typeof manifest.toon === 'object' ? toonLightErrors(manifest.toon.light) : [];
      if (lightErrs.length) throw new Error(`toon refused:\n - ${lightErrs.join('\n - ')}`);
      // the bake stack (surface-bake.js) refuses by word on an edit as at mint
      const bakeErrs = under('/bake') ? validateBake(manifest.bake) : [];
      if (bakeErrs.length) throw new Error(`bake refused:\n - ${bakeErrs.join('\n - ')}`);
      const fieldErrs = under('/fieldPaint') ? validateFieldPaint(manifest.fieldPaint) : [];
      if (fieldErrs.length) throw new Error(`fieldPaint refused:\n - ${fieldErrs.join('\n - ')}`);
      let planned = planLayered(manifest);
      // strokes (layered-strokes.js): validate, record each new stroke's camera, run the `solve` ops against the
      // compiled mesh (a solve that moved a dial re-plans), then re-resolve every stroke into the ledger
      manifest = prepareStrokes(manifest, planned.mesh);
      // the solves are the patch's tail (splitSolveOps), so their refusals name their own patch index
      const solves = applySolves(manifest, planned.mesh, solveOps, Array.isArray(patch) ? patch.length - solveOps.length : 0);
      manifest = solves.manifest; if (solves.dialsChanged) planned = planLayered(manifest);
      layeredStats = planned.stats;
      const strokeLedger = strokesLedger(manifest, planned.mesh);
      if (strokeLedger) layeredStats = { ...layeredStats, strokes: strokeLedger, ...(solves.solved.length ? { solved: solves.solved } : {}), ...(strokeWarnings.length ? { warnings: strokeWarnings } : {}), ledger: { ...layeredStats.ledger, strokes: strokeLedger } };
      if (manifest.hero) layeredStats = { ...layeredStats, hero: heroReadout(manifest.hero, manifest.plan, layeredStats, heroWarnings, { mesh: planned.mesh, recipe: manifest.recipe }) };
    } catch (err) {
      throw new Error(`Invalid world manifest (kind 'layered'): ${err.message}`);
    }
  }
  // a condo-complex's `furnishing` is checked by name, as a floorplan's is (the render reads any other value as none)
  const houseErrors = validateHouseConstruction(manifest);
  if (houseErrors.length) throw new Error(`Invalid world manifest (kind '${manifest.kind}'): ${houseErrors.join('; ')}`);
  // any world's `entities` are controllable bodies: a type the page does not draw is refused, as compose_world refuses it
  const bodyErrors = bodyTypeErrors(manifest.entities);
  if (bodyErrors.length) throw new Error(`Invalid world manifest (kind '${manifest.kind}'): ${bodyErrors.join('; ')}`);
  // its play block in its reader's words, before the resolve below meets it deep in the build (its level the resolve lowers)
  const playErrs = playErrors(manifest);
  if (!playErrs.length && manifest.play && typeof manifest.play === 'object' && !Array.isArray(manifest.play)) playErrs.push(...anchorErrors(manifest, buildingRead(manifest)));
  if (playErrs.length) throw new Error(`Invalid world manifest (kind '${manifest.kind}'): ${playErrs.join('; ')}`);
  try {
    await resolveWorldScene({ ref, title: title ?? existingSketch?.title ?? 'world', manifest });
  } catch (err) {
    throw new Error(`Invalid world manifest (kind '${manifest.kind}'): ${err.message}`);
  }
  // G6: the ledger travels — re-stamped on every edit from THIS plan, never copied forward.
  nextManifest = workbenchStats ? { ...manifest, ledger: persistedLedger(workbenchStats.ledger) }
    : scadStats ? { ...manifest, ledger: persistedScadLedger(scadStats.ledger) }
      : layeredStats ? { ...manifest, ledger: persistedLayeredLedger(layeredStats.ledger) }
        : manifest;
  return { nextManifest, workbenchStats, prevWorkbenchStats, scadStats, prevScadStats, layeredStats };
}

export async function createSketchHandler(input) {
  if (!input || typeof input !== 'object') {
    throw new Error('create_sketch requires { title, manifest }');
  }
  refusePaintedKind('create_sketch', input.manifest);
  const {
    title,
    manifest: given,
    ref,
    folder_ref: folderRef,
    bucket,
    preload,
    preloadMetadata,
  } = input;
  // a tour's narration (exhibit/narration.js): each WAV's path saved as a recording before any gate reads the recipe
  const manifest = stampNarration(given);
  // create_sketch takes a fully-authored manifest, so preload is purely an
  // echo back so the agent can confirm the prior context it composed
  // against. No prepending — the manifest IS the answer. preloadMetadata is
  // a free-form note slot the agent uses to record what it carried forward
  // and why; we round-trip it without interpreting. When `preload` is the
  // labeled-array form, the response mirrors the array shape under the same
  // key and `preloadMetadata` is folded into the first entry's note slot
  // (only for the unlabeled single-string form does the top-level metadata
  // make sense). The echo names each prior and never carries its manifest: the
  // agent composed against it before this call, so the body would only ride the
  // context back for nothing (up to PRELOAD_MAX_ITEMS whole manifests). Same
  // shape as the polygonizer handoff's echo.
  const priors = resolvePreloads(preload);
  let result;
  if (isWorldRecipe(manifest)) {
    validateSketchIdentity({ title, ref, folderRef, bucket });
    const { nextManifest } = await prepareWorldRecipe({ manifest, ref, title, restore: true });
    result = persistSketch({ title, manifest: nextManifest, ref, folderRef, bucket });
  } else {
    // A house minted here answers with the same readout as through mint_building (its next steps among it).
    result = mintSketch({ title, manifest, ref, folderRef, bucket });
  }
  if (priors) {
    if (!Array.isArray(preload)) {
      const [only] = priors;
      result.preload = {
        ref: only.ref,
        title: only.title,
        metadata: preloadMetadata ?? null,
      };
    } else {
      result.preload = priors.map((p) => ({
        ref: p.ref,
        title: p.title,
        as: p.as,
        note: p.note,
      }));
    }
  }
  return result;
}

// update-sketch-patch: what an edit hands back. `full` is the whole planWorkbench block (the
// default for a `manifest` replacement, so every existing caller sees what it saw); `changed`
// (the default for a `patch`) is the parts the edit touched or moved plus the NEW warnings;
// `summary` is the counts and the ledger with no parts at all.
const READOUTS = Object.freeze(['changed', 'summary', 'full']);
const KEY_OF_KIND = Object.fromEntries(Object.entries(MONOMER_KIND_OF_KEY).map(([k, v]) => [v, k]));

// The previous readout, by ref, so an iterating session pays ONE plan per edit instead of two:
// the stats this edit computed are the "previous" stats of the next one as long as the stored
// row is still the manifest they were measured on. In-process and bounded; a miss replans.
const PREV_STATS_CACHE = new Map();
const PREV_STATS_CACHE_MAX = 32;
function rememberStats(ref, manifest, stats) {
  PREV_STATS_CACHE.delete(ref);
  PREV_STATS_CACHE.set(ref, { json: JSON.stringify(manifest), stats });
  if (PREV_STATS_CACHE.size > PREV_STATS_CACHE_MAX) PREV_STATS_CACHE.delete(PREV_STATS_CACHE.keys().next().value);
}
async function previousStats(ref, manifest) {
  const hit = PREV_STATS_CACHE.get(ref);
  if (hit && hit.json === JSON.stringify(manifest)) return hit.stats;
  try {
    // the scad kind's readout is planScad's (memoised by source hash, so a miss re-meshes nothing)
    if (manifest?.kind === 'scad') return (await planScad(manifest)).stats;
    const { stats } = planWorkbench(manifest);
    return stats;
  } catch {
    return null;
  }
}

// The scad kind's `changed` readout: parts are OpenSCAD render groups keyed by NAME (there is
// no monomer slot), a part is reported when it is new, when its bounds / faces / colour count /
// closure moved, or when the patch named it (`/parts/<name>`); a `/source` or `/fn` edit
// re-renders everything and the shape diff says what actually moved. Warnings and OpenSCAD's
// own log lines that already stood are folded into one line, as on the workbench.
function slimScadReadout(stats, prevStats, { readout, touched, archivedRev }) {
  if (!stats || readout === 'full') return stats;
  const { parts, warnings, log, ...rest } = stats;
  if (readout === 'summary') return { ...rest, readout: 'summary', ...(warnings ? { warnings } : {}), ...(log ? { log } : {}) };
  const shape = (p) => JSON.stringify([p.size, p.base, p.top, p.faces, p.colours, p.open ?? null]);
  const prev = new Map((prevStats?.parts || []).map((p) => [p.name, p]));
  const changed = (parts || []).filter((p) => {
    const q = prev.get(p.name);
    return !q || shape(p) !== shape(q) || touched.has(`/parts/${p.name}`);
  });
  const present = new Set((parts || []).map((p) => p.name));
  const removed = [...prev.keys()].filter((k) => !present.has(k));
  const fold = (now, before) => {
    const seen = new Set(before || []);
    const fresh = (now || []).filter((w) => !seen.has(w));
    const unchanged = (now || []).length - fresh.length;
    return [...fresh, ...(unchanged ? [`${unchanged} line${unchanged === 1 ? '' : 's'} unchanged from ${archivedRev ? `rev ${archivedRev}` : 'the previous revision'}`] : [])];
  };
  const wLines = fold(warnings, prevStats?.warnings);
  const lLines = fold(log, prevStats?.log);
  return {
    ...rest,
    readout: 'changed',
    parts_total: (parts || []).length,
    parts: changed,
    ...(removed.length ? { removed } : {}),
    ...(wLines.length ? { warnings: wLines } : {}),
    ...(lLines.length ? { log: lLines } : {}),
  };
}

// A monomer a cut consumes reads out as the CUT's part (parts-booleans B1), so touching an operand
// or the body must surface that part: map touched ids through `cuts` to the emitted field's id.
function touchedCuts(manifest, touched) {
  const out = new Set();
  for (const c of Array.isArray(manifest?.cuts) ? manifest.cuts : []) {
    if (!c || typeof c !== 'object') continue;
    const names = [c.from, ...(Array.isArray(c.subtract) ? c.subtract : []), ...(Array.isArray(c.intersect) ? c.intersect : [])];
    if (names.some((n) => touched.has(n))) out.add(c.id || `cut:${c.from}`);
  }
  return out;
}

function slimReadout(stats, prevStats, { readout, touched, cuts, archivedRev }) {
  if (!stats || readout === 'full') return stats;
  const { parts, warnings, ...rest } = stats;
  if (readout === 'summary') return { ...rest, readout: 'summary', ...(warnings ? { warnings } : {}) };
  // `changed`: match parts across revisions by id when the monomer has one, else by slot in its
  // kind. A part is reported when it is new, when its bounds or closure audit moved (a neighbour
  // removed by the patch shifts what it sits on), or when the patch named it.
  const keyOf = (p) => (p.id ? `id:${p.id}` : `${p.kind}[${p.index}]`);
  const shape = (p) => JSON.stringify([p.size, p.base, p.top, p.open ?? null, p.faces ?? null]);
  const prev = new Map((prevStats?.parts || []).map((p) => [keyOf(p), p]));
  const named = (p) => (p.id && touched.has(p.id)) || (p.cut && cuts.has(p.cut)) || touched.has(`/${KEY_OF_KIND[p.kind]}/${p.index}`);
  const changed = (parts || []).filter((p) => {
    const q = prev.get(keyOf(p));
    return !q || shape(p) !== shape(q) || named(p);
  });
  const present = new Set((parts || []).map(keyOf));
  const removed = [...prev.keys()].filter((k) => !present.has(k)).map((k) => k.replace(/^id:/, ''));
  const prevWarnings = new Set(prevStats?.warnings || []);
  const fresh = (warnings || []).filter((w) => !prevWarnings.has(w));
  const unchanged = (warnings || []).length - fresh.length;
  const lines = [
    ...fresh,
    ...(unchanged ? [`${unchanged} warning${unchanged === 1 ? '' : 's'} unchanged from ${archivedRev ? `rev ${archivedRev}` : 'the previous revision'}`] : []),
  ];
  return {
    ...rest,
    readout: 'changed',
    parts_total: (parts || []).length,
    parts: changed,
    ...(removed.length ? { removed } : {}),
    ...(lines.length ? { warnings: lines } : {}),
  };
}

export async function updateSketchHandler(input) {
  return updateSketchWithCommit(input, (write) => write());
}

// A local editor may supply a synchronous transaction around the final writes.
// The public MCP handler never takes a callback from its arguments.
export async function updateSketchWithCommit(input, commit) {
  if (!input || typeof input !== 'object') {
    throw new Error('update_sketch requires { ref, title?, manifest? | patch?, readout?, folder_ref?, note? }');
  }
  const { ref, title, manifest: manifestInput, patch, readout: readoutInput, folder_ref: folderRef, bucket, note } = input;
  if (!ref || typeof ref !== 'string') {
    throw new Error('`ref` is required (string)');
  }
  refusePaintedKind('update_sketch', manifestInput);
  if (note !== undefined && (typeof note !== 'string' || !note.trim())) {
    throw new Error('`note` must be a non-empty string if provided');
  }
  if (patch !== undefined && manifestInput !== undefined) {
    throw new Error('`patch` and `manifest` are exclusive — `patch` edits the stored manifest by part, `manifest` replaces it whole');
  }
  if (patch !== undefined && (!Array.isArray(patch) || !patch.length)) {
    throw new Error("`patch` must be a non-empty array of ops ({ op: 'set' | 'remove' | 'add', … } addressed by monomer `id` or JSON Pointer `path`)");
  }
  if (readoutInput !== undefined && !READOUTS.includes(readoutInput)) {
    throw new Error(`\`readout\` must be one of ${READOUTS.join(' | ')} if provided`);
  }
  const readout = readoutInput ?? (patch !== undefined ? 'changed' : 'full');
  if (title === undefined && manifestInput === undefined && patch === undefined && folderRef === undefined && bucket === undefined) {
    throw new Error('At least one of `title`, `manifest`, `patch`, `folder_ref`, or `bucket` must be provided');
  }
  // Concern bucket override: pin the owning concern, or pass null to drop back
  // to the kind-derived bucket. The sketch is the same primitive either way.
  if (bucket !== undefined && bucket !== null && bucket !== 'diagram' && bucket !== 'illustration') {
    throw new Error("`bucket` must be 'diagram', 'illustration', or null if provided");
  }
  if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
    throw new Error('`title` must be a non-empty string if provided');
  }
  if (folderRef !== undefined && folderRef !== null) {
    if (typeof folderRef !== 'string' || !folderRef) {
      throw new Error('`folder_ref` must be a non-empty string or null if provided');
    }
    const folder = SketchFolderRepository.getByRef(folderRef);
    if (!folder) {
      throw new Error(`Folder '${folderRef}' not found`);
    }
  }

  // Beats guard rail (B9): a beats recipe is not an SVG manifest — routing it
  // through the sketch validator half-works for titles and hard-fails
  // confusingly on manifests. Teach the domain tool instead.
  const existingSketch = SketchRepository.getByRef(ref);
  // Under the Claude plugin profile a painted row (one an npm install on the same home minted) is
  // not edited either, whatever the edit is.
  refusePaintedKind('update_sketch', existingSketch?.manifest);
  if (existingSketch?.manifest && isBeatsKind(existingSketch.manifest.kind)) {
    throw new Error(
      `'${ref}' is a beats artifact (${existingSketch.manifest.kind}) — edit it with `
      + 'update_beats { ref, manifest?, title?, note? } (validated musically, and every edit '
      + 'snapshots a revision). Read it first with get_beats.',
    );
  }
  // Voice guard rail: a voice register is not an SVG manifest either — the
  // sketch validator would mangle it. Re-mint through the domain tool.
  if (existingSketch?.manifest && isVoiceRegisterKind(existingSketch.manifest.kind)) {
    // The Claude plugin profile leaves the voice tools out: name none of them.
    if (pluginProfileActive()) throw new Error(pluginProfileNotice(`Editing the voice register '${ref}'`));
    throw new Error(
      `'${ref}' is a voice register — re-mint a variant with create_voice (read it first `
      + 'with get_voice; the capability manual is get_voice_vocab).',
    );
  }

  // update-sketch-patch: a patch is a cheaper way to author the next manifest — apply it to the
  // stored one here, then fall through to the SAME kind gates a full replacement pays. Nothing
  // below knows the edit arrived as ops; the stored row is the resolved manifest, as always.
  let manifest = manifestInput;
  let touched = new Set();
  let solveOps = [];
  if (patch !== undefined) {
    if (!existingSketch) throw new Error(`No sketch exists at ref '${ref}'`);
    if (!existingSketch.manifest || typeof existingSketch.manifest !== 'object') {
      throw new Error(`'${ref}' has no stored manifest to patch — pass \`manifest\``);
    }
    // a layered row takes `solve` ops too (layered-strokes.js): they come last and run in the layered
    // gate below, after the generic ops, against the compiled mesh
    let rest = patch;
    try {
      if (existingSketch.manifest.kind === 'layered') ({ rest, solves: solveOps } = splitSolveOps(patch));
      if (Array.isArray(rest) && !rest.length && solveOps.length) { manifest = structuredClone(existingSketch.manifest); touched = new Set(); }
      else ({ manifest, touched } = applyManifestPatch(existingSketch.manifest, rest));
    } catch (err) {
      throw new Error(`Invalid patch: ${err.message}`);
    }
    // A patch that sets /kind reaches a painted kind as surely as a full manifest does.
    refusePaintedKind('update_sketch', manifest);
  }

  // a tour's narration (exhibit/narration.js): each WAV's path saved as a recording before any gate reads the recipe
  if (manifest !== undefined) manifest = stampNarration(manifest);
  let nextManifest;
  let gameNote;
  let versusLaws = null;
  let versusFighters = null;
  let workbenchStats = null;
  let layeredStats = null;
  let prevWorkbenchStats = null;
  let scadStats = null;
  let prevScadStats = null;
  if (manifest !== undefined && manifest?.kind === 'game' && manifest.engine === 'versus') {
    // A versus game (a fighter, lib/graph/versus) is its own simulation: no store, no levels to resolve. Its gate is
    // that every fighter is a character from the store (measured, its fight read off its sheet) and compiles (weapon,
    // tunes, own specials), the game names its arenas, and every rule reads.
    const { versusGate } = await import('../../graph/versus/versus-character.js');
    const { ok, errors, laws, fighters } = await versusGate(manifest);
    if (!ok) throw new Error(`Invalid versus game: ${errors.join('; ')}`);
    nextManifest = manifest;
    // each fighter's laws (versus-laws.js): the machine gate's stamp, advice only
    if (laws.length) versusLaws = laws;
    // each fighter's character, and what its sheet chose for the fight and why
    if (fighters?.length) versusFighters = fighters;
  } else if (manifest !== undefined && manifest?.kind === 'game' && manifest.engine === 'tabletop') {
    // A board game (lib/graph/tabletop): no store, no levels. Its gate is that the game compiles and its page is made.
    const { emitTabletopGame } = await import('../../graph/tabletop/tabletop-manifest.js');
    try { emitTabletopGame(manifest); } catch (err) { throw new Error(`Invalid board game: ${err.message}`); }
    nextManifest = manifest;
  } else if (manifest !== undefined && manifest?.kind === 'game' && manifest.engine === 'table-rpg') {
    // A table game (lib/graph/table-rpg): no store, no levels. Its gate is that the module plays and its page is made.
    const { emitTableRpgGame } = await import('../../graph/table-rpg/table-rpg-manifest.js');
    try { emitTableRpgGame(manifest); } catch (err) { throw new Error(`Invalid table game: ${err.message}`); }
    nextManifest = manifest;
  } else if (manifest !== undefined && manifest?.kind === 'game') {
    // Game recipes are not stations/marks diagrams either (edit-3d-recipes.plan.md
    // Phase 1) — the diagram fallback demanded viewBox from a game manifest, so
    // tweaking a level list or difficulty meant re-minting + re-binding project
    // membership. Pay the same STRUCTURAL gate as create_game: schema validation,
    // then resolveGame (every level exists + carries a `game` channel + its
    // contract fits THIS store), then the pure per-level contract dry-run.
    // COMPLETABILITY stays mint-time promotion discipline — evidence rides
    // create_game's audits/auto_audit params, which this generic surface doesn't
    // carry; level refs newly added by the edit are recorded in the result as
    // unaudited instead of silently passing the gate.
    try {
      const { ok, errors } = validateGameManifest(manifest);
      if (!ok) throw new Error(errors.join('; '));
      const levelSrc = (r) => `/api/sketches/${encodeURIComponent(r)}/world`;
      const { manifest: finalized, levels: resolved } = resolveGame(manifest, (r) => SketchRepository.getByRef(r), levelSrc);
      const reports = await Promise.all(resolved.map((lv) => auditLevel({
        ref: lv.ref, store: finalized.store, contract: lv.contract, allowUnaudited: true,
      })));
      const blocked = reports.filter((a) => !a.promotable);
      if (blocked.length) {
        throw new Error(blocked.map((a) => `${a.ref}: ${!a.dryRun.ok ? a.dryRun.errors.join('; ') : a.reason}`).join('\n - '));
      }
      const priorRefs = new Set(
        Array.isArray(existingSketch?.manifest?.levels)
          ? existingSketch.manifest.levels.map((l) => l && l.ref).filter(Boolean)
          : [],
      );
      const added = finalized.levels.map((l) => l.ref).filter((r) => !priorRefs.has(r));
      if (added.length) {
        gameNote = `level(s) added without completability evidence: ${added.join(', ')} — the mint-time gate `
          + '(create_game audits/auto_audit) did not see them; prove each with a forge_motion traversal when it matters.';
      }
      nextManifest = normalizeGameManifest(finalized);
    } catch (err) {
      throw new Error(
        `Invalid game manifest: ${err.message}\n— store-schema manuals: get_game_vocab() `
        + '(slices: character | inventory | party | progression | flags; events: typed-events).',
      );
    }
  } else if (manifest !== undefined && isGameworldKind(manifest?.kind)) {
    // the same gate as at mint; an edit keeps the palette the world had (and never gives an old world one)
    nextManifest = gameworldManifest(stampWorldPalette(stampGeocubes(manifest, existingSketch?.manifest ?? null), existingSketch?.manifest ?? {}));
  } else if (manifest !== undefined && isStatesKind(manifest?.kind)) {
    try {
      nextManifest = statesManifest(manifest, (r) => SketchRepository.getByRef(r));
    } catch (err) {
      throw new Error(`Invalid manifest: ${err.message} — manual: get_view_vocab({ id: 'tour' }).`);
    }
  } else if (manifest !== undefined && isGalleryKind(manifest?.kind)) {
    // the same gate as at mint: its rooms checked against the store
    try {
      nextManifest = galleryManifest(manifest, (r) => SketchRepository.getByRef(r));
    } catch (err) {
      throw new Error(`Invalid manifest: ${err.message} — manual: get_view_vocab({ id: 'tour' }).`);
    }
  } else if (manifest !== undefined && isMotionComicKind(manifest?.kind)) {
    // Same gate as mintSketch — update is the accrete-cheaply surface, so it
    // pays the same normalization + store checks.
    try {
      nextManifest = normalizeMotionComicManifest(manifest);
      nextManifest = resolveMotionComicLayout(nextManifest, (r) => SketchRepository.getByRef(r));
      validateMotionComicRefs(nextManifest, (r) => SketchRepository.getByRef(r));
    } catch (err) {
      // Error-as-drawer: a failed update points at the kind's manifest manual.
      throw new Error(`Invalid manifest: ${err.message} — manifest manual: get_sketch_vocab({ id: 'motion-comic' }).`);
    }
  } else if (manifest !== undefined && isPersonaKind(manifest?.kind)) {
    // a persona (persona/persona.js) is a record, not a diagram: its words checked whole, as at its door
    try {
      nextManifest = { ...(manifest.title ? { title: manifest.title } : {}), ...personaManifest(manifest.persona) };
    } catch (err) {
      throw new Error(`Invalid manifest: ${err.message} — revise a persona with update_character; manual: get_solid_vocab({ id: 'persona' }).`);
    }
  } else if (manifest !== undefined && isImageOutcomesKind(manifest?.kind)) {
    // Image-outcomes kinds skip the diagram pipeline; store the normalized
    // form (same gate as mintSketch).
    try {
      nextManifest = normalizeImageOutcomesManifest(resolveCharacterRefs(manifest));
    } catch (err) {
      // Error-as-drawer: the card id IS the kind for the image-outcomes family.
      throw new Error(`Invalid manifest: ${err.message} — manifest manual: get_sketch_vocab({ id: '${manifest?.kind}' }).`);
    }
  } else if (
    isWorldRecipe(manifest)
  ) {
    ({ nextManifest, workbenchStats, prevWorkbenchStats, scadStats, prevScadStats, layeredStats } =
      await prepareWorldRecipe({ manifest, ref, title, existingSketch, patch, touched, readout, solveOps }));
    if (nextManifest && 'ask' in nextManifest) checkedAsk(nextManifest.ask);   // as at mint; any solid may carry the size of its ask
  } else if (manifest !== undefined) {
    // the same diagram lowering as at mint: sequence / gantt / lanes / boundaries, auto layout
    const expanded = expandDiagramManifest(manifest);
    let finalized = expanded;
    try {
      const { quality: _grade, ...improved } = improveFloorplanManifest(expanded);   // auto-improve floorplans, grade not stored; no-op otherwise
      finalized = improved;
    } catch {
      finalized = expanded;
    }
    // a house's stamps and refusals, as at mint (houseGate), filling only what the stored row carried (a recipe that
    // becomes a house is stamped as a new one)
    if (finalized?.kind === 'floorplan') finalized = houseGate(finalized, existingSketch?.manifest?.kind === 'floorplan' ? existingSketch.manifest : null);
    const { ok, errors } = validateSketchManifest(finalized);
    if (ok) errors.push(...validateHouseConstruction(finalized), ...writeErrors(finalized));   // as at mint
    if (!ok || errors.length) {
      // Error-as-drawer (pointer discipline): same as the mint path.
      throw new Error(
        `Invalid manifest:\n - ${errors.join('\n - ')}\n`
        + `— manifest manual: semantic_search({ kinds: ['sketch_vocab'], query: '<your kind or ask>' }); read a card in full via get_sketch_vocab({ id }).`,
      );
    }
    nextManifest = finalized;
  }

  // G5 (cad-aid C2): the solid kinds keep a revision history. The PREVIOUS manifest is archived
  // before the overwrite — rev 1 is the mint manifest, written lazily at the first edit (no mint
  // site changes); the sketches row stays HEAD, the beats posture verbatim.
  let revision = null;
  const updated = commit(() => {
    if (nextManifest !== undefined && existingSketch?.manifest && REVISIONED_KINDS.has(existingSketch.manifest.kind)) {
      const archived = SketchRevisionRepository.append({ ref, manifest: existingSketch.manifest, note: note ?? null, patch: patch ?? null });
      revision = { archived_rev: archived.rev, head_rev: archived.rev + 1 };
    }
    const updated = SketchRepository.update({
      ref,
      title: title !== undefined ? title.trim() : undefined,
      manifest: stampBrief(nextManifest),
      folderRef,
      bucket,
    });
    if (!updated) {
      throw new Error(`No sketch exists at ref '${ref}'`);
    }
    return updated;
  });
  // A changed manifest is a new PNG cache key, so the previous warm is stale —
  // re-bake in the background off the validated manifest. Title/folder/bucket-
  // only edits don't change the key, so they skip the warm.
  if (nextManifest !== undefined) {
    warmScenePng({ ref: updated.ref, manifest: nextManifest });
  }
  if (workbenchStats) rememberStats(ref, nextManifest, workbenchStats);
  if (scadStats) rememberStats(ref, nextManifest, scadStats);
  const read = nextManifest !== undefined ? buildingRead(nextManifest) : null;
  const design = nextManifest !== undefined ? houseDesignReadout(nextManifest, read) : null;
  // The next steps (a building's open concerns, a solid's ladder), from the recipe as stored. Never stored.
  const next = nextManifest !== undefined ? (buildingNext(nextManifest, read) ?? solidNext(nextManifest)) : undefined;
  return {
    ok: true,
    ref: updated.ref,
    url: `/sketches/${encodeURIComponent(updated.ref)}`,
    ...buildingSays(read),
    // a building that is a level or plays: the rooms, doorways and pieces its cues may name (structure/anchors.js)
    ...(() => { const a = anchorsSaid(nextManifest, read); return a ? { anchors: a } : {}; })(),
    ...programSays(updated.manifest),
    ...(design ? { design } : {}),
    ...(next ? { next } : {}),
    ...(gameNote ? { note: gameNote } : {}),
    ...(versusLaws ? { laws: versusLaws } : {}),
    ...(versusFighters ? { fighters: versusFighters } : {}),
    ...(workbenchStats ? { stats: slimReadout(workbenchStats, prevWorkbenchStats, { readout, touched, cuts: touchedCuts(manifest, touched), archivedRev: revision?.archived_rev }) } : {}),
    ...(scadStats ? { stats: slimScadReadout(scadStats, prevScadStats, { readout, touched, archivedRev: revision?.archived_rev }) } : {}),
    ...(layeredStats ? { stats: { ...layeredStats, ...(revision ? { archived_rev: revision.archived_rev } : {}) } } : {}),
    ...(revision ? { revision } : {}),
  };
}
