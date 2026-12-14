/**
 * THE BOTS: the run and gun's foes as machines of one visual language, the hero's world's and never an animal's. Two
 * families, each lit as every body on the side map is (the cel: game-bodies.js BODY_LIGHTS, side-map/level.js), so a
 * foe stands in the same light as the hero it meets:
 *
 *   HUMANOID BOTS  the hero's own body and proportions (game-bodies.js `herobot`), its toy suit SIMPLIFIED (the barrel,
 *                  the balls, the cuffs and the boots; no knees, no collar, no brief), its head a SHUT metal helm with no
 *                  face of a person's: one lens (MONO, a sentry's: it watches, it aims) or two (DUO, a worker's: it
 *                  goes), behind a dark faceplate, the eyes in the SIGNAL group (bosses.js SIGNAL: the page lights them,
 *                  and they flare as it winds up)
 *   DRONES         the rail shooter's drones (groundforce/ GROUND_UNITS, Warlords of Mars), brought down to a side map's
 *                  size and drawn in its cel, their sensor eye in the signal
 *
 * THE LIVERY, one for every foe: ONE warm ROLE colour on its plates (the helm, the balls, the forearms, the boots: the
 * heroes are blue and cyan, a foe never), a pale steel chest over a gunmetal suit (on the hero's body the suit is what the
 * torso shows: a dark one goes into the night), a pale trim (`Cuff`), so a bot's colour says it is a foe, and which, and
 * stands off a night's dark (the side map's contrast); a heavy plated in pale steel over a chest of its role colour and a
 * dark suit between.
 * THE SHAPE tells one from another beside its colour (its suit's pieces, its bulk, its helm, its brief or skirt), and THE
 * GIMMICK says what it does, in its silhouette and its lit parts, each the class's move made visible; its PATTERN is how
 * it fights (below, at the roster):
 *
 *   walker   PATROL   duo; a beacon fin along its crown, lit (it goes its round)
 *   turret   GUNNER   mono on a scanning track; its arm a cannon, its bore lit (it aims, and fires)
 *   charger  RAMMER   mono; two horns swept forward off its brow in the role colour, the chest broad (it lowers its head
 *                     and comes)
 *   hopper   SPRING   duo; two springing antennae up off its crown, lit (it bounds)
 *   swooper  WASP     the strike drone, swept and diving (it dives)
 *   HEAVIES  the same at the elite rank in a brute's build, its plates pale steel over a chest of its role colour: plated
 *
 *   BOT_FACES   { duo, mono }   the helm's words for each face (polygonizer/station-loft-adorn.js `helm`)
 *   BOT_LIVERY  the colours every bot shares
 *   BOTS        { <id>: { name, class, face, hue, signal, helm?, language?, mass?, heavy?, pattern?, reads } }
 *   DRONES      { <id>: { name, class, unit, span, hue, pattern?, reads } }   `unit` the groundforce card, `span` its metres across
 *   BOT_HEIGHT  a bot's standing height (m): the hero's (Galaxy Boy's, on the herobot body)
 *   the spec a bot is made from: ./bot-spec.js (botSpec, botFaceFaults, droneUnit)
 *
 * Data only, import-free: foes/bot.js reads the ids and heights here.
 */
/** The signal group (bosses.js SIGNAL): a bot's eyes, what lights as it winds up. */
export const BOT_SIGNAL = 'Signal';

export const BOT_FACES = Object.freeze({
  // two lenses on a dark faceplate: a worker's face, it goes where it is sent
  duo: Object.freeze({ reads: 'a shut metal helm, a dark faceplate, two round lenses lit', helm: Object.freeze({ visor: 'lenses', visorGroup: BOT_SIGNAL, faceplate: 'Face' }) }),
  // one lens, bigger, on a dark track across the faceplate: a sentry's, it watches and aims
  mono: Object.freeze({ reads: 'a shut metal helm, a dark faceplate, one big lens lit on a track across it', helm: Object.freeze({ visor: 'mono', visorGroup: BOT_SIGNAL, faceplate: 'Face', track: Object.freeze({ group: 'Track' }) }) }),
});
export const BOT_FACE_IDS = Object.freeze(Object.keys(BOT_FACES));

/** The colours every bot wears; its role `hue` (its plates) and its `signal` its own: its chest `plate`, pale steel, its
 * suit gunmetal, its trim pale; a heavy's plates the pale steel over its role colour's chest, its suit `heavySuit`;
 * `steel` and `dark` a drone's second plate and its frame. */
export const BOT_LIVERY = Object.freeze({ steel: '#6a707a', plate: '#b4bcc6', suit: '#767c86', heavySuit: '#3c4048', dark: '#2a2d33', trim: '#e2dccf', face: '#15171b', track: '#0b0c0f' });

/** A bot's standing height (m): the hero's own body, so a bot meets the hero eye to eye (a heavy is grown by its rank). */
export const BOT_HEIGHT = 1.67;

// (the gimmicks' helm words: a beacon fin, horns forward, springing antennae)
const BEACON = Object.freeze({ crest: Object.freeze({ h: 0.09, w: 0.022, peak: 0.45, sweep: 0.5, group: BOT_SIGNAL }) });
const HORNS = Object.freeze({ horns: Object.freeze({ u: 0.72, a: 0.75, len: 0.13, r: 0.022, out: 1.1, up: 0.25, back: -0.9, bend: 0.25, group: 'Pec' }), brow: Object.freeze({ group: 'Armor' }) });
const ANTENNAE = Object.freeze({ horns: Object.freeze({ u: 0.9, a: 0.55, len: 0.12, r: 0.008, out: 0.25, up: 1, back: 0.1, bend: 0.4, squash: Object.freeze([1, 1]), group: BOT_SIGNAL }) });

// THE SHAPES: each bot's silhouette its own beside its colour, in the toy suit's words (armor/toy.js TOY_WORDS) and the
// helm's: `language` the pieces it wears (the BRIEF its hips', a brief or a flared skirt), `mass` how far its volumes swell
// (armor dials: 0.5 … 2), `helm` the helm's shape and its gimmick
//   patrol   the plain one: the barrel, the balls, the brief, a round helm under its beacon
//   gunner   top-heavy: big balls and a skirt flared under it like a gun's platform, its helm boxy and flat-topped
//   rammer   swollen all over, knee caps and a neck guard, its helm low and wide under its horns
//   spring   slight: no balls, no forearms, bare slim arms, knee caps for springs, a small domed helm
// THE PATTERNS: what each does in a fight, its class's move tuned (`foe`: the move's own words, worlds/controllable/foe.js)
// and its gun (`weapon`: the foe's gun's words, combat-ranged.js; a side map fires it as travelling rounds, side-map/cast.js)
//   patrol   walks its stretch and fires a slow round ahead of it as it goes: jump it, or stomp it
//   gunner   holds and fires a BURST of three: the third is the one jumped late into
//   rammer   braces, then charges: a long brace, read and stepped over
//   spring   bounds high and slow: under it, or over it on its way down
//   bulldozer the rammer heavier: a shorter brace, a faster, longer charge
//   bunker   lobs MORTAR rounds in pairs, arcs that burst where they land: keep moving
//   wasp     weaves high and dives from far
//   gnat     dives often, short and quick: one of a swarm
const ROUND = Object.freeze({ crown: 0.95 });
const BOXY = Object.freeze({ n: 3.4, crown: 0.45 });
const LOW = Object.freeze({ n: 2.7, crown: 0.6, scale: 1.1 });
const SMALL = Object.freeze({ crown: 1, scale: 0.92 });

export const BOTS = Object.freeze({
  patrol: Object.freeze({ name: 'Patrol bot', class: 'walker', face: 'duo', hue: '#f0a531', signal: '#ffd166', helm: Object.freeze({ ...ROUND, ...BEACON }),
    pattern: Object.freeze({ foe: Object.freeze({ fire: true }), weapon: Object.freeze({ fireClass: 'sight', cooldown: 2.4 }), range: 11 }),
    reads: 'two lit lenses, amber plates, a brief, a beacon fin lit along its round crown: it walks its round and fires ahead' }),
  gunner: Object.freeze({ name: 'Gunner bot', class: 'turret', face: 'mono', hue: '#e8502a', signal: '#ff6a3a', helm: BOXY, language: Object.freeze({ gun: 'R', brief: 'skirt' }), mass: 1.25,
    pattern: Object.freeze({ weapon: Object.freeze({ burst: 3, burstRof: 4, cooldown: 2.7, windup: 0.8 }) }),
    reads: 'one lens on a track in a boxy helm, orange plates, big shoulders over a flared skirt, its right arm a fixed cannon: it fires in bursts of three' }),
  rammer: Object.freeze({ name: 'Rammer bot', class: 'charger', face: 'mono', hue: '#d23042', signal: '#ff4d5e', helm: Object.freeze({ ...LOW, ...HORNS }), language: Object.freeze({ knees: 'cap', collar: 'band' }), mass: 1.45,
    pattern: Object.freeze({ foe: Object.freeze({ rush: Object.freeze({ speed: 9, run: 14, brace: 0.78, recover: 0.85 }) }) }),
    reads: 'one lens under a heavy brow in a low wide helm, two red horns swept forward, swollen plates, knee caps and a neck guard: it braces and charges' }),
  spring: Object.freeze({ name: 'Spring bot', class: 'hopper', face: 'duo', hue: '#e9c53a', signal: '#fff07a', helm: Object.freeze({ ...SMALL, ...ANTENNAE }), language: Object.freeze({ pauldron: 'none', arms: 'none', knees: 'cap' }), mass: 0.8,
    pattern: Object.freeze({ foe: Object.freeze({ hop: Object.freeze({ period: 1.45, air: 0.84, height: 2.1 }) }) }),
    reads: 'two lit lenses in a small domed helm, two springing antennae lit, slight and bare-armed, knee caps for springs: it bounds high' }),
  // HEAVIES: the rammer and the gunner plated, at the elite rank in a brute's build
  bulldozer: Object.freeze({ name: 'Bulldozer bot', class: 'charger', face: 'mono', hue: '#d23042', signal: '#ff4d5e', helm: Object.freeze({ ...LOW, ...HORNS }), language: Object.freeze({ knees: 'cap', collar: 'band' }), mass: 1.6, heavy: true,
    pattern: Object.freeze({ foe: Object.freeze({ rush: Object.freeze({ speed: 12, run: 20, brace: 0.95, stun: 1.6, recover: 1.05 }) }) }),
    reads: 'the rammer plated in steel, in a brute\'s build: a faster, longer charge' }),
  bunker: Object.freeze({ name: 'Bunker bot', class: 'turret', face: 'mono', hue: '#e8502a', signal: '#ff6a3a', helm: BOXY, language: Object.freeze({ gun: 'R', brief: 'skirt', collar: 'band' }), mass: 1.45, heavy: true,
    pattern: Object.freeze({ weapon: Object.freeze({ fireClass: 'lob', burst: 2, burstRof: 2, cooldown: 3.6, windup: 1 }) }),
    reads: 'the gunner plated in steel, in a brute\'s build, a neck guard: it lobs mortar rounds in pairs' }),
});
export const BOT_IDS = Object.freeze(Object.keys(BOTS));

export const DRONES = Object.freeze({
  // the strike drone: a swept delta, its engine burning aft, its red eye in its nose: it weaves overhead and dives
  wasp: Object.freeze({ name: 'Wasp drone', class: 'swooper', unit: 'wasp', span: 1.4, hue: '#e8502a', pattern: Object.freeze({ foe: Object.freeze({ dive: Object.freeze({ altitude: 3.4, radius: 11, speed: 11, telegraph: 0.75 }) }) }), reads: 'a swept orange delta, steel fins, its eye lit in its nose: it dives' }),
  // the swarm drone: a lens of armour on a horseshoe of plasma, its eye across its nose
  gnat: Object.freeze({ name: 'Gnat drone', class: 'swooper', unit: 'gnat', span: 1.2, hue: '#f0a531', pattern: Object.freeze({ foe: Object.freeze({ dive: Object.freeze({ altitude: 2.4, radius: 7, cooldown: 1.1 }) }) }), reads: 'an amber lens on a ring of plasma, a steel dome, its eye lit across its nose: one of a swarm' }),
});
export const DRONE_IDS = Object.freeze(Object.keys(DRONES));
