/**
 * THE STORY — a gameworld's moments, written apart from its levels and bound to them when the world is built. The story
 * names the world (a cast member, a level, a kind of place), never its coordinates, so the world can change under it:
 * each build binds every moment again, and one that can no longer find its place is UNPLACED, reported with what is
 * missing, while the rest of the world builds.
 *
 *   story: [{ id,                                (or a GAME SLOT's slideshow: { id, when: { slot }, slides: [{ say, art?,
 *                                                plate? }], sets? }, played over the game by its flow, game/flow.js; a
 *                                                slide's `plate` its picture painted from words: an hour, a far thing (a
 *                                                citadel…), mountains, the sea, a figure, dragons, a crystal,
 *                                                matte-paint/story-plate.js)
 *     who?:   [cast id],                         the cast in the moment (characters.cast); the hero is always there
 *     where:  { level, stage?, place? }          the level, its stage (its first by default, or the first holding its
 *                                                place), the place it is about
 *     stand?: { <who>: place },                  where each of them stands (else the moment's place, else beside the
 *                                                start), placed in that stage for the level's whole run
 *     when, if?, sets?, once?, beats             a scene's (playscape/ui/scenes.js): what starts it, its conditions,
 *                                                the flags it sets, its beats. `when: { reach: m? }` starts it as the hero
 *                                                comes within m (4) of its place, or of its first person's stand;
 *                                                `when: { won: '<beat id>' }` as a fight of the stage's scenario is won
 *                                                (a planned map's, level/map-sketch.js: its foes all down);
 *                                                `when: { slot }` plays it in one of a tactics book's STORY SLOTS: on a
 *                                                level, 'before' (ahead of its battle; a walked stage's start) or 'after'
 *                                                (its battle won, before the level ends; a walked stage's exit as the
 *                                                hero comes to it); on an epoch (`where: { epoch: <n or name> }`),
 *                                                'begin' (its map opening, once a game) or 'end' (after its last stage's
 *                                                own after); the GAME's slots ('opening' before the title, 'prologue'
 *                                                after New Game, 'ending' after the first full clear) are staged by the
 *                                                game's flow on the moment's level's page (game/flow.js), one each
 *     notes?, block?, control?                   the writing of it (scenario/moment.js): `notes` what happens, in the
 *                                                person's words; `block` its in, turn and out and what they may cost
 *                                                (scenario/block.js); `control` how much of the writing the person
 *                                                keeps (notes | beats | words). A moment with notes and no beats is
 *                                                TO WRITE: it lays nothing in its level, and the readout carries the
 *                                                brief it is written from. None of the three reaches a scene
 *   }]
 *
 * A place is one of the stage's places by name (start, exit, pocket, pocket-2…, landmark…) or a kind, which takes the
 * first of it (pocket = the first pocket). The cast's names are the box's names.
 *
 * QUESTS (gameworld `quests`) are a level's quests (playscape/ui/quests.js), kept in every level's journal, whose steps
 * may name the moments that belong to them: a moment of step n waits (an `if`) until step n - 1 is done, and one of the
 * first step until the quest begins (its `starts`). The moment's own conditions hold besides.
 *
 *   quests: [{ id, name?, starts?, steps: [{ log?, done: '<flag>', moments?: [moment id] }] }]
 *
 *   readStory(S, { characters? }) → the moments, their shape read (throws, teaching, on a malformed moment); with the
 *                                  world's characters, a block's `shows` is held to the sheets it names
 *   toWrite(m)                   → whether a moment is still to write (notes, and no beats, slides or cinematic)
 *   readGameQuests(Q, story)     → the quests, read; a step's moments must be the story's, each in one step at most
 *   questGates(quests)           → { <moment id>: [condition] } the waits the quests put on their moments
 *   levelQuests(quests)          → the quests as a level reads them (play.quests: no moments)
 *   storyScene(moment, cast)     → the scene a moment plays (scenes.js shape)
 *   bindStory(G, stages, { castRefs, layout, epochs? }) → { byStage: { '<level>/<node>': { scenes, cast: [{ id, ref, at, heading }] } },
 *                                  byEpoch: { <epoch index>: { begin: [scene], end: [scene] } } (epochs: board-levels.js
 *                                  bookEpochs, a tactics book's; none, an epoch's moment is unplaced),
 *                                  bound: [{ id, level, node, place? }], unplaced: [{ id, why }],
 *                                  unset: [{ quest, step, flag }] (a step's flag that no moment or answer sets: a cue may),
 *                                  notes?: [{ id, script, notes: [{ id, says, why, try }] }] (each script's director's
 *                                  notes as it is blocked on its stage, actor/notes.js: advice, never a refusal),
 *                                  open?: [{ id, level, node, place?, places, stands } | { id, epoch, slot }] (the
 *                                  moments to write, G.toWrite, placed as the others are and laid nowhere: the marks a
 *                                  script there may name, and where each of its people would stand),
 *                                  acted?: [{ id, script, scene }] (each script of a moment with a block, as acted on
 *                                  its stage: what its budget is counted on, scenario/budget.js) }
 *                                `layout`: levels.js' { stageEnds, stageSpots, stageLane, buildingEnds?, buildingSpots? }
 *                                (a building's places: its start, its goal room, its boss's spot, its rooms) (handed in: levels.js reads
 *                                the world, which reads this)
 */
import { readScenes } from '../playscape/ui/scenes.js';
import { readQuests } from '../playscape/ui/quests.js';
import { stageLive } from '../shoot/blocking.js';
import { direct } from '../shoot/director.js';
import { lowerScript, scriptsIn } from '../playscape/ui/scene-script.js';
import { directorsNotes } from '../actor/notes.js';
import { coverScene } from '../actor/coverage.js';
import { readSlides } from '../game/flow.js';
import { blockErrors, controlErrors, BLOCK } from '../scenario/block.js';

const ID = /^[a-z][a-z0-9-]*$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const err = (m) => new Error(`gameworld: story${m}`);
const MOMENT_KEYS = ['id', 'who', 'where', 'stand', 'when', 'if', 'sets', 'once', 'beats', 'slides', 'cinematic', 'notes', 'block', 'control'];
/** A moment still to write: the person's notes for it, and no beats (nor slides, nor a cinematic) yet. */
export const toWrite = (m) => isObj(m) && m.beats === undefined && m.slides === undefined && m.cinematic === undefined && typeof m.notes === 'string';
// (what stands for the beats of a moment to write while its when, conditions and flags are read as a scene's)
const UNWRITTEN = Object.freeze([{ wait: 1 }]);
const SCENE_KEYS = ['id', 'when', 'if', 'sets', 'once', 'beats'];

/** A moment's scene: the scene keys, with the cast's names for the box. */
// the story slots: a level's (its battle's, its walk's) and an epoch's; an epoch's end plays in its last level's after
export const LEVEL_SLOTS = Object.freeze(['before', 'after']);
export const EPOCH_SLOTS = Object.freeze(['begin', 'end']);
// the game's slots (game/flow.js FLOW_CINEMATICS): its opening before the title, its prologue after New Game, its ending
// after the first full clear. A moment in one is staged by the game's flow on its level's page: nothing in the level
// raises it
export const GAME_SLOTS = Object.freeze(['opening', 'prologue', 'ending']);
export const seenFlag = (id) => `seen-${id}`;
/** The bus event a fight of a planned map's scenario raises as its last foe falls, when a moment waits for it. */
export const wonEvent = (beat) => `won:${beat}`;
export function storyScene(m, cast = {}) {
  const names = Object.fromEntries((m.who ?? []).filter((w) => cast[w]?.name).map((w) => [w, cast[w].name]));
  const scene = { ...Object.fromEntries(SCENE_KEYS.filter((k) => m[k] !== undefined).map((k) => [k, m[k]])), ...(Object.keys(names).length ? { names } : {}) };
  if (m.cinematic !== undefined) {
    if (m.beats !== undefined || m.slides !== undefined || m.where?.epoch !== undefined) throw err(' cinematic takes a level and replaces beats or slides');
    const parts = ['hero', ...(m.who ?? [])];
    scene.beats = direct(m.cinematic, parts);
    if (m.cinematic.performance) scene.performance = { intent: m.cinematic, cast: parts };
  }
  const slot = m.when?.slot;
  if (slot === undefined) return scene;
  // a slot's scene is heard on the bus as the page raises it; an epoch's begin plays once a game, its seen flag carried
  const on = { when: { on: `slot:${slot === 'end' ? 'after' : slot}` } };
  return slot === 'begin' ? { ...scene, ...on, if: [...[].concat(scene.if ?? []), { not: seenFlag(m.id) }], sets: [...(scene.sets ?? []), seenFlag(m.id)] } : { ...scene, ...on };
}

/** The moments, their shape read. Binding (does the level, the place, the cast member exist?) is bindStory's, and never throws. */
export function readStory(S, { characters = null } = {}) {
  if (S === undefined) return [];
  if (!Array.isArray(S)) throw err(' is a list of moments { id, who?, where, stand?, when, beats, if?, sets? }');
  const seen = new Set(), gameSlot = {};
  return S.map((m, i) => {
    const at = `[${i}]`;
    if (!isObj(m)) throw err(`${at} is a moment { id, who?, where, stand?, when, beats, if?, sets? }`);
    for (const k of Object.keys(m)) if (!MOMENT_KEYS.includes(k)) throw err(`${at}.${k} is not part of a moment (${MOMENT_KEYS.join(', ')})`);
    if (typeof m.id !== 'string' || !ID.test(m.id)) throw err(`${at}.id is a lowercase id ("the-warning")`);
    if (seen.has(m.id)) throw err(`${at}.id '${m.id}' appears twice`);
    seen.add(m.id);
    if (m.who !== undefined && !(Array.isArray(m.who) && m.who.every((w) => typeof w === 'string' && ID.test(w)))) throw err(`${at}.who is a list of cast ids (['mayor'])`);
    // THE WRITING OF IT (scenario/moment.js): the person's notes, the block and how much they keep. A slideshow and a
    // cinematic are not written as scenes are
    if (m.notes !== undefined && !(typeof m.notes === 'string' && m.notes.trim() && m.notes.length <= BLOCK.says)) throw err(`${at}.notes is what happens, in the person's words, up to ${BLOCK.says} letters`);
    for (const k of ['notes', 'block', 'control']) if (m[k] !== undefined && (m.slides !== undefined || m.cinematic !== undefined)) throw err(`${at}.${k} is for a moment written as a scene (beats): a slideshow and a cinematic are not`);
    if (m.block !== undefined) {
      const sheets = characters ? Object.fromEntries(['hero', ...(m.who ?? [])].map((w) => [w, (w === 'hero' ? characters.hero?.sheet : characters.cast?.[w]?.sheet)?.length ?? 0])) : null;
      const bad = blockErrors(m.block, `${at}.block`, sheets, (w) => (w === 'hero' ? 'characters.hero.sheet' : `characters.cast.${w}.sheet`));
      if (bad.length) throw err(bad[0]);
      if (m.block.weight !== undefined) throw err(`${at}.block.weight shares out a film's running time: a game has none, so say the moment's own seconds or lines`);
    }
    const ctl = controlErrors(m.control, `${at}.control`);
    if (ctl.length) throw err(ctl[0]);
    if (m.beats === undefined && m.slides === undefined && m.cinematic === undefined && m.notes === undefined) throw err(`${at} has beats, or notes: what happens, for a moment still to write (the readout then carries its brief)`);
    const slot = m.when?.slot, epoch = m.where?.epoch;
    if (slot !== undefined && (Object.keys(m.when).length !== 1 || ![...LEVEL_SLOTS, ...EPOCH_SLOTS, ...GAME_SLOTS].includes(slot))) throw err(`${at}.when.slot is ${[...LEVEL_SLOTS, ...EPOCH_SLOTS, ...GAME_SLOTS].map((x) => `'${x}'`).join(', ')}, alone in when: the story slot it plays in`);
    if (GAME_SLOTS.includes(slot) && gameSlot[slot]) throw err(`${at}.when.slot '${slot}': the game has one ${slot}, and '${gameSlot[slot]}' is it`);
    if (GAME_SLOTS.includes(slot)) gameSlot[slot] = m.id;
    // A SLIDESHOW (`slides`: the story in beats over pictures, game/flow.js): a game slot's, played over the game by its
    // flow, on no level's page; it has no level, no people and no beats
    if (m.cinematic !== undefined && m.slides !== undefined) throw err(' cinematic replaces slides');
    if (m.slides !== undefined) {
      if (!GAME_SLOTS.includes(slot)) throw err(`${at}.slides is a game slot's slideshow: when: { slot: ${GAME_SLOTS.map((x) => `'${x}'`).join(' | ')} }`);
      for (const k of ['where', 'who', 'stand', 'beats', 'if', 'once']) if (m[k] !== undefined) throw err(`${at}.${k}: a slideshow plays over the game, on no level's page (it has slides in place of where, who and beats)`);
      const bad = readSlides(m.slides, `${at}.slides`);
      if (bad.length) throw err(bad[0]);
      return { ...m };
    }
    if (isObj(m.where) && epoch !== undefined) {
      for (const k of Object.keys(m.where)) if (k !== 'epoch') throw err(`${at}.where is { epoch } alone for an epoch's moment (its ${k} is a level's)`);
      if (!((typeof epoch === 'string' && epoch.trim()) || (Number.isInteger(epoch) && epoch >= 1))) throw err(`${at}.where.epoch is the epoch's name or its number, from 1`);
      if (!EPOCH_SLOTS.includes(slot)) throw err(`${at}: an epoch's moment plays in its slot, when: { slot: 'begin' } or { slot: 'end' }`);
      if (m.stand !== undefined) throw err(`${at}.stand is a level's: an epoch's moment stands nobody`);
    } else {
      if (!isObj(m.where) || typeof m.where.level !== 'string') throw err(`${at}.where is { level, stage?, place? }: the level it happens in (or { epoch }, a tactics book's)`);
      if (EPOCH_SLOTS.includes(slot)) throw err(`${at}.when.slot '${slot}' is an epoch's: where: { epoch }`);
    }
    for (const k of Object.keys(m.where)) if (!['level', 'stage', 'place', 'epoch'].includes(k)) throw err(`${at}.where.${k} is not part of where (level, stage, place; or epoch)`);
    for (const k of ['stage', 'place']) if (m.where[k] !== undefined && !(typeof m.where[k] === 'string' && m.where[k])) throw err(`${at}.where.${k} is a name`);
    if (m.stand !== undefined && !(isObj(m.stand) && Object.values(m.stand).every((p) => typeof p === 'string' && p))) throw err(`${at}.stand is { <who>: '<place>' }`);
    const reach = m.when?.reach;
    if (reach !== undefined && (Object.keys(m.when).length !== 1 || !(reach === true || (Number.isFinite(reach) && reach > 0 && reach <= 30)))) {
      throw err(`${at}.when.reach is true (4 m) or metres up to 30, alone in when: the moment starts as the hero comes to its place`);
    }
    const won = m.when?.won;
    if (won !== undefined && (Object.keys(m.when).length !== 1 || !(typeof won === 'string' && ID.test(won)))) throw err(`${at}.when.won is a fight's beat id (a planned map's scenario, level/map-sketch.js), alone in when: the moment starts as that fight is won`);
    // the scene itself, read as a scene is (its beats, conditions and flags teach as scenes do)
    // (one to write is read with a wait standing for its beats, so its when, its conditions and its flags teach now)
    try { readScenes({ scenes: [toWrite(m) ? { ...storyScene(m), beats: UNWRITTEN } : storyScene(m)] }); } catch (e) { throw err(`${at}${e.message.replace(/^play\.scenes\[0\]/, '')}`); }
    return { ...m };
  });
}

const qerr = (m) => new Error(`gameworld: quests${m}`);
/** The quests, read as a level's are, and their moments checked against the story. */
export function readGameQuests(Q, story = []) {
  if (Q === undefined) return undefined;
  if (!Array.isArray(Q)) throw qerr(' is a list of { id, name?, starts?, steps: [{ log?, done, moments? }] }');
  const ids = new Set(story.map((m) => m.id)), owner = {};
  Q.forEach((q, i) => (Array.isArray(q?.steps) ? q.steps : []).forEach((s, j) => {
    if (!isObj(s) || s.moments === undefined) return;
    const at = `[${i}].steps[${j}].moments`;
    if (!Array.isArray(s.moments) || !s.moments.every((m) => typeof m === 'string')) throw qerr(`${at} is a list of the story's moment ids`);
    for (const m of s.moments) {
      if (!ids.has(m)) throw qerr(`${at}: '${m}' is not a moment of the story (${[...ids].join(', ') || 'none'})`);
      if (owner[m]) throw qerr(`${at}: '${m}' is already in ${owner[m]}; a moment belongs to one step`);
      owner[m] = `${q.id}, step ${j + 1}`;
    }
  }));
  // (a step RAISED BY WHAT HAPPENS: `on` a bus event (a glob: a pickup, a fight won) or 'start' (the level begun), on the
  // stages of level `at` (else every stage): its flag set as it fires, levels.js stageLevelOrder)
  Q.forEach((q, i) => (Array.isArray(q?.steps) ? q.steps : []).forEach((s, j) => {
    if (!isObj(s)) return;
    const at = `[${i}].steps[${j}]`;
    if (s.on !== undefined && !(typeof s.on === 'string' && s.on.trim() && s.on.length <= 80)) throw qerr(`${at}.on is what raises its flag: a bus event ('pickup:crypt-key', 'rpg-won:*') or 'start' (its level begun)`);
    if (s.at !== undefined && !(typeof s.at === 'string' && s.at && s.on !== undefined)) throw qerr(`${at}.at is the level whose stages raise it (with on)`);
  }));
  let read;
  try { read = readQuests({ quests: levelQuests(Q) }); } catch (e) { throw qerr(e.message.replace(/^play\.quests/, '')); }
  return read.map((q, i) => ({ ...q, steps: q.steps.map((s, j) => { const W = Q[i].steps[j]; return { ...s, ...(W.moments?.length ? { moments: [...W.moments] } : {}), ...(W.on !== undefined ? { on: W.on } : {}), ...(W.at !== undefined ? { at: W.at } : {}) }; }) }));
}
export const levelQuests = (Q) => (Q ?? []).map((q) => (isObj(q) && Array.isArray(q.steps) ? { ...q, steps: q.steps.map((s) => { if (!isObj(s)) return s; const { moments: _, on: _o, at: _a, ...rest } = s; return rest; }) } : q));
/** The cues a stage lays for the quest steps raised by what happens on it: each its flag set as its event fires. */
export function questRaises(quests, level) {
  const out = [];
  for (const q of quests ?? []) q.steps.forEach((s, j) => {
    if (s.on === undefined || (s.at !== undefined && s.at !== level)) return;
    out.push({ id: `quest-${q.id}-${j + 1}`.slice(0, 64), when: s.on === 'start' ? { start: true } : { on: s.on }, then: { emit: `flag:${s.done}` } });
  });
  return out;
}
export function questGates(quests) {
  const out = {};
  for (const q of quests ?? []) q.steps.forEach((s, j) => {
    const wait = j ? s && q.steps[j - 1].done : q.starts;
    if (!wait) return;
    for (const m of s.moments ?? []) (out[m] ||= []).push({ flag: wait });
  });
  return out;
}

// a place in a stage by name, or by kind (the first of it)
function placeIn(spots, name) {
  return spots.find((s) => s.id === name) ?? spots.find((s) => s.id.replace(/-\d+$/, '') === name) ?? null;
}

/** How each of the world's characters acts a script: { hero?, <cast id>? : { style?, role?, register? } }, or null when
 * none says (characters.js `actor`: the hero's on its page, a cast member's on theirs). A stage with scenes carries it as
 * its play's `actors` (levels.js). */
export function storyActors(G) {
  const C = G.characters ?? {}, out = {};
  if (C.hero?.actor) out.hero = C.hero.actor;
  for (const [id, m] of Object.entries(C.cast ?? {})) if (m.actor) out[id] = m.actor;
  return Object.keys(out).length ? out : null;
}

/** Bind the moments to the stages as laid. `castRefs`: { <cast id>: the ref of its made figure }. */
export function bindStory(G, stages, { castRefs = {}, layout, epochs = null } = {}) {
  const { stageEnds, stageSpots, stageLane } = layout;
  // (the moments to write, G.toWrite, are placed as the others are and laid nowhere: `open`)
  const moments = G.story ?? [], cast = G.characters?.cast ?? {}, gates = questGates(G.quests);
  const byStage = {}, byEpoch = {}, bound = [], unplaced = [], notes = [], open = [], acted = [], actors = storyActors(G) ?? {};
  for (const m of [...moments, ...(G.toWrite ?? [])]) {
    const unwritten = toWrite(m);
    // (a slideshow is the game's flow's to play, over the game: bound to no stage, game-flow.js storyCinematics)
    if (m.slides !== undefined) continue;
    // an epoch's moment: its map's begin, or its last level's end
    if (m.where.epoch !== undefined) {
      if (!epochs?.length) { unplaced.push({ id: m.id, why: 'an epoch\'s moment is a tactics book\'s (battles: { on: \'board\' }): this book has no epochs' }); continue; }
      const e = m.where.epoch, k = Number.isInteger(e) ? e - 1 : epochs.findIndex((x) => x.name.toLowerCase() === String(e).trim().toLowerCase());
      if (!epochs[k]) { unplaced.push({ id: m.id, why: `no epoch ${Number.isInteger(e) ? e : `'${e}'`} (epochs: ${epochs.map((x, j) => `${j + 1} ${x.name}`).join(', ')})` }); continue; }
      if (unwritten) { open.push({ id: m.id, epoch: epochs[k].name, slot: m.when.slot }); continue; }
      let scene = storyScene(m, cast);
      if (gates[m.id]) scene = { ...scene, if: [...[].concat(scene.if ?? []), ...gates[m.id]] };
      ((byEpoch[k] ||= { begin: [], end: [] })[m.when.slot]).push(scene);
      bound.push({ id: m.id, epoch: epochs[k].name, slot: m.when.slot });
      continue;
    }
    const lv = stages.filter((s) => s.level === m.where.level);
    const holding = (list, name) => list.find((s) => {
      if (s.section === 'building' || s.section === 'interior' || s.section === 'city' || s.section === 'roadway' || s.section === 'airspace') return false;
      try { return !!placeIn(stageSpots(stageEnds(s.manifest), G.camera === 'side' && s.manifest.trail !== undefined ? stageLane(s) : null), name); } catch { return false; }
    }) ?? null;
    if (!lv.length) { unplaced.push({ id: m.id, why: `no level '${m.where.level}' (levels: ${[...new Set(stages.map((s) => s.level))].join(', ')})` }); continue; }
    // (no stage named: the first; or, where it names a place the first has not, the first stage of a walk that has it, so
    // a moment at a fight on a level's later page (a zoned map's) needs no stage id the zoning makes)
    const stage = m.where.stage ? lv.find((s) => s.node === m.where.stage) : (m.where.place ? holding(lv, m.where.place) : null) ?? lv[0];
    if (!stage) { unplaced.push({ id: m.id, why: `the level '${m.where.level}' has no stage '${m.where.stage}' (stages: ${lv.map((s) => s.node).join(', ')})` }); continue; }
    // a building level (or a building's inside) lays its rooms from a program at read: its places are its way in, its
    // goal room, its boss's spot and its rooms on the way (levels.js buildingEnds, buildingSpots), handed in by the layout
    const building = stage.section === 'building' || stage.section === 'interior';
    if (building && !layout.buildingEnds) { unplaced.push({ id: m.id, why: `the stage ${stage.level}/${stage.node} is a building, and no building layout was handed in` }); continue; }
    if (stage.section === 'city') { unplaced.push({ id: m.id, why: `the stage ${stage.level}/${stage.node} is a city's segment: a moment binds to a walk's stages for now` }); continue; }
    if (stage.section === 'roadway') { unplaced.push({ id: m.id, why: `the stage ${stage.level}/${stage.node} is a roadway: a moment binds to a walk's stages for now` }); continue; }
    if (stage.section === 'airspace') { unplaced.push({ id: m.id, why: `the stage ${stage.level}/${stage.node} is an airspace: a moment binds to a walk's stages for now` }); continue; }
    const missing = (m.who ?? []).filter((w) => !cast[w]);
    if (missing.length) { unplaced.push({ id: m.id, why: `${missing.map((w) => `'${w}'`).join(', ')} not in the cast (cast: ${Object.keys(cast).join(', ') || 'none'})` }); continue; }
    const cam = !building && G.camera === 'side' && stage.manifest.trail !== undefined ? stageLane(stage) : null;
    let ends, spots;
    try { ends = building ? layout.buildingEnds(stage) : stageEnds(stage.manifest); spots = building ? layout.buildingSpots(ends) : stageSpots(ends, cam); }
    catch (e) { unplaced.push({ id: m.id, why: `the stage ${stage.level}/${stage.node} could not be laid to bind to: ${String(e.message).split('\n')[0]}` }); continue; }
    const names = spots.map((s) => s.id).join(', ');
    const place = m.where.place ? placeIn(spots, m.where.place) : null;
    if (m.where.place && !place) { unplaced.push({ id: m.id, why: `the stage ${stage.level}/${stage.node} has no place '${m.where.place}' (places: ${names})` }); continue; }
    // where each of the moment's people stands: its own place, the moment's, or beside the start (spread aside)
    const stands = [];
    let lost = null;
    (m.who ?? []).forEach((w, i) => {
      const name = m.stand?.[w];
      const p = name ? placeIn(spots, name) : place;
      if (name && !p) { lost = `the stage ${stage.level}/${stage.node} has no place '${name}' for ${w} (places: ${names})`; return; }
      const base = p ? p.at : ends.spawn, h = ends.heading, ahead = p ? 1.6 : 3.2, aside = (i - ((m.who.length - 1) / 2)) * 1.4;
      const at = [r3(base[0] + Math.cos(h) * ahead - Math.sin(h) * aside), r3(base[1] + Math.sin(h) * ahead + Math.cos(h) * aside), base[2]];
      stands.push({ id: w, at, heading: r3(h + Math.PI) });
    });
    if (lost) { unplaced.push({ id: m.id, why: lost }); continue; }
    if (unwritten) {
      open.push({ id: m.id, level: stage.level, node: stage.node, ...(place ? { place: place.id } : {}), places: spots.map((x) => x.id), stands: Object.fromEntries((m.who ?? []).map((w) => [w, m.stand?.[w] ?? place?.id ?? 'beside the start'])) });
      continue;
    }
    // its scripts, blocked on this stage as the page will (scene-script.js): the hero at the start, the moment's people
    // at their stands, the stage's places as marks; a name or a mark the stage lacks leaves the moment unplaced
    const scripts = scriptsIn(m.beats);
    if (scripts.length) {
      const people = { hero: { at: ends.spawn, heading: ends.heading }, ...Object.fromEntries(stands.map((s) => [s.id, { at: s.at, heading: s.heading }])) };
      const places = Object.fromEntries(spots.map((s) => [s.id, s.at]));
      const lowered = scripts.map((text) => { try { return lowerScript(text, { people, places, player: 'hero', actors }); } catch (e) { return { bad: e.message }; } });
      const bad = lowered.find((L) => L.bad)?.bad;
      if (bad) { unplaced.push({ id: m.id, why: `its script on ${stage.level}/${stage.node}: ${bad.replace(/^(script|screenplay|scene): /, '')}` }); continue; }
      // THE DIRECTOR'S NOTES (actor/notes.js) on each script as it is blocked here: advice with its fix, never a refusal
      lowered.forEach((L, k) => { const N = directorsNotes(L.scene, coverScene(L.scene)); if (N.length) notes.push({ id: m.id, script: k, notes: N.map(({ id, says, why, try: fix }) => ({ id, says, why, try: fix })) }); });
      if (m.block !== undefined || m.control === 'beats') lowered.forEach((L, k) => acted.push({ id: m.id, script: k, scene: L.scene }));
    }
    const key = `${stage.level}/${stage.node}`, slot = (byStage[key] ||= { scenes: [], cast: [] });
    // reach: the moment starts as the hero comes to it (its place, or where its first person stands)
    let scene = storyScene(m, cast);
    if (m.cinematic?.blocking) {
      const lead = stands[0];
      const occupied = [...slot.cast, ...stands].filter(s => s.id !== lead.id).map(s => s.at);
      const walk = stageLive(m.cinematic, lead, ends.heading, place?.at ?? ends.spawn, occupied);
      if (!walk) { unplaced.push({ id: m.id, why: 'no clear arrival mark for ' + lead.id }); continue; }
      scene.beats = [{ do: { walk } }, ...scene.beats, { do: { stop: walk.who } }];
    }
    // the quests' waits: a moment of a later step waits for the one before (its own conditions hold besides)
    if (gates[m.id]) scene = { ...scene, if: [...[].concat(scene.if ?? []), ...gates[m.id]] };
    if (m.when && m.when.reach !== undefined) {
      const spot = place ? place.at : stands[0] ? stands[0].at : null;
      if (!spot) { unplaced.push({ id: m.id, why: `when: { reach } needs a place, or someone standing, to reach` }); continue; }
      const r = m.when.reach === true ? 4 : m.when.reach;
      scene = { ...scene, when: { enter: { at: [spot[0], spot[1]], r } } };
    }
    // won: the moment starts as a fight of the stage's scenario is won (its foes all down: levels.js storyPart counts them)
    if (m.when && m.when.won !== undefined) scene = { ...scene, when: { on: wonEvent(m.when.won) } };
    slot.scenes.push(scene);
    for (const s of stands) if (!slot.cast.some((c) => c.id === s.id)) slot.cast.push({ ...s, ref: castRefs[s.id] ?? null });
    bound.push({ id: m.id, level: stage.level, node: stage.node, ...(place ? { place: place.id } : {}), ...(m.when?.slot ? { slot: m.when.slot } : {}) });
  }
  // a step's flag that nothing in the story sets (a moment's sets, an answer's): a cue may set it; said, not refused
  // (and the battles' boss's fall, battles.sets: the flag its pack's win sets)
  const sets = new Set([...readScenes({ scenes: moments.filter((m) => m.slides === undefined).map((m) => storyScene(m)) }).flatMap((sc) => [...sc.sets, ...answers(sc.beats)]), ...(typeof G.battles?.sets === 'string' ? [G.battles.sets] : []), ...(G.toWrite ?? []).flatMap((m) => m.sets ?? [])]);
  const unset = [];
  for (const q of G.quests ?? []) q.steps.forEach((s, j) => { if (!sets.has(s.done) && s.on === undefined) unset.push({ quest: q.id, step: j + 1, flag: s.done }); });
  return { byStage, byEpoch, bound, unplaced, ...(G.quests ? { unset } : {}), ...(notes.length ? { notes } : {}), ...(open.length ? { open } : {}), ...(acted.length ? { acted } : {}) };
}
const answers = (beats) => beats.flatMap((b) => (b.kind === 'choose' ? b.choose.options.flatMap((o) => [...o.sets, ...answers(o.beats)]) : []));

const r3 = (v) => Math.round(v * 1000) / 1000;
