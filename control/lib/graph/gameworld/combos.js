/**
 * THE COMBO MANIFEST — an action game's attacks and the strings that chain them, composed in the practice room
 * (scripts/spikes/practice-room/) and handed to the game's director: every combo the game has, each a list of beats.
 *
 * A MOVE is an attack primitive:
 *   swing    the runtime's swing it plays (worlds/controllable/combat-melee.js `swing_<dir>`, a held weapon's: neutral the
 *            hero's own cut, forward the thrust, back the two-handed cleave, left and right the rising cuts; up the
 *            upswing, a move's only: straight up in front, a launcher's; around the level sweep a spin attack turns through);
 *            or
 *   strike   a body's strike the hero's motion solves (hero-strike.js jab, cross; hero-box.js hook, uppercut), its clip
 *            baked on the figure by name (world-scene.js `moves`): the fist's
 *   contact  [from, to] the blow's window as shares of its length (absent: the swing's, where the hero was baked to land)
 *   role     opener (starts a string), filler (carries it on), finisher (ends it, the hardest blow), launcher (throws the
 *            foe up)
 *   frames   its length at 60 fps, wind-up to rest; its blow lands where the hero's swing was baked to land (the rule's
 *            contact window, a share of the length)
 *   cancel   the frame from which the next beat chains into the next move (absent: the move plays out; a finisher's)
 *   travel   how it covers ground: none (it stays in place), step (an advance before the blow: the lead foot, then the
 *            rear; at most 0.4 m), lunge (the lead foot driven out to land with the blow, the rear leg extending behind,
 *            then the rear foot recovering forward after it; at most 0.7 m, one stride), dash (the body carried in a glide
 *            to the blow, the feet held in the stance, closing on what is ahead: a special's, at most 4 m); `m` metres
 *   plant    the metres the feet split IN PLACE through the cut (a move with no travel's: 0.1 to 0.6): the lead foot steps
 *            forward and the rear back over the wind-up as the body swings into the blow, held through it, drawn back
 *            to the stance after; the body never moves (hero-swing-body.js plantAt). A plant move chained into from
 *            another, taken before its feet were drawn back, starts in the split (its `_on` clip)
 *   mp       the MP it costs (a special's: the arsenal's `mp` pool; refused, said, when the pool is short)
 *   stamina  the stamina it spends, of a pool of 100 (an arsenal that says `stamina: true`: the hero's one pool, the
 *            sprint's gauge; taken at any stamina above none, refused at none)
 *   poise    the poise it chips off what it strikes (an arsenal that numbers its foes' `poise`: only a break reacts)
 *   reach    the metres its blow reaches, in place of the weapon's (a burst's, a shockwave's)
 *   damage   × the held weapon's; impact (the blow's shove: its hitstop grows with it), topple (knocks down), launch
 *   knock    its knockback (worlds/controllable/knock.js): tap, light, heavy, massive, or joules: what it strikes thrown
 *            away from the hero, apart from its damage (a level that carries knockback)
 *   cooldown frames after it ends before it opens a string again (a heavy's: no spamming it); a press inside it is
 *            held when the wait is inside the buffer, else dropped and said
 *
 * A COMBO is { id, name, beats, moves }: `beats` the presses, L (light), H (heavy), S (special) and `.` (a pause:
 * the next press held back until the last move has ended and a breath has passed), one move a press. Combos share their
 * openings: L L L and L L H are one tree that forks at the third beat; `.` forks a string on its timing.
 *
 * THE TIMING, with forgiveness (frames): `blend` one move blends into the next this long (its travel waits it out, so no
 * foot slides: hero-swing-body.js moveClip); `buffer` a press early is remembered this long and taken at the cancel; `late`
 * a press after a move has ended still chains this long; a pause beat is a press between `pause[0]` and `pause[1]` after
 * the move ended; `rest` the frames after a FINISHER before any string opens again (the string spent: no running it
 * straight back). Held and mashed beats are named for later and refused today.
 *
 *   BASIC_COMBOS              the starter: L L L (two cuts and the cleave), H (the thrust)
 *   BASIC_ARSENAL             the starter's weapons, stepped through: the sword (BASIC_COMBOS) and the fist (L L L the
 *                             jab, the cross and the hook; H the uppercut); a weapon's `figure` is the hero it shows
 *                             (drawn: the blade in hand; sheathed: on the back)
 *   readArsenal(A) / lowerArsenal(A)   → the platform rule's `weapons`: [{ id, name, figure, reach?, damage?, moveset }],
 *                             stepped through on the weapon cycle (R, a pad's right shoulder, the mouse's back button)
 *   strikesOf(A)              → the body strikes its moves play (the figure's `moves`)
 *   readCombos(C)             → C, or throws what is wrong in words
 *   lowerCombos(C)            → the platform rule's `moveset` (seconds and shares; a tree a beat a level)
 *   comboList(C)              → [{ id, name, beats, moves: [{ id, role, swing, travel }] }] the director's list
 * Pure.
 */
export const ROLES = Object.freeze(['opener', 'filler', 'finisher', 'launcher']);
export const TRAVEL = Object.freeze(['none', 'step', 'lunge', 'dash']);
// THE SWORD ARTS (an arsenal's `art`: how its blades are swung, the clips baked in it; polygonizer/hero-swing-body.js
// SWING_STYLES, docs/sword-arts.md): realistic (the game type's own swing, the default), inspired (real technique
// performed for the camera), freestyle (the anime sword: anything goes)
export const ARTS = Object.freeze(['realistic', 'inspired', 'freestyle', 'wild']);
export const SWINGS = Object.freeze(['neutral', 'forward', 'back', 'left', 'right', 'up', 'around']);
/** a move's knockback in words (worlds/controllable/knock.js WORDS: their joules) */
export const KNOCK_WORDS = Object.freeze(['tap', 'light', 'heavy', 'massive']);
/** the body strikes a move may play (hero-strike.js STRIKES, hero-box.js BOX_STRIKES): the fist's */
export const STRIKES = Object.freeze(['jab', 'cross', 'hook', 'uppercut']);
// (bH: back + heavy, the heavy pressed with the stick pulled away from where the hero faces: the launcher's beat; mL, mH,
// mS: a face pressed with the MODIFIER held (the right trigger, left Ctrl): the specials, mS the MP ability in the
// sidearm's place); L+: the light HELD and let go, a charge (the saber's, worlds/controllable/saber-arts.js; an arsenal's `charge`,
// worlds/controllable/held-charge.js); dS: down-forward
// + special, a rising special's motion; J: the JUMP in the air (the double jump a move); D: the AIR DASH with down held
// (the four handed to the moveset by a runtime that reads them, saber-arts.js: `input.beat`)
export const BEATS = Object.freeze(['L', 'H', 'S', 'bH', 'mL', 'mH', 'mS', 'L+', 'dS', 'J', 'D', '.']);
/** beats named and not yet played: a held heavy and a mashed press */
export const LATER_BEATS = Object.freeze({ 'H+': 'a held heavy', 'L*': 'a mashed light', 'H*': 'a mashed heavy' });
const FPS = 60;
const r4 = (v) => Math.round(v * 1e4) / 1e4;

export const BASIC_COMBOS = Object.freeze({
  timing: { buffer: 12, late: 14, pause: [16, 50], blend: 4, rest: 30 },
  moves: {
    'cut-1': { swing: 'neutral', role: 'opener', frames: 24, cancel: 15, travel: { kind: 'step', m: 0.25 }, damage: 1 },
    'cut-2': { swing: 'left', role: 'filler', frames: 24, cancel: 15, travel: { kind: 'step', m: 0.25 }, damage: 1 },
    cleave: { swing: 'back', role: 'finisher', frames: 44, travel: { kind: 'lunge', m: 0.5 }, damage: 2, impact: 3, topple: true },
    thrust: { swing: 'forward', role: 'opener', frames: 32, travel: { kind: 'lunge', m: 0.6 }, damage: 1.5, impact: 1.5, cooldown: 40 },
    // the LAUNCHER (back + heavy): the upswing, straight up in front, a lunge in and its blade live from the floor to the
    // sky (a long window, straight ahead: easy to land on a foe in front), throwing the foe up; the heavy held through
    // it, the hero rises with it
    launcher: { swing: 'up', role: 'launcher', frames: 36, contact: [0.34, 0.66], travel: { kind: 'lunge', m: 0.5 }, damage: 1, launch: 9, rise: true, cooldown: 30 },
    // the AIR STRING: two cuts in the air, the hero held aloft by each, and the overhead slam driving the foe down
    'air-1': { swing: 'neutral', role: 'opener', frames: 22, cancel: 13, damage: 1, air: true },
    'air-2': { swing: 'left', role: 'filler', frames: 22, cancel: 13, damage: 1, air: true },
    'air-slam': { swing: 'back', role: 'finisher', frames: 34, damage: 2, impact: 3, topple: true, slam: 16, air: true },
  },
  combos: [
    { id: 'three-cuts', name: 'Three cuts', beats: ['L', 'L', 'L'], moves: ['cut-1', 'cut-2', 'cleave'] },
    { id: 'thrust', name: 'Thrust', beats: ['H'], moves: ['thrust'] },
    { id: 'launcher', name: 'Launcher', beats: ['bH'], moves: ['launcher'] },
    { id: 'aerial-rave', name: 'Aerial rave', air: true, beats: ['L', 'L', 'L'], moves: ['air-1', 'air-2', 'air-slam'] },
  ],
});

const no = (m) => { throw new Error(`combos: ${m}`); };
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;

export function readCombos(C) {
  if (!isObj(C)) no('a combo manifest is { timing?, moves, combos }');
  for (const k of Object.keys(C)) if (!['timing', 'moves', 'combos'].includes(k)) no(`'${k}' is not part of a combo manifest (timing, moves, combos)`);
  const T = C.timing ?? {};
  if (!isObj(T)) no('timing is { buffer, late, pause: [from, to] } in frames');
  if (T.buffer !== undefined && !num(T.buffer, 0, 60)) no('timing.buffer is the frames a press is remembered early, 0 to 60');
  if (T.late !== undefined && !num(T.late, 0, 60)) no('timing.late is the frames a press after a move still chains, 0 to 60');
  if (T.blend !== undefined && !num(T.blend, 1, 20)) no('timing.blend is the frames one move blends into the next, 1 to 20');
  if (T.rest !== undefined && !num(T.rest, 0, 300)) no('timing.rest is the frames after a finisher before a string opens again, 0 to 300');
  if (T.pause !== undefined && !(Array.isArray(T.pause) && T.pause.length === 2 && num(T.pause[0], 1, 120) && num(T.pause[1], T.pause[0], 240))) no('timing.pause is [from, to] frames after a move has ended');
  if (!isObj(C.moves) || !Object.keys(C.moves).length) no('moves is { <id>: a move }, one at least');
  for (const [id, m] of Object.entries(C.moves)) {
    const at = `moves.${id}`;
    if (!isObj(m)) no(`${at} is { swing | strike, role, frames, cancel?, contact?, travel?, damage?, impact?, topple?, launch?, cooldown? }`);
    for (const k of Object.keys(m)) if (!['swing', 'strike', 'role', 'frames', 'cancel', 'contact', 'travel', 'damage', 'impact', 'topple', 'launch', 'cooldown', 'air', 'slam', 'rise', 'arc', 'spin', 'mp', 'reach', 'knock', 'plant', 'stamina', 'poise'].includes(k)) no(`${at}.${k} is not part of a move`);
    if (m.stamina !== undefined && !num(m.stamina, 0, 100)) no(`${at}.stamina is the stamina it spends, of a pool of 100 (0 to 100)`);
    if (m.poise !== undefined && !num(m.poise, 0, 500)) no(`${at}.poise is the poise it chips off what it strikes, 0 to 500`);
    if (m.mp !== undefined && !num(m.mp, 0, 200)) no(`${at}.mp is the MP it costs, 0 to 200 (a move with none costs nothing)`);
    if (m.reach !== undefined && !num(m.reach, 0.5, 8)) no(`${at}.reach is the metres its blow reaches, over the weapon's, 0.5 to 8`);
    if (m.arc !== undefined && !num(m.arc, 30, 360)) no(`${at}.arc is the degrees round the hero its blow reaches, 30 to 360 (360: all round, a spin attack's)`);
    // (its KNOCKBACK, knock.js: the blow's kinetic energy throwing what it strikes away from the hero, apart from its
    // damage; a word (tap, light, heavy, massive) or joules)
    if (m.knock !== undefined && !(KNOCK_WORDS.includes(m.knock) || num(m.knock, 1, 100000))) no(`${at}.knock is its knockback: ${KNOCK_WORDS.join(', ')}, or joules (1 to 100000)`);
    if (m.spin !== undefined && !num(m.spin, 0, 3)) no(`${at}.spin is the turns the body makes through the blow, 0 to 3`);
    if (m.air !== undefined && typeof m.air !== 'boolean') no(`${at}.air is true (a move made in the air) or false`);
    if (m.slam !== undefined && !(num(m.slam, 0, 40) && m.air)) no(`${at}.slam is the foe's speed down (m/s) an air move drives it into the ground at`);
    if (m.rise !== undefined && !(typeof m.rise === 'boolean' && m.launch > 0)) no(`${at}.rise is true on a launching move: the hero rising with the foe while the button is held`);
    if (m.cooldown !== undefined && !num(m.cooldown, 0, 300)) no(`${at}.cooldown is the frames after it ends before it opens a string again, 0 to 300`);
    if ((m.swing === undefined) === (m.strike === undefined)) no(`${at} plays a swing (${SWINGS.join(', ')}) or a strike (${STRIKES.join(', ')}), one`);
    if (m.swing !== undefined && !SWINGS.includes(m.swing)) no(`${at}.swing is the swing it plays: ${SWINGS.join(', ')}`);
    if (m.strike !== undefined && !STRIKES.includes(m.strike)) no(`${at}.strike is the body's strike it plays: ${STRIKES.join(', ')}`);
    if (m.contact !== undefined && !(Array.isArray(m.contact) && m.contact.length === 2 && num(m.contact[0], 0.05, 0.95) && num(m.contact[1], m.contact[0], 0.98))) no(`${at}.contact is [from, to], shares of its length`);
    if (!ROLES.includes(m.role)) no(`${at}.role is ${ROLES.join(', ')}`);
    if (!num(m.frames, 6, 180)) no(`${at}.frames is its length at 60 fps, 6 to 180`);
    if (m.cancel !== undefined && !num(m.cancel, 1, m.frames - 1)) no(`${at}.cancel is the frame the next beat chains from, inside its ${m.frames}`);
    if (m.travel !== undefined) {
      if (!isObj(m.travel) || !TRAVEL.includes(m.travel.kind)) no(`${at}.travel is { kind: ${TRAVEL.join(' | ')}, m }`);
      if (m.travel.kind !== 'none' && !num(m.travel.m, 0, 6)) no(`${at}.travel.m is the metres it covers, 0 to 6`);
      // (one stride: a step is an advance, the lead foot then the rear; a lunge the lead foot driven out, the rear recovering)
      if (m.travel.kind === 'step' && m.travel.m > 0.4) no(`${at}: a step covers at most 0.4 m (an advance: the lead foot, then the rear)`);
      if (m.travel.kind === 'lunge' && m.travel.m > 0.7) no(`${at}: a lunge covers at most 0.7 m (one stride, the lead foot driven out and the rear recovering)`);
      // (a dash: the body carried in a glide, its feet held in the stance, a special's: a stinger's)
      if (m.travel.kind === 'dash' && m.travel.m > 4) no(`${at}: a dash covers at most 4 m`);
    }
    // (a plant splits the feet where the hero stands: no travel with it, no air under it)
    if (m.plant !== undefined && !num(m.plant, 0.1, 0.6)) no(`${at}.plant is the metres the feet split in place, 0.1 to 0.6`);
    if (m.plant !== undefined && ((m.travel && m.travel.kind !== 'none') || m.air)) no(`${at}: a plant splits the feet in place (no travel, no air)`);
    for (const k of ['damage', 'impact']) if (m[k] !== undefined && !num(m[k], 0, 20)) no(`${at}.${k} is a number 0 to 20`);
    if (m.launch !== undefined && !num(m.launch, 0, 20)) no(`${at}.launch is the foe's speed up (m/s)`);
    if (m.topple !== undefined && typeof m.topple !== 'boolean') no(`${at}.topple is true or false`);
  }
  if (!Array.isArray(C.combos) || !C.combos.length) no('combos is a list, one at least');
  const ids = new Set(), paths = new Map();
  for (const [i, c] of C.combos.entries()) {
    const at = `combos[${i}]`;
    if (!isObj(c) || typeof c.id !== 'string' || !c.id) no(`${at} is { id, name?, air?, beats, moves }`);
    if (c.air !== undefined && typeof c.air !== 'boolean') no(`${at}.air is true (a string made in the air, from a jump or a launch) or false`);
    if (ids.has(c.id)) no(`${at}: '${c.id}' is named twice`);
    ids.add(c.id);
    if (!Array.isArray(c.beats) || !c.beats.length) no(`${at}.beats is a list of presses (${BEATS.join(' ')})`);
    for (const b of c.beats) {
      if (LATER_BEATS[b]) no(`${at}: '${b}' (${LATER_BEATS[b]}) is not played yet`);
      if (!BEATS.includes(b)) no(`${at}: '${b}' is no beat (${BEATS.join(', ')})`);
    }
    if (c.beats[0] === '.' || c.beats[c.beats.length - 1] === '.') no(`${at}: a pause stands between two presses`);
    if (c.beats.some((b, k) => b === '.' && c.beats[k + 1] === '.')) no(`${at}: one pause between two presses`);
    const presses = c.beats.filter((b) => b !== '.');
    if (!Array.isArray(c.moves) || c.moves.length !== presses.length) no(`${at}.moves is one move a press (${presses.length})`);
    for (const m of c.moves) if (!C.moves[m]) no(`${at}: no move '${m}'`);
    // (an air string is made of air moves, a ground string of ground moves)
    for (const m of c.moves) if (!!C.moves[m].air !== !!c.air) no(`${at}: '${m}' is ${C.moves[m].air ? 'an air move' : 'a ground move'} in ${c.air ? 'an air string' : 'a ground string'}`);
    // (two combos on the same beats are one string: they must play the same moves on their shared beats; the air's apart)
    let key = c.air ? 'air:' : '';
    let p = 0;
    for (const b of c.beats) {
      key += b;
      if (b === '.') continue;
      const had = paths.get(key);
      if (had && had.move !== c.moves[p]) no(`${at}: its beats ${key.split('').join(' ')} play '${c.moves[p]}' where '${had.id}' plays '${had.move}'`);
      if (!had) paths.set(key, { id: c.id, move: c.moves[p] });
      p++;
    }
  }
  return C;
}

/** The platform rule's moveset: each move in seconds and shares of its length, the tree of beats, the timing in seconds. */
export function lowerCombos(C0, { prefix = '' } = {}) {
  const C = readCombos(C0), T = { ...BASIC_COMBOS.timing, ...(C.timing ?? {}) };
  const moves = Object.fromEntries(Object.entries(C.moves).map(([id, m]) => [id, {
    // (its own clip, `mv_<id>`: its footwork baked on the figure, world-scene.js; `mv_<id>_still` the same move in place)
    clip: `mv_${prefix}${id}`, ...(m.swing ? { swing: m.swing } : { strike: m.strike }), role: m.role, dur: r4(m.frames / FPS), ...(m.contact ? { contact: [...m.contact] } : {}), cancel: m.cancel != null ? r4(m.cancel / m.frames) : 1,
    // (a travel waits out the blend into the move: the body moves once the two poses' feet are one, the footwork)
    travel: m.travel && m.travel.kind !== 'none' ? { kind: m.travel.kind, m: m.travel.m, wait: r4(T.blend / m.frames) } : null,
    damage: m.damage ?? 1, ...(m.impact != null ? { impact: m.impact } : {}), ...(m.topple ? { topple: true } : {}), ...(m.launch ? { launch: m.launch } : {}),
    ...(m.cooldown > 0 ? { cooldown: r4(m.cooldown / FPS) } : {}),
    ...(m.air ? { air: true } : {}), ...(m.slam > 0 ? { slam: m.slam } : {}), ...(m.rise ? { rise: true } : {}),
    ...(m.arc ? { arc: m.arc } : {}), ...(m.spin ? { spin: m.spin } : {}), ...(m.mp > 0 ? { mp: m.mp } : {}), ...(m.reach ? { reach: m.reach } : {}), ...(m.knock !== undefined ? { knock: { kinetic: m.knock } } : {}),
    ...(m.plant ? { plant: m.plant } : {}), ...(m.stamina > 0 ? { stamina: m.stamina } : {}), ...(m.poise !== undefined ? { poise: m.poise } : {}),
  }]));
  // (the ground's tree and the air's: a string made in the air opens from a jump or a launch, the ground's from the feet)
  const tree = {}, airTree = {};
  for (const c of C.combos) {
    let level = c.air ? airTree : tree, node = null, k = 0, pause = false;
    for (const b of c.beats) {
      if (b === '.') { pause = true; continue; }
      const into = node ? (pause ? (node.pause ??= {}) : (node.next ??= {})) : level;
      node = into[b] ??= { move: c.moves[k], depth: k + 1, combos: [] };
      node.combos.push(c.id);
      pause = false; k++;
    }
    if (node) node.ends = [...(node.ends ?? []), c.id];
  }
  // (the SPECIALS, the modifier's: each root special beat's move, its combo's name and its MP, for the page's palette)
  const specials = {};
  for (const b of ['mL', 'mH', 'mS']) if (tree[b]) {
    const c = C.combos.find((x) => !x.air && x.beats.length === 1 && x.beats[0] === b), mv = moves[tree[b].move];
    specials[b] = { move: tree[b].move, name: (c && (c.name ?? c.id)) ?? tree[b].move, ...(mv.mp ? { mp: mv.mp } : {}) };
  }
  // (`ready`: the fighting stance its moves start and end in, the hero's idle in combat with this moveset)
  return { moves, tree, ...(Object.keys(airTree).length ? { airTree } : {}), ...(Object.keys(specials).length ? { specials } : {}), ready: `mv_${prefix}ready`, buffer: r4(T.buffer / FPS), late: r4(T.late / FPS), pause: [r4(T.pause[0] / FPS), r4(T.pause[1] / FPS)], blend: r4(T.blend / FPS), ...(T.rest > 0 ? { rest: r4(T.rest / FPS) } : {}) };
}

/** The director's list: each combo's beats and its moves, read whole. */
export function comboList(C0) {
  const C = readCombos(C0);
  return C.combos.map((c) => ({ id: c.id, name: c.name ?? c.id, ...(c.air ? { air: true } : {}), beats: c.beats.join(' '),
    moves: c.moves.map((id) => ({ id, role: C.moves[id].role, ...(C.moves[id].swing ? { swing: C.moves[id].swing } : { strike: C.moves[id].strike }), travel: C.moves[id].travel?.kind ?? 'none', frames: C.moves[id].frames })) }));
}

// ─── the arsenal: the weapons a hero steps through, each its own moves and strings ───
export const BASIC_ARSENAL = Object.freeze({
  timing: BASIC_COMBOS.timing,
  weapons: [
    { id: 'sword', name: 'Sword', figure: 'drawn', moves: BASIC_COMBOS.moves, combos: BASIC_COMBOS.combos },
    { id: 'fist', name: 'Fist', figure: 'sheathed', reach: 0.95, damage: 0.5,
      moves: {
        // (each move's window where its solver lands its blow: the jab at 0.44 of its clip, the cross 0.46, the hook 0.49, the
        // uppercut 0.68)
        jab: { strike: 'jab', role: 'opener', frames: 22, cancel: 13, contact: [0.4, 0.5], travel: { kind: 'step', m: 0.15 }, damage: 1 },
        cross: { strike: 'cross', role: 'filler', frames: 26, cancel: 16, contact: [0.42, 0.52], travel: { kind: 'step', m: 0.2 }, damage: 1.2 },
        hook: { strike: 'hook', role: 'finisher', frames: 34, contact: [0.46, 0.58], travel: { kind: 'lunge', m: 0.35 }, damage: 2, impact: 2.5, topple: true },
        uppercut: { strike: 'uppercut', role: 'opener', frames: 32, contact: [0.64, 0.76], travel: { kind: 'step', m: 0.2 }, damage: 1.6, impact: 1.5, cooldown: 40 },
        'rising-uppercut': { strike: 'uppercut', role: 'launcher', frames: 32, contact: [0.58, 0.8], travel: { kind: 'step', m: 0.25 }, damage: 1.4, launch: 8.5, rise: true, cooldown: 30 },
        'air-jab': { strike: 'jab', role: 'opener', frames: 20, cancel: 12, contact: [0.4, 0.5], damage: 1, air: true },
        'air-cross': { strike: 'cross', role: 'filler', frames: 24, cancel: 15, contact: [0.42, 0.52], damage: 1.2, air: true },
        'air-hammer': { strike: 'hook', role: 'finisher', frames: 32, contact: [0.46, 0.58], damage: 2, impact: 2.5, topple: true, slam: 14, air: true },
      },
      combos: [
        { id: 'one-two-hook', name: 'One, two, hook', beats: ['L', 'L', 'L'], moves: ['jab', 'cross', 'hook'] },
        { id: 'uppercut', name: 'Uppercut', beats: ['H'], moves: ['uppercut'] },
        { id: 'rising-uppercut', name: 'Rising uppercut', beats: ['bH'], moves: ['rising-uppercut'] },
        { id: 'air-flurry', name: 'Air flurry', air: true, beats: ['L', 'L', 'L'], moves: ['air-jab', 'air-cross', 'air-hammer'] },
      ] },
  ],
  // THE JUGGLE (the foe's side of a launch, and the hero's hang): see JUGGLE
  juggle: { hitstun: { base: 40, decay: 0.85, min: 12 }, launch: 9, hitLift: 3.5, gravity: 1.06, g: 20, max: 8, recover: true, hang: 0.15, kick: 1.2 },
  // the sidearm on S, the loadout's one, whatever is in hand: the action-adventure's bow (held, it draws; let go once
  // drawn, it looses; let go early, nothing)
  ranged: [
    { id: 'bow', name: 'Bow', mode: 'draw', draw: 0.45, early: 'none', speed: 45, drop: 9, damage: 3, impact: 30, quiver: 30, nock: 0.3, hand: 'left' },
  ],
});
/**
 * THE TEMPLATES' KITS (a game template's starter arsenal: gameworld/feel/cards.js POLES; docs/sword-arts.md). What the
 * practice room settled on for each, so a game tuned toward the template starts from it:
 *   fallen-angel       the stylish game (Devil May Cry): the basic arsenal as it stands, the sword and the fist, their
 *                      strings, the launcher on back + heavy, the juggle and the air strings ending in a slam; its
 *                      sidearm the two pistols; swung freestyle (the anime sword)
 *   ebon-spirits       the knight (God of War, Dark Souls): EBON_ARSENAL, below
 *   fable-of-artesia   the action-adventure (Zelda): the sword and a magic shield (the ward, a disc of light), deliberate (a press remembered longer, a string
 *                      that must play further before it chains, each cut blended into the next over a sixth of a second, a
 *                      longer rest after the finisher; the cuts' strings forking: L L L the cleave, L L H a lunging thrust,
 *                      L H a rising upcut, L . L L a rising cut from the other side into the cleave), no launcher, no juggle,
 *                      no air strings; the light HELD and let go is the SPIN ATTACK (L+, the arsenal's `charge`), the
 *                      blade swept all round the hero, the body turned through it, every foe in reach knocked back; swung
 *                      inspired (real technique, performed)
 * arsenalFor(feel) → { template, arsenal } for a feel (a template's id, or { pole, toward?, t? }: the nearer template that
 * has a kit, else the other), or null.
 */
export const ARTESIA_ARSENAL = Object.freeze({
  art: 'inspired',
  // (deliberate: a press remembered 14 frames early and chained up to 18 late, a pause string from 18 to 54, a 9-frame blend
  // (each cut flowing into the next over a sixth of a second, not snapped to it), 36 frames of rest after a finisher; the
  // stylish game's 12, 14, 16 to 50, 4, 30)
  timing: { buffer: 14, late: 18, pause: [18, 54], blend: 9, rest: 36 },
  weapons: [
    // (its guard a magic shield, the ward: a disc of lavender light, so no shield is strapped to her arm and animated)
    { id: 'sword', name: 'Sword', figure: 'drawn', guard: 'ward',
      moves: {
        'cut-1': { swing: 'neutral', role: 'opener', frames: 27, cancel: 18, travel: { kind: 'step', m: 0.25 }, damage: 1 },
        'cut-2': { swing: 'left', role: 'filler', frames: 27, cancel: 18, travel: { kind: 'step', m: 0.25 }, damage: 1 },
        cleave: { swing: 'back', role: 'finisher', frames: 46, travel: { kind: 'lunge', m: 0.5 }, damage: 2, impact: 3, topple: true },
        thrust: { swing: 'forward', role: 'opener', frames: 34, travel: { kind: 'lunge', m: 0.6 }, damage: 1.5, impact: 1.5, cooldown: 40 },
        // the strings' OTHER ENDINGS: the two cuts finished on the heavy by a lunging thrust driven through; a cut turned
        // straight up into a rising upcut that throws the foe down; and after a cut and a breath, the rising cut from the
        // other side, the cleave after it
        'lunge-thrust': { swing: 'forward', role: 'finisher', frames: 40, travel: { kind: 'lunge', m: 0.7 }, damage: 2, impact: 2.5 },
        upcut: { swing: 'up', role: 'finisher', frames: 36, contact: [0.34, 0.64], travel: { kind: 'step', m: 0.2 }, damage: 1.5, impact: 3, topple: true },
        'rising-cut': { swing: 'right', role: 'filler', frames: 28, cancel: 19, travel: { kind: 'step', m: 0.2 }, damage: 1 },
        // the SPIN ATTACK (the light held and let go, L+: the arsenal's `charge`): the blade swept level all round, the
        // body turned once through the blow, every foe in reach struck once and knocked back (not up: there is no juggle
        // here), a long cooldown
        spin: { swing: 'around', role: 'finisher', frames: 44, contact: [0.3, 0.72], arc: 360, spin: 1, damage: 1.5, impact: 3, cooldown: 50 },
        // the SPECIALS (the modifier held, a face pressed): the leaping strike (an overhead carried in on a dash),
        // the rising slash (the upswing knocking the foe down), and the MP ability in the bow's place, the fire burst (a
        // ring of fire all round, a long reach, every foe in it knocked down)
        'leap-strike': { swing: 'back', role: 'opener', frames: 36, contact: [0.44, 0.6], travel: { kind: 'dash', m: 2 }, damage: 2, impact: 2.5, cooldown: 40 },
        'rising-slash': { swing: 'up', role: 'opener', frames: 34, contact: [0.34, 0.66], damage: 1.5, impact: 3, topple: true, cooldown: 40 },
        'fire-burst': { swing: 'around', role: 'finisher', frames: 44, contact: [0.36, 0.7], arc: 360, reach: 4, damage: 3, impact: 4, topple: true, mp: 50, cooldown: 30 },
      },
      combos: [
        { id: 'three-cuts', name: 'Three cuts', beats: ['L', 'L', 'L'], moves: ['cut-1', 'cut-2', 'cleave'] },
        { id: 'cuts-thrust', name: 'Cuts and thrust', beats: ['L', 'L', 'H'], moves: ['cut-1', 'cut-2', 'lunge-thrust'] },
        { id: 'upcut', name: 'Cut and upcut', beats: ['L', 'H'], moves: ['cut-1', 'upcut'] },
        { id: 'turning-cuts', name: 'Turning cuts', beats: ['L', '.', 'L', 'L'], moves: ['cut-1', 'rising-cut', 'cleave'] },
        { id: 'thrust', name: 'Thrust', beats: ['H'], moves: ['thrust'] },
        { id: 'spin', name: 'Spin attack', beats: ['L+'], moves: ['spin'] },
        { id: 'leap-strike', name: 'Leaping strike', beats: ['mL'], moves: ['leap-strike'] },
        { id: 'rising-slash', name: 'Rising slash', beats: ['mH'], moves: ['rising-slash'] },
        { id: 'fire-burst', name: 'Fire burst', beats: ['mS'], moves: ['fire-burst'] },
      ] },
  ],
  ranged: BASIC_ARSENAL.ranged,
  // (the magic meter: 100, back at 4 a second, a spell's 50 every dozen seconds or so)
  mp: { max: 100, regen: 4 },
  // (THE SPIN's CHARGE, the action-adventure's own: the sword held three quarters of a second to be ready (the feel card's
  // 45 frames), its glow from half a second, stepped at a third of the walk while it is held)
  charge: { at: 0.75, show: 0.5, move: 0.35 },
});
// (the sword's SPECIALS, the modifier held: the stinger (a thrust carried in on a long dash), the drive (an overhead
// whose blow reaches far ahead), and the MP ability in the guns' place, the devil burst (a whirlwind, two turns, all round,
// a long reach, every foe in it knocked down); the meter built by fighting: a blow landed fills it, it never refills alone)
const FA_SPECIALS = {
  moves: {
    stinger: { swing: 'forward', role: 'opener', frames: 30, contact: [0.4, 0.62], travel: { kind: 'dash', m: 3.5 }, damage: 2, impact: 3, cooldown: 30 },
    drive: { swing: 'back', role: 'opener', frames: 40, contact: [0.44, 0.6], arc: 50, reach: 5, damage: 2, impact: 2.5, cooldown: 40 },
    'devil-burst': { swing: 'around', role: 'finisher', frames: 48, contact: [0.3, 0.75], arc: 360, spin: 2, reach: 3.2, damage: 3, impact: 4, topple: true, mp: 40, cooldown: 30 },
  },
  combos: [
    { id: 'stinger', name: 'Stinger', beats: ['mL'], moves: ['stinger'] },
    { id: 'drive', name: 'Drive', beats: ['mH'], moves: ['drive'] },
    { id: 'devil-burst', name: 'Devil burst', beats: ['mS'], moves: ['devil-burst'] },
  ],
};
// (its sidearm the stylish game's pistols: two guns, held they fire at their rate and never run dry, weak; every weapon's)
export const FALLEN_ANGEL_ARSENAL = Object.freeze({ ...BASIC_ARSENAL, art: 'freestyle', mp: { max: 100, onHit: 4 }, switch: 'cancel', clang: true,
  // (its sword parries, the shield's pose with no shield: a stylish hero carries none)
  weapons: BASIC_ARSENAL.weapons.map((W) => (W.id === 'sword' ? { ...W, guard: 'parry', moves: { ...W.moves, ...FA_SPECIALS.moves }, combos: [...W.combos, ...FA_SPECIALS.combos] } : W)),
  ranged: [{ id: 'pistols', name: 'Pistols', mode: 'auto', rof: 9, damage: 0.4, impact: 3, range: 30, infinite: true, hand: 'right', dual: true }] });
/**
 * THE KNIGHT'S KIT (ebon-spirits, the God of War and Dark Souls rail, 1130): a sword and a shield, every blow committed and
 * paid for. Slower than Fable of Artesia's and Fallen Angel's at every move (its first cut 44 frames, theirs 27 and 24),
 * the blow late in the swing (18 frames to it, live about 4, the Souls games' 2 to 4), the chain open only once most of
 * the recovery has played. Every move spends the hero's ONE POOL (`stamina: true`, a Souls pool of 100: a cut 18, the
 * heavy 32) and chips its foes' POISE as a threshold (`poise`, Elden Ring's stance: a grunt 30, a boss 110, back 13 a
 * second after the poise over 13 s; a cut 14 and the heavy 32, Dark Souls 3's straight sword and its heavy): a light cut
 * never staggers a knight on its own, a heavy may. No launcher, no juggle, no air string, no sidearm, no meter.
 *   L L L     three cuts, each its own commitment (the third the hardest)
 *   H         the overhead: two hands, 31 frames to the blow, the foe floored if its poise breaks
 *   bH        the lunging thrust, back + heavy: reach
 */
export const EBON_ARSENAL = Object.freeze({
  // (the swing performed wide: docs/sword-arts.md `inspired`, the wind-up and the follow-through further from the ready, the
  // stance deeper, the hips through, the arm and the blade one line at the blow; each move's frames and blow its own)
  art: 'inspired',
  // (a press remembered 16 frames, chained up to 12 late, a pause from 20 to 60, a 6-frame blend, 40 of rest after a
  // finisher: Artesia's 14, 18, 18 to 54, 5, 36)
  timing: { buffer: 16, late: 12, pause: [20, 60], blend: 6, rest: 40 },
  stamina: true,
  poise: { minion: 30, elite: 60, miniboss: 85, boss: 110, regen: 13 },
  weapons: [
    // (the shield arm held where the stance holds it while the knight moves: a shield carried, never pumped)
    // (each blow's ARC the ground it sweeps round him, the two side cuts 200° across, the first's diagonal 160°, the overhead
    // 110° and the thrust a narrow 60°, its reach the lunge's: where the default cone is 140°; and each steps or lunges
    // further into it: the first two cuts a full step, the rest a full lunge)
    { id: 'sword', name: 'Sword and shield', figure: 'drawn', guard: 'shield', offhand: 'still',
      moves: {
        'cut-1': { swing: 'neutral', role: 'opener', frames: 44, cancel: 34, contact: [0.41, 0.5], arc: 160, travel: { kind: 'step', m: 0.4 }, damage: 1, stamina: 18, poise: 14 },
        'cut-2': { swing: 'left', role: 'filler', frames: 46, cancel: 36, contact: [0.41, 0.5], arc: 200, travel: { kind: 'step', m: 0.4 }, damage: 1.1, stamina: 18, poise: 14 },
        'cut-3': { swing: 'right', role: 'finisher', frames: 52, contact: [0.42, 0.5], arc: 200, travel: { kind: 'lunge', m: 0.7 }, damage: 1.3, impact: 2, stamina: 20, poise: 18 },
        overhead: { swing: 'back', role: 'opener', frames: 78, contact: [0.4, 0.46], arc: 110, travel: { kind: 'lunge', m: 0.7 }, damage: 2.4, impact: 3.5, topple: true, stamina: 32, poise: 32, cooldown: 20 },
        thrust: { swing: 'forward', role: 'opener', frames: 56, contact: [0.43, 0.5], arc: 60, travel: { kind: 'lunge', m: 0.7 }, damage: 1.6, impact: 1.5, stamina: 24, poise: 20, cooldown: 30 },
      },
      combos: [
        { id: 'three-cuts', name: 'Three cuts', beats: ['L', 'L', 'L'], moves: ['cut-1', 'cut-2', 'cut-3'] },
        { id: 'overhead', name: 'Overhead', beats: ['H'], moves: ['overhead'] },
        { id: 'thrust', name: 'Lunging thrust', beats: ['bH'], moves: ['thrust'] },
      ] },
  ],
});
export const TEMPLATE_ARSENALS = Object.freeze({ 'fallen-angel': FALLEN_ANGEL_ARSENAL, 'fable-of-artesia': ARTESIA_ARSENAL, 'ebon-spirits': EBON_ARSENAL });
export function arsenalFor(feel) {
  const of = (id) => (typeof id === 'string' && TEMPLATE_ARSENALS[id] ? { template: id, arsenal: TEMPLATE_ARSENALS[id] } : null);
  if (typeof feel === 'string') return of(feel);
  if (!isObj(feel)) return null;
  const near = feel.toward && (feel.t ?? 0.5) > 0.5 ? [feel.toward, feel.pole] : [feel.pole, feel.toward];
  return of(near[0]) ?? of(near[1]);
}
/**
 * THE SIDEARM (an arsenal's `ranged`: one, on S, every weapon's: the weapon cycle never changes it; a weapon's own `sidearm: false` carries none), in the designer's words, lowered to the
 * runtime's ranged weapon (worlds/controllable/combat-ranged.js initWeapon):
 *   auto   held, it fires at `rof` rounds a second (hitscan) until the magazine is dry and reloads (`magazine`, `reload`),
 *          or never runs dry (`infinite`: a stylish game's pistols, weak to match); `damage`, `impact`, `range` (m),
 *          `dual` (two guns taking turns); `reserve` the spare rounds carried (absent: endless reloads), `loaded` the rounds in
 *          the magazine at the start (absent: full): a gun carried empty, its rounds bought (gameworld/shops.js)
 *   draw   held, it draws for `draw` seconds and is ready; let go once ready, it looses its round (an arrow: `speed` m/s,
 *          `drop` m/s² of gravity, `damage`, `impact`); let go before, `early`: none (a bow: nothing) or tap (a charge
 *          shot's pellet: `tap { damage, impact }`); `quiver` arrows (absent: endless), `nock` seconds to the next
 *   hand   the hand it is held in (right | left): where its round leaves from
 */
export const SIDEARM_MODES = Object.freeze(['auto', 'draw']);
const SIDEARM_KEYS = Object.freeze({ auto: ['rof', 'damage', 'impact', 'range', 'infinite', 'magazine', 'reload', 'hand', 'dual', 'reserve', 'loaded'], draw: ['draw', 'early', 'tap', 'speed', 'drop', 'damage', 'impact', 'quiver', 'nock', 'hand'] });
function readSidearm(G, at) {
  if (!isObj(G) || typeof G.id !== 'string' || !G.id) no(`${at} is { id, name?, mode: auto | draw, … }`);
  if (!SIDEARM_MODES.includes(G.mode)) no(`${at}.mode is auto (held, it fires at its rate) or draw (held, it draws; let go once drawn, it looses)`);
  for (const k of Object.keys(G)) if (!['id', 'name', 'mode', ...SIDEARM_KEYS[G.mode]].includes(k)) no(`${at}.${k} is not part of a ${G.mode} sidearm (${SIDEARM_KEYS[G.mode].join(', ')})`);
  const pos = (k, lo, hi) => { if (G[k] !== undefined && !num(G[k], lo, hi)) no(`${at}.${k} is a number, ${lo} to ${hi}`); };
  pos('damage', 0, 50); pos('impact', 0, 500); pos('range', 1, 400); pos('rof', 0.5, 30); pos('magazine', 1, 999); pos('reload', 0, 10);
  pos('reserve', 0, 9999); pos('loaded', 0, 999);
  pos('draw', 0.05, 3); pos('speed', 5, 200); pos('drop', 0, 50); pos('quiver', 0, 999); pos('nock', 0, 5);
  if (G.hand !== undefined && !['right', 'left'].includes(G.hand)) no(`${at}.hand is right or left`);
  if (G.early !== undefined && !['none', 'tap'].includes(G.early)) no(`${at}.early is none (a bow: nothing loosed) or tap (a charge shot: its pellet)`);
  return G;
}
/** a sidearm's runtime weapon (initWeapon's config) */
export function lowerSidearm(G) {
  const eye = 1.25, hand = G.hand ?? 'right';   // (the round leaves at the chest: a level shot meets a body's middle)
  if (G.mode === 'auto') return { fireClass: 'sight', auto: true, rof: G.rof ?? 8, magazine: G.magazine ?? 60, reload: G.reload ?? 1.2, damage: G.damage ?? 0.5, impact: G.impact ?? 4, range: G.range ?? 30, coreAngle: 3, eye, hand, fxScale: 0.15, fxColor: 0xffd27a, ...(G.infinite ? { infinite: true } : {}), ...(G.dual ? { muzzleAlt: true } : {}) , ...(Number.isFinite(G.reserve) ? { reserve: G.reserve } : {}), ...(Number.isFinite(G.loaded) ? { loaded: G.loaded } : {}) };
  return { fireClass: 'lob', auto: false, chargeTime: G.draw ?? 0.45, ...(G.early === 'tap' ? {} : { early: 'none' }), magazine: 1, reload: G.nock ?? 0.3, ...(Number.isFinite(G.quiver) ? { reserve: G.quiver } : {}),
    projectileSpeed: G.speed ?? 45, projectileGravity: G.drop ?? 9, lobAngle: 1, projRadius: 0.12, splashRadius: 0, armTime: 0.04, fuse: 3, smokeTrail: false, cooldown: 0.1, eye, hand,
    damage: G.tap?.damage ?? 0, impact: G.tap?.impact ?? 0, chargedDamage: G.damage ?? 3, chargedImpact: G.impact ?? 30, chargedRangeMul: 1 };
}
/**
 * THE JUGGLE RULES (an arsenal's `juggle`, frames and metres): how long a launched foe stays in the air for the hero's
 * blows, and how the hero hangs there with it. HITSTUN is the budget: each blow stuns the foe `base` frames, every later
 * blow `decay` of the last (never under `min`), and the air pulls it down harder each blow (`gravity` × per blow, from
 * `g` m/s²); an air blow lifts it `hitLift` m/s (the AIR STICKINESS), up to `max` blows. When the stun runs out in the air
 * the foe RECOVERS (`recover`: an invincible flip, landing on its feet, the combo spent); slammed down, or landing still
 * stunned, it is KNOCKED DOWN (the topple, its getup's wake guard after). `launch` the launcher's speed up when a move
 * names none. The HERO's hang: an air move holds it aloft, its gravity `hang` of its own while the move plays and a
 * `kick` m/s up as each begins.
 */
export const JUGGLE_KEYS = Object.freeze(['hitstun', 'launch', 'hitLift', 'gravity', 'g', 'max', 'recover', 'hang', 'kick', 'scaling']);
export function readJuggle(J, at = 'juggle') {
  if (!isObj(J)) no(`${at} is { ${JUGGLE_KEYS.join(', ')} }`);
  for (const k of Object.keys(J)) if (!JUGGLE_KEYS.includes(k)) no(`${at}.${k} is not part of the juggle (${JUGGLE_KEYS.join(', ')})`);
  const H = J.hitstun ?? {};
  if (!isObj(H) || (H.base !== undefined && !num(H.base, 1, 240)) || (H.decay !== undefined && !num(H.decay, 0.3, 1)) || (H.min !== undefined && !num(H.min, 0, 120))) no(`${at}.hitstun is { base: frames, decay: 0.3 to 1, min: frames }`);
  for (const [k, lo, hi] of [['launch', 1, 30], ['hitLift', 0, 20], ['gravity', 1, 2], ['g', 5, 60], ['max', 1, 30], ['hang', 0, 1], ['kick', 0, 10]]) if (J[k] !== undefined && !num(J[k], lo, hi)) no(`${at}.${k} is ${lo} to ${hi}`);
  if (J.recover !== undefined && typeof J.recover !== 'boolean') no(`${at}.recover is true (the foe flips out when its stun runs out in the air) or false`);
  if (J.scaling !== undefined && !(isObj(J.scaling) && num(J.scaling.perHit, 0.3, 1) && num(J.scaling.floor ?? 0.3, 0, 1))) no(`${at}.scaling is { perHit: 0.3 to 1, floor? }`);
  return J;
}
/** the juggle lowered: `combo`, a foe body's (worlds/controllable/combat-hit.js normalizeCombo, seconds), and `air`, the
 * hero's hang (each weapon's moveset) */
export function lowerJuggle(J0) {
  const J = readJuggle(J0), H = J.hitstun ?? {};
  return {
    combo: { hitstun: { base: r4((H.base ?? 40) / FPS), decay: H.decay ?? 0.85, min: r4((H.min ?? 12) / FPS) },
      juggle: { launch: J.launch ?? 9, lift: 0.7, hitLift: J.hitLift ?? 3.5, gravity: J.gravity ?? 1, g: J.g ?? 20, max: J.max ?? 8, land: 'knockdown', recover: J.recover !== false },
      ...(J.scaling ? { scaling: { perHit: J.scaling.perHit, floor: J.scaling.floor ?? 0.3 } } : { scaling: false }), reset: 0.3 },
    air: { hang: J.hang ?? 0.15, kick: J.kick ?? 1.2 },
  };
}
export const SWITCHES = Object.freeze(['between', 'cancel']);
/** THE POISE TABLE (an arsenal's `poise`): a foe's poise by its rank (mind/vocab.js RANKS), its refill a second and the
 * wait after a chip before it refills (absent: its poise over 13 s, Elden Ring's stance) */
export const POISE_RANKS = Object.freeze(['minion', 'elite', 'miniboss', 'boss']);
export function readPoise(P) {
  if (!isObj(P)) no(`poise is { ${POISE_RANKS.join(', ')}, regen?, delay? }: its foes' poise by rank`);
  for (const k of Object.keys(P)) if (![...POISE_RANKS, 'regen', 'delay'].includes(k)) no(`poise.${k} is not part of the poise table (${POISE_RANKS.join(', ')}, regen, delay)`);
  for (const k of POISE_RANKS) if (!num(P[k], 1, 1000)) no(`poise.${k} is the poise a ${k} carries, 1 to 1000`);
  if (P.regen !== undefined && !num(P.regen, 0, 1000)) no('poise.regen is the poise back a second, 0 to 1000');
  if (P.delay !== undefined && !num(P.delay, 0, 60)) no('poise.delay is the seconds after a chip before the poise refills, 0 to 60');
  return P;
}
export function readArsenal(A) {
  if (!isObj(A)) no('an arsenal is { timing?, weapons: [{ id, name?, figure?, sidearm?, reach?, damage?, moves, combos }], ranged?: [one sidearm] }');
  for (const k of Object.keys(A)) if (!['timing', 'weapons', 'ranged', 'juggle', 'art', 'mp', 'switch', 'clang', 'stamina', 'poise', 'charge'].includes(k)) no(`'${k}' is not part of an arsenal (timing, weapons, ranged, juggle, art, mp, switch, clang, stamina, poise, charge)`);
  // (`charge`: the light HELD and let go, L+ (worlds/controllable/held-charge.js): `at` seconds held to be ready, `show`
  // seconds before it shows, `move` the share of the walk while it is held; a weapon whose combos have no L+ takes none)
  if (A.charge !== undefined) {
    const C = A.charge;
    if (!(isObj(C) && num(C.at, 0.2, 3) && (C.show === undefined || num(C.show, 0, C.at)) && (C.move === undefined || num(C.move, 0, 1)) && Object.keys(C).every((k) => ['at', 'show', 'move'].includes(k)))) no('charge is { at: seconds held to be ready (0.2 to 3), show?: seconds before it shows (0 to at), move?: the walk\'s share while it is held (0 to 1) }');
    if (!(A.weapons ?? []).some((W) => (W.combos ?? []).some((c) => (c.beats ?? []).includes('L+')))) no('charge is the light held and let go: give a combo the beat L+ to play when it is let go');
  }
  // (`stamina: true`: its blows spend the hero's one pool, each move's `stamina`, worlds/controllable/combat-melee.js)
  if (A.stamina !== undefined && typeof A.stamina !== 'boolean') no('stamina is true (its blows spend the hero\'s one pool, each move\'s `stamina`) or false');
  // (`poise`: its foes' poise by rank, a blow's poise a threshold, not a guaranteed break; `regen` back a second after
  // `delay` s (absent: the poise over 13, Elden Ring's stance))
  if (A.poise !== undefined) readPoise(A.poise);
  // (`clang: true`: a blow that meets a foe's blade or its guard only rings, the hero's string never broken: no lock, no
  // parry; worlds/controllable/combat-melee.js `rule.clang`)
  if (A.clang !== undefined && typeof A.clang !== 'boolean') no('clang is true (a met blade or a guard only rings: the string goes on) or false');
  // (how the weapon is switched: `between` moves only, as it always was, or `cancel`: taken mid-string at the move's
  // switch point, the next weapon's string chained on, combat-melee.js)
  if (A.switch !== undefined && !SWITCHES.includes(A.switch)) no(`switch is how the weapon is changed: ${SWITCHES.join(' | ')}`);
  // (the MP pool the specials draw on: `max`, `regen` a second, `onHit` gained for each blow that lands)
  if (A.mp !== undefined && !(isObj(A.mp) && num(A.mp.max, 1, 1000) && (A.mp.regen === undefined || num(A.mp.regen, 0, 100)) && (A.mp.onHit === undefined || num(A.mp.onHit, 0, 100)) && Object.keys(A.mp).every((k) => ['max', 'regen', 'onHit'].includes(k)))) no('mp is { max, regen? (a second), onHit? (a blow landed) }');
  if (A.juggle !== undefined) readJuggle(A.juggle);
  if (A.art !== undefined && !ARTS.includes(A.art)) no(`art is how the blades are swung: ${ARTS.join(' | ')} (realistic the game type's own swing)`);
  if (A.ranged !== undefined && !Array.isArray(A.ranged)) no('ranged is a list of sidearms');
  // (ONE sidearm a loadout: the weapon cycle steps the blades and the fists, never the ranged weapon, so every weapon
  // carries the same one, its quiver kept across the cycle)
  if ((A.ranged ?? []).length > 1) no(`ranged is the loadout's one sidearm (not ${A.ranged.length}): the weapon cycle steps the melee weapons, never the ranged one`);
  const sidearms = new Set((A.ranged ?? []).map((G, i) => readSidearm(G, `ranged[${i}]`).id));
  if (!Array.isArray(A.weapons) || !A.weapons.length) no('weapons is a list, one at least');
  const ids = new Set();
  for (const [i, W] of A.weapons.entries()) {
    const at = `weapons[${i}]`;
    if (!isObj(W) || typeof W.id !== 'string' || !W.id) no(`${at} is { id, name?, figure?, held?, reach?, damage?, moves, combos }`);
    if (ids.has(W.id)) no(`${at}: '${W.id}' twice`);
    ids.add(W.id);
    for (const k of Object.keys(W)) if (!['id', 'name', 'figure', 'sidearm', 'guard', 'reach', 'damage', 'moves', 'combos', 'held', 'offhand'].includes(k)) no(`${at}.${k} is not part of a weapon`);
    // (its OFF ARM on the move: 'still' held where the fighting stance holds it through the walk and the run, a shield
    // carried and not pumped with the stride; absent, the off arm swings with the gait)
    if (W.offhand !== undefined && W.offhand !== 'still') no(`${at}.offhand is 'still' (the off arm held as the stance holds it while the hero moves), or absent: it swings with the gait`);
    // (a weapon HELD as its own item, `held`: an item's build words (equipment, its `item` a staff, a spear…), worn in the
    // right hand of a hero of its own, the blade on the back; it shows in combat while the weapon is up and is gone out of
    // it: manifested, never holstered. gameworld/runner.js mints that hero, levels.js names it `combat.held`)
    if (W.held !== undefined && !(isObj(W.held) && typeof W.held.item === 'string' && W.held.item)) no(`${at}.held is an item's build words { item, style?, parts?, dials? }: what the hero holds while this weapon is up`);
    if (W.held !== undefined && W.figure !== undefined && W.figure !== 'sheathed') no(`${at}: a held weapon shows its own hero, the blade on the back: give no figure, or 'sheathed'`);
    if (W.guard !== undefined && W.guard !== false && !GUARDS.includes(W.guard)) no(`${at}.guard is how the weapon guards (${GUARDS.join(', ')}), or false: none`);
    if (W.sidearm !== undefined && W.sidearm !== false && !sidearms.has(W.sidearm)) no(`${at}.sidearm '${W.sidearm}' is not the arsenal's ranged (${[...sidearms].join(', ') || 'none'}); false: none in this hand`);
    if (W.figure !== undefined && !['drawn', 'sheathed'].includes(W.figure)) no(`${at}.figure is drawn (in hand) or sheathed (on the back)`);
    if (W.reach !== undefined && !num(W.reach, 0.3, 6)) no(`${at}.reach is metres, 0.3 to 6`);
    if (W.damage !== undefined && !num(W.damage, 0, 20)) no(`${at}.damage is × the held weapon's, 0 to 20`);
    try { readCombos({ ...(A.timing ? { timing: A.timing } : {}), moves: W.moves, combos: W.combos }); } catch (e) { no(`${at} (${W.id}): ${e.message.replace(/^combos: /, '')}`); }
  }
  return A;
}
/** how a weapon guards (hero-swing-body.js AIM_POSES' guards): `shield` the blade's (a shield on the off arm), `cover` the
 * fist's (both fists up), `parry` the shield's pose with no shield (the off forearm braced: a stylish hero carries none),
 * `ward` the shield's pose with a magic shield (a disc of light held before the body, the page's, never strapped to the
 * arm, so no shield is animated); a weapon's own `guard`, else by the figure it shows (drawn: the shield; sheathed: the
 * cover) */
export const GUARDS = Object.freeze(['shield', 'cover', 'parry', 'ward']);
const guardOf = (W) => (W.guard === false ? null : W.guard ?? ((W.figure ?? 'drawn') === 'sheathed' ? 'cover' : 'shield'));
/** the aim each kind of sidearm is held in (hero-swing-body.js AIM_POSES) */
export const AIM_OF = Object.freeze({ draw: 'archer', auto: 'gunslinger' });
export function lowerArsenal(A0) {
  const A = readArsenal(A0);
  const G = Object.fromEntries((A.ranged ?? []).map((g) => [g.id, g]));
  // (every weapon carries the loadout's sidearm, the same one: the cycle never changes it; `sidearm: false`, none)
  const sidOf = (W) => (W.sidearm === false ? null : W.sidearm ?? A.ranged?.[0]?.id ?? null);
  const sideOf = (id) => ({ id, name: G[id].name ?? id, mode: G[id].mode, weapon: lowerSidearm(G[id]), aim: `mv_aim_${id}`, pose: AIM_OF[G[id].mode], hand: G[id].hand ?? (G[id].mode === 'draw' ? 'left' : 'right'), ...(G[id].dual ? { dual: true } : {}) });
  return A.weapons.map((W) => ({ id: W.id, name: W.name ?? W.id, figure: W.held ? 'sheathed' : W.figure ?? 'drawn', ...(W.held ? { held: true } : {}), ...(W.reach != null ? { reach: W.reach } : {}), ...(W.damage != null ? { damage: W.damage } : {}),
    // (its sidearm on S, lowered to the runtime's ranged weapon, and the aim the hero holds it in: its clip `mv_aim_<id>`,
    // a draw's the archer's, an auto's the gunslinger's, hero-swing-body.js aimClip)
    // (its GUARD's pose while the guard is up, `mv_guard_<weapon>`: a blade's the shield, the fist's the cover; false none;
    // the prop the page draws with it, the shield's wood or the ward's light)
    ...(guardOf(W) ? { guard: { clip: `mv_guard_${W.id}`, pose: ['parry', 'ward'].includes(guardOf(W)) ? 'shield' : guardOf(W), ...(['shield', 'ward'].includes(guardOf(W)) ? { prop: guardOf(W) } : {}) } } : {}),
    ...(sidOf(W) ? { sidearm: sideOf(sidOf(W)) } : {}),
    // (each weapon's clips its own: mv_<weapon>_<move>, its stance mv_<weapon>_ready)
    moveset: { ...lowerCombos({ ...(A.timing ? { timing: A.timing } : {}), moves: W.moves, combos: W.combos }, { prefix: `${W.id}_` }), ...(A.juggle ? { air: lowerJuggle(A.juggle).air } : {}), ...(A.art && A.art !== 'realistic' ? { art: A.art } : {}), ...(A.mp ? { mp: { max: A.mp.max, regen: A.mp.regen ?? 0, onHit: A.mp.onHit ?? 0 } } : {}), ...(A.switch === 'cancel' ? { swap: true } : {}), ...(A.stamina ? { stamina: true } : {}), ...(A.poise ? { poise: true } : {}), ...(W.offhand ? { offhand: W.offhand } : {}), ...(A.charge && W.combos.some((c) => c.beats.includes('L+')) ? { charge: { at: A.charge.at, show: A.charge.show ?? 0, ...(A.charge.move != null ? { move: A.charge.move } : {}) } } : {}) } }));
}
export const strikesOf = (A) => [...new Set(readArsenal(A).weapons.flatMap((W) => Object.values(W.moves).filter((m) => m.strike).map((m) => m.strike)))];
