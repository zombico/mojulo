/**
 * THE SOUND SHEET: a game's sounds, solved from what the game already is (its arsenal, its foes, its world), every one a
 * row on the SFX shelf (sfx-shelf/, docs/sfx-shelf.md) by its word, never written twice. The sound chapter's page
 * (chapters.js `sound`). Pure.
 *
 *   soundSheet(G, { manifest? })  → { style, slots: { step, jump, land, dodge, swing, strike }, on: { <palette cue id>:
 *                       <shelf word> }, moves?, foes: { <id>: <shelf word> }, foeSounds: { <id>: { attack?, hurt?, down? } }, run?: { <event>: <shelf word> }, why: { <slot | cue | foe>: reason }, owed: [reason] }
 *                       (a level's `manifest` sets its ground: a stage grown on a nature or jungle kit is grass underfoot)
 *   sheetAudio(G, { manifest? })  → the level's `audio.sfx` word for the sheet: { sheet: { style, slots, on, moves? } }
 *                       (beats-world.js voices it)
 *
 * THE WHOLE ARSENAL: a game with an arsenal (arsenal.js: its own, or its feel's kit) is given `moves`, the moveset's
 * events (beats-world.js `audio.moves`) by shelf word: every weapon's swing and blow by the move's weight (light, heavy,
 * finisher), the guard's block, parry and break, the bow, the weapon cycle, a foe's swing and fall, a blow taken. They
 * are the practice room's words (MOVE_SOUND_WORDS below, the room reads the same table), with a weapon read by its
 * words where the shelf has its own (a staff, nunchaku, a katana). A game overrides a weapon with `sound.weapons:
 * { <weapon id>: { swing?, heavy?, hit?, finisher? } }` and an event with `sound.moves: { block?, parry?, … }`. A game
 * with no arsenal keeps the two slots (`swing`, `strike`) it had.
 *
 * ITS GUNS: a level's carried guns (a shooter's kit: quick.js) each sound as what they are (gunSounds below, the
 * firing range's procedure, combat/range-sound.js: a shot by its cartridge, a reload over the gun's own reload time,
 * a round landing, the draw), in the shelf's realistic style whatever the sheet's (the mouth voices no gunshot). A
 * game overrides a gun with `sound.guns: { <gun's name>: { shot?, reload?, hit?, draw? } }`.
 *
 * ITS FOES: each foe of the bestiary sounds on what it does (`foeSounds`: { <foe id>: { attack?, hurt?, down? } }, the
 * page's foe channel, scene/channels/audio.js): a beast attacks with its species' voice (and a big cat grunts when
 * struck); a foe drawn as a person shouts on its attack, grunts on a blow and cries out as it falls (the voice
 * family's efforts). A game overrides a foe with `sound.foes: { <foe id>: { attack?, hurt?, down? } }`.
 *
 * ITS RIDE: a level driven in a vehicle hears its engine (rideSound below): a held voice of the shelf by the words of
 * what is ridden (a motorbike, a kart, a truck's diesel, a tank, a boat; else a car), following the ride's speed up
 * to its top (the page's engine channel, scene/channels/audio.js). `sound.ride` is the game's own word, or false.
 *
 * A RUN AND GUN'S OWN (runSounds below): a game whose feel is a run and gun's (feel/cards.js: its template's charge a
 * shot, Galaxy Boy's) hears what its buster, its hero, its robot foes, a boss and the boss's room do (`run`: the
 * buster's tap, its two charged rounds and the charge held as it builds, a dash, a wall kick and the slide down it, a
 * blow taken, a foe's round leaving, a robot struck, a heavy's armour glancing a round off, a wreck, a boss blown
 * apart, a rock heaved, thrown, landing and shot apart, the shutter coming down, a boss's treads), each a shelf word
 * (RUN_SOUNDS), played by the page's run channel (scene/channels/run-audio.js). A hero with no buster (Zero Boy's
 * saber) keeps the rest. A game overrides an event with `sound.run: { <event>: <shelf word> }`, or `sound.run: false`.
 *
 * THE AUDIO DIRECTION (audio-direction.js, the music department's): a game with a `music` reads it. The sheet's style
 * is the direction's `sfx` where `sound.style` says none, and each level's sounds are heard in a space (levelSpace: the
 * direction's own, else the level's place). Taste is advice: the direction changes a default, never a word the game
 * wrote.
 *
 * NEW VOICES FIRST (the operator's rule, 2026-11-10): the sheet's style is `mouth` unless the game writes another
 * (`sound.style`), so every event the mouth voices (mouth foley: the swings, the strikes, the staff, the steps on grass,
 * the latch, the creatures) plays that voice, and the rest are realistic as the overlay falls back (styles.js); and
 * where two rows could answer an event, the sheet names the one the mouth voices.
 *
 * The level's mechanics decide which events sound (beats-world reads them as the palette's `auto` does): the sheet only
 * says what each palette cue id is played by. A game overrides any of it by writing it: `sound: { style?, slots?: {…},
 * on?: {…} }`, each a shelf word (sfx-shelf/roster.js). A sheet is suggested where a game has none, never laid behind
 * its back: a level hears it when its game has a `sound` of its own (even an empty one: every level the game builds,
 * levelSheet below) or its quick game says `sfx: 'sheet'`.
 *
 *   levelSheet(G, { manifest?, quick? })  → the audio a level of this game is built with ({ sfx: { sheet }, bed? } over
 *                       the stage's own `audio`), or null: a game on no sheet, whose levels are built as they were
 */
import { SOUNDS, resolveSoundId } from '../sfx-shelf/roster.js';
import { STYLES } from '../sfx-shelf/styles.js';
import { suggestSounds } from '../sfx-shelf/find.js';
import { arsenalOfGame } from './arsenal.js';
import { BASIC_ARSENAL } from './combos.js';
import { stageKit } from '../era/stage.js';
import { resolveBed, BEDS } from '../sfx-shelf/beds.js';
import { gunCues } from './combat/range-sound.js';
import { sfxSound } from '../sfx-shelf/resolve.js';
import { vehicleSounds, modelEngines, modelVehicles } from '../sfx-shelf/vehicle-sounds.js';
import { VEHICLES } from '../vehicle-registry/roster.js';
import { hasFlavor } from '../sound-library/library.js';
import { suitSounds, suitRecorded } from '../sfx-shelf/suit-sounds.js';
import { battleSounds, magicRecorded } from '../sfx-shelf/magic-sounds.js';
import { animalSounds, animalVoice, animalRecorded, peopleVoice } from '../sfx-shelf/animal-sounds.js';
import { ANIMAL_CLASSES } from '../sfx-shelf/animal-voices.js';
import { SKILL_PRESETS, ITEM_PRESETS, FOE_PRESETS } from '../playscape/rpg/presets.js';
import { laidBattles } from './battles.js';
import { POLES } from './feel/cards.js';
import { feelCard } from './feel/lower.js';
import { BOSSES } from './bosses.js';
import { UI_SOUND_SET_IDS } from '../beats/ui-sounds.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// THE MOVESET'S WORDS: what each of a moveset's sounds is on the shelf. The practice room's table (practice-room.js
// roomAudio reads it), so what is heard in the room is what a level plays.
export const MOVE_SOUND_WORDS = Object.freeze({ 'blade-light': 'blade-swing', 'blade-heavy': 'blunt-swing', 'fist-swing': 'swing', 'blade-hit': 'blade-hit', 'finisher-hit': 'knockout-blow',
  punch: 'punch', uppercut: 'uppercut', block: 'block', parry: 'blade-clash', 'guard-break': 'wood-break', 'bow-draw': 'bow-draw', 'bow-shot': 'bow-shot',
  'arrow-hit': 'arrow-target', felled: 'down', cycle: 'weapon-switch', 'foe-swing': 'blade-swing', hurt: 'flesh-impact' });
// a moveset's one-cue events (beats-world.js MOVE_SOUNDS.one) → the table's row
const MOVE_EVENTS = Object.freeze({ block: 'block', parry: 'parry', break: 'guard-break', draw: 'bow-draw', loose: 'bow-shot', arrow: 'arrow-hit', felled: 'felled', cycle: 'cycle', foeSwing: 'foe-swing', hurt: 'hurt' });
const WEAPON_KEYS = Object.freeze(['swing', 'heavy', 'hit', 'finisher']);
// A RUN AND GUN'S VOICES by event (scene/channels/run-audio.js plays them): the buster's (`tap`, `shot` its first charged
// round, `full` the full charge's, `charge` HELD as it builds, its pitch by how full), the hero's (`dash`, `kick` off a
// wall, `cling` on one, `hurt`), its foes' (`foeShot` a round leaving, `foeHit` a robot struck, `armour` a heavy's plating
// glancing it off, `wreck`, `boss` a boss blown apart), a thrower's rock (`lift`, `throw`, `rock` landing, `break` shot
// apart in the air), the boss room's shutter (`shut`), a boss's treads (`treads`, HELD, by its speed) and its exhausts'
// steam (`steam`, HELD), a foe stomped on (`stomp`)
export const RUN_SOUNDS = Object.freeze({ tap: 'buster-shot', shot: 'buster-charged-shot', full: 'buster-full-shot', charge: 'charge-hum',
  dash: 'dodge', kick: 'kick', cling: 'slide', hurt: 'hurt', foeShot: 'shoot', foeHit: 'metal-impact', armour: 'ricochet', wreck: 'wreck-explosion',
  boss: 'big-explosion', lift: 'metal-creak', throw: 'throw', rock: 'stone-impact', break: 'stone-break', shut: 'portcullis', treads: 'tank-engine',
  steam: 'steam-hiss', stomp: 'stomp' });
// A PLATFORMER'S OWN MOVES through the same channel (a feel on the platformer's base whose charge is no shot: Jumping
// Giuseppe's): its wall kick, its wall slide, a blow taken, a foe stomped on, its jump in the air (the double jump); heard
// only where the game's own recordings are (its flavor, sound-library), so a page without the library is as it was
export const PLATFORM_RUN = Object.freeze({ kick: 'kick', cling: 'slide', hurt: 'hurt', stomp: 'stomp', air: 'air-jump' });
// A RUN AND GUN'S MIX: its effects under its score at this level (a busy fire, a tap a press, never buries the music); a
// game's `sound.level` over it
export const RUN_LEVEL = 0.5;
// the run's held voices (a sustain of the shelf's, driven 0 … 1), and the buster's own events (none for a hero without one)
export const RUN_HELD = Object.freeze(['charge', 'treads', 'steam']);
// EACH FOE BY WHAT IT DOES (`run.foes`: { <foe id>: { <move>: <shelf word> } }), by its class's moves (lib/graph/foes/,
// worlds/controllable/foe.js): a robot sparks as it wakes and leaps in (a creature the shelf voices, its own call); a
// hopper springs, a charger revs as it braces and slams into what stops it, a swooper swells as it dives, a turret's
// round is its own (a heavy's a cannon)
export const FOE_MOVES = Object.freeze(['wake', 'hop', 'brace', 'stun', 'dive', 'shot']);
const CLASS_MOVES = Object.freeze({ hopper: { hop: 'bounce-pad' }, charger: { brace: 'motor-rev', stun: 'body-slam' }, swooper: { dive: 'swell-in' }, turret: { shot: 'shoot' } });
const HEAVY_MOVES = Object.freeze({ turret: { shot: 'cannon' } });
const RUN_BUSTER = Object.freeze(['tap', 'shot', 'full', 'charge']);
// a ride by its words: the engine it is heard by (the first that matches; a car's where none does)
const ENGINES = Object.freeze([
  { test: /motor ?(bike|cycle)|\b(bike|cycle|scooter|chopper|cruiser|superbike|dirt ?bike|moped)\b/, voice: 'motorbike-engine' },
  { test: /\b(kart|go-?kart|buggy)\b/, voice: 'kart-engine' },
  { test: /\b(tank|tracked|apc|halftrack)\b/, voice: 'tank-engine' },
  { test: /\b(truck|lorry|bus|van|minivan|carrier|tractor|pickup|jeep|humvee|diesel)\b/, voice: 'diesel-engine' },
  { test: /\b(boat|speedboat|skiff|launch|jet ?ski)\b/, voice: 'boat-engine' },
  { test: /./, voice: 'car-engine' },
]);
const GUN_KEYS = Object.freeze(['shot', 'reload', 'hit', 'draw']);
const fail = (m) => new Error(`gameworld: sound${m}`);

// the palette cue ids a mechanic plays (sfx-palettes.js MECHANIC_SFX) that the shelf's newest voices answer better
const ON_FRESH = Object.freeze({ door: 'latch' });

// a weapon by its words: what its swing and its blow are on the shelf
const WEAPONS = [
  { test: /\b(staff|bo|quarterstaff|pole|spear|naginata)\b/, swing: 'staff-swing', strike: 'blunt-hit', why: 'a staff' },
  { test: /\b(nunchaku|nunchuck|nunchuk|chain sticks)s?\b/, swing: 'nunchaku', strike: 'blunt-hit', why: 'nunchaku' },
  { test: /\b(katana|tachi|wakizashi|odachi)\b/, swing: 'katana-swing', heavy: 'katana-heavy-swing', strike: 'blade-hit', why: 'a katana' },
];
// a beast by its species: its voice
const BEASTS = [
  { test: /\b(dog|hound|puppy|pup)s?\b/, voice: 'dog-bark' },
  { test: /\b(house ?cat|kitten|cat)s?\b/, voice: 'cat-hiss' },
  { test: /\b(horse|pony|stallion|mare)s?\b/, voice: 'horse-neigh' },
  { test: /\b(crow)s?\b/, voice: 'crow' },
  { test: /\b(raven)s?\b/, voice: 'raven' },
  { test: /\b(eagle|hawk|falcon|raptor)s?\b/, voice: 'eagle' },
  { test: /\b(goose|geese)\b/, voice: 'goose' },
  { test: /\b(duck)s?\b/, voice: 'duck' },
  { test: /\b(rooster|cockerel)s?\b/, voice: 'rooster' },
  { test: /\b(chicken|hen)s?\b/, voice: 'chicken' },
  { test: /\b(snake|rattlesnake|serpent|viper)s?\b/, voice: 'rattle' },
  { test: /\b(bat)s?\b/, voice: 'bat-chatter' },
  { test: /\b(lion|tiger|panther|leopard|jaguar)s?\b/, voice: 'roar-lion' },
  { test: /\b(bear)s?\b/, voice: 'roar-bear' },
  { test: /\b(dragon|kaiju|monster|dinosaur|rex|titan|giant)s?\b/, voice: 'roar-monster' },
  { test: /\b(wolf|wolves|boar|beast|jackal|hyena)s?\b/, voice: 'snarl' },
];

const wordsOf = (W) => `${W.id ?? ''} ${W.name ?? ''} ${W.item ?? ''}`.toLowerCase();

/** The hero's swing and blow, from the first weapon it fights with (the world's arsenal, its feel's kit, or the basic). */
function strikeOf(G) {
  const A = arsenalOfGame(G)?.arsenal ?? BASIC_ARSENAL;
  const W = (A.weapons ?? [])[0];
  if (!W) return { swing: 'swing', strike: 'punch', why: 'no weapon: a fist' };
  const k = WEAPONS.find((x) => x.test.test(wordsOf(W)));
  if (k) return { swing: k.swing, strike: k.strike, why: `${k.why} (${W.name ?? W.id})` };
  if ((W.figure ?? 'drawn') === 'drawn') return { swing: 'blade-swing', strike: 'blade-hit', why: `a blade (${W.name ?? W.id})` };
  return { swing: 'swing', strike: 'punch', why: `a fist (${W.name ?? W.id})` };
}

/**
 * The moveset's sounds for a game with an arsenal, each a shelf word: { swing: { <weapon>: { light, heavy?, finisher? } },
 * hit: { <weapon>: { … } }, block, parry, … }, and why each weapon sounds as it does. Null with no arsenal.
 */
function movesOf(G, own) {
  const A = arsenalOfGame(G)?.arsenal;
  if (!A || !(A.weapons ?? []).length) return null;
  const T = MOVE_SOUND_WORDS, swing = {}, hit = {}, why = {};
  for (const W of A.weapons) {
    const k = WEAPONS.find((x) => x.test.test(wordsOf(W))), blade = (W.figure ?? 'drawn') === 'drawn', o = own.weapons?.[W.id] ?? {};
    const sw = k ? { light: k.swing, heavy: k.heavy ?? k.swing } : blade ? { light: T['blade-light'], heavy: T['blade-heavy'] } : { light: T['fist-swing'] };
    const ht = k ? { light: k.strike, heavy: k.strike } : blade ? { light: T['blade-hit'], heavy: T['blade-hit'] } : { light: T.punch, heavy: T.uppercut };
    // (the game's two slots, where it wrote them, are every weapon's light swing and blow; a weapon's own word over them)
    const light = o.swing ?? own.slots?.swing ?? sw.light, heavy = o.heavy ?? (o.swing || own.slots?.swing ? light : sw.heavy);
    const blow = o.hit ?? own.slots?.strike ?? ht.light;
    swing[W.id] = { light, ...(heavy ? { heavy, finisher: heavy } : {}) };
    hit[W.id] = { light: blow, heavy: o.hit ?? own.slots?.strike ?? ht.heavy, finisher: o.finisher ?? T['finisher-hit'] };
    why[`weapon:${W.id}`] = Object.keys(o).length ? 'the game says so' : k ? `${k.why} (${W.name ?? W.id})` : blade ? `a blade (${W.name ?? W.id})` : `a fist (${W.name ?? W.id})`;
  }
  const one = Object.fromEntries(Object.entries(MOVE_EVENTS).map(([ev, row]) => [ev, own.moves?.[ev] ?? T[row]]));
  return { moves: { swing, hit, ...one }, why };
}

// A LEVEL'S PLACE, in words: its stage kit (the level's own, else the world's: a composed game's stages are laid on
// `style.kit` and carry none themselves), its weather (the level's climate and the world's `style.weather`), its hour
// and its look's title (a geocube's: "Gothic night")
const GRASS_SHELLS = new Set(['nature', 'jungle', 'isekai']);
function placeOf(G, manifest) {
  const w = manifest?.weather;
  const climate = typeof w === 'string' ? w : isObj(w) ? (typeof w.climate === 'string' ? w.climate : isObj(w.climate) ? Object.keys(w.climate).join(' ') : '') : '';
  const own = typeof manifest?.kit === 'string' ? manifest.kit : null, world = typeof G?.style?.kit === 'string' ? G.style.kit : null;
  const kit = own ?? world;
  const weather = [climate, typeof G?.style?.weather === 'string' ? G.style.weather : ''].filter(Boolean).join(' ');
  const hour = [manifest?.time, manifest?.lighting?.time, isObj(manifest?.geocube) ? manifest.geocube.title : null].filter((x) => typeof x === 'string').join(' ');
  return { kit, own, world, shell: kit ? stageKit(kit)?.shell ?? null : null, weather: weather.toLowerCase(), hour: hour.toLowerCase() };
}

// a place's own words for its ground, before its shell: snow, sand, mud, dry leaves, gravel
const GROUNDS = [
  { test: /snow|ice|winter|tundra|frost|alpine|blizzard/, step: 'step-snow' }, { test: /desert|sand|dune|beach|dust/, step: 'step-sand' },
  { test: /swamp|bog|marsh|mire/, step: 'step-mud' }, { test: /autumn|fall-forest/, step: 'step-leaves' }, { test: /quarry|gravel|scree/, step: 'step-gravel' },
];
/** The ground the hero walks: what the place's words say (its kit's name, its weather: snow, sand, mud, leaves,
 *  gravel), a played town's or district's pavement, a building's rooms (its `program`) stone, else grass on a stage
 *  grown on a nature, jungle or isekai kit, stone where it is built. */
function stepOf(G, manifest) {
  const P = placeOf(G, manifest), words = [P.kit, P.weather].filter(Boolean).join(' ');
  const named = words ? GROUNDS.find((x) => x.test.test(words)) : null;
  if (named) return { step: named.step, why: `${P.kit && named.test.test(P.kit) ? `a ${P.kit} stage` : `${P.weather} weather`}: ${SOUNDS[named.step].label}` };
  // (a played town or district is walked on its pavements, whatever kit the world's other stages grow on)
  if (playedCity(manifest)) return { step: 'step-pavement', why: 'a street: a pavement underfoot, a heel\'s click' };
  // (a building fought inside, its program's rooms, is stone underfoot, whatever the world's other stages grow on)
  if (isObj(manifest?.program)) return { step: 'step-concrete', why: 'a building\'s rooms: stone underfoot' };
  const a = (w) => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;
  if (GRASS_SHELLS.has(P.shell)) return { step: 'step-grass', why: `${a(P.shell)} stage${P.own ? '' : ` (the world's kit, ${P.kit})`}: grass underfoot` };
  return { step: 'step-concrete', why: P.kit ? `${a(P.shell ?? P.kit)} stage: stone underfoot` : 'stone underfoot' };
}

// a beast struck: the short voice the shelf has for its kind (a big cat's short roar); the rest take the blow's own sound
const BEAST_HURT = Object.freeze({ 'roar-lion': 'roar-lion-short' });
// a foe drawn as a person (`skin.people`): the voice family's efforts
const PERSON_SOUNDS = Object.freeze({ attack: 'attack-shout', hurt: 'hurt-grunt', down: 'hurt-heavy' });
const FOE_KEYS = Object.freeze(['attack', 'hurt', 'down']);

/** What each foe of the bestiary sounds like on its attack, on a blow taken and as it falls: { <id>: { attack?, hurt?, down? } }. */
function foeSoundsOf(G, voices, own) {
  const out = {}, why = {};
  for (const [id, e] of Object.entries(isObj(G?.foes) ? G.foes : {})) {
    const o = own.foes?.[id] ?? {};
    // (an animal heard by its voice class, sfx-shelf/animal-sounds.js: its species, else its class's stand-in; its
    // threat as it attacks, its hurt, its death; only where the library records the class, else as before)
    // (a people heard as a class of its own, the undead, the orcish, the infernal, sfx-shelf/animal-sounds.js PEOPLE_VOICE;
    // every other people as a person)
    const A = e?.skin?.people ? (peopleVoice(e.skin.people) ? animalSounds(peopleVoice(e.skin.people)) : null) : animalSounds(String(e?.skin?.species ?? e?.class ?? id));
    const animal = A?.voice && animalRecorded(A.voice) ? A : null;
    const base = animal ? { attack: animal.alert, hurt: animal.hurt, down: animal.death }
      : voices[id] ? { attack: voices[id], ...(BEAST_HURT[voices[id]] ? { hurt: BEAST_HURT[voices[id]] } : {}) } : e?.skin?.people && !peopleVoice(e.skin.people) ? { ...PERSON_SOUNDS } : {};
    const S = { ...base, ...o };
    if (!Object.keys(S).length) continue;
    out[id] = S;
    why[`foe:${id}:sounds`] = Object.keys(o).length ? 'the game says so' : animal ? `heard as ${ANIMAL_CLASSES[animal.voice].label}: its threat, its hurt, its death` : voices[id] ? `its attack in its own voice (${SOUNDS[voices[id]].label})` : 'drawn as a person: a shout, a grunt, a cry';
  }
  return { foeSounds: out, why };
}

/** Each fielded beast's voice, by its skin's species. */
function foeVoices(G) {
  const out = {}, why = {};
  for (const [id, e] of Object.entries(isObj(G?.foes) ? G.foes : {})) {
    const sp = String(e?.skin?.species ?? e?.class ?? id).toLowerCase();
    const b = BEASTS.find((x) => x.test.test(sp));
    if (b) { out[id] = b.voice; why[`foe:${id}`] = `a ${sp}: ${SOUNDS[b.voice].label}`; }
  }
  return { foes: out, why };
}

/** A game's own `sound` (its style, its slots and cues by shelf word), checked; throws `gameworld: sound…`. */
export function readSound(S) {
  if (S === undefined) return {};
  if (!isObj(S)) throw fail(` is { style?, flavor?, menus?, bosses?, slots?, on?, weapons?, moves?, guns?, foes?, run?, ride?, suit?, battle?, bed?, vary?, level?, pan? } (got ${JSON.stringify(S)})`);
  if (S.bed !== undefined && S.bed !== false && !resolveBed(S.bed)) throw fail(`.bed '${S.bed}' is a bed (${Object.keys(BEDS).join(', ')}) or false`);
  if (S.level !== undefined && !(Number.isFinite(S.level) && S.level >= 0 && S.level <= 1)) throw fail(`.level is the effects' level under the score, 0 to 1`);
  if (S.vary !== undefined && typeof S.vary !== 'boolean') throw fail(`.vary is true or false (every hit a variant: a combo, a burst of fire, never one sound said twice)`);
  if (S.pan !== undefined && typeof S.pan !== 'boolean') throw fail(`.pan is true or false (each sound heard on the side its source is: a guard's step behind and to the left is heard there)`);
  if (S.style !== undefined && !(S.style in STYLES)) throw fail(`.style '${S.style}' is one of ${Object.keys(STYLES).join(', ')}`);
  if (S.flavor !== undefined && S.flavor !== false && !(typeof S.flavor === 'string' && /^[a-z0-9-]+$/.test(S.flavor))) throw fail(`.flavor is a game's own recorded sounds by name (a box variant's: 'vampire-sonata'), or false for none; unsaid, its feel's`);
  if (S.bosses !== undefined) {
    if (!isObj(S.bosses)) throw fail(`.bosses is { patterns?: { <pattern>: { tell?, strike? } }, shed?, fall?, gates?: { <event>: word | false } }, each a shelf word (sfx-shelf/boss-sounds.js)`);
    for (const [p, M] of Object.entries(S.bosses.patterns ?? {})) for (const [k, w] of Object.entries(M ?? {})) if (!resolveSoundId(w)) throw fail(`.bosses.patterns.${p}.${k}: '${w}' is not a sound on the shelf`);
    for (const k of ['shed', 'fall']) if (S.bosses[k] !== undefined && S.bosses[k] !== false && !resolveSoundId(S.bosses[k])) throw fail(`.bosses.${k}: '${S.bosses[k]}' is not a sound on the shelf`);
    for (const [k, w] of Object.entries(S.bosses.gates ?? {})) if (w !== false && !resolveSoundId(w)) throw fail(`.bosses.gates.${k}: '${w}' is not a sound on the shelf`);
  }
  if (S.menus !== undefined && !UI_SOUND_SET_IDS.includes(S.menus)) throw fail(`.menus is the sound set its menus play (${UI_SOUND_SET_IDS.join(', ')}); unsaid, its rail's or its look's`);
  if (S.battle !== undefined && S.battle !== false) throw fail(`.battle is false (no battle sounds), or left out: a game's battles are heard by the magic kit where the library records it`);
  if (S.suit !== undefined) { try { suitSounds(S.suit); } catch (e) { throw fail(`.suit: ${e.message.replace(/^suit sounds: /, '')}`); } }
  const word = (at, w) => { if (!resolveSoundId(w)) throw fail(`${at}: '${w}' is not a sound on the shelf; ${suggestSounds(w)}`); };
  for (const k of ['slots', 'on']) for (const [slot, w] of Object.entries(S[k] ?? {})) word(`.${k}.${slot}`, w);
  if (S.moves !== undefined) {
    if (!isObj(S.moves)) throw fail(`.moves is { ${Object.keys(MOVE_EVENTS).join('?, ')}? }, each a shelf word`);
    for (const [ev, w] of Object.entries(S.moves)) { if (!(ev in MOVE_EVENTS)) throw fail(`.moves.${ev} is not a moveset's event (${Object.keys(MOVE_EVENTS).join(', ')})`); word(`.moves.${ev}`, w); }
  }
  if (S.guns !== undefined) {
    if (!isObj(S.guns)) throw fail(`.guns is { <gun's name>: { ${GUN_KEYS.join('?, ')}? } }, each a shelf word`);
    for (const [id, o] of Object.entries(S.guns)) {
      if (!isObj(o)) throw fail(`.guns.${id} is { ${GUN_KEYS.join('?, ')}? }, each a shelf word`);
      for (const [k, w] of Object.entries(o)) { if (!GUN_KEYS.includes(k)) throw fail(`.guns.${id}.${k}: a gun's sounds are ${GUN_KEYS.join(', ')}`); word(`.guns.${id}.${k}`, w); }
    }
  }
  if (S.foes !== undefined) {
    if (!isObj(S.foes)) throw fail(`.foes is { <foe id>: { ${FOE_KEYS.join('?, ')}? } }, each a shelf word`);
    for (const [id, o] of Object.entries(S.foes)) {
      if (!isObj(o)) throw fail(`.foes.${id} is { ${FOE_KEYS.join('?, ')}? }, each a shelf word`);
      for (const [k, w] of Object.entries(o)) { if (!FOE_KEYS.includes(k)) throw fail(`.foes.${id}.${k}: a foe's sounds are ${FOE_KEYS.join(', ')}`); word(`.foes.${id}.${k}`, w); }
    }
  }
  if (S.run !== undefined && S.run !== false) {
    if (!isObj(S.run)) throw fail(`.run is { ${Object.keys(RUN_SOUNDS).join('?, ')}?, foes? }, each a shelf word, or false`);
    for (const [ev, w] of Object.entries(S.run)) {
      if (ev === 'foes') {
        if (!isObj(w)) throw fail(`.run.foes is { <foe id>: { ${FOE_MOVES.join('?, ')}? } }, each a shelf word`);
        for (const [id, o] of Object.entries(w)) {
          if (!isObj(o)) throw fail(`.run.foes.${id} is { ${FOE_MOVES.join('?, ')}? }, each a shelf word`);
          for (const [k, x] of Object.entries(o)) { if (!FOE_MOVES.includes(k)) throw fail(`.run.foes.${id}.${k}: a foe's moves are ${FOE_MOVES.join(', ')}`); word(`.run.foes.${id}.${k}`, x); }
        }
        continue;
      }
      if (!(ev in RUN_SOUNDS) && !(ev in PLATFORM_RUN)) throw fail(`.run.${ev} is not a run and gun's event (${Object.keys(RUN_SOUNDS).join(', ')})`);
      word(`.run.${ev}`, w);
      if (RUN_HELD.includes(ev) && !sfxSound(w)?.sustain) throw fail(`.run.${ev} '${w}' is a held voice of the shelf (as '${RUN_SOUNDS[ev]}' is)`);
    }
  }
  if (S.ride !== undefined && S.ride !== false) {
    const v = typeof S.ride === 'string' && resolveSoundId(S.ride) ? sfxSound(S.ride) : null;
    if (!v?.sustain) throw fail(`.ride '${S.ride}' is a held voice of the shelf (an engine: ${ENGINES.map((e) => e.voice).join(', ')}) or false`);
  }
  if (S.weapons !== undefined) {
    if (!isObj(S.weapons)) throw fail(`.weapons is { <weapon id>: { ${WEAPON_KEYS.join('?, ')}? } }, each a shelf word`);
    for (const [id, o] of Object.entries(S.weapons)) {
      if (!isObj(o)) throw fail(`.weapons.${id} is { ${WEAPON_KEYS.join('?, ')}? }, each a shelf word`);
      for (const [k, w] of Object.entries(o)) { if (!WEAPON_KEYS.includes(k)) throw fail(`.weapons.${id}.${k}: a weapon's sounds are ${WEAPON_KEYS.join(', ')}`); word(`.weapons.${id}.${k}`, w); }
    }
  }
  return S;
}

/** A run and gun's own voices (see the header): { run: { <event>: <shelf word> }, why } | null, for a game whose feel is a
 *  run and gun's; the buster's events where its hero carries one, a boss's treads where a level's boss rolls. */
function platformRun(pole, own) {
  if (!hasFlavor(pole)) return null;
  const run = Object.fromEntries(Object.entries(PLATFORM_RUN).map(([ev, w]) => [ev, own.run?.[ev] ?? w]));
  const why = { run: `a platformer (${POLES[pole].name}): its wall kick, its wall slide, a blow taken, a foe stomped on, its jump in the air` };
  for (const ev of Object.keys(own.run ?? {})) why[`run:${ev}`] = 'the game says so';
  return { run, why, platform: true };
}

export function runSounds(G, own = readSound(G?.sound)) {
  if (own.run === false) return null;
  const F = G?.feel, pole = typeof F === 'string' ? F : isObj(F) ? F.pole : null;
  if (pole && POLES[pole]?.base === 'platformer' && POLES[pole]?.set?.charge?.kind !== 'shot') return platformRun(pole, own);
  if (!pole || POLES[pole]?.set?.charge?.kind !== 'shot') return null;
  let buster = true;
  try { buster = feelCard(F)?.charge?.kind === 'shot'; } catch { buster = false; }
  const bosses = Object.values(isObj(G?.levels) ? G.levels : {}).map((L) => BOSSES[L?.sidemap?.boss]).filter(Boolean);
  const rolls = bosses.some((B) => B.roll), vents = bosses.some((B) => B.workbot);
  const keep = (ev) => (buster || !RUN_BUSTER.includes(ev)) && (ev !== 'treads' || rolls) && (ev !== 'steam' || vents);
  const run = Object.fromEntries(Object.entries(RUN_SOUNDS).filter(([ev]) => keep(ev)).map(([ev, w]) => [ev, own.run?.[ev] ?? w]));
  // (each foe of its bestiary by its class's moves; a robot's wake a spark, a creature's its own call where the shelf has it)
  const foes = {};
  for (const [id, F] of Object.entries(isObj(G?.foes) ? G.foes : {})) {
    const ooze = [].concat(F?.skin?.ooze ?? []), robot = ooze.includes('herobot') || F?.skin?.bot !== undefined || F?.skin?.drone !== undefined, species = F?.skin?.species;
    const call = !robot && species && resolveSoundId(species) && !sfxSound(species)?.sustain ? resolveSoundId(species) : null;
    // (a beast that braces to charge braces in its own voice, its threat, where the library records its class: a motor's rev is a machine's)
    const beast = !robot && species ? animalSounds(String(species)) : null, braces = beast?.voice && CLASS_MOVES[F?.class]?.brace ? { brace: animalRecorded(beast.voice) ? beast.alert : null } : {};
    const M = { ...(robot ? { wake: 'spark' } : call ? { wake: call } : {}), ...(CLASS_MOVES[F?.class] ?? {}), ...braces, ...(F?.rank === 'elite' ? HEAVY_MOVES[F?.class] ?? {} : {}), ...(own.run?.foes?.[id] ?? {}) };
    for (const k of Object.keys(M)) if (M[k] == null) delete M[k];
    if (Object.keys(M).length) foes[id] = M;
  }
  if (Object.keys(foes).length) run.foes = foes;
  const why = { run: `a run and gun (${POLES[pole].name})${buster ? ': its buster' : ''}, its robot foes${Object.keys(foes).length ? ' each by what it does' : ''}${rolls ? ', a boss on treads' : ''}${vents ? ', its exhausts steaming' : ''}` };
  for (const ev of Object.keys(own.run ?? {})) why[`run:${ev}`] = 'the game says so';
  return { run, why };
}

// A MOBILE SUIT'S SLOTS (a feel with a mech: its weight, feel/cards.js `mount`; or the game's own suit, `sound.suit`): its
// footfall, its landing, its jump and its roll by the suit kit (sfx-shelf/suit-sounds.js), its swing and its blow by the
// first blade it carries. A suit the game designs (`sound.suit`) is heard as written; one its feel implies only where the
// library records it, so a page without the library is as it was. A word with no voice yet (a variant unrecorded and
// with no stand-in) leaves the slot as it was.
function suitSlots(G, own) {
  const F = G?.feel, pole = typeof F === 'string' ? F : isObj(F) ? F.pole : null, mount = pole ? POLES[pole]?.mount : undefined;
  if (own.suit === undefined && !Number.isFinite(mount)) return null;
  const K = suitSounds(own.suit ?? { weight: mount });
  if (own.suit === undefined && !suitRecorded(K)) return null;
  const blade = K.arms.map((a) => K.loadout[a]).find((a) => a.swing);
  const want = { step: K.step, land: K.land, jump: K.jump, dodge: K.dodge, ...(blade ? { swing: blade.swing, strike: blade.hit } : {}) };
  const slots = Object.fromEntries(Object.entries(want).filter(([, w]) => sfxSound(w)));
  const why = Object.fromEntries(Object.keys(slots).map((k) => [k, `the suit (${K.weight}, ${K.drive}: ${['swing', 'strike'].includes(k) ? K.why.arms : K.why.weight})`]));
  return { slots, why, suit: { weight: K.weight, drive: K.drive, arms: K.arms } };
}

// A PARTY BATTLE'S SOUNDS (a game that lays battles, gameworld/battles.js: Isekai Party's, a world that fights turn by
// turn): each happening of its fights by the magic kit (sfx-shelf/magic-sounds.js battleSounds), its skills the presets'
// and its own, each elemental one at its tier, and each foe's fall in its own voice (the animal shelf's, by its id or its
// name); only where the library records them, so a page without it is as it was
function battleOf(G) {
  if (!G || G.sound?.battle === false) return null;
  const magic = magicRecorded();
  // (each foe's fall in its own voice, the animal shelf's, where the library records its class)
  if (!magic && !Object.keys(ANIMAL_CLASSES).some((v) => animalRecorded(v))) return null;
  // (a world the battles cannot be read from fights none: its sounds never break a game)
  let L = null;
  try { L = laidBattles(G); } catch { return null; }
  if (L.battles === undefined || L.battles?.on === 'board') return null;
  const own = (k) => (isObj(L.battles[k]) ? L.battles[k] : {});
  const foes = { ...FOE_PRESETS, ...own('foes') };
  const falls = Object.keys(foes).sort().map((id) => [id, animalVoice(id) ?? animalVoice(String(foes[id]?.name ?? ''))]).filter(([, v]) => v && animalRecorded(v)).map(([id, v]) => [`ko:${id}`, `${v}-death`]);
  const B = magic ? battleSounds({ ...SKILL_PRESETS, ...own('skills') }, { items: { ...ITEM_PRESETS, ...own('items') } }) : null;
  if (!B && !falls.length) return null;
  return { order: B?.order ?? [], ends: [...falls, ...(B?.ends ?? [])], also: B?.also ?? {} };
}

/** The game's sheet (see the header). */
export function soundSheet(G, { manifest = null } = {}) {
  const own = readSound(G?.sound);
  // (its style: the game's own word, else the audio direction's `sfx` (audio-direction.js, the music department's
  // taste), else the newest voices)
  const style = own.style ?? G?.music?.direction?.sfx ?? 'mouth';
  const st = strikeOf(G), sp = stepOf(G, manifest), fv = foeVoices(G);
  const mv = movesOf(G, own);
  const fs = foeSoundsOf(G, fv.foes, own);
  const rn = runSounds(G, own);
  const su = suitSlots(G, own);
  const slots = { step: sp.step, jump: 'jump', land: 'land', dodge: 'dodge', swing: st.swing, strike: st.strike, ...(su?.slots ?? {}), ...(own.slots ?? {}) };
  const on = { ...ON_FRESH, ...(Object.values(fv.foes).length ? { alarm: Object.values(fv.foes)[0] } : {}), ...(own.on ?? {}) };
  const why = { step: sp.why, swing: st.why, strike: st.why, door: 'a door opening: the latch (a new voice)', ...(su?.why ?? {}), ...fv.why, ...fs.why, ...(mv?.why ?? {}), ...(rn?.why ?? {}),
    ...(on.alarm && !own.on?.alarm ? { alarm: `spotted: the ${Object.keys(fv.foes)[0]}'s voice` } : {}) };
  for (const k of Object.keys(own.slots ?? {})) why[k] = 'the game says so';
  for (const k of Object.keys(own.on ?? {})) why[k] = 'the game says so';
  const id = (w) => resolveSoundId(w);
  const fresh = (w) => !!SOUNDS[id(w)]?.voices?.mouth;
  const owed = [];
  if (style === 'mouth') for (const [k, w] of Object.entries(slots)) if (!fresh(w)) owed.push(`${k}: '${id(w)}' has no new voice yet (it plays realistic)`);
  const mute = Object.keys(isObj(G?.foes) ? G.foes : {}).filter((id) => !fs.foeSounds[id]);
  if (mute.length && !rn) owed.push(`${mute.join(', ')}: no voice of its own (neither a beast the shelf voices nor drawn as a person): it sounds only by the blows it gives and takes`);
  if (rn && style === 'mouth') { const old = Object.entries(rn.run).filter(([ev, w]) => ev !== 'foes' && !fresh(w)).map(([ev]) => ev); if (old.length) owed.push(`the run's ${old.join(', ')}: no new voice yet (they play realistic)`); }
  // (its FLAVOR: a game's own recorded sounds, its feel's pole's (Galaxy Boy's), where the library holds them)
  // (a game's own `sound.flavor` over its pole's, a box variant's: Vampire Sonata's castle is no robot's; false, none)
  const F = G?.feel, pole = typeof F === 'string' ? F : isObj(F) ? F.pole : null;
  const flavor = own.flavor !== undefined ? (typeof own.flavor === 'string' && hasFlavor(own.flavor) ? own.flavor : null) : pole && hasFlavor(pole) ? pole : null;
  if (flavor) why.flavor = `its own recorded sounds (${flavor}'s), ahead of the shelf's`;
  const battle = battleOf(G);
  if (battle) why.battle = 'its battles heard by the magic kit: each element at its tier, the statuses, the heals, the fight\'s moments';
  return { style, ...(flavor ? { flavor } : {}), ...(su ? { suit: su.suit } : {}), ...(battle ? { battle } : {}), slots, on, ...(mv ? { moves: mv.moves } : {}), ...(rn ? { run: rn.run } : {}), ...(rn?.platform ? { platform: true } : {}), foes: fv.foes, foeSounds: fs.foeSounds, why, owed };
}

// a place's environment by its words (its own kit, its weather, its hour and its look's title): the bed it lays under the score
const ENVIRONMENTS = [
  { test: /rain|storm|monsoon/, bed: 'rain' }, { test: /cave|cavern|crypt|dungeon|mine|grotto/, bed: 'cave' },
  { test: /swamp|bog|marsh|mire|bayou/, bed: 'swamp' }, { test: /farm|barn|ranch|pasture|meadow/, bed: 'farm' },
  { test: /night|moon|midnight/, bed: 'night' }, { test: /forest|wood|grove|jungle|glade|bamboo|sakura/, bed: 'forest' },
];
// (the world's kit speaks for a level's bed only where it names a wood: the default meadow is under every composed
// world, a desert's and a city's too, and says nothing of what is heard there)
const WOODED = /forest|wood|grove|jungle|glade|bamboo|sakura/;
/**
 * A level's bed (sfx-shelf/beds.js), or null: the game's own (`sound.bed`, a bed or false), else what its place says
 * (its own kit's name, its weather, its hour or its look's title: rain over a forest, night over a meadow; a wooded
 * world kit), else a nature or jungle stage's forest. A built stage lays none.
 */
export function sheetBed(G, { manifest = null } = {}) {
  const own = G?.sound?.bed;
  if (own === false) return null;
  if (own !== undefined) return resolveBed(own);
  // (a built stage, a building's rooms by its program: inside, so the night or the weather outside lays nothing; its
  // own sounds are its machines' and its people's)
  if (manifest && manifest.kind === 'stage' && manifest.program) return null;
  const P = placeOf(G, manifest);
  const words = [P.weather, P.hour, P.own, P.world && WOODED.test(P.world) ? P.world : null].filter(Boolean).join(' ');
  const hit = words ? ENVIRONMENTS.find((x) => x.test.test(words)) : null;
  if (hit) return hit.bed;
  // (a played town or district: the street's own bed)
  if (playedCity(manifest)) return 'city';
  return P.own && (P.shell === 'nature' || P.shell === 'jungle') ? 'forest' : null;
}

// a place's space by its words: where a level's sounds are heard (the SFX mixer's spaces)
const SPACES = [
  { test: /vacuum|orbit|space station|moon|asteroid|cosmos/, space: 'vacuum' }, { test: /cave|cavern|crypt|mine|grotto|sewer|catacomb/, space: 'cavern' },
  { test: /hangar|warehouse|cathedral|arena|stadium|factory/, space: 'hangar' }, { test: /dungeon|interior|room|house|castle|tavern|shop|lab|station|corridor/, space: 'interior' },
];
/**
 * The space a level's sounds are heard in, for a game with an audio direction (`music`): the direction's own
 * (`music.direction.space`), else what the level's place says (a cave a cavern, a room an interior, else the open). A
 * game with no `music` names none: its levels are mixed as they were.
 */
export function levelSpace(G, { manifest = null } = {}) {
  if (G?.music === undefined) return null;
  const own = G.music?.direction?.space;
  if (own) return own;
  const P = placeOf(G, manifest), words = [P.own, manifest?.kind === 'floorplan' || manifest?.building ? 'interior' : null, typeof manifest?.title === 'string' ? manifest.title.toLowerCase() : null].filter(Boolean).join(' ');
  return (words ? SPACES.find((x) => x.test.test(words)) : null)?.space ?? 'open';
}

/**
 * Whether a game's hits vary (each a seeded variant: a sword combo, a burst of gunfire, a beam's shots never one sound
 * said twice): what its `sound.vary` says, else on for a game on the sound sheet (`sfx: 'sheet'`, or a `sound` of its
 * own), off for a game made before it, so that one sounds as it did. The rooms and the firing range read it.
 */
export function variesHits(G) {
  if (G?.sound?.vary !== undefined) return G.sound.vary;
  return G?.sound !== undefined || G?.quick?.sfx === 'sheet';
}

/** The level's audio word for the sheet (beats-world.js resolves `sfx: { sheet }`): what the shelf plays each slot and cue by. */
/** How loud a step is played beside the game's other sounds (a share of a cue's own level): it sounds twice a stride
 * for as long as the hero moves, so at a blow's level it is all a player hears. A game's own: `sound.steps`. */
export const STEP_GAIN = 0.15;
export function sheetAudio(G, opts = {}) {
  const S = soundSheet(G, opts);
  const space = levelSpace(G, opts);
  // (the effects' level under the score: the game's own, else a run and gun's)
  const level = Number.isFinite(G?.sound?.level) ? G.sound.level : S.run && !S.platform ? RUN_LEVEL : null;
  return { sheet: { style: S.style, ...(S.flavor ? { flavor: S.flavor } : {}), ...(isObj(G?.sound?.bosses) ? { bosses: G.sound.bosses } : {}), slots: S.slots, on: S.on, steps: { gain: Number.isFinite(G?.sound?.steps) ? G.sound.steps : STEP_GAIN }, ...(space || G?.sound?.pan ? { mix: { ...(space ? { space } : {}), ...(G?.sound?.pan ? { pan: true } : {}) } } : {}), ...(S.moves ? { moves: S.moves } : {}), ...(Object.keys(S.foeSounds).length ? { foes: S.foeSounds } : {}), ...(S.run ? { run: S.run } : {}), ...(S.battle ? { battle: S.battle } : {}), ...(level != null ? { level } : {}) } };
}

/**
 * Whether a game is on the sheet: it writes a `sound` of its own, or its quick game asks (`sfx: 'sheet'`). A quick
 * game that names another `sfx` (a palette, 'auto') keeps that: what it says of its levels wins over the default.
 */
export function onSheet(G, quick = G?.quick) {
  if (quick?.sfx !== undefined) return quick.sfx === 'sheet';
  return G?.sound !== undefined;
}

/**
 * The audio a level of the game is built with (levels.js levelOrder's `audio`), or null where the game is on no sheet
 * (the level then carries what it carried). The stage's own audio is kept under it: the sheet adds the sounds and the
 * bed, and replaces neither a soundtrack nor an `sfx` the stage wrote itself.
 */
export function levelSheet(G, { manifest = null, quick = G?.quick } = {}) {
  if (!onSheet(G, quick)) return null;
  const own = isObj(manifest?.audio) ? manifest.audio : {};
  const bed = own.bed === undefined ? sheetBed(G, { manifest }) : null;
  return { ...own, ...(own.sfx === undefined ? { sfx: sheetAudio(G, { manifest }) } : {}), ...(bed ? { bed } : {}) };
}

/**
 * A sheet game's guns, heard: each of a level's carried guns (`slots`: [{ name, weapon }], a kit's loadout) by what it
 * is, or by the game's word (`sound.guns`). → { sfx: { <name>: { shot, reload, hit, draw } }, cues } (range-sound.js
 * gunCues), or null for a game on no sheet. Realistic whatever the sheet's style: no other style voices a gunshot by
 * its cartridge.
 */
export function gunSounds(G, slots, { quick = G?.quick } = {}) {
  if (!onSheet(G, quick) || !Array.isArray(slots) || !slots.length) return null;
  try { return gunCues({ slots, sounds: readSound(G?.sound).guns ?? {} }); } catch (e) { throw fail(`.guns: ${e.message}`); }
}

/**
 * A ride's top speed (units/s) from its rule: what it says (`topSpeed`, a governed car's; `speed`, a simple ride's),
 * else where its power meets its drag (a `drive` rule's horsepower and drag: P = drag · v³). Null where none can be read.
 */
export function rideTop(rule) {
  if (!isObj(rule)) return null;
  if (rule.topSpeed > 0) return rule.topSpeed;
  if (rule.speed > 0) return rule.speed;
  return rule.horsepower > 0 && rule.drag > 0 ? Math.cbrt((rule.horsepower * 745.7) / rule.drag) : null;
}

/**
 * A sheet game's ride, heard: the engine a driven level plays, a held voice following the ride's speed. `words` say
 * what is ridden (the ride's word, its class, its archetype), `top` its top speed (units/s). → { engine: { voice:
 * <shelf word>, top }, why } for the level's audio (beats-world.js `audio.engine`), or null: a game on no sheet, a
 * game that says `sound.ride: false`, a ride with no top speed.
 */
export function rideSound(G, { words = '', top = null, quick = G?.quick } = {}) {
  if (!onSheet(G, quick) || !(top > 0)) return null;
  const own = readSound(G?.sound).ride;
  if (own === false) return null;
  const hit = own ? null : ENGINES.find((e) => e.test.test(String(words).toLowerCase()));
  // a ride the words above leave to the car's engine is asked of the vehicle registry (sfx-shelf/vehicle-sounds.js): a
  // helicopter's rotor, a supercar's V12, a bicycle's freewheel; one it does not know stays the car's
  const veh = !own && hit === ENGINES[ENGINES.length - 1] ? rideVehicle(words) : null;
  const voice = own ? resolveSoundId(own) : (veh && (veh.engine || veh.runs)) || hit.voice;
  return { engine: { voice, top: Math.round(top * 100) / 100 }, why: own ? 'the game says so' : `${SOUNDS[voice].label}${words ? ` (${String(words).trim()})` : ''}` };
}

// a RIDE's events (a racing car, a quick game's vehicle: sfx-shelf/vehicle-sounds.js), the cues the audio channel plays
// them by while it is driven
// a ride's words → the registry vehicle they name: the words whole ("muscle car" is `muscle-car`), then word by word
function rideVehicle(words) {
  const said = String(words).trim().toLowerCase();
  for (const w of [said, said.replace(/\s+/g, '-'), ...said.split(/\s+/).filter((t) => t.length >= 3)]) { const V = w ? vehicleSounds(w) : null; if (V) return V; }
  return null;
}
// a ride the registry does not know is heard as the vehicle its engine is (a 'car' is a sedan)
const ENGINE_VEHICLE = Object.freeze({ 'car-engine': 'sedan', 'kart-engine': 'kart', 'motorbike-engine': 'motorcycle', 'diesel-engine': 'box-truck', 'tank-engine': 'tank' });
const RIDE_EVENT = Object.freeze([['start', 'ride:start'], ['horn', 'ride:horn'], ['brake', 'ride:brake'], ['shift', 'ride:shift'], ['backfire', 'ride:backfire'], ['reverse', 'ride:reverse']]);
// and what it runs on under the engine, by its speed and its slip (the city car's own: CITY_CAR.drive)
const RIDE_DRIVE = Object.freeze({ road: Object.freeze({ voice: 'road-roar', level: 0.35 }), skid: Object.freeze({ voice: 'tire-squeal', level: 0.4 }) });

/** A ride's EVENTS by what is ridden (`words`: the vehicle registry's), where the recorded library voices them: its start
 * as the level begins, its horn on H, its brakes, its gears changed up (and its revs through them), a backfire off the
 * pedal, a reverse beeper; its tyres' roar and screech. → { engine: { ride: true, gears?, drive? }, cues: { 'ride:<event>':
 * gestures }, why } for the level's audio beside rideSound's engine (`voice` its engine row: a ride the registry does not
 * know by its words is heard as the vehicle that engine is), or null: a game on no sheet, `sound.ride: false`, a
 * ride that is no road or off-road vehicle, or none of its events recorded (a page without the library is as it was). */
export function rideEvents(G, { words = '', voice = null, quick = G?.quick } = {}) {
  if (!onSheet(G, quick) || readSound(G?.sound).ride === false) return null;
  const V = rideVehicle(words) ?? (ENGINE_VEHICLE[voice] ? vehicleSounds(ENGINE_VEHICLE[voice]) : null);
  const realm = V && VEHICLES[V.id]?.realm;
  if (!V || (realm !== 'road' && realm !== 'offroad')) return null;
  const style = soundSheet(G).style, cues = {};
  for (const [e, k] of RIDE_EVENT) { const w = V.events[e], s = w ? sfxSound(w, { style }) : null; if (s?.recorded && s.gestures) cues[k] = s.gestures; }
  const drive = Object.fromEntries(Object.entries(RIDE_DRIVE).filter(([, d]) => sfxSound(d.voice)?.recorded).map(([k, d]) => [k, { ...d }]));
  if (!Object.keys(cues).length && !Object.keys(drive).length) return null;
  return { engine: { ride: true, ...(cues['ride:shift'] ? { gears: true } : {}), ...(Object.keys(drive).length ? { drive } : {}) }, cues,
    why: [Object.keys(cues).length ? `${V.id}'s own ${Object.keys(cues).map((k) => k.slice(5)).join(', ')}` : '', Object.keys(drive).length ? `its tyres' ${Object.keys(drive).join(' and ')}` : ''].filter(Boolean).join('; ') };
}

// a level that is a played town or district (a geocube's geotown or geocity, played: its entities or its game)
const playedCity = (manifest) => !!manifest && manifest.kind === 'geocube' && (manifest.show === 'geocity' || manifest.show === 'geotown');

/** THE CITY'S CARS, HEARD: a sheet game's played town or district, where every parked car can be got into (cars.js).
 * Its engine is the car's (a held voice by the speed of the car the pilot rides, `cab`: silent on foot), and its
 * one-shots the door as a car is got into and out of, the horn (H, at the wheel), a crash on a hard stop and, where the
 * law watches the city, the siren of a police car near the player (`law:siren`): the
 * shelf's words in the sheet's style, as cues the audio channel plays. Its car's SOUND DESIGN: the door opened as the
 * driver reaches it, the engine started and stopped, its growl under load, its tyres' roar and screech, the brakes, a
 * gear changed up (`engine.drive`, the cues); and the city's traffic far off (`ambience`). → { engine, cues, ambience, why } or null (a game on no
 * sheet, a level that is no played city, or `sound.ride: false`). */
export const CITY_CAR = Object.freeze({ top: 28, level: 0.55, engine: 'road-car-engine', door: 'car-door', horn: 'car-horn', crash: 'car-crash', siren: 'siren',
  // (its SOUND DESIGN: the door opened, the engine started and stopped, the brakes, a gear changed up; and held beside the
  // engine its growl under load, its tyres' roar by the speed, their screech as they slip)
  open: 'car-door-open', start: 'car-ignition', off: 'car-engine-off', brake: 'brake-squeal', shift: 'gear-shift',
  drive: Object.freeze({ load: Object.freeze({ voice: 'road-car-load', level: 0.45 }), road: Object.freeze({ voice: 'road-roar', level: 0.35 }), skid: Object.freeze({ voice: 'tire-squeal', level: 0.4 }) }),
  // (the city's traffic far off, held under the street's bed)
  ambience: Object.freeze({ voice: 'traffic-hum', level: 0.32 }) });
// a car's EVENTS (sfx-shelf/vehicle-sounds.js) → the city's cues they play
const EVENT_CUE = Object.freeze([['start', 'car:start'], ['stop', 'car:off'], ['open', 'car:open'], ['door', 'car:door'], ['doors', 'car:door'], ['horn', 'car:horn'], ['brake', 'car:brake'], ['shift', 'car:shift'], ['lock', 'car:lock'], ['siren', 'car:siren'], ['reverse', 'car:reverse'], ['backfire', 'car:backfire']]);
// the city's own car's cues by those keys (CITY_CAR): what a car with an event of its own is heard by instead
const CITY_CUE = Object.freeze({ 'car:start': CITY_CAR.start, 'car:off': CITY_CAR.off, 'car:open': CITY_CAR.open, 'car:door': CITY_CAR.door, 'car:horn': CITY_CAR.horn, 'car:brake': CITY_CAR.brake, 'car:shift': CITY_CAR.shift });
// the sets of cues the town's car models have of their own, where the library records them: { sets: { <name>: { cues:
// { <cue>: <word> } } }, cueOf: { <model>: <name> }, mute: { <name>: [<cue>…] } }, a set named for the first vehicle that
// has it; a model whose events are all the city car's has none
function citySets(style) {
  const sets = {}, bySig = new Map(), cueOf = {}, mute = {};
  for (const [model, vid] of Object.entries(modelVehicles())) {
    const V = vehicleSounds(vid), ev = V?.events ?? {}, cues = {};
    for (const [e, k] of EVENT_CUE) { const w = ev[e]; if (w && w !== CITY_CUE[k] && sfxSound(w, { style })?.recorded) cues[k] = w; }
    const off = [...new Set(EVENT_CUE.filter(([e]) => (V?.silent ?? []).includes(e)).map(([, k]) => k))];
    if (!Object.keys(cues).length) continue;
    const sig = JSON.stringify([cues, off]);
    if (!bySig.has(sig)) { bySig.set(sig, vid); sets[vid] = { cues }; if (off.length) mute[vid] = off; }
    cueOf[model] = bySig.get(sig);
  }
  return { sets, cueOf, mute };
}

export function citySounds(G, { manifest = null, quick = G?.quick } = {}) {
  if (!onSheet(G, quick) || !playedCity(manifest)) return null;
  const R = rideSound(G, { quick, words: 'car', top: CITY_CAR.top });
  if (!R) return null;
  const style = soundSheet(G, { manifest }).style, cue = (w) => sfxSound(w, { style })?.gestures ?? sfxSound(w)?.gestures ?? null;
  // (and where the law watches the city, gameworld/law.js, its cars' siren: the audio channel sounds it near one)
  const cues = Object.fromEntries([['car:door', CITY_CAR.door], ['car:horn', CITY_CAR.horn], ['car:crash', CITY_CAR.crash], ['car:open', CITY_CAR.open], ['car:start', CITY_CAR.start], ['car:off', CITY_CAR.off], ['car:brake', CITY_CAR.brake], ['car:shift', CITY_CAR.shift], ...(G?.law ? [['law:siren', CITY_CAR.siren]] : [])].map(([k, w]) => [k, cue(w)]).filter(([, g]) => g));
  // (the car's engine the road car's, voiced for a small speaker, unless the game names its own ride)
  const own = readSound(G?.sound).ride;
  // (and the car taken heard by its OWN engine where the recorded library voices it, heard from the cab: a muscle car's V8,
  // an electric car's whine, a truck's diesel, sfx-shelf/vehicle-sounds.js; the road car's elsewhere, as without it)
  const models = own ? {} : Object.fromEntries(Object.entries(modelEngines()).filter(([, w]) => w !== R.engine.voice && w !== CITY_CAR.engine && sfxSound(w, { cab: true })?.recorded));
  // (and its own EVENTS where the library records them: a V8's start, a truck's air horn and air brakes and its reverse
  // beeper, a bus's doors, a police car's siren, a muscle car's backfire, the lock's chirp as its driver walks off; an
  // electric car has no starter to crank. Each set of a car's own is its cues under `<cue>@<set>`, `cueOf` naming a
  // car model's set and `mute` the city's cues a set has none of)
  const sets = own ? null : citySets(style);
  for (const [name, S] of Object.entries(sets?.sets ?? {})) for (const [k, w] of Object.entries(S.cues)) { const g = cue(w); if (g) cues[`${k}@${name}`] = g; }
  return { engine: { ...R.engine, ...(own ? {} : { voice: CITY_CAR.engine }), level: CITY_CAR.level, cab: true, ...(Object.keys(models).length ? { models } : {}), ...(sets && Object.keys(sets.cueOf).length ? { cueOf: sets.cueOf, ...(Object.keys(sets.mute).length ? { mute: sets.mute } : {}) } : {}), drive: { load: { ...CITY_CAR.drive.load }, road: { ...CITY_CAR.drive.road }, skid: { ...CITY_CAR.drive.skid } } }, cues, ambience: { ...CITY_CAR.ambience },
    why: `${R.why}, heard only at the wheel: started as its driver gets in and stopped as they get out, its growl under the pedal, its tyres on the road and in a slide, the brakes, a gear changed; the door, the horn, a crash; the city's traffic far off` };
}
