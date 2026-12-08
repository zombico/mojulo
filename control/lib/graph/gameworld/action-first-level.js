/**
 * AN ACTION GAME'S FIRST LEVEL — the sibling of a platformer's (first-level.js): a building fought through, room by room,
 * each room a fight settled in the practice door's game room and laid by the same rules (tasks.js). What a hero that
 * plays strings is taught, in order:
 *
 *   the gate court    a duel: one armed skeleton, alone, to learn the string on
 *   the great hall    a melee: the dead in waves, slow ones first, then armed ones among them, then one that takes more
 *   the long gallery  a gallery: archers on their perches, a lane to dash down, the sidearm's and the air's answer
 *   the sanctum       the boss: a skeleton knight on its dais
 *
 * On the seventh generation's basis: the ashlar kit, made for tall rooms (era/stage.js `gothic-ashlar`).
 *
 *   UNDEAD_CAST        its bestiary: zombies and armed skeletons (the undead form library's, foes/people.js), each a class
 *                      of the foe shelf: the slow dead, the armed skeleton that comes on, the archer, the armoured dead
 *                      that takes several strings, the knight
 *   ACTION_FIGHTS      its four fights, by the room each is for (`fights`)
 *   actionFirstLevel({ kit?, boss? (true) }) → { foes, fights, level }: the bestiary, the kept fights and the level
 *                      (`building: { use: 'citadel', kit }`, `goal: { tasks }`), to lay on a world that fights hand to hand
 *   CITADEL_LOOK       the starter's look, each a default the creator changes by name: its rooms raised to the heights
 *                      the ashlar kit was drawn for (`rooms: { <room>: { h } }`) and the gothic night read in the
 *                      seventh generation (`geocube`); its light a mood's (below)
 *   LIGHT_MOODS        a building level's light as one word (tenebrae, moonlit, hellfire, cathedral; the knight's ashen,
 *                      ember, gloaming, wight-light, starlit): its rooms' `plot`,
 *                      its cube's `light.shade` and the world's `grade`; moodOf(mood, rooms) → { plot, shade, grade }
 *   actionStarter({ kit?, boss?, mood? ('tenebrae') }) → { foes, fights, level, grade }: the first level dressed in that
 *                      look
 *
 * THE TOWN BEFORE IT (the rail's level 1 since 1207, pitch-start.js): a gothic old town at night walked down its main
 * street into its square (geotown/ `gothic-town`, `route: 'main'`), three fights at its places (town-places.js), the
 * church on the square its way into the next level, a building plan (action-levels.js):
 *
 *   the head       a duel: one ravager under the first lantern, to learn the string on
 *   the street     a melee: the town's dead out of its shops, then fiends from its lanes among them, then a hulk
 *   the square     the boss: the warden at the church door, its guard of fiends and archers first
 *
 *   TOWN_CAST          its own bestiary beside UNDEAD_CAST (the zombie and the archer shared): the ravager (an attack
 *                      skeleton that presses), and the infernal brood, beasts of the pit: the fiend (a hellhound that
 *                      flanks), the hulk (a hell-boar that takes several strings) and the warden (the town's boss, a
 *                      winged bull of the pit that breathes fire)
 *   TOWN_FIGHTS        its three fights by name (`fights`), TOWN_TASKS where each is laid
 *   TOWN_LOOK          its town (`geotown`) and its look (`style`: the gothic night read in the seventh generation, at night)
 *   actionTown()       → { foes, fights, level }: the town level to lay before a building plan
 *
 * Pure: words in, a recipe out.
 */
export const UNDEAD_CAST = Object.freeze({
  zombie: Object.freeze({ class: 'walker', skin: Object.freeze({ people: 'zombie' }) }),
  skeleton: Object.freeze({ class: 'pursuer', skin: Object.freeze({ people: 'revenant' }) }),
  archer: Object.freeze({ class: 'hunter', skin: Object.freeze({ people: 'revenant' }) }),
  risen: Object.freeze({ class: 'brute', rank: 'elite', skin: Object.freeze({ people: 'risen' }) }),
  knight: Object.freeze({ class: 'pursuer', rank: 'boss', skin: Object.freeze({ people: 'revenant' }) }),
});

export const ACTION_FIGHTS = Object.freeze({
  gate: Object.freeze({ kind: 'duel', waves: [{ skeleton: 1 }] }),
  hall: Object.freeze({ kind: 'melee', waves: [{ zombie: 3 }, { zombie: 2, skeleton: 2 }, { skeleton: 2, risen: 1 }] }),
  gallery: Object.freeze({ kind: 'gallery', waves: [{ skeleton: 1, archer: 1 }, { skeleton: 2, archer: 2 }] }),
  sanctum: Object.freeze({ kind: 'boss', waves: [{ knight: 1 }] }),
});

export function actionFirstLevel({ kit = 'gothic-ashlar', boss = true } = {}) {
  const rooms = ['gate', 'hall', 'gallery', ...(boss ? ['sanctum'] : [])];
  const fights = Object.fromEntries(rooms.map((r) => [r, { ...ACTION_FIGHTS[r], waves: ACTION_FIGHTS[r].waves.map((w) => ({ ...w })) }]));
  return {
    foes: Object.fromEntries(Object.entries(UNDEAD_CAST).map(([id, e]) => [id, { ...e, skin: { ...e.skin } }])),
    fights,
    level: { name: 'The citadel', building: { use: 'citadel', kit }, goal: { tasks: rooms.map((r) => ({ fight: r, at: r })) } },
  };
}

/** THE LIGHT MOODS: a building level's light as one word, three writes (each room's `plot`, the cube's `light.shade`, the
 * world's `grade`), each a named reading the creator picks and then changes word by word. A room the mood does not name
 * takes its `room`. A mood may name its AIR (`air: { gate, atmosphere, fire }`): its fog gate's colour (the veil its fights
 * seal their doorways with), the haze thickened or thinned and the dust hung in its light (era/stage.js `atmosphere`), its
 * torches burning live, their flames in a colour (fire/fire.js), the building's own words. A new mood is a row. */
export const LIGHT_MOODS = Object.freeze({
  tenebrae: Object.freeze({ says: 'fire in the dark: torches by the way on, each flame its own, the shade black, a moonlit window where the room is tall',
    shade: 0.38, grade: { from: 'tenebrae', vignette: 0.35, exposure: 0.25 }, room: { torches: 3, vary: 0.7, lead: 1.4 },
    rooms: { gate: { torches: 2, vary: 0.8, lead: 1.4, cold: 1.2 }, hall: { torches: 4, key: 3, lead: 1.5, vary: 0.7, cold: 0.9 }, gallery: { torches: 6, vary: 1, lead: 1.4 }, sanctum: { torches: 3, key: 3.5, vary: 0.5, cold: 1.6 } } }),
  moonlit: Object.freeze({ says: 'the moon through the windows: few flames, a cold fill, the stone silver-blue',
    shade: 0.3, grade: { from: 'cold', vignette: 0.4 }, room: { torches: 1, fill: 0.6, cold: 2.5, vary: 0.4 },
    rooms: { hall: { torches: 2, fill: 0.6, cold: 3, vary: 0.4 }, sanctum: { torches: 1, key: 2, cold: 3.5, vary: 0.3 } } }),
  hellfire: Object.freeze({ says: 'a burning keep: flames everywhere, the hung light hot, no cold at all',
    shade: 0.3, grade: { from: 'warm', vignette: 0.45, exposure: 0.2 }, room: { torches: 7, key: 3, vary: 1, lead: 2 },
    rooms: { sanctum: { torches: 9, key: 4.5, vary: 1, lead: 2.5 } } }),
  cathedral: Object.freeze({ says: 'high light: the hung lights strong, the fill up, the flames few and steady',
    shade: 0.55, grade: { from: 'film', exposure: 0.3 }, room: { torches: 2, key: 5, fill: 1.5, vary: 0.3 },
    rooms: {} }),
  // THE KNIGHT'S LIGHT (the Ebon Spirits rail, 1130): a world withering under its Praetors, read in five lights. Dark
  // Souls 3's muted ground ("a withering beauty"), the torch for the way on, the boss's room keyed brighter than the way
  // to it so the duel reads; the shrine's flame always lit (`shrine`, the rest's room in every plan)
  ashen: Object.freeze({ says: 'an ashen grey: a thin cold fill, few flames and steady, the colour drained, a pale key over the duel',
    shade: 0.4, grade: { from: 'bleach', vignette: 0.35, exposure: 0.25 }, room: { torches: 2, fill: 1.2, cold: 1.4, vary: 0.3, key: 2 },
    air: Object.freeze({ gate: '#8f8a80', atmosphere: Object.freeze({ fog: 0.9, dust: 0.35 }), fire: Object.freeze({ embers: true, smoke: true }) }),
    rooms: { shrine: { torches: 4, key: 3, fill: 1.5, vary: 0.6, lead: 1.2 }, solar: { torches: 4, key: 3, fill: 1.5, vary: 0.6, lead: 1.2 }, top: { torches: 4, key: 3, fill: 1.5, vary: 0.6, lead: 1.2 }, tomb: { torches: 3, key: 4, fill: 1.2, cold: 1.8, vary: 0.3 }, throne: { torches: 3, key: 4, fill: 1.2, cold: 1.8, vary: 0.3 }, garden: { torches: 3, key: 4, fill: 1.2, cold: 1.8, vary: 0.3 }, lookout: { torches: 3, key: 4, fill: 1.2, cold: 2, vary: 0.3 }, treasury: { torches: 2, key: 3, fill: 0.9, vary: 0.3, window: { w: 3.6, h: 9, strength: 1.1, color: '#dfe6ef' }, floor: { border: 1.8, walk: 4.5, medallion: { r: 6, spokes: 16 }, ledgers: 8 }, walls: { banners: { cloth: '#9a5ccc', trim: 'none', device: 'none' }, piers: { gold: '#ffd968' } }, focus: 'obelisk' } } }),
  ember: Object.freeze({ says: 'forge-light from below: many low flames that move, the shade near black, the hall hot, the way on lit',
    shade: 0.26, grade: { from: 'warm', vignette: 0.5, exposure: 0.15 }, room: { torches: 5, key: 2.5, vary: 0.9, lead: 1.6 },
    air: Object.freeze({ gate: '#c2642e', atmosphere: Object.freeze({ fog: 0.85, dust: 0.55 }), fire: Object.freeze({ embers: true, smoke: true, light: 1.2 }) }),
    rooms: { shrine: { torches: 2, key: 1.5, vary: 0.5, lead: 1.2 }, bridge: { torches: 3, key: 1.5, vary: 1, lead: 2 }, throne: { torches: 0, key: 4, vary: 0.8, lead: 2,
      // (Volgoth's duel: the hold's fighting pit, a ring of braziers its only light, the champion's gate across the sand)
      pit: { rows: 4, rise: 1.25, step: 1.1, braziers: 10, colonnade: true, sand: '#d2b484', stone: '#8a7c6c' }, focus: 'gate' } } }),
  gloaming: Object.freeze({ says: 'dusk through the openings: a long low key, a cold fill from the sky, two flames to a room',
    shade: 0.42, grade: { from: 'film', vignette: 0.35 }, room: { torches: 2, key: 3, fill: 0.8, cold: 1.8, vary: 0.4 },
    air: Object.freeze({ gate: '#7c6f96', atmosphere: Object.freeze({ fog: 0.8, dust: 0.3 }), fire: Object.freeze({ embers: true, smoke: true }) }),
    rooms: { shrine: { torches: 2, key: 2, vary: 0.6, lead: 1.2 }, garden: { torches: 1, key: 4, fill: 0.9, cold: 2.4, vary: 0.3 }, lookout: { torches: 2, key: 3, fill: 0.7, vary: 0.4,
      // (Horthval's duel: the watchtower's lookout, the dusk low through a breach in its far wall, laid long across a
      // compass rose; amber banners between black iron piers, the alarm bell hung in its frame before the breach;
      // docs/praetor-arenas.md)
      window: { w: 7.5, h: 7, strength: 1.6, color: '#ffa860', breach: true, cast: true }, floor: { border: 1.6, walk: 4, medallion: { r: 6.5, rose: true }, ledgers: 0, lift: 3 },
      walls: { banners: { cloth: '#b8862e', trim: 'none', device: 'none' }, piers: { gold: '#2a2a2e', out: 0.45 } }, focus: 'bell' } } }),
  'wight-light': Object.freeze({ says: 'the barrow-wights\' pale light: no flame but the shrine\'s, a cold green-blue from the stone, black between',
    shade: 0.22, grade: { from: 'cold', vignette: 0.5 }, room: { torches: 0, fill: 0.5, cold: 2.8, vary: 0.2 },
    air: Object.freeze({ gate: '#4f9c8e', atmosphere: Object.freeze({ fog: 1.1, dust: 0.25 }), fire: Object.freeze({ embers: false, smoke: false, color: Object.freeze({ boron: 1, copper: 0.6 }) }) }),
    rooms: { shrine: { torches: 2, key: 1.5, vary: 0.6, lead: 1.4 }, tomb: { torches: 0, key: 3.5, cold: 3.4, vary: 0.2,
      // (Caillus's duel: the barrow-king's hall under an oculus of cold green light, a ring on the floor under it, piers
      // in bronze over the burial niches, the king's throne at the far end; docs/praetor-arenas.md)
      oculus: { r: 1.8, strength: 1.4, color: '#bfe8d2' }, floor: { border: 1.4, medallion: { r: 6, spokes: 8 }, ledgers: 6 },
      walls: { piers: { gold: '#b07a3a', out: 0.4 } }, focus: 'throne' }, altar: { torches: 0, key: 3.5, cold: 3.4, vary: 0.2 } } }),
  starlit: Object.freeze({ says: 'starlight on white stone: a silver fill, the key soft and high, a single flame for the way',
    shade: 0.4, grade: { from: 'night', vignette: 0.3, exposure: 0.2 }, room: { torches: 1, fill: 1.2, cold: 3, vary: 0.2, key: 2 },
    air: Object.freeze({ gate: '#9aaed6', atmosphere: Object.freeze({ fog: 0.6, dust: 0.45 }), fire: Object.freeze({ embers: false, smoke: true }) }),
    rooms: { shrine: { torches: 2, key: 2, vary: 0.5, lead: 1.2 }, garden: { torches: 1, key: 3.5, cold: 3.4, vary: 0.2 } } }),
  snowlight: Object.freeze({ says: 'snow-light on the high pass: a white cold fill off the snow, the shade a pale blue, one flame for the way, the duel in a hard white key',
    shade: 0.48, grade: { from: 'cold', vignette: 0.3, exposure: 0.3 }, room: { torches: 1, fill: 1.4, cold: 3.2, vary: 0.2, key: 2.5 },
    air: Object.freeze({ gate: '#bcd2e0', atmosphere: Object.freeze({ fog: 1, dust: 0.6 }), fire: Object.freeze({ embers: true, smoke: true }) }),
    rooms: { shrine: { torches: 2, key: 2, vary: 0.6, lead: 1.2 }, court: { torches: 0, key: 4.5, fill: 1.4, cold: 3.6, vary: 0.2 } } }),
  fenlight: Object.freeze({ says: 'the dead marsh\'s corpse-candles: small flames low and wavering, a green murk off black water, the chapter keyed pale',
    shade: 0.24, grade: { from: 'cold', vignette: 0.5, exposure: 0.15 }, room: { torches: 3, fill: 0.6, cold: 2.4, vary: 1, lead: 1.2 },
    air: Object.freeze({ gate: '#5d8f52', atmosphere: Object.freeze({ fog: 1.3, dust: 0.3 }), fire: Object.freeze({ embers: false, smoke: true, color: 'barium' }) }),
    rooms: { shrine: { torches: 2, key: 1.5, vary: 0.6, lead: 1.2 }, chapter: { torches: 4, key: 3.5, fill: 0.6, cold: 3, vary: 0.9 } } }),
});
export const MOOD_IDS = Object.freeze(Object.keys(LIGHT_MOODS));
/** a mood on a building's rooms → { plot, shade, grade } */
export function moodOf(mood, rooms) {
  const M = LIGHT_MOODS[mood];
  if (!M) throw new Error(`gameworld: no light mood '${mood}' (${MOOD_IDS.join(', ')})`);
  // (and a mood's AIR, where it names one: the haze and the dust its rooms hang in, their torches burning live)
  return { plot: Object.fromEntries(rooms.map((r) => [r, { ...(M.rooms[r] ?? M.room) }])), shade: M.shade, grade: { ...M.grade }, ...(M.air ? { air: JSON.parse(JSON.stringify(M.air)) } : {}) };
}

/** the starter's look (a stylish game's first reading: the creator's to change by name, word by word) */
export const CITADEL_LOOK = Object.freeze({
  rooms: Object.freeze({ gate: { h: 10 }, hall: { h: 16 }, gallery: { h: 14 }, sanctum: { h: 18 } }),
  geocube: Object.freeze({ from: 'gothic-night', era: 'gen-7', inside: { bones: 'gothic-ashlar' } }),
});
const copy = (v) => JSON.parse(JSON.stringify(v));
export function actionStarter({ kit = 'gothic-ashlar', boss = true, mood = 'tenebrae' } = {}) {
  const A = actionFirstLevel({ kit, boss }), rooms = Object.keys(A.fights), M = moodOf(mood, rooms);
  const pick = (o) => Object.fromEntries(rooms.filter((r) => o[r]).map((r) => [r, copy(o[r])]));
  const geocube = { ...copy(CITADEL_LOOK.geocube), inside: { bones: kit }, light: { shade: M.shade } };
  // (the geocube dresses it, its bones the kit: a building takes a kit or a geocube, not both)
  const { kit: _k, ...building } = A.level.building;
  return { ...A, level: { ...A.level, building: { ...building, rooms: pick(CITADEL_LOOK.rooms), plot: M.plot, geocube } }, grade: M.grade };
}

// THE TOWN (the rail's level 1, 1207): the town's dead and the infernal kin, the zombie and the archer the citadel's own
export const TOWN_CAST = Object.freeze({
  ravager: Object.freeze({ class: 'pursuer', skin: Object.freeze({ people: 'ravager' }) }),
  // the infernal kin are beasts of the pit, never people: each an animal grown dire and burning (mutagen/oozes), grafted
  // (mutagen/chimera.js) more the higher its rank, its ornaments in flame, so the three read as one brood: the hound horned,
  // the boar horned, plated and tailed on the ground (0.5, short of the wings), the boss all of it, winged and crowned
  fiend: Object.freeze({ class: 'stalker', skin: Object.freeze({ species: 'wolf', ooze: Object.freeze(['dire', 'fire']), stylism: Object.freeze({ chimera: 'touched', motif: 'flame' }) }) }),
  hulk: Object.freeze({ class: 'brute', rank: 'elite', skin: Object.freeze({ species: 'wildBoar', ooze: Object.freeze(['dire', 'fire']), stylism: Object.freeze({ chimera: 0.5, motif: 'flame' }) }) }),
  warden: Object.freeze({ class: 'brute', rank: 'boss', skin: Object.freeze({ species: 'bull', ooze: Object.freeze(['dire', 'shadow', 'fire']), stylism: Object.freeze({ chimera: 'chimera', motif: 'flame' }) }), also: 'breath' }),
});
export const TOWN_FIGHTS = Object.freeze({
  lane: Object.freeze({ kind: 'duel', waves: [{ ravager: 1 }] }),
  market: Object.freeze({ kind: 'melee', waves: [{ zombie: 4 }, { zombie: 2, fiend: 2 }, { fiend: 2, hulk: 1 }] }),
  warden: Object.freeze({ kind: 'boss', waves: [{ fiend: 2, archer: 2 }, { warden: 1 }] }),
});
export const TOWN_TASKS = Object.freeze([['lane', 'head'], ['market', 'street'], ['warden', 'square']]);
export const TOWN_LOOK = Object.freeze({
  geotown: Object.freeze({ pattern: 'gothic-town', streetscape: 'old-centre', evoke: 'neighbourhood', neighbourhood: 'street-and-square', route: 'main', enter: Object.freeze([]) }),
  style: Object.freeze({ geocube: Object.freeze({ from: 'gothic-night', era: 'gen-7' }), hour: 'night' }),
});
export function actionTown() {
  return {
    foes: Object.fromEntries(['zombie', 'archer'].map((id) => [id, copy(UNDEAD_CAST[id])]).concat(Object.entries(TOWN_CAST).map(([id, e]) => [id, copy(e)]))),
    fights: Object.fromEntries(Object.entries(TOWN_FIGHTS).map(([id, F]) => [id, copy(F)])),
    level: { name: 'The old town', style: copy(TOWN_LOOK.style), geotown: copy(TOWN_LOOK.geotown), goal: { tasks: TOWN_TASKS.map(([fight, at]) => ({ fight, at })) } },
  };
}
