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
 * THE GIMMICK says what it does, in its silhouette and its lit parts, each the class's move made visible:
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
 *   BOTS        { <id>: { name, class, face, hue, signal, helm?, language?, heavy?, reads } }
 *   DRONES      { <id>: { name, class, unit, span, hue, reads } }   `unit` the groundforce card, `span` its metres across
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

export const BOTS = Object.freeze({
  patrol: Object.freeze({ name: 'Patrol bot', class: 'walker', face: 'duo', hue: '#f0a531', signal: '#ffd166', helm: BEACON, reads: 'two lit lenses, amber plates, a beacon fin lit along its crown: it walks its round' }),
  gunner: Object.freeze({ name: 'Gunner bot', class: 'turret', face: 'mono', hue: '#e8502a', signal: '#ff6a3a', language: Object.freeze({ gun: 'R' }), reads: 'one lens on a track, orange plates, its right arm a fixed cannon, its bore lit: it aims and fires' }),
  rammer: Object.freeze({ name: 'Rammer bot', class: 'charger', face: 'mono', hue: '#d23042', signal: '#ff4d5e', helm: HORNS, reads: 'one lens under a heavy brow, two red horns swept forward, red plates: it lowers its head and charges' }),
  spring: Object.freeze({ name: 'Spring bot', class: 'hopper', face: 'duo', hue: '#e9c53a', signal: '#fff07a', helm: ANTENNAE, reads: 'two lit lenses, yellow plates, two springing antennae lit: it bounds' }),
  // HEAVIES: the rammer and the gunner plated, at the elite rank in a brute's build
  bulldozer: Object.freeze({ name: 'Bulldozer bot', class: 'charger', face: 'mono', hue: '#d23042', signal: '#ff4d5e', helm: HORNS, heavy: true, reads: 'the rammer plated in steel, in a brute\'s build' }),
  bunker: Object.freeze({ name: 'Bunker bot', class: 'turret', face: 'mono', hue: '#e8502a', signal: '#ff6a3a', language: Object.freeze({ gun: 'R' }), heavy: true, reads: 'the gunner plated in steel, in a brute\'s build, a heavier cannon' }),
});
export const BOT_IDS = Object.freeze(Object.keys(BOTS));

export const DRONES = Object.freeze({
  // the strike drone: a swept delta, its engine burning aft, its red eye in its nose: it weaves overhead and dives
  wasp: Object.freeze({ name: 'Wasp drone', class: 'swooper', unit: 'wasp', span: 1.4, hue: '#e8502a', reads: 'a swept orange delta, steel fins, its eye lit in its nose: it dives' }),
  // the swarm drone: a lens of armour on a horseshoe of plasma, its eye across its nose
  gnat: Object.freeze({ name: 'Gnat drone', class: 'swooper', unit: 'gnat', span: 1.2, hue: '#f0a531', reads: 'an amber lens on a ring of plasma, a steel dome, its eye lit across its nose: one of a swarm' }),
});
export const DRONE_IDS = Object.freeze(Object.keys(DRONES));
