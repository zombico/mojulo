/**
 * THE OPENING STAGE: the run and gun's first level, seen from the side, over a city by night. Galaxy Boy lands on its
 * rooftops and goes through it to the tower at its heart: Bulwark, a mini boss, holds its crown, and past it, up the
 * mast at its summit, the stage's boss waits, the Drake, a robot dragon. Each zone asks one thing of the
 * moves a Regular hero has (the run, the jump, the ground dash and the dash jump, the wall kick, the buster: never the
 * air dash, Fully Powered's alone), first safe, then with foes, then all together, between beats that let it breathe.
 * Its climbs narrow (a chimney kicked up) or wide (storeys crossed and back), never between; its chute tight.
 * Its tops built as the foreground's layers (`ground: 'layered'`: the path, the segment it stands for, the platform
 * below, its walls), the open roofs hung against a painted skyline (`backdrop: 'skyline'`).
 *
 *   the landing roof   open; a rest: the city shown off at its size, the tower far off on the skyline, nothing asked
 *   the rooftops       open; the run and the jump over the gaps between roofs, one walker on its way (basic)
 *   the antenna yard   open; the first foes from hatches a screen apart: the buster's (meet)
 *   the fire stairs    inside; a cascade of steps down into the block: going down is free
 *   the neon market    inside; the dash's gaps, past the running jump, two foes on its floors (advanced)
 *   the lift shaft     inside; NARROW: the wall kick, sustained, under a frame that rises on its own
 *   the high roofs     open; a landing, the tower revealed at its size, wide and flat
 *   the sky bridge run open; movement and fire together, crates to hop or shoot, five foes, the heavies among them
 *   the tower's face   open; WIDE: a screen across in thick storeys, each crossed and kicked up at its end, the next
 *                      at the other: up by going across and back
 *   the far side       open; the commit: a TIGHT one-way drop down the tower's far side, a screen, shut at its foot
 *   the tower's crown  the MINI BOSS (`mini`): one screen, shut behind as the hero comes in, its far gate open once
 *                      Bulwark falls
 *   the crown's terrace open; a rest after it
 *   the mast           inside; NARROW: a chimney kicked up
 *   the sky dock       open; the last run, three foes on it
 *   the summit         the BOSS, the Drake: one screen, shut behind; its fall the stage's end
 *
 *   openingSideMap({ premise?, boss?, mini? }) → the zone chain (readSideMap's words), its last room holding `boss` (a
 *                      roster id) where one is named, the tower's crown `mini` (Bulwark unless said; false for none),
 *                      saying 'Mission Start' as it starts
 *   OPENING_PREMISE
 *   OPENING_FOES       the bots it meets, spawner by spawner (side-map/cast.js lays them in turn; platformer-game.js
 *                      SIDE_MAP_FOES): the rooftops' patrol bot (jump past it or shoot it), the yard's three kinds (a patrol,
 *                      a gunner whose round is jumped, a spring bot met in the air), the market's rammer across the
 *                      dash's floors and a wasp drone, then the gauntlet's five, the two heavies apart and the bunker last,
 *                      then the sky dock's three past the mini boss
 *
 * Pure: words in, words out.
 */
export const OPENING_PREMISE = 'Galaxy Boy lands on the city\'s rooftops and fights his way to the tower at its heart';

export const OPENING_FOES = Object.freeze(['patrol', 'patrol', 'gunner', 'spring', 'rammer', 'wasp', 'patrol', 'gunner', 'bulldozer', 'wasp', 'bunker', 'gunner', 'gnat', 'rammer']);

/** The run and gun's opening stage as a zone chain. */
export function openingSideMap({ premise = OPENING_PREMISE, boss, mini = 'bulwark' } = {}) {
  return {
    premise,
    ...(boss ? { boss } : {}),
    start: 'Mission Start',
    crates: true,
    ground: 'layered',
    backdrop: 'skyline',
    zones: [
      { run: 'across', screens: 2, beat: 'rest', deckProfile: 'roof', place: 'the landing roof', open: true },
      { run: 'across', screens: 4, teach: 'basic', spawners: 1, stations: ['watch'], deckProfile: 'roof', place: 'the rooftops', open: true },
      { run: 'across', screens: 3, teach: 'meet', spawners: 3, stations: ['watch', 'volley', 'vault'], deckProfile: 'relay', place: 'the antenna yard', open: true, panorama: { theme: 'relay' },
        gantry: [
          { start: 26, end: 31, rise: 1.96 },
          { start: 33, end: 37, rise: 3.55, shuttle: { travel: 3, seconds: 1.65, dwell: 1.1 } },
          { start: 42, end: 46, rise: 3.55, pulse: { offset: 1.5, width: 1.25, rest: 2, warning: 1, active: .55, cool: .65 } },
        ] },
      { run: 'down', screens: 2, drop: 'cascade', deckProfile: 'plant', place: 'the fire stairs' },
      { run: 'across', screens: 4, teach: 'advanced', spawners: 2, stations: ['rush', 'swoop'], deckProfile: 'market', place: 'the neon market', vista: 'market',
        gantry: [
          { start: 34, end: 39, rise: 2.97 },
          { start: 41, end: 49, rise: 4.54 },
          { start: 51, end: 58, rise: 4.54 },
        ] },
      { run: 'up', screens: 2, climb: 'chimney', rises: true, deckProfile: 'plant', place: 'the lift shaft' },
      { run: 'across', screens: 2, beat: 'landing', reveal: true, deckProfile: 'roof', place: 'the high roofs', open: true },
      { run: 'across', screens: 6, teach: 'gauntlet', spawners: 5, stations: ['watch', 'volley', 'heavy', 'swoop', 'cover'], deckProfile: 'bridge', place: 'the sky bridge run', open: true, panorama: { theme: 'sunrise' },
        gantry: [
          { start: 76, end: 81, rise: 4.65 },
          { start: 83, end: 88, rise: 5.02 },
          { start: 88, end: 91, rise: 5.02, fragile: true },
          { start: 91, end: 94, rise: 5.02, fragile: true },
          { start: 94, end: 97, rise: 5.02, fragile: true },
          { start: 97, end: 100, rise: 5.02, fragile: true },
          { start: 100, end: 104, rise: 5.02 },
          { start: 109, end: 117, rise: 5.02 },
        ] },
      { run: 'up', screens: 2, climb: 'tower', deckProfile: 'tower', place: 'the tower\'s face', open: true },
      { run: 'down', screens: 1, drop: 'chute', deckProfile: 'tower', place: 'the far side', open: true },
      ...(mini ? [
        { room: [1, 1], mini, deckProfile: 'foundry', place: 'the tower\'s crown' },
        { run: 'across', screens: 2, beat: 'rest', deckProfile: 'tower', place: 'the crown\'s terrace', open: true },
        { run: 'up', screens: 2, climb: 'chimney', deckProfile: 'tower', place: 'the mast' },
        { run: 'across', screens: 3, spawners: 3, stations: ['volley', 'swoop', 'rush'], deckProfile: 'tower', place: 'the sky dock', open: true },
        { room: [1, 1], teach: 'boss', deckProfile: 'reactor', place: 'the summit' },
      ] : [{ room: [1, 1], teach: 'boss', deckProfile: 'reactor', place: 'the tower\'s crown' }]),
    ],
  };
}
