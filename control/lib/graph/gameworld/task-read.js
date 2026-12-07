/**
 * A LEVEL'S TASKS, READ (tasks.js lays them): kept apart and light, so the world's reader takes no more than it needs.
 *   TASK_KINDS · TOWN_PLACES · readTasks(v, { fights, at })   (see tasks.js, town-places.js)
 * Pure.
 */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const TASK_KINDS = Object.freeze({ fight: 'one of the game\'s kept fights, laid in a room: sealed until its waves are down',
  rest: 'a shrine in a room between fights (the Ebon Spirits rail\'s): rested at, the health full, the flasks refilled, and the place a death goes back to' });
/** a TOWN's places, where its fights are laid (town-places.js: a geotown walked down its main street), in the order walked */
export const TOWN_PLACES = Object.freeze({
  head: 'the head of the main street, a few steps on from where the walk comes in',
  street: 'the main street past its middle, before it opens into the square',
  square: 'the square before the church, where the walk ends',
});
export function readTasks(v, { fights = null, at = 'goal.tasks' } = {}) {
  const no = (m) => { throw new Error(`${at}${m}`); };
  if (!Array.isArray(v) || !v.length) no(' is the level\'s fights in order: [{ fight: \'<a kept fight>\', at: \'<a room>\' }, …]');
  const names = Object.keys(fights ?? {});
  v.forEach((T, k) => {
    // (a REST: a shrine in a room, between the fights)
    if (isObj(T) && T.rest !== undefined) {
      if (T.rest !== true || typeof T.at !== 'string' || !T.at) no(`[${k}] is { rest: true, at: '<a room of the building>' }: a shrine`);
      for (const key of Object.keys(T)) if (!['rest', 'at'].includes(key)) no(`[${k}] has no '${key}' (rest, at)`);
      return;
    }
    if (!isObj(T) || typeof T.fight !== 'string' || typeof T.at !== 'string' || !T.at) no(`[${k}] is { fight: '<a kept fight>', at: '<a room of the building>' }, or { rest: true, at } (a shrine)`);
    for (const key of Object.keys(T)) if (!['fight', 'at'].includes(key)) no(`[${k}] has no '${key}' (fight, at)`);
    if (fights !== null && !names.includes(T.fight)) no(`[${k}].fight '${T.fight}' is not a fight the world keeps (${names.join(', ') || 'it keeps none: fights: { <name>: { kind } }'})`);
  });
  if (!v.some((T) => T.fight !== undefined)) no(': a level\'s tasks hold a fight at least (a shrine alone is no level)');
  if (new Set(v.map((T) => T.at)).size !== v.length) no(': a room holds one fight, or one shrine');
  return v;
}

