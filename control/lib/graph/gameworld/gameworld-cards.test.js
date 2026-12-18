import { describe, it, expect } from 'vitest';
import { gameworldCards, GAMEWORLD_CARD_IDS, QUICK_GOAL_CARD_IDS, quickGoalCardById, genreCardById } from './gameworld-cards.js';
import { DECK_PROFILES } from './side-map/zones.js';
import { QOW_PRINCIPLES } from '../qow/qow.js';
import { WCD_KINDS, WCD_VIAS, WCD_PRINCIPLES } from '../wcd/wcd.js';
import { BASE_USES } from '../era/programs.js';
import { FOLK_KEYS } from '../folk/folk.js';
import { SHAPES } from '../folk/domicile.js';
import { SIDEQUEST_KEYS } from '../folk/sidequests.js';
import { QUICK_GOALS } from './quick.js';
import { GENRES } from './intent.js';
import { gameworldSamples, SAMPLE_PAGES, DERIVE } from './samples.js';
import { ELEMENT_WORDS, IDIOMS, SYSTEM_KINDS, VIBES, RAILS, CLASS_SLOTS, TRADITIONS, MEADOWMARK_HERO, HALDEN_REACH, readGameworld } from './index.js';
import { LOOKS } from '../playscape/elements/elements.js';
import { BEAM_NAMES } from '../playscape/elements/beams.js';
import { validateGear } from '../polygonizer/hero-gear.js';
import { FOE_CLASSES } from '../foes/index.js';
import { MOVES, ATTACKS, STOMPS, FOE_RANKS } from '../foes/vocab.js';
import { CREDIT_ROLES, CREDIT_DEPTHS } from './credits.js';
import { INTAKE_KINDS } from './intake.js';

// the words only the test fixtures use: none may reach anything an agent reads while designing
const FIXTURE_WORDS = (() => {
  const H = MEADOWMARK_HERO.characters.hero, A = H.adornment;
  return ['meadowmark', 'halden', HALDEN_REACH.id, MEADOWMARK_HERO.id, MEADOWMARK_HERO.equipment.style.id,
    ...A.items.map((it) => it.id), ...A.items.flatMap((it) => (it.alt ?? []).map((a) => a.id)), ...H.actions.powers.map((p) => p.id),
    ...Object.keys(HALDEN_REACH.civilizations), ...Object.keys(HALDEN_REACH.levels)];
})();
const leaks = (text) => FIXTURE_WORDS.filter((w) => new RegExp(`\\b${w.replace(/[-]/g, '\\-')}\\b`, 'i').test(text));

describe('the rail\'s cards', () => {
  const cards = gameworldCards(), all = [...cards.values()].map((c) => c.body).join('\n');

  it('routes zone-based platformers to the existing side-map recipe and validator vocabulary', () => {
    const body = cards.get('gameworld-course').body;
    for (const key of ['levels.<id>.sidemap', 'gantry', 'shuttle', 'pulse', 'panorama', ...DECK_PROFILES]) {
      expect(body).toContain(key);
    }
  });

  it('the guide first, then a card per page in the loop\'s order, each small', () => {
    expect(GAMEWORLD_CARD_IDS[0]).toBe('gameworld-guide');
    // (the studio second: the book worked a chapter at a time, read after the guide when the ask is a whole game)
    expect(GAMEWORLD_CARD_IDS).toEqual(['gameworld-guide', 'gameworld-studio', 'gameworld-ledger', 'gameworld-producer', 'gameworld-credits', 'gameworld-main-quest', 'gameworld-quick', 'gameworld-brief', 'gameworld-intent', 'gameworld-world', 'gameworld-wcd', 'gameworld-course', 'gameworld-mission', 'gameworld-flight', 'gameworld-cockpit', 'gameworld-qow', 'gameworld-direction', 'gameworld-looks', 'gameworld-motion', 'gameworld-feel', 'gameworld-stylish', 'gameworld-colour', 'gameworld-sound', 'gameworld-music', 'gameworld-juice', 'gameworld-interface', 'gameworld-actions', 'gameworld-adornment', 'gameworld-equipment', 'gameworld-systems', 'gameworld-roll', 'gameworld-course-dress', 'gameworld-side-scroll', 'gameworld-heroes', 'gameworld-villains', 'gameworld-track-language', 'gameworld-hijack-city', 'gameworld-box', 'gameworld-mounts', 'gameworld-battles', 'gameworld-foes', 'gameworld-story', 'gameworld-folk', 'gameworld-flow', 'gameworld-next']);
    // the guide alone may run to 4224 bytes: its loop gained the battles page (10-16) with 3 bytes to spare under 4096;
    // 4480 since 2026-10-29 (1029-tac-com-simulator-interior: SHOWN FIRST, a draft's book as the approval sheet, 4407 bytes);
    // 4512 since 2026-11-04 (1103-game-design-studio-abstraction: the book's line points at the studio card, the book
    // worked by chapter, 4493 bytes);
    // the world card too (2026-10-25, merging 1024-geocube-composition-update: its line per ground kit took geocube's
    // kits beside the city's stalker words, 4157 bytes); 4288 since 2026-10-28 (1027-building-program: the building line
    // names the four building uses, office | lab-building | warehouse | clinic, 4265 bytes); 4320 since 2026-11-02
    // (1102-escape-room: a level goal's escape?: 1…4 joins the goal line, 4297 bytes)
    // the foes card too (2026-10-28): its row per class (the guard, the hunter and the summoner joined) beside the
    // relations' words (summons, pair) and the win; a growing family, due to become an index and a card per member;
    // 4736 since 2026-10-30 (1030-foe-casting-call: one line naming the cast sheet and the casting call's step, 4657 bytes);
    // 5120 the same day (the patrol's row, a person's dress line and a building's rooms: 4916 bytes)
    // the battles card too (2026-11-03, 1102-book-powers: it was 4092 bytes; its foes' looks, the shops and the inn, and
    // the hub joined its keys, and it names the book's battles page that reads them back: 4864); 5120 since 2026-11-05
    // (1105-rpg-slice: the foes' row, which replaces its preset whole: an author who wrote stats alone lost a shaman's
    // mend, the very skill the slice's boss taught by, 5074 bytes); 5248 the same day (the boss in a building's goal
    // room and `sets`, the flag its fall sets: three chapter authors asked for the shrine quest's last step, 5197 bytes)
    // 4352 since 2026-11-02 (1102-urban-tunnelling: the building line names a hospital's uses, emergency | ward-block |
    // theatres, and a complex, 4323 bytes); 4480 since 2026-11-05 (1105-rpg-slice: a link's needs, the way the story
    // opens, which chapter 1's critics found missing: a dungeon walked into before its quest was given);
    // the dungeon card too (2026-11-02, 1102-urban-tunnelling: its spaces on one level stand as a complex, two lines on
    // where it is played and advised, 4296 bytes); the walled-core dungeon card (2026-11-02, 1101-vehicle-registry: a
    // base building's parked vehicles, the field's trucks and carriers in its hangar, beside its buildings: 4290 bytes);
    // 4608 since the two met on 1026-consolidated (2026-11-03: the complex's lines and the parked vehicles', 4574 bytes)
    // the next card too (2026-11-04, 1104 requisitions: the `req` move, the unit being worked, one line; it stood at
    // 4085 bytes, 4200 with it)
    // (2026-11-16: gameworld-next 5120 → 5504: the `goalpost` move, a draft build, a quick game's `grow` and the start,
    // three lines; 5071 bytes before, 5417 with them)
    // (2026-11-16: gameworld-foes 5760 → 5888: a street level, whose crowd is the bestiary, one line; 5753 bytes before)
    // (2026-11-26, 1126-beastiary-update: gameworld-foes 5888 → 6016: an entry's attack card, one line; 5977 bytes with it)
    // (2026-11-16: gameworld-guide 4608 → 4864: SIZE THE ASK names the designed game first, the intake question and
    // the start from a name alone, two lines: three fresh agents each invented a level to begin; 4816 bytes)
    // (2026-11-06: gameworld-world 4480 → 4736: a level's new shape, glyphs, a level as one glyph-map world, two lines)
    // (2026-11-06: gameworld-world 4736 → 4864: a glyph map planned as segments, each written apart, one line)
    // (2026-11-06: gameworld-world 4864 → 5248: the megaworld, two lines, 5120 bytes)
    // the actions card too (2026-11-05, 1104-vayo-effects: the vayo moves join the powers' line, the vayo jump, its air
    // dash and its jetpack, each with the words that say it; 4031 bytes before, 4542 with them)
    // (2026-11-09: gameworld-world 5248 → 5376: a glyph map's water and its ways' ranks, and its style's geocube, two lines)
    // (2026-11-15, 1115-geocity-refinements: gameworld-world 5376 → 5760: a level that is a district of a metro, the
    // geocity level, two lines; the card stood a few bytes under its ceiling before)
    // (2026-11-24, 1124-geocity-refinement: gameworld-world 5760 → 6016: a town's or a district's sky words in the style,
    // clouds, air, finish and cone, carried as its hour is, four short entries; 5888 bytes with them)
    // the feel card too (2026-11-09, 1109-gen-bodywork merging 1108-practice-room: the two lines' feel words met, 4157
    // bytes)
    // and again (2026-11-10, 1110-practice-room-slice: the arsenal, its kits and its edits, three lines; 4082
    // bytes before, 4463 with them)
    // the guide too (2026-11-10, 1110-studio-routing: the book starts from a ticket, one line; 4492 bytes before)
    // the next card too (2026-11-11, 1111-design-code-rail-alignment: the playthrough step, two lines; 4309 bytes before,
    // 4543 with them)
    // gameworld-next 4864 (2026-11-12, 1111-design-code-rail-alignment: the first slice's room and a world map's blocks,
    // two steps the rails now say)
    // gameworld-next 5120 (2026-11-15, 1115-geocube-refinements: a world map is looked at in the map designer before a
    // block is written or a page built: the step's `look`, two lines)
    // gameworld-foes 5248 (2026-11-13, 1113-rpg-world-inhabiting: a people's `gear`, what its hands carry, one line,
    // and the goblin joining the peoples the card lists from the table; 5108 bytes before, 5226 with them)
    // gameworld-foes 5632 (2026-11-13, 1113-rpg-world-inhabiting: a kin's `body`, `adorned` and `pack`, three lines, and
    // the orc joining the peoples; 5226 bytes before, 5552 with them); 5760 since 2026-11-13 (the pack's `accent` word,
    // and the pursuer joining the classes the card lists, each with its line: 5683 bytes)
    // the story card too (2026-11-13, 1113-animation-studio-infra: a cutscene ordered from the animation studio, three
    // lines; 4082 bytes before, 4412 with them)
    // the studio card too (2026-11-15, zero to level one: the first session said as 0 to level 1, starting from what the
    // creator brings, the level turn as most games and the open world as the exception, four lines; 4086 bytes before,
    // 4472 with them; 4608 the same day for the seats, one line naming the director, the assistant director and the
    // producer: 4594)
    // the battles card too (2026-11-15, zero to level one: `manual`, a lorecube manual fielded by the page, three lines;
    // 5197 bytes before, 5541 with them; 5888 the same day for `tree`, a school the party can be in, two lines: 5796)
    // (2026-11-20, 1117-cinematic-action-game: gameworld-wcd 4608 → 4992: a space's or a building's facility and a room's
    // layouts, era/facilities.js and era/room-layouts.js, two lines and the space's key; 4897 bytes with them)
    // (2026-11-21, 1120-mana-ui-start-screens: gameworld-interface 4096 → 4736, the start screen, front.stage, five lines:
    // when it is offered, its shape, its cards and treatments, its part; 4045 bytes before, 4590 with them, 4698 with
    // the arena shell's menu.stage and the versus title's champion, one subject a screen, one line more;
    // gameworld-next 5504 → 5632, the `front` move, one line; 5417 bytes before, 5540 with it; gameworld-interface
    // 4736 → 4864 the same day: the start screen's ground graphic, a picture the creator brings its `background`, one
    // line, the character or the picture, never both: 4838 bytes)
    // (2026-11-24, 1123-keying-fixes: gameworld-interface 4864 → 4992, the intent looks' two new genres, the cinematic
    // action adventure and bullet-time action, each on the core's register: 4838 bytes before, 4891 with them)
    // (2026-11-21: gameworld-battles 5888 → 6144: `wins`, the victory pose each class strikes and its starters, one line)
    // (2026-11-24, 1119-jrpg-starter-cont merged with 1116-rc: gameworld-interface 4864 → 4992: the candidate's start
    // screen and the branch's lines read together, 4880 bytes)
    // (2026-11-25, 1124-side-scroll-backgrounds: gameworld-world 5760 → 5888: a side strip's `scenery`, the land behind
    // its lane segment by segment, one style word; 5690 bytes before, 5810 with it)
    // (2026-11-27, 1124-geocity-refinement merged with 1116-rc: gameworld-world 6016 → 6144: the branch's city lines and the
    // candidate's side strip `scenery` read together, 6094 bytes)
    // (the same merge: gameworld-battles 6144 → 6272: the candidate's `wins` and the branch's minigames, mowing and deskwork,
    // read together, 6155 bytes)
    // (2026-11-28, 1126-beastiary-update merged with 1116-rc: gameworld-foes keeps the branch's 6016, the dragons' and
    // hydra's lines; the candidate's world and battles ceilings beside it)
    // (2026-11-30, 1130-ebon-spirits-rail: gameworld-world 6144 → 6272: the light moods the card names, two more (the
    // knight's snowlight and fenlight), 6179 bytes)
    // (2026-12-01, 1201-efficiency-study: gameworld-producer 4096 → 4352: the rail step's `doors` (a game made off the
    // rails, a walk through a place) and the pitch written in a new book's first call, two lines a director given a
    // walking game and a designed game re-derived each run; 4225 bytes with them)
    // (2026-11-30, 1127-serpents-full-rail: gameworld-wcd 4992 → 5120, the sea pen, a base's covered dock a ship is
    // brought into, one line of the base's buildings; 4930 bytes before, 5041 with it)
    // (2026-12-01, 1127-serpents-full-rail: gameworld-wcd 5120 → 5376, the test bay, a base's prototype hall a machine is
    // stood and run in, one line of the base's buildings; 5041 bytes before, 5219 with it)
    // (2026-12-01, 1127-serpents-full-rail: gameworld-wcd 5376 → 5632, the assembly bay, a base's long hall its machines
    // stand on a line down, one line of the base's buildings; 5219 bytes before, 5403 with it)
    // (2026-12-02, 1202-credits-abstraction: gameworld-producer 4352 → 4864: the intake's four new kinds of material
    // (script, music, sound, voice) and an item's `by`, the maker the credits name, and material brought later, read
    // with the candidate's rail lines; 4809 bytes together)
    // (the same branch: gameworld-next 5632 → 5760, the readout's `credit` step, asked once ever before the share, one
    // line; 5540 bytes before, 5660 with it)
    // (2026-12-03, 1201-geocube-improvements merged with 1129-rc: gameworld-world 6272 → 6400: the style's `horizon`, a
    // painted backdrop behind every trail and what it holds, one line; 6179 bytes before, 6378 with it)
    // (2026-12-05, 1205-steel-serpents-spotter: gameworld-world 6400 → 6656: the candidate's pixel lens (1205-pixelizer-
    // revitalize) wrote style.pixel's object form into the card's style line, 6559 bytes, red on 1129-rc itself)
    // (2026-12-18, 1218-draft-doctor: gameworld-story 4480 → 4736: a character's `sheet`, the points its lines are written
    // from, and the draft doctor's catalyst, one line; 4469 bytes before, 4662 with it)
    // (4736 → 5120 the same day: a moment TO WRITE, its notes, block and control, and where its brief is read, three
    // lines; the next step of 128 that holds them)
    const CEIL = { 'gameworld-producer': 4864, 'gameworld-studio': 4608, 'gameworld-feel': 4608, 'gameworld-guide': 4864, 'gameworld-world': 6656, 'gameworld-foes': 6016, 'gameworld-wcd': 5632, 'gameworld-battles': 6272, 'gameworld-next': 5760, 'gameworld-interface': 4992, 'gameworld-actions': 4608, 'gameworld-story': 5120 };
    for (const c of cards.values()) expect(Buffer.byteLength(c.body), c.id).toBeLessThan(CEIL[c.id] ?? 4096);
  });

  it('their words are the tables\' own: every word the reader reads is on its card', () => {
    const on = (id, ws) => { for (const w of ws) expect(cards.get(id).body, `${id}: ${w}`).toContain(w); };
    on('gameworld-direction', [...Object.keys(TRADITIONS), ...Object.keys(ELEMENT_WORDS)]);
    on('gameworld-motion', Object.keys(VIBES));
    on('gameworld-actions', [...Object.keys(IDIOMS), ...Object.keys(SYSTEM_KINDS), ...Object.keys(LOOKS), ...BEAM_NAMES]);
    on('gameworld-adornment', RAILS.flatMap((r) => r.stems));
    on('gameworld-equipment', Object.keys(CLASS_SLOTS));
    on('gameworld-foes', [...Object.keys(FOE_CLASSES), ...Object.keys(MOVES), ...Object.keys(ATTACKS), ...Object.keys(STOMPS), ...Object.keys(FOE_RANKS)]);
    on('gameworld-wcd', [...Object.keys(WCD_KINDS), ...Object.keys(WCD_VIAS), ...Object.keys(WCD_PRINCIPLES), ...BASE_USES]);
    on('gameworld-qow', Object.keys(QOW_PRINCIPLES));
    on('gameworld-credits', [...Object.values(CREDIT_ROLES), ...CREDIT_DEPTHS, ...Object.values(INTAKE_KINDS).map((K) => K.credit)]);
    on('gameworld-folk', [...FOLK_KEYS, ...Object.keys(SHAPES), ...['D + 0', 'D + P', 'D of F (P + C2)', 'D + C1'], ...SIDEQUEST_KEYS]);
  });

  it('routes a mismatched quick goal back to the staged book before selecting a preset', () => {
    const index = cards.get('gameworld-quick').body;
    expect(index).toContain('action, target and win condition');
    expect(index).toContain('get_catalyst({id:"game-studio",stage:"start"})');
  });

  it('a growing family is an index and a card per member: a quick goal, a genre', () => {
    // the index names each member and grows by a word; the member's card carries it in full, and reading it is one call
    const quick = cards.get('gameworld-quick').body, intent = cards.get('gameworld-intent').body;
    for (const g of Object.keys(QUICK_GOALS)) {
      const c = quickGoalCardById(`gameworld-quick-${g}`);
      expect(c, g).not.toBeNull();
      expect(Buffer.byteLength(c.body), c.id).toBeLessThan(4096);
      expect(c.body, g).toContain(QUICK_GOALS[g]);
      expect(c.body, g).toContain('quick.world.id');
      expect(quick).not.toContain(QUICK_GOALS[g]);
    }
    expect(QUICK_GOAL_CARD_IDS).toEqual(Object.keys(QUICK_GOALS).map((g) => `gameworld-quick-${g}`));
    for (const [id, g] of Object.entries(GENRES)) {
      const c = genreCardById(`gameworld-intent-${id}`);
      expect(c, id).not.toBeNull();
      expect(Buffer.byteLength(c.body), c.id).toBeLessThan(4096);
      expect(c.body).toContain(g.why);
      expect(intent).not.toContain(g.why);
    }
    expect(quickGoalCardById('gameworld-quick-nope')).toBeNull();
    expect(genreCardById('gameworld-intent-nope')).toBeNull();
    // a goal's own levers are on its card, not the index: every key a quick game takes is on some goal's card
    const goalCards = Object.keys(QUICK_GOALS).map((g) => quickGoalCardById(`gameworld-quick-${g}`).body).join('\n');
    for (const k of ['pickup', 'seconds', 'track', 'laps', 'ride', 'vehicle', 'tuning', 'conditions', 'rivals', 'racers', 'roadway', 'guards', 'guard', 'alarms',
      'music', 'misses', 'waves', 'lives', 'pads', 'tower', 'boulders', 'plots', 'target', 'days', 'folk', 'farmhand', 'foes', 'foe', 'craft', 'assist',
      'airspace', 'bots', 'frags', 'arena', 'pole', 'weapons', 'mode', 'hero', 'camera', 'climb', 'run', 'building', 'theme', 'sfx', 'world']) {
      expect(goalCards, k).toMatch(new RegExp(`\\b${k}:`));
    }
    expect(quick).not.toMatch(/\bfrags:|\bboulders:|\bguards:/);
  });

  it('no test fixture is shown anywhere: not its name, its items, its powers, its places', () => {
    expect(FIXTURE_WORDS.length).toBeGreaterThan(8);
    expect(leaks(all)).toEqual([]);
  });

  it('a contrast pair holds: each fragment is one the reader takes, and its consequences are the book\'s own', () => {
    const body = cards.get('gameworld-actions').body;
    expect(body.match(/brief: "/g)).toHaveLength(2);
    expect(body).toContain('"system":"unlock"');
    expect(body).toContain('"system":"stamina (stamina)"');
    expect(body).not.toContain('"open"');
  });
});

describe('synthetic samples', () => {
  it('seeded: the same page, seed and count draw the same; another seed draws otherwise', () => {
    for (const page of Object.keys(SAMPLE_PAGES)) {
      expect(JSON.stringify(gameworldSamples(page, { n: 4, seed: 9 })), page).toBe(JSON.stringify(gameworldSamples(page, { n: 4, seed: 9 })));
      expect(JSON.stringify(gameworldSamples(page, { n: 4, seed: 9 }).samples), page).not.toBe(JSON.stringify(gameworldSamples(page, { n: 4, seed: 10 }).samples));
    }
  });

  it('spread, not repeated: a draw cycles its table before it repeats', () => {
    const S = gameworldSamples('direction', { n: 12, seed: 3 }).samples;
    expect(new Set(S.map((s) => s.fragment.primary)).size).toBe(12);
    expect(new Set(S.slice(0, 2).map((s) => s.fragment.tradition)).size).toBe(2);
  });

  it('every fragment is one the reader takes, and shows what it derives; labelled as coverage, never a recommendation', () => {
    for (let seed = 1; seed <= 5; seed += 1) {
      const dir = gameworldSamples('direction', { n: 6, seed });
      for (const s of dir.samples) expect(() => readGameworld({ id: 'x', levels: { a: { walk: { nodes: { t: { trail: true } } } } }, characters: { direction: s.fragment } })).not.toThrow();
      const act = gameworldSamples('actions', { n: 6, seed });
      for (const s of act.samples) {
        expect(s.derives.system).toBeTruthy();
        expect(s.derives.open, JSON.stringify(s.fragment)).toBeUndefined();
        expect(s.fragment.powers.every((p) => !['walk', 'run', 'step', 'jump', 'sprint'].includes(p.verb))).toBe(true);
      }
      for (const s of gameworldSamples('gear', { n: 6, seed }).samples) for (const [cls, read] of Object.entries(s.derives.classes)) expect(read, `${seed} ${cls}`).not.toMatch(/does not hold/);
      expect(dir.note).toMatch(/not what to choose|None is a recommendation/);
    }
  });

  it('no sample shows a fixture word', () => {
    const text = Object.keys(SAMPLE_PAGES).map((p) => JSON.stringify(gameworldSamples(p, { n: 12, seed: 1 }))).join('\n');
    expect(leaks(text)).toEqual([]);
  });

  it('says what is wrong', () => {
    expect(() => gameworldSamples('weather')).toThrow(/'weather' is not a page that can be sampled/);
    expect(() => gameworldSamples('gear', { n: 40 })).toThrow(/n is a whole number from 1 to 12/);
    expect(() => gameworldSamples('gear', { seed: 1.5 })).toThrow(/seed is a whole number/);
  });

  it('a gear card the sampler draws is one the equipment kernel takes for every class', () => {
    const card = gameworldSamples('gear', { n: 1, seed: 2 }).samples[0].fragment;
    for (const [cls, slot] of Object.entries(CLASS_SLOTS)) expect(validateGear({ [slot]: { item: cls, style: card } }), cls).toEqual([]);
    expect(Object.keys(DERIVE)).toEqual(Object.keys(SAMPLE_PAGES));
  });
});
