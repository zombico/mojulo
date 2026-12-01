/**
 * FALLEN ANGEL — the rail's starter as a campaign, the way Warlords of Mars lays Terraformers (terraformers.js): its
 * levels in order, each a composition of the shelves, the next linked from the last. Lucien is a disgraced angel living
 * on Earth as a freelancer for hire: soft-spoken, English in his manner, never short of an answer.
 *
 *   devils-neon   Level 0, the Devil's Neon: a bar under a neon devil, at night in the city (a tavern in the dive-bar
 *                 kit, era/style/dive-bar.js: its wood and brick, the bar along its back wall, the neon, its lamps). Lucien walks in and the room turns on him, a patron at each step;
 *                 he asks the bartender after a missing girl; a patron gets in his face while another comes up behind,
 *                 changing as he comes, and is kicked into the wall (the kit's push kick, played: the cast's `strike`); the rest stand and change; Lucien answers them, and
 *                 the brawl that teaches the kit begins where they stand (its task `after` the scene, its `teach`)
 *   citadel       Level 1, the citadel: the stylish starter's (action-first-level.js actionStarter), room by room to the
 *                 knight in its sanctum
 *
 *   FALLEN_ANGEL_LOOK       the bar's look: its kit
 *   BAR_CAST                the people in the bar (characters.cast) and the bestiary each turns into (`becomes`)
 *   BAR_FOES                the bestiary the bar adds: monsters on two legs (kin held below the door), each a foe class
 *   BAR_FIGHT               the brawl: its first wave the patrons the scene changed, two more through the back
 *   BAR_TEACH, DUEL_TEACH   what the brawl teaches as it is fought (the fists, the kick, the sword, the launcher, the
 *                           air), and the citadel's first fight after it (the pistols, the dodge, the lock on)
 *   barFoeId(eid, n)        the id the brawl's n-th foe of a bestiary entry is minted under (fights.js), what a scene
 *                           transfigures a patron into
 *   barLevel({ opening? })  → the Devil's Neon as a gameworld level (its brawl after the opening, where it has one)
 *   barStory()              → its story moment: the walk in, the photo, the kick, the change
 *   BAR_OPENING             false for now: the opening held back, the bar the brawl from the first step (a page lighter
 *                           to load: no patrons, no scene); withBarOpening(world) lays it back on a campaign
 *   fallenAngelCampaign(starter, world) → { world }: the bar before the starter's citadel, linked, under what the creator
 *                           wrote (every key they wrote wins); `starter` the stylish starter pitch-start.js composed
 *
 * Pure: the same pitch, the same campaign.
 */
const clone = (v) => JSON.parse(JSON.stringify(v));
const f = Object.freeze;

// (the bar is its own kit, era/style/dive-bar.js: its wood, brick and tin, its fittings and its neon, lit by its own
// lamps; no cube paints it)
export const FALLEN_ANGEL_LOOK = f({ kit: 'dive-bar' });
// the taproom: a dive, small and close under its tin ceiling (its brawl's laws ask a bigger room: said as advice, and
// its later waves come in by its doorways where the room has no ground for them, tasks.js)
// (its ceiling high, 6.5 m: a double jump and a glide never carry the hero up through it and out of the building)
export const BAR_ROOM = f({ w: 13, d: 10, h: 6.5 });
// the bar's camera: further back and higher than the follow camera's, looking down on the brawl, so the room's fight is
// seen whole and its walls do not pull the camera in onto the hero's back
// (and a wall behind him met by rising over him or swinging aside, the clearest line round it, before pulling in onto his
// back: the camera's `clear`. A fixed angle was tried and played worse: the room's fight is followed, not watched)
export const BAR_CAMERA = f({ dist: 10, height: 4.4, lookH: 0.9, clear: true });

// the bestiary the bar adds: the patrons' true forms, monsters on two legs and nothing like the people they wore, each a
// kin held below the door (foes/people.js `humanity`: the beast's body, never a person's with its ears; below the clothed
// line too, egocube/plan.js CLOTHED_H: bare, monsters and not folk) and about a
// man's height, the bar being small (the big man a head over it): the big man a crimson dragon-kin, the patron behind
// him a black insect-kin, the regulars black wolf-kin; each lumbering on its own hulking walk (foes/people.js FOE_WALKS)
export const BAR_FOES = f({
  hulk: f({ class: 'brute', rank: 'elite', skin: f({ people: 'draconic', facets: f({ humanity: 0.2 }), body: f({ coat: 'crimson' }), walk: 'hulking' }) }),
  stalker: f({ class: 'stalker', skin: f({ people: 'insectoid', facets: f({ humanity: 0.2 }), body: f({ coat: 'chitin' }), walk: 'hulking' }) }),
  fiend: f({ class: 'pursuer', skin: f({ people: 'lupine', facets: f({ humanity: 0.2 }), body: f({ coat: 'black' }), walk: 'hulking' }) }),
  // (and the bartender: a man behind his bar who turns on the hero with the rest, and struck down, becomes what he is,
  // a great bear-kin: the entry he `becomes` when defeated, foes.js modes)
  barkeep: f({ class: 'guard', skin: f({ people: 'human' }), becomes: 'butcher' }),
  butcher: f({ class: 'brute', rank: 'elite', skin: f({ people: 'ursine', facets: f({ humanity: 0.2 }), body: f({ coat: 'brown' }), walk: 'hulking' }) }),
});

// the people in the bar, by the box's name, and what each turns into (none: the bartender stays as they are)
// (what a city bar's people wear at night: a shirt behind the bar, knits and jackets in front of it, on the realistic
// body the hero wears; the colours the bar's own, dark and worn)
const dressed = (cast, style, top, bottom, [sleeve, hem] = ['long', 'hip'], tune = null) => f({
  body: f({ cast, form: 'realistic', ...(tune ? { tune: f(tune) } : {}) }),
  underlayer: f({ type: 'outfit', style, language: f({ top: f({ family: style === 'office' ? 'woven' : 'knit', sleeve, hem }), bottom: f({ family: 'woven', leg: 'long' }), feet: style === 'office' ? 'shoes' : 'boots' }) }),
  colour: f({ palette: f({ Top: top, Bottom: bottom }) }),
});
export const BAR_CAST = f({
  barkeep: f({ name: 'Bartender', looks: dressed('male', 'office', '#d9d1c1', '#26221f', ['elbow', 'hip']) }),
  regular: f({ name: 'Regular', becomes: 'fiend', looks: dressed('female', 'casual', '#5c2a2c', '#272b35') }),
  drinker: f({ name: 'Drinker', becomes: 'fiend', looks: dressed('male', 'casual', '#3c4a3a', '#38332e') }),
  crowder: f({ name: 'Big Man', becomes: 'hulk', looks: dressed('male', 'casual', '#2b2a29', '#3a3e48', ['short', 'hip'], { shoulders: 1.12, torso: 1.06 }) }),
  creeper: f({ name: 'Patron', becomes: 'stalker', looks: dressed('male', 'casual', '#4a4038', '#25231f') }),
});
// LUCIEN, the hero (the rail's own, where the creator names none): the Fallen Angel worked example's
// (docs/examples/fallen-angel): a man on the realistic body, light-brown hair drawn back in a ponytail, a long pale coat
// open over dark clothes (cut clean: below), plain leather pauldrons, cavalier boots and gloves, under a moon-and-iron direction with a
// feather motif; cocky, a swagger in his walk. The starter's sword and actions kept
export const LUCIEN = f(JSON.parse(JSON.stringify({
  direction: { tradition: 'western', primary: 'moon', secondary: 'iron', motif: ['feather'] },
  looks: {
    body: { cast: 'male', form: 'realistic', physique: 'athletic' },
    hair: { hair: 'ponytail' },
    colour: { palette: { Hair: '#8b6a48', Top: '#2a2a30', Bottom: '#202026', Trim: '#8c2a30', Shoes: '#6a4428', Outer: '#d9d0bf', Panel: '#d9d0bf', Gloves: '#2b1d16', Cuff: '#3a2a20', Gilt: '#9aa0a6', Lash: '#5a3e28', Brow: '#6e4e34' } },
    underlayer: {
      type: 'outfit', style: 'casual', dials: { fit: 0.32 },
      language: {
        top: { family: 'knit', sleeve: 'short', fit: 'skin' },
        bottom: { family: 'woven', leg: 'long', cut: 'tapered', into: 'boots' },
        // (the coat without the worked example's epaulettes, stocking and storm flap: on an open coat over the pauldrons
        // they tore its front into shards at the chest and the collar, seen in the bar's close shots)
        outer: { family: 'woven', sleeve: 'elbow', hem: 'midi', open: true, cuff: 'rolled', cut: 'aline', posed: true },
        feet: 'cavalierBoots', hands: 'cavalierGloves',
      },
      pieces: [{ kind: 'pauldron', plain: true, pair: true, size: 0.7, colour: 'leather' }],
      intent: { palette: { base: '#d9d0bf', secondary: '#2a2a30', trim: '#9aa0a6', accent: '#8c2a30', leather: '#2b1d16' }, symmetry: 'symmetric' },
    },
    // (his face even: aimed at a heart's chin, sculpted cheeks, a fine nose, an oval and almond eyes, the shapes pushed
    // far enough to read (`beauty`), the nose toward the short end of its axis (less projected), a man of twenty-seven;
    // his skin clear: little mottle or flush, no sheen, no moles, shaved clean)
    head: {
      // (and his own relations: the cheek's back fuller over the jaw, so it runs on from the front of the cheek; the lips
      // further forward and a touch fuller; the nostrils narrower, the mouth's width kept with them)
      face: { seed: 1, ethnicity: 'western', beauty: 0.6, age: 27, nose: -0.6, want: { chin: 'heart', cheeks: 'sculpted', nose: 'fine', outline: 'oval', eyes: 'almond' },
        relations: { masseter: 0.5, cheekBack: 0.03, lowerCheek: 0.15, lipProjection: 0.01, lipFullness: 0.15, nasalIndex: -0.12, mouthWidth: 0.25, noseFat: -0.004 } },
      // (his brows a dark brown of their own, darker than his hair)
      skin: { beard: 0, stubble: 0, hairColour: '#8b6a48', browColour: '#3b2717', age: 0.12, zones: 0.55, flush: 0.6, oil: 0.25, marks: [] },
    },
  },
  // (and his run a fighter's, `driving`: leaning into it and low on bent knees, not a jogger's upright trot)
  motion: { vibe: ['cocky', 'swagger', 'spirited', 'loose', 'driving'] },
})));

// the brawl in the taproom: its first wave the four patrons changed (woken where the scene left them), its second two
// more through the back once they are down
export const BAR_FIGHT = f({ kind: 'melee', waves: f([f({ hulk: 1, stalker: 1, fiend: 2, barkeep: 1 }), f({ fiend: 2 }), f({ fiend: 2 })]) });
// THE LESSONS (combat-lessons.js): what the brawl teaches as it is fought, from the fists Lucien kicked with (the scene's
// strike took them up) to the sword he draws; and what the citadel's first duel teaches after it, one skeleton to learn
// the pistols, the dodge and the lock on
export const BAR_TEACH = f({ holding: 'fist', teach: f(['light', 'string', 'heavy', 'special-heavy', 'switch', 'launch', 'air']) });
export const DUEL_TEACH = f(['guns', 'dodge', 'lock']);
export const BAR_TASK = 1;

/** the n-th (from 1) foe of bestiary entry `eid` in the brawl, as fights.js mints it (`foe-<eid>-t<task>f<n>`) */
export const barFoeId = (eid, n = 1) => `foe-${eid}-t${BAR_TASK}f${n}`;

// each changing patron's foe id: the fiends counted in the cast's order
const becomes = (() => {
  const n = {}, out = {};
  for (const [id, c] of Object.entries(BAR_CAST)) if (c.becomes) { n[c.becomes] = (n[c.becomes] ?? 0) + 1; out[id] = barFoeId(c.becomes, n[c.becomes]); }
  return f(out);
})();
export const BAR_FORMS = becomes;

/** The Devil's Neon: a tavern on the city-night cube, its taproom the brawl the opening scene opens. */
export function barLevel({ opening = BAR_OPENING } = {}) {
  return {
    name: "The Devil's Neon",
    // (its taproom a dive's, BAR_ROOM)
    building: { use: 'tavern', kit: FALLEN_ANGEL_LOOK.kit, rooms: { taproom: { ...BAR_ROOM } } },
    camera: { ...BAR_CAMERA },
    // (the brawl begun as the opening ends; with the opening held back, as the hero walks into it, its foes standing)
    goal: { tasks: [{ fight: 'brawl', at: 'taproom', ...(opening ? { after: 'walk-in' } : {}), teach: [...BAR_TEACH.teach], holding: BAR_TEACH.holding }] },
  };
}
/** THE OPENING HELD BACK (for now): the bar is the brawl from the first step, no patrons and no scene, the page lighter to
 *  load; `withBarOpening(world)` lays it back on a campaign (the walk in, the bar's people, the brawl begun as it ends) */
export const BAR_OPENING = false;
export function withBarOpening(world) {
  const cast = Object.fromEntries(Object.entries(BAR_CAST).map(([id, { name, looks }]) => [id, { name, looks: clone(looks) }]));
  return { ...world, characters: { ...world.characters, cast: { ...cast, ...(world.characters?.cast ?? {}) } }, levels: { ...world.levels, 'devils-neon': barLevel({ opening: true }) }, story: barStory() };
}

// the walk in, a patron at each step; the bartender, the photo and the banter; the patron in his face, the one behind
// (a script opens with the hero walked up to the first one it names: the regular, nearest the door)
const WALK_IN = [
  'Regular turns to hero.',
  'Hero crosses to drinker.',
  'Drinker turns to hero.',
  'Regular looks at hero.',
  'Hero crosses to crowder.',
  'Crowder turns to hero.',
  'Hero crosses to barkeep.',
  'Barkeep turns to hero.',
  'BARKEEP: We\'re closed.',
  'HERO (wry): Your door disagrees. So does the gentleman on your sign.',
  'BARKEEP: Sign\'s been broken thirty years.',
  'HERO (wry): Then he\'s the only honest thing in here.',
  'Barkeep looks at hero.',
  'HERO: I\'m looking for someone.',
  'BARKEEP: Aren\'t we all.',
  'HERO: Her name is Grace. Nineteen, dark hair. In here a week ago.',
  'Crowder looks at hero.',
  'BARKEEP (afraid): Lot of girls come in here.',
  'HERO: I don\'t doubt it. I\'m asking how many leave.',
  'BARKEEP: Never seen her.',
  'HERO (determined): You haven\'t looked at the photograph.',
  'Crowder crosses to hero.',
  'BARKEEP: Don\'t need to.',
  'CROWDER (angry): What\'s she to you, pretty boy?',
  'Hero turns to crowder.',
  'HERO (wry): A job. I\'d step back, if I were you.',
  'HERO: There\'s a smell coming off you, and it isn\'t the beer.',
  'Creeper crosses to hero.',
].join('\n');

// the bartender ducks into the back
const DUCKS = ['BARKEEP: Not in here. Please.', 'Barkeep crosses to kitchen.'].join('\n');
// the others changed round him, Lucien answers them
// (three lines, the room answering each with its silence: a script a line, the forms between them)
const THE_TURN = [
  'HERO (wry): Ah. You\'ve all dressed for the occasion.',
  'HERO: Right, then. One more time: Grace, nineteen, dark hair. Anyone?',
  'HERO: No? We\'ll do it the old way.',
];

/** The opening: one moment, every patron stood in the taproom for the level's run. */
export function barStory() {
  const who = ['regular', 'drinker', 'crowder', 'barkeep', 'creeper'], F = BAR_FORMS;
  return [{
    // (the bartender behind the bar on the far wall; two at the left wall, the big man at the right, the one who comes up
    // behind by the door)
    id: 'walk-in', who, where: { level: 'devils-neon', place: 'taproom' }, when: { start: true }, once: true,
    stand: { barkeep: 'taproom-back', regular: 'taproom-left', drinker: 'taproom-left', crowder: 'taproom-right', creeper: 'taproom-front' },
    names: { hero: 'Lucien' },
    beats: [
      // (the door: the room as he comes in, the music gone tense)
      { do: { music: 'tension' } },
      { shot: { frame: 'wide', on: ['hero'], move: 'push' }, for: 2.5 },
      { script: WALK_IN },
      // (the one behind him changes as he comes: the form morphs over him, a hiss of smoke)
      { do: { transfigure: { who: 'creeper', into: F.creeper } } },
      { shot: { frame: 'over', on: ['hero', F.creeper], move: 'push' }, for: 1.2 },
      // (the swipe, slowed; the kick that answers it, the kit's own push kick (combos.js), turned on him: its blow, its
      // hurt and its massive knockback throw him into the front wall behind him)
      { tempo: { on: 'the-kick', scale: 0.3, hold: 1.4, ramp: 0.2 } },
      { do: { strike: { who: 'hero', move: 'kick', at: F.creeper } } },
      { wait: 0.8 },
      { do: [{ shake: { k: 0.7, for: 0.5 } }, { puff: { who: F.creeper, is: 'dust', shake: 0.3 } }] },
      { wait: 1 },
      { script: DUCKS },
      // (the room stands: each of them changes)
      { shot: { frame: 'wide', on: ['hero', F.crowder, F.regular, F.drinker], move: 'pull' }, for: 2 },
      { do: [{ transfigure: { who: 'crowder', into: F.crowder } }, { transfigure: { who: 'regular', into: F.regular } }, { transfigure: { who: 'drinker', into: F.drinker } }] },
      { wait: 2.5 },
      { script: THE_TURN[0] },
      { shot: { frame: 'wide', on: [F.crowder, F.regular, F.drinker], move: 'push' }, for: 1.4 },
      { wait: 1.2 },
      { script: THE_TURN[1] },
      { shot: { frame: 'over', on: ['hero', F.crowder], move: 'push' }, for: 1.2 },
      { wait: 1 },
      { script: THE_TURN[2] },
      { do: { music: 'battle' } },
    ],
  }];
}

/** The campaign: the Devil's Neon, then the starter's citadel, linked, under what the creator wrote. */
export function fallenAngelCampaign(starter, world = {}) {
  const S = clone(starter), [cid] = Object.keys(S.levels);
  // (the citadel's first fight teaches what the bar did not: the starter's first task, where it has one)
  const t0 = S.levels[cid]?.goal?.tasks?.[0];
  if (t0 && t0.teach === undefined) t0.teach = [...DUEL_TEACH];
  // (Lucien in the starter's hero's place, its kit and its duelist's coat kept: the creator's own hero wins)
  const H = S.characters?.hero ?? {}, own = world.characters?.hero !== undefined, hero = own ? H : { ...H, looks: clone(LUCIEN.looks), motion: clone(LUCIEN.motion) };
  const direction = own || world.characters?.direction !== undefined ? S.characters?.direction : { ...(S.characters?.direction ?? {}), ...clone(LUCIEN.direction) };
  const W = {
    ...S,
    foes: { ...clone(BAR_FOES), ...S.foes },
    fights: { brawl: clone(BAR_FIGHT), ...S.fights },
    characters: { ...S.characters, ...(direction ? { direction } : {}), hero },
    // (its people speak as subtitles over the room, not in a box: the game is played up close; the creator's own wins)
    ui: { talk: 'line', ...(S.ui ?? {}) },
    levels: { 'devils-neon': barLevel(), ...S.levels },
    links: [{ from: 'devils-neon', to: cid }],
    start: 'devils-neon',
    // (a stylish game's rooms come apart as it is fought in: their furniture breaks under a blow, a body thrown into it, a
    // shot, playscape/destruct/breakability.js `cover`)
    mechanics: { ...(S.mechanics ?? {}), destruction: 'cover' },
    // (heard: its blows, its foes and its moves off the sound sheet; a score on one electronic identity, the stylish
    // game's, the bar's theme the club's shady night and its brawl's fight cue coming in with the tension;
    // docs/game-audio.md)
    sound: { ...(S.sound ?? {}) },
    music: { direction: { style: 'club', sfx: 'realistic', space: 'interior' }, cues: { 'level:devils-neon': 'shady' }, ...(S.music ?? {}) },
  };
  const O = BAR_OPENING ? withBarOpening(W) : W;
  // (every key the creator wrote wins: their story, their levels, their links)
  for (const k of ['story', 'levels', 'links', 'start', 'mechanics', 'sound', 'music']) if (world[k] !== undefined) O[k] = clone(world[k]);
  return { world: O };
}
