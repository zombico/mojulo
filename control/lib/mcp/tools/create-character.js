/**
 * create_character — the Characters ring's door (3.1.0).
 *
 * A character is a body with a rig you can play, print or watch: a hero (a person), a creature (an
 * invented body) or an animal (a real species). Until 3.1.0 all three sat inside `mint_solid` beside
 * brackets and wordmarks, so "make me a character" landed in the object pack. This door names them
 * and dispatches to the SAME mints, so a character minted here is byte-identical to one minted by
 * `mint_solid` with the same spec (create-character.test.js), and `mint_solid` keeps every kind:
 *
 *   as 'hero'     → mint_solid kind 'layered' via 'hero'   (a cast word, a tune, face, hair, dress)
 *   as 'creature' → mint_solid kind 'layered' via 'plan' when spec.plan, else the layered recipe
 *   as 'animal'   → mint_solid kind 'animal'                (a species, or a bare archetype)
 *   as 'mascot'   → a mascot sheet rolled from spec { brief?, facets?, seed?, kit?, tune? } (egocube/mascot.js; `tune` the
 *                   feature style's sizes, decoration and detail tier: egocube/feature-tune.js), its body
 *                   compiled to a ring plan (egocube/mascot-form.js), minted as a creature: the same call a mascot
 *                   egocube makes; `kit` a sport's kit worn as far as its shape allows (sportswear/mascot-kit.js)
 *   as 'persona'  → a hero cast as a SPEAKER (persona/persona.js): a record of its own (kind 'persona') pointing at a
 *                   hero, with a voice, a delivery register and the scripts it reads (spec { hero, voice?, register?,
 *                   reads }); a read is a face take where the face is drawn (a gen-7 game, the realistic head), and its
 *                   captions and the body's gestures everywhere (persona/fidelity.js)
 *
 * Iteration: `update_character` (below), the same door the other way round: a character's own words merged into the
 * stored recipe, carried out by `update_sketch`'s patch path, so an edit through it equals the equivalent patch
 * (create-character.test.js). `update_sketch` keeps every op for anything the words don't reach.
 */

import { registerTool } from '@/lib/mcp/server';
import { mintSolidHandler } from '@/lib/mcp/tools/mint-solid';
import { updateSketchHandler } from '@/lib/mcp/tools/sketch-mint';
import { applyManifestPatch } from '@/lib/mcp/tools/manifest-patch.js';
import { reviewCharacter, REVIEW_MODES } from './character-review.js';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { animeDesign, HERO_FIELDS, heroKeyHint, lowerVibe } from '@/lib/mcp/tools/layered';
import { readHeroName } from '@/lib/graph/polygonizer/hero-emblem';
import { SketchRevisionRepository } from '@/lib/db/repositories/sketch-revisions';
import { egocubeCreate, egocubePrint } from '@/lib/graph/egocube/kind.js';
import { rollMascot } from '@/lib/graph/egocube/mascot.js';
import { mascotPlanFromSheet } from '@/lib/graph/egocube/mascot-form.js';
import { readKit } from '@/lib/graph/sportswear/kits.js';
import { mascotKit } from '@/lib/graph/sportswear/mascot-kit.js';
import { packCharacterOrders } from '@/lib/graph/cosmos/packs/index.js';
import { bindPerformance } from '@/lib/graph/face-acting/recordings';
import { personaManifest, personaReads, readSummary, isPersonaKind } from '@/lib/graph/persona/persona.js';
import { speakerFidelity, FACE_ERA } from '@/lib/graph/persona/fidelity.js';
import { isVoiceRegisterKind } from '@/lib/graph/voice/voice-register';
import { withReferenceViews } from '@/lib/mcp/tools/character-views';
import { importModel } from '@/lib/mcp/tools/import-model';

// as → the mint_solid call it makes, and the card that is its manual.
export const CHARACTER_DOORS = {
  hero: { card: 'layered', route: () => ({ kind: 'layered', via: 'hero' }) },
  creature: { card: 'layered', route: (spec) => ({ kind: 'layered', ...(spec && spec.plan ? { via: 'plan' } : {}) }) },
  animal: { card: 'animal', route: () => ({ kind: 'animal' }) },
};

/** `as: 'mascot'` is a door of its own: a sheet rolled from the words, then the creature door (docs/mascot.md); `as:
 * 'persona'` another, a record pointing at a hero (persona/persona.js) */
const AS_LIST = [...Object.keys(CHARACTER_DOORS), 'mascot', 'persona'];
const MASCOT_SPEC_KEYS = ['brief', 'facets', 'seed', 'kit', 'tune'];

/** The dials a sheet's first reading turns after the mint (`after` ops on /dials/<name>), as a mint's `dials`. */
const dialsAfter = (after) => Object.fromEntries((after || []).filter((op) => op.op === 'set' && /^\/dials\/[^/]+$/.test(op.path)).map((op) => [op.path.slice(7), op.value]));

/** A MASCOT: rolled from its words (brief, facets, seed), compiled, minted through the creature door. */
async function createMascot({ spec = {}, title, ref, folder_ref: folderRef }) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new Error("create_character: a mascot's spec is { brief?, facets?, seed?, kit?, tune? } (docs/mascot.md; `tune` the feature style's: docs/feature-style.md)");
  const unknown = Object.keys(spec).filter((k) => !MASCOT_SPEC_KEYS.includes(k));
  if (unknown.length) throw new Error(`create_character: a mascot's spec takes ${MASCOT_SPEC_KEYS.join(', ')} (not ${unknown.join(', ')}); its body is revised after, with update_character patch ops`);
  // (a sport's kit, sportswear/kits.js words, worn as far as the mascot's shape has the parts: sportswear/mascot-kit.js)
  const { kit, ...words } = spec, kitErrs = readKit(kit);
  if (kitErrs.length) throw new Error(`create_character: a mascot's ${kitErrs.join('; ')}`);
  const sheet = rollMascot(words), P = mascotPlanFromSheet(sheet, { ...(title ? { title } : {}) });
  const dials = dialsAfter(P.after), plan = kit === undefined ? P.create.spec.plan : mascotKit(P.create.spec.plan, kit);
  const out = throughDoor(await mintSolidHandler({ ...CHARACTER_DOORS.creature.route(P.create.spec), spec: { ...P.create.spec, plan, ...(Object.keys(dials).length ? { dials } : {}) }, title: P.create.title, ref, folder_ref: folderRef }));
  // (a tuned feature animal reads back what its tune moved: egocube/feature-tune.js)
  const tuned = P.create.spec.plan?.mascot?.tune;
  return { ...out, mascot: { thesis: P.thesis, facets: sheet.facets, given: sheet.given, reads: sheet.reads, ...(tuned ? { tune: tuned } : {}), ...(sheet.unread.words.length ? { unread: sheet.unread.words } : {}), ...(sheet.faults.length ? { faults: sheet.faults } : {}) } };
}

/**
 * A character from a stored EGOCUBE (egocube/kind.js): the sheet's node at `years` (the canonical one when none is named)
 * lowered through the door its people take (a person the hero door, a lineage below it the creature door), dressed as the
 * cube says unless `dress` says otherwise; a hero's `spec` words lay over the sheet's. The character records the sheet it
 * was made from ({ ref, rev, print, years }), so an edit to the sheet moves nothing already made and is said on an edit.
 */
const isObjSpec = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
async function createFromEgocube({ egocube, years, member, dress, output, as, spec, title, ref, folder_ref: folderRef }) {
  const row = SketchRepository.getByRef(egocube);
  if (!row || row.manifest?.kind !== 'egocube') throw new Error(`create_character: '${egocube}' is not an egocube (make one with create_sketch { kind: 'egocube', roll })`);
  // `output: 'mascot'`: the cube's character made as its mascot (egocube/mascot-from-person.js), with its model sheet
  // (a member made holding a weapon, its spec's `gear`: its battle attacks are the held swings, egocube/moves.js)
  const C = egocubeCreate(row.manifest, { years, member, dress, output, armed: !!spec?.gear?.right });
  const makes = { hero: 'a person (as: hero)', creature: 'a body below the hero door (as: creature)', animal: 'a beast, a real species (as: animal)' };
  if (as !== undefined && as !== C.create.as) throw new Error(`create_character: the egocube '${egocube}'${member ? ` (${member})` : ''} makes ${makes[C.create.as]}; leave \`as\` out`);
  // a cast's beast (cast.js): the animal door, titled by what it is; the species is its body, the cast its reading
  if (C.create.as === 'animal') {
    if (spec !== undefined) throw new Error('create_character: a cast\'s beast is its species; revise it after, with update_character patch ops');
    return { ...throughDoor(await mintSolidHandler({ ...CHARACTER_DOORS.animal.route(C.create.spec), spec: C.create.spec, title: title ?? C.create.title, ref, folder_ref: folderRef })), egocube: { ref: egocube, print: egocubePrint(row.manifest), node: C.node, member: C.member } };
  }
  if (spec !== undefined && C.create.as !== 'hero') throw new Error('create_character: `spec` lays a hero\'s words over the sheet; a creature from an egocube is revised after, with update_character patch ops');
  const dials = dialsAfter(C.after);
  // (a word set to null in `spec` leaves the sheet's word off: the body a game lays over a foe's sheet, runner.js)
  // (a `motion` laid over the sheet's adds its words to the moves the sheet's part gives it, never drops them)
  const moreMotion = spec && isObjSpec(spec.motion) && isObjSpec(C.create.spec.motion) ? { motion: { ...C.create.spec.motion, ...spec.motion } } : {};
  const own = Object.fromEntries(Object.entries({ ...C.create.spec, ...(spec || {}), ...moreMotion, ...(Object.keys(dials).length ? { dials } : {}) }).filter(([, v]) => v !== null));
  const made = { ref: egocube, rev: (SketchRevisionRepository.head(egocube)?.rev ?? 0) + 1, print: egocubePrint(row.manifest), ...(C.node.years !== undefined ? { years: C.node.years } : {}), ...(C.node.path ? { member: C.node.path } : {}) };
  // an anime game's person wears the character light (egocube/plan.js), a mint argument beside the spec as a book hero's
  // (a BEAST-KIN's rides in its spec, where the hero door reads it (hero-mint.js heroMintArgs): beside the spec the door
  // drops it, which an anime head's own default hid for a person and nothing hides for a beast)
  const lit = C.create.toon && own.beast ? { toon: C.create.toon } : {};
  const out = throughDoor(await mintSolidHandler({ ...CHARACTER_DOORS[C.create.as].route(own), spec: { ...own, ...lit, egocube: made }, ...(C.create.toon ? { toon: C.create.toon } : {}), title: title ?? C.create.title, ref, folder_ref: folderRef }));
  const landed = (C.ledger || []).filter((r) => r.at).length;
  return { ...out, ...(C.modelSheet ? { modelSheet: C.modelSheet } : {}), ...(C.mascot ? { mascot: C.mascot } : {}), egocube: { ...made, ...(C.output ? { output: C.output } : {}), node: C.node, ...(C.member ? { member: C.member } : {}), ...(C.moves ? { moves: C.moves } : {}), notes: `${landed} of ${(C.ledger || []).length} design notes land on a dial`, pending: (C.ledger || []).filter((r) => r.pending).map((r) => `${r.channel}: ${r.line} (${r.pending})`) } };
}

/** A persona's refs against the store: its hero a hero, its voice a voice register → the hero's row */
function personaRefs(P, at = 'create_character') {
  const hero = SketchRepository.getByRef(P.hero);
  if (!hero?.manifest?.hero) throw new Error(`${at}: a persona's hero is a hero's ref (create_character { as: 'hero' }); '${P.hero}' is ${hero ? `a ${hero.manifest?.kind ?? 'sketch'}` : 'no sketch'}`);
  if (P.voice !== undefined) {
    const voice = SketchRepository.getByRef(P.voice);
    if (!voice || !isVoiceRegisterKind(voice.manifest?.kind)) throw new Error(`${at}: a persona's voice is a voice register's ref; '${P.voice}' is ${voice ? `a ${voice.manifest?.kind ?? 'sketch'}` : 'no sketch'}`);
  }
  return hero;
}

/** What a persona's door says of it: its hero, where its face is drawn, and each read in short */
function personaSays(row, hero) {
  const P = row.manifest.persona, face = speakerFidelity({ era: FACE_ERA }, hero.manifest.hero) === 'face';
  return {
    hero: P.hero, ...(P.voice ? { voice: P.voice } : {}), register: P.register,
    face: face ? `the face reads in a ${FACE_ERA} game; elsewhere its audio, captions and the body's gestures` : `no face take: the hero is not the realistic head (form: 'realistic'), so every host plays its audio, captions and the body's gestures`,
    reads: Object.entries(personaReads(P)).map(([id, R]) => readSummary(id, R)),
  };
}

/** A PERSONA: a hero cast as a speaker, its own record (persona/persona.js) */
function createPersona({ spec, title, ref, folder_ref: folderRef }) {
  let manifest;
  try { manifest = personaManifest(spec); } catch (e) { throw new Error(`create_character: ${e.message} (manual: get_solid_vocab({ id: 'persona' }))`); }
  const hero = personaRefs(manifest.persona);
  const row = SketchRepository.create({ title: title ?? `persona · ${hero.manifest.hero.name ?? hero.title ?? manifest.persona.hero}`, manifest, ref, folderRef });
  return {
    ok: true, ref: row.ref, url: `/sketches/${encodeURIComponent(row.ref)}`, persona: personaSays(row, hero),
    next: { tool: 'update_character', args: { ref: row.ref, spec: { reads: { '<id>': { script: '…' } } } }, reason: "Give it a script to read, or retune a read: reads merge by id (null removes one); register retunes every read that has none of its own." },
  };
}

/**
 * A character from a PACK by name (cosmos/packs/index.js): a pack's cast member or a crew's grunt, its orders the pack's
 * own, minted through the hero door with its headgear as the door's word, so it is revised by word like any hero; a
 * hero's `spec` words lay over the pack's. The result says what was rolled (`pack`).
 */
async function createFromPack({ pack, as, spec, title, ref, folder_ref: folderRef, ...extra }) {
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) throw new Error("create_character: pack is { id: 'comic-hero', member | grunt, look?, … } (get_solid_vocab({ id: 'comic-hero' }))");
  const stray = Object.keys(extra).filter((k) => extra[k] !== undefined);
  if (stray.length) throw new Error(`create_character: a pack's character takes pack, spec, title, ref and folder_ref (not ${stray.join(', ')}); its words are pack's`);
  if (as !== undefined && as !== 'hero') throw new Error("create_character: a pack's character is a person; leave `as` out");
  if (spec !== undefined && (!spec || typeof spec !== 'object' || Array.isArray(spec))) throw new Error("create_character: `spec` lays a hero's words over the pack's");
  const O = packCharacterOrders(pack);
  const out = throughDoor(await mintSolidHandler({ ...O.mint.args, spec: { ...O.mint.args.spec, ...(spec || {}) }, title: title ?? O.mint.args.title, ref, folder_ref: folderRef }));
  return { ...out, pack: O.pack };
}

export async function createCharacterHandler(input) {
  // a character made elsewhere, from a file on this machine: rigged onto the vajra as a body or a mascot (import-model.js)
  if (input && typeof input === 'object' && input.from !== undefined) {
    const stray = ['spec', 'egocube', 'pack', 'member', 'years', 'output'].filter((k) => input[k] !== undefined);
    if (stray.length) throw new Error(`create_character: a character from a file takes from, as?, height?, units?, up?, entry?, rig?, licence?, title, ref and folder_ref (not ${stray.join(', ')}); edit it after with update_character`);
    return importModel(input, { door: 'character' });
  }
  if (input && typeof input === 'object' && input.egocube !== undefined) return createFromEgocube(input);
  if (input && typeof input === 'object' && input.pack !== undefined) return createFromPack(input);
  if (!input || typeof input !== 'object') {
    throw new Error(`create_character requires an object: { as: ${AS_LIST.map((a) => `'${a}'`).join(' | ')}, spec, title?, ref?, folder_ref? }`);
  }
  const { as, spec, title, ref, folder_ref: folderRef } = input;
  if (as === 'mascot') return createMascot(input);
  if (as === 'persona') return createPersona(input);
  const entry = CHARACTER_DOORS[as];
  if (!entry) {
    throw new Error(
      `create_character: unknown as '${as}'. Known: ${AS_LIST.join(', ')} (a person, an invented body, a real species, a cartoon mascot). `
        + "Manuals: get_solid_vocab({ id: 'layered' }) for a hero or a creature, ({ id: 'animal' }) for an animal.",
    );
  }
  // an animal is titled by what it is, as a hero and a creature are by the door (the animal kind requires a title)
  const named = title ?? (as === 'animal' ? animalTitle(spec) : undefined);
  // (a hero's recorded lines saved as mojulo's own and timed: face-acting/recordings.js; its spec keeps their ids)
  const own = as === 'hero' ? bindPerformance(spec) : spec;
  return throughDoor(await mintSolidHandler({ ...entry.route(own), spec: own, title: named, ref, folder_ref: folderRef }));
}

/** A character's next move is its own door's: the mint's `update_sketch` pointer, as `update_character` takes the same ops. */
function throughDoor(out) {
  const n = out?.next;
  if (!n || n.tool !== 'update_sketch' || !n.args?.ref) return out;
  return { ...out, next: { ...n, tool: 'update_character', args: { ref: n.args.ref, ...(n.args.patch ? { patch: n.args.patch } : {}) }, reason: `${n.reason ?? ''} (update_character also takes the hero's own words: spec, target, geocube, vibe)`.trim() } };
}

const animalTitle = (spec) => {
  const what = spec?.species ?? spec?.archetype ?? spec?.maker ?? (spec?.bug && (spec.bug.name ?? spec.bug.like)) ?? 'animal';
  return `animal · ${typeof what === 'string' ? what : 'animal'}`;
};

// ─── update_character ──────────────────────────────────────────────────────
/** the stored kinds a character lives in: a hero or a creature is a layered row, an animal a layered or an animal row */
const CHARACTER_ROW_KINDS = ['layered', 'animal'];
/** what a stored row is, as the door names it: a species ring plan carries its `species` (minted since 3.1.0); an older
 * one reads as a creature, which is what it is to the door (a ring plan, revised by patch ops) */
const asOf = (m) => (m.hero ? 'hero' : m.kind === 'animal' || m.fauna || m.species ? 'animal' : 'creature');

/** an object naming one of these is a whole new thing (a build, a style, an item, a cube from a preset): it replaces */
const IDENTITY_KEYS = ['type', 'style', 'item', 'from'];
const isPlain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const pointer = (k) => String(k).replace(/~/g, '~0').replace(/\//g, '~1');

/** The ops that lay `value` over `stored` at `path`: plain objects merge key by key, an object naming a build, a style,
 * an item or a `from` replaces whole, lists and words replace, null removes (a key the row does not have is skipped). */
function mergeOps(path, value, stored, top = false) {
  if (value === null) return stored === undefined && !top ? [] : [{ op: 'remove', path }];
  if (isPlain(value) && isPlain(stored) && !IDENTITY_KEYS.some((k) => k in value)) {
    return Object.entries(value).flatMap(([k, v]) => mergeOps(`${path}/${pointer(k)}`, v, stored[k]));
  }
  return [{ op: 'set', path, value }];
}

/**
 * A character's words → update_sketch patch ops on its stored recipe. `spec` (a hero's door words: cast, register, tune,
 * face, hair, detail, adorn, …) merges into the stored hero: a plain object key by key at any depth (`{ adorn: { dials:
 * { stylize: 1 } } }` turns one dial), an object naming `type`, `style`, `item` or `from` replaces its key whole, a list
 * or a word replaces, null removes. `vibe` lowers to the gaits and the stand as at mint. `target` and `geocube` are
 * spec keys named on the door because they tie the hero to its level. A word the door does not take is refused.
 */
export function characterPatch(row, { spec, target, geocube }) {
  const as = asOf(row.manifest), words = { ...(spec || {}), ...(target !== undefined ? { target } : {}), ...(geocube !== undefined ? { geocube } : {}) };
  if (!Object.keys(words).length) return [];
  // a creature takes its level (its geocube: the materials it wears there) by word; its body is revised by patch ops
  if (as === 'creature' && spec === undefined && target === undefined) return geocube === null ? (row.manifest.geocube === undefined ? [] : [{ op: 'remove', path: '/geocube' }]) : [{ op: 'set', path: '/geocube', value: geocube }];
  if (as !== 'hero') {
    throw new Error(`update_character: '${row.ref}' is ${as === 'animal' ? 'an animal' : 'a creature'}; spec and target are a hero's words today${as === 'creature' ? ' (a creature takes geocube alone)' : ', and geocube'}. Edit its recipe with patch ops (${as === 'animal' ? "get_solid_vocab({ id: 'animal' }): /plan/…, /dials/<name> on a species' ring plan" : "get_solid_vocab({ id: 'layered' }): /plan/…, /dials/<name>; a species' ring plan reads the same, its card is get_solid_vocab({ id: 'animal' })"}).`);
  }
  const unknown = Object.keys(words).filter((k) => !HERO_FIELDS.includes(k) && k !== 'vibe');
  if (unknown.length) throw new Error(`update_character refused:\n - ${unknown.map(heroKeyHint).join('\n - ')}`);
  const stored = row.manifest.hero ?? {};
  const { vibe: v, ...given } = words;
  // the vibe lowers to gaits merged over the stored motion, and a stand, as at mint; a motion or a gesture given in the
  // same call wins
  const lowered = v === undefined ? given : lowerVibe(given, v).spec;
  return Object.entries(lowered).flatMap(([k, val]) => mergeOps(`/hero/${pointer(k)}`, val, stored[k], true));
}

export async function updateCharacterHandler(input) {
  if (!input || typeof input !== 'object') throw new Error('update_character requires an object: { ref, spec?, target?, geocube?, patch?, title?, note? }');
  const { ref, spec, target, geocube, patch, title, note, readout, folder_ref: folderRef } = input;
  if (!ref || typeof ref !== 'string') throw new Error('update_character: `ref` is required (the character\'s sketch ref)');
  if (spec !== undefined && (!spec || typeof spec !== 'object' || Array.isArray(spec))) throw new Error('update_character: `spec` is an object of the character\'s words (a key set to null removes it)');
  const row = SketchRepository.getByRef(ref);
  if (!row) throw new Error(`update_character: no sketch '${ref}'`);
  if (readout === 'design') {
    if (Object.keys(input).some(k => !['ref', 'readout'].includes(k))) throw new Error('Send readout design with ref alone. Make edits separately.');
    const { hero, recipe } = row.manifest;
    if (hero?.head !== 'anime') throw new Error('readout design requires a saved anime hero');
    return { ok: true, ref, hero: { design: animeDesign(hero, recipe) } };
  }
  if (input.review !== undefined) return reviewCharacter(row, input);
  if (isPersonaKind(row.manifest?.kind)) return updatePersona(row, input);
  if (!CHARACTER_ROW_KINDS.includes(row.manifest?.kind)) throw new Error(`update_character: '${ref}' is not a character (kind '${row.manifest?.kind}'); revise it with update_sketch`);
  const ops = [...characterPatch(row, { spec: row.manifest?.hero ? bindPerformance(spec) : spec, target, geocube }), ...(Array.isArray(patch) ? patch : [])];
  // a named hero renamed is retitled with its name, when its title was its old name or the door's own
  const renamed = typeof spec?.name === 'string' && title === undefined && (row.title === row.manifest.hero?.name || /^hero · /.test(row.title ?? '')) ? readHeroName(spec.name) : undefined;
  if (patch !== undefined && !Array.isArray(patch)) throw new Error('update_character: `patch` is an array of update_sketch ops');
  if (!ops.length && title === undefined && folderRef === undefined) throw new Error('update_character: give at least one of spec, target, geocube, patch, title, folder_ref');
  const out = await updateSketchHandler({ ref, ...(ops.length ? { patch: ops } : {}), ...(title !== undefined ? { title } : renamed ? { title: renamed } : {}), ...(note !== undefined ? { note } : {}), ...(readout !== undefined ? { readout } : {}), ...(folderRef !== undefined ? { folder_ref: folderRef } : {}) });
  // a character made from an egocube says when its sheet has moved since (the character keeps what it was made with)
  const from = row.manifest.egocube, cube = from?.ref ? SketchRepository.getByRef(from.ref) : null;
  const moved = from && (!cube ? `the egocube '${from.ref}' is gone` : cube.manifest?.kind === 'egocube' && egocubePrint(cube.manifest) !== from.print ? `the egocube '${from.ref}' has moved since this character was made from it: it keeps what it was made with; create_character { egocube: '${from.ref}' } makes it anew` : null);
  return moved ? { ...out, egocube: { ...from, moved } } : out;
}

/** A persona revised by its words: `spec` merges into the record (a read by id, null removes one; a register naming
 * `from` replaces), checked whole and against the store, carried out by update_sketch's patch path */
async function updatePersona(row, { ref, spec, target, geocube, patch, title, note, folder_ref: folderRef }) {
  if (target !== undefined || geocube !== undefined) throw new Error(`update_character: '${ref}' is a persona; target and geocube are its hero's ('${row.manifest.persona.hero}')`);
  if (patch !== undefined && !Array.isArray(patch)) throw new Error('update_character: `patch` is an array of update_sketch ops');
  const ops = [...(spec ? Object.entries(spec).flatMap(([k, v]) => mergeOps(`/persona/${pointer(k)}`, v, row.manifest.persona[k], true)) : []), ...(patch ?? [])];
  if (!ops.length && title === undefined && folderRef === undefined) throw new Error('update_character: give at least one of spec, patch, title, folder_ref');
  // (the record it makes checked whole, and its refs against the store, before anything is stored)
  const after = ops.length ? applyManifestPatch(row.manifest, ops).manifest : row.manifest;
  try { personaManifest(after.persona); } catch (e) { throw new Error(`update_character: ${e.message} (manual: get_solid_vocab({ id: 'persona' }))`); }
  const hero = personaRefs(after.persona, 'update_character');
  const out = await updateSketchHandler({ ref, ...(ops.length ? { patch: ops } : {}), ...(title !== undefined ? { title } : {}), ...(note !== undefined ? { note } : {}), ...(folderRef !== undefined ? { folder_ref: folderRef } : {}) });
  return { ...out, persona: personaSays(SketchRepository.getByRef(ref), hero) };
}

export function registerCreateCharacterTools() {
  registerTool({
    name: 'create_character',
    description:
      "Make a CHARACTER: a body with a rig you can play, print or watch. `as: 'hero'`, a person (spec { cast: "
      + "'male' | 'female', register: 'round' | 'lowpoly' …, tune, face, hair, expression, detail, adorn }); "
      + "`as: 'creature'`, an invented body, a dragon, a monster, a plush toy (spec.plan or a layered "
      + "recipe); `as: 'animal'`, a real species (spec { species } or { archetype }); `as: 'mascot'`, cartoony, "
      + "head-heavy (spec { brief: 'sonic-like', facets?, tune? }); `as: 'persona'`, a hero who reads scripts; `from`, a model file's path. A recipe: a still, a World playing "
      + 'its clips, a skinned `.glb`. Iterate in place with `update_character`; never re-mint. '
      + "For an anime hero use spec.head anime and read get_solid_vocab({ id: 'layered', section: 'hero-anime' }). Other heroes use get_solid_vocab({ id: 'layered' }), ({ id: 'animal' }) for an animal.",
    inputSchema: {
      type: 'object',
      properties: {
        as: { type: 'string', enum: AS_LIST, description: 'hero (a person) | creature (an invented body) | animal (a real species) | mascot (cartoony, Sonic-like) | persona (a hero who reads scripts).' },
        egocube: { type: 'string', description: "An egocube's ref (create_sketch kind 'egocube'): its character at `years`, or a cast's `member`." },
        years: { type: 'number' },
        member: { type: 'string', description: 'A cast member\'s path (hero/rival).' },
        output: { type: 'string', enum: ['character', 'mascot'], description: "With egocube: 'mascot' makes the cube's character as its mascot." },
        pack: { type: 'object', description: "A pack's character by name: { id: 'comic-hero', member | grunt, look?, … } (get_solid_vocab({ id: 'comic-hero' }))." },
        from: { type: 'string', description: "A model file on this machine (.glb .vrm .gltf .obj .zip, or its folder), rigged for you; with height (m), units, up, entry (in a zip), rig: 'auto', licence. Manual: get_solid_vocab({ id: 'model' })." },
        height: { type: 'number' },
        units: { type: 'string', enum: ['mm', 'cm', 'm', 'in', 'ft'] },
        up: { type: 'string', enum: ['y', 'z'] },
        entry: { type: 'string' },
        rig: { type: 'string', enum: ['auto'] },
        licence: {},
        spec: { type: 'object', description: "The body's own knobs, per its card (`layered` for hero and creature, `animal` for animal). For fitted adult realistic heroes, see the fit-sand-surface catalyst for sandSurface." },
        title: { type: 'string', description: 'Title for the resulting sketch artifact.' },
        ref: { type: 'string', description: 'Optional stable sketch ref.' },
        folder_ref: { type: 'string', description: 'Optional sketch folder to file under.' },
      },
    },
    handler: createCharacterHandler,
  });
  registerTool({
    name: 'update_character',
    description:
      'Revise a CHARACTER in place, same ref: its own words, not JSON pointers. `spec` merges into a hero at any depth '
      + "(cast, register, tune, face, hair, detail, adorn, …; null removes one). `target` is what it is drawn for "
      + "('720p' … '4k', or { resolution, framing: 'close' | 'third-person' | 'wide' | 'top-down', error }): each body "
      + 'part gets the rings its outline needs there. `geocube` bakes it in a level\'s light (and lends its target). '
      + "`patch` takes update_sketch ops for the rest; a persona's `spec` merges its reads by id. Archives a revision; the "
      + "readout gives each part's outline error. Send only ref and review to compare anime variants in HTML without editing.",
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string', description: "The character's sketch ref (from create_character)." },
        spec: { type: 'object', description: "A hero's door words, merged at any depth (an object naming type, style, item or from replaces; null removes)." },
        target: { description: "What it is drawn for: a resolution word ('480p' | '720p' | '1080p' | '1440p' | '4k') or { resolution, framing?, error? } (null removes it)." },
        geocube: { description: 'The cube whose light bakes the hero, and whose target it takes: a preset id, a document or { from, … } (null removes it).' },
        patch: { type: 'array', items: { type: 'object' }, description: 'update_sketch ops, applied after the words.' },
        title: { type: 'string' },
        note: { type: 'string', description: 'A line for the archived revision.' },
        review: { type: 'object', description: 'Standalone anime World comparison. See layered hero-performance. Use with ref alone.',
          properties: { mode: { type: 'string', enum: REVIEW_MODES }, values: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 3 } },
          required: ['mode'], additionalProperties: false },
        readout: { type: 'string', enum: ['changed', 'summary', 'full', 'design'], description: 'With ref alone, design reads an anime hero without changing it.' },
        folder_ref: { type: 'string' },
      },
      required: ['ref'],
    },
    // a hero made from a picture answers with itself drawn at the picture's view (character-views.js)
    handler: withReferenceViews(updateCharacterHandler),
  });
}
