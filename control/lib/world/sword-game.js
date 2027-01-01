// A small rehearsal in the live controller. Keep the launch recipe as data,
// never accept expressions, executable callbacks or world files from the caller.
import { composeLive } from '../graph/worlds/controllable/compose.js';
import { HERO_CHASE } from '../graph/playscape/hero-chase.js';
import { feelRule } from '../graph/gameworld/feel/lower.js';
import { BASIC_ARSENAL, lowerArsenal } from '../graph/gameworld/combos.js';

const live = composeLive();
const defaults = { distance: 3, health: 20, enemyHealth: 6, dodge: true, lock: true };
const keys = { W: 'forward', S: 'back', A: 'left', D: 'right', F: 'strike', R: 'roll', J: 'jump', '.': 'wait' };
const round = n => Math.round(n * 1000) / 1000;

function record(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(k => !allowed.includes(k))) throw Error('Expected fields from ' + allowed.join(', '));
}

function settings(input) {
  record(input, ['preset', ...Object.keys(defaults)]);
  if (input.preset !== 'third-person-sword') throw Error('Choose preset third-person-sword.');
  const recipe = { ...defaults, ...input };
  for (const k of ['health', 'enemyHealth']) {
    if (!Number.isInteger(recipe[k]) || recipe[k] < 1 || recipe[k] > 100) throw Error(k + ' must be 1–100.');
  }
  if (!Number.isFinite(recipe.distance) || recipe.distance < 1 || recipe.distance > 8) throw Error('distance must be 1–8 metres.');
  for (const k of ['lock', 'dodge']) if (typeof recipe[k] !== 'boolean') throw Error(k + ' must be boolean.');
  return recipe;
}

// Bind the card's stamina and dodge together. The takes version supplies
// walking speed but would replace the stamina controls if applied wholesale.
export function swordScene(input) {
  const recipe = settings(input);
  const pole = 'fable-of-artesia';
  const move = feelRule(pole);
  move.walkSpeed = feelRule({ pole, takes: true }).walkSpeed;
  if (!recipe.dodge) move.dodge = false;
  const sword = lowerArsenal(BASIC_ARSENAL).find(w => w.id === 'sword');
  const body = hp => ({ type: 'box', size: [.6, .6, 1.8], radius: .35, hittable: true, hp, poise: 50, staggerDur: .45 });
  const hero = { id: 'hero', pilotable: true, team: 'hero', body: body(recipe.health),
    transform: { pos: [0, 0, 0], heading: 0 },
    rule: { ...move, type: 'platform', eye: 0, move: 'camera', collideRadius: .35, collideHeight: 1.8,
      strike: 'melee', strikeReach: 1.6, strikeDamage: 2, weapons: [sword], moveset: sword.moveset } };
  const foe = { id: 'foe', team: 'foes', body: body(recipe.enemyHealth),
    transform: { pos: [recipe.distance, 0, 0], heading: Math.PI },
    rule: { type: 'ai', target: hero.id, speed: 3, meleeSeek: true, meleeCombo: false,
      loadout: [{ name: 'cut', strike: 'melee', strikeReach: 2, strikeDamage: 10,
        strikeDur: .8, strikeContact: [.5, .62] }] } };
  const camera = { ...HERO_CHASE, rule: 'follow', target: hero.id, steer: 'orbit', lockTrack: true };
  return { recipe, config: { entities: [hero, foe], camera, lock: recipe.lock } };
}

const flat = { ground: () => 0 };
export function startSwordGame(input) {
  const { recipe, config } = swordScene(input);
  const world = live.createWorld(config);
  const { hero, foe } = world.byId;
  let frame = 0, outcome = 'open', tap = 0;
  function read() {
    const [x, y, z] = hero.transform.pos, [u, v] = foe.transform.pos;
    return { frame, hp: hero.body.hp, enemy: foe.body.hp, position: [x, y, z].map(round),
      gap: round(Math.hypot(x-u, y-v)), rolling: hero.dodgeT != null, locked: !!world.lock?.target };
  }
  // One request pulses the controller's existing double tap. The controller
  // still owns ground checks, immunity, gauge cost, cooldown and motion.
  function step({ roll, ...input } = {}) {
    if (outcome !== 'open') return outcome;
    if (roll && recipe.dodge && !tap && hero.dodgeT == null) tap = 4;
    if (tap) {
      input.boost = tap === 3 || tap === 1;
      tap--;
    }
    if (frame === 0 && recipe.lock) input.lock = 1;
    live.stepWorld(world, input, 1/60, flat);
    frame++;
    if (hero.body.hp <= 0) outcome = 'loss';
    else if (foe.body.hp <= 0) outcome = 'win';
    return outcome;
  }
  return { world, read, step, restart: () => startSwordGame(recipe) };
}

function trial(recipe, tape) {
  if (typeof tape !== 'string' || !/^[WSADFRJ.]{1,24}$/.test(tape) || (!recipe.dodge && tape.includes('R')))
    throw Error('Use 1–24 available keys per trial.');
  const game = startSwordGame(recipe), trace = [game.read()];
  let outcome = 'open';
  for (const key of tape) {
    for (let f = 0; f < 6 && outcome === 'open'; f++) outcome = game.step({
      forward: +(key === 'W') - +(key === 'S'), strafe: +(key === 'D') - +(key === 'A'),
      fire: key === 'F' && f === 0, roll: key === 'R' && f === 0,
      jump: key === 'J' && f === 0, jumpHeld: key === 'J'
    });
    trace.push(game.read());
    if (outcome !== 'open') break;
  }
  return { keys: tape, outcome, trace };
}

export function rehearseSwordGame(input) {
  record(input, ['trials', 'preset', ...Object.keys(defaults)]);
  const { trials = ['.'.repeat(24), 'WWF..F..F..F..F..F..F..F', '..R.......'], ...spec } = input;
  const recipe = settings(spec);
  if (!Array.isArray(trials) || !trials.length || trials.length > 12) throw Error('Supply 1–12 gameplay trials.');
  const controls = { ...keys };
  if (!recipe.dodge) delete controls.R;
  return { recipe, controls, objective: 'Defeat the pursuing swordsman before your health runs out.',
    secondsPerKey: .1, results: trials.map(tape => trial(recipe, tape)) };
}
