/**
 * The DIVE-BAR style card: what the `dive-bar` kit builds its rooms of (era/bar.js) and dresses them with
 * (era/bar-dress.js), written as principles and as the numbers they read. A city bar at night that has been the same bar
 * for fifty years: old wood and old brick, low warm light in pools, the bar along the back wall the room is arranged
 * round, and one hot colour, its neon sign. Machine checks for the principles live in bar.test.js.
 */
const f = Object.freeze;
export const DIVE_BAR = f({
  id: 'dive-bar',
  principles: f([
    'Three materials and three values: a dark wood floor, walls of wood below and oxblood plaster above, a dark tin ceiling; the back wall behind the bar old brick.',
    'The bar is the set piece: the counter runs along the back wall, the back-bar behind it lined with bottles under a mirror, and everything in the room faces it.',
    'Lit low and warm, in pools: a pendant over each table and down the bar, the dark between them kept, darker toward the door; no daylight.',
    'A dive is small and close: a short bar, few seats, a booth, a couple of tables, a jukebox and a dartboard; the floor between them for whoever is standing.',
    'One hot colour: the neon over the back-bar, a red devil, lights the brick and the bottles red; everything else is wood and brass.',
    'Worn where people are: the floor pale down the bar and between the tables, the bar top ringed, the brass rail rubbed bright.',
  ]),
  // the WALLS: a wainscot `h` high standing `out` proud under a chair rail; plaster above to a crown `crown` deep; the
  // BACK wall (`back`: the side the bar stands on, the room's far side from its way in) brick above the wainscot
  wall: f({ wainscot: f({ h: 1.05, out: 0.03 }), rail: f({ h: 0.06, out: 0.06 }), crown: f({ h: 0.16, out: 0.1 }), skirt: f({ h: 0.14, out: 0.02 }), back: '+y',
    // a tall wall's PICTURE RAIL `z` up, the frieze above it a darker plaster (`frieze` its value); none under `from` high
    picture: f({ z: 3.2, h: 0.05, out: 0.04, from: 4, frieze: 0.55 }) }),
  // the FRAMES: pictures and old mirrors hung between the sconces, `w` × `h`, their middle `z` up, a dark frame `rim` wide
  frames: f({ w: 1.1, h: 0.8, z: 2.35, rim: 0.07, out: 0.04 }),
  // the CEILING: the tin at the room's height, dark beams `w` wide `drop` deep across the short span every `every` m
  beam: f({ w: 0.22, drop: 0.2, every: 2.4 }),
  // the PENDANTS: a cord from the ceiling, a green enamel shade, a warm bulb; `drop` under the ceiling, never higher than
  // `hang` over the floor (a tall room's on longer cords); their light warm and short; over each table and every `along`
  // metres down the bar
  // (`mouth` how bright the shade's mouth burns seen from under it; over the bar, a table or a booth's table, a POOL light: hung `pool.over` above it, its light tight and strong, the
  // surface under it bright and the floor between them left dark)
  pendant: f({ drop: 1.05, hang: 2.45, shade: f({ r: 0.2, h: 0.18 }), shadeFill: '#1f3a2c', bulb: '#ffcf8a', color: '#ffb066', intensity: 2.3, radius: 5.6, along: 1.8,
    mouth: 1.6, pool: f({ over: 0.95, intensity: 4.6, radius: 3.4, lay: f({ lift: 0.45, intensity: 3.5, radius: 2.6 }) }) }),
  // the COUNTER: along the back wall from its left, `share` of the wall long (a dive's bar is short), `lane` metres out
  // from it (the bartender's walk), `depth` deep, `h` high, its top
  // `top` thick overhanging `over`; a brass foot rail `rail.z` over the floor; a flap left open `flap` metres at one end;
  // a pass-through in front of a doorway in the wall behind it, `pass` wider than the doorway each side
  counter: f({ lane: 1.35, depth: 0.62, h: 1.08, top: 0.06, over: 0.08, inset: 0.6, flap: 1.0, pass: 0.35, share: 0.66, rail: f({ z: 0.22, r: 0.025, out: 0.22, every: 1.2 }), brass: '#b08a3e' }),
  // the BACK-BAR: a cabinet against the back wall, two shelves of bottles over it, a mirror behind them
  // (the bottles each a KIND, picked by its place: a tall whisky, a squat bourbon, a long-necked wine, a fat rum, a slim
  // gin, a little liqueur; `h` its height, `r` its body's radius, `shoulder` where the body ends, `neck` the neck's
  // radius as a share of the body's; stood `gap` apart. Their GLASS dark: amber, bottle green, smoke, oxblood, the
  // odd clear one, each lit only by the room, `glow` the least of their own)
  backbar: f({ depth: 0.45, h: 0.95, shelves: f([1.35, 1.75]), shelfDepth: 0.22, mirror: f({ z0: 1.05, z1: 2.15 }),
    bottle: f({ gap: 0.025, glow: 0.015, kinds: f([
      f({ h: 0.3, r: 0.037, shoulder: 0.62, neck: 0.32 }), f({ h: 0.22, r: 0.045, shoulder: 0.7, neck: 0.3 }), f({ h: 0.34, r: 0.034, shoulder: 0.55, neck: 0.26 }),
      f({ h: 0.26, r: 0.05, shoulder: 0.66, neck: 0.28 }), f({ h: 0.32, r: 0.031, shoulder: 0.72, neck: 0.36 }), f({ h: 0.17, r: 0.033, shoulder: 0.6, neck: 0.34 }),
    ]) }),
    glass: f(['#4a2a0c', '#1d3318', '#2a2522', '#5c3a12', '#3a0f10', '#16222e', '#6b5a3a', '#241a14']) }),
  // the STREET DOOR: `w` × `h`, its upper half a frosted pane lit faintly from the street (`pane`)
  street: f({ w: 1.1, h: 2.3, pane: '#121820' }),
  // the STOOLS: down the front of the counter, every `every`, a leather seat on a chrome post
  stool: f({ every: 1.15, h: 0.76, r: 0.19, post: 0.03, base: 0.2, ring: 0.32 }),
  // the BOOTHS: `n` of them, in the front wall's corners from the left, each two high-backed benches facing over a table
  // against the wall
  booth: f({ n: 1, len: 1.6, depth: 0.55, seat: 0.46, back: 1.25, table: f({ w: 0.75, h: 0.76 }), gap: 1.5 }),
  // the TABLES: round, a pedestal under each, chairs round them; set at `at` (shares of the room's width and depth from its
  // front left), each kept `clear` of the room's middle (what its fights are fought in: a share of its smaller side)
  // (and `door` metres from a doorway's middle: the way in through it kept clear)
  table: f({ r: 0.36, h: 0.76, chairs: 2, chairOff: 0.58, at: f([f([0.18, 0.52]), f([0.82, 0.52])]), clear: 0.3, door: 2.4 }),
  // the JUKEBOX: in the front corner the booth leaves, its arched front lit; the DARTBOARD on the side wall by the door
  jukebox: f({ w: 0.85, d: 0.6, h: 1.55, glow: '#ffb347', panel: '#36c2c0', light: f({ color: '#ffb060', intensity: 0.9, radius: 3 }) }),
  dartboard: f({ r: 0.23, z: 1.73, at: 0.28 }),
  // the NEON: a devil on the brick over the back-bar: a head with horns, two eyes, a grin and a pointed beard, its tail
  // curling up beside it, drawn in red tube standing off the brick; its light red over the bar. A taller wall than `z`
  // and `size` were drawn for (3 m) takes a bigger sign, higher: `grow` of the wall over 3 m each
  neon: f({ z: 2.75, size: 0.62, grow: 0.3, tube: 0.016, color: '#ff2b4a', glow: 6, light: f({ color: '#ff3355', intensity: 1.6, radius: 7 }) }),
  // the SIGNS: neon on the side walls, an amber beer mug and a blue cocktail glass, `z` up, each its own colour's light
  signs: f([f({ draw: 'mug', side: '-x', color: '#ffb02b', light: '#ffa040' }), f({ draw: 'cocktail', side: '+x', color: '#36b8ff', light: '#4aa8ff' })]),
  sign: f({ z: 3.1, size: 0.7, tube: 0.014, glow: 5, intensity: 1.4, radius: 6 }),
  // the SCONCES: a brass arm, a small shade, a warm bulb, `z` up the side and front walls every `every`, clear of doorways
  // and booths; their light warm and short
  sconce: f({ z: 2.3, every: 3.6, out: 0.28, color: '#ffa860', intensity: 1.7, radius: 5 }),
  // the light FALLING toward the door: a lamp at the front wall at `front` of its strength, rising to its whole at the back
  fall: f({ front: 0.4 }),
  // what the room's dark is: the fill the stage leaves where no lamp reaches
  ambient: 0.18,
});
