/**
 * A LEVEL'S TASKS, READ (tasks.js lays them): kept apart and light, so the world's reader takes no more than it needs.
 *   TASK_KINDS · readTasks(v, { fights, at })   (see tasks.js)
 * Pure.
 */
import { readTeach } from './combat-lessons.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const TASK_KINDS = Object.freeze({ fight: 'one of the game\'s kept fights, laid in a room: sealed until its waves are down; `after: <scene>` opens it as that scene ends, not at its ring; `teach: [<control>]` teaches the kit as it is fought (combat-lessons.js)' });
export function readTasks(v, { fights = null, at = 'goal.tasks' } = {}) {
  const no = (m) => { throw new Error(`${at}${m}`); };
  if (!Array.isArray(v) || !v.length) no(' is the level\'s fights in order: [{ fight: \'<a kept fight>\', at: \'<a room>\' }, …]');
  const names = Object.keys(fights ?? {});
  v.forEach((T, k) => {
    if (!isObj(T) || typeof T.fight !== 'string' || typeof T.at !== 'string' || !T.at) no(`[${k}] is { fight: '<a kept fight>', at: '<a room of the building>' }`);
    for (const key of Object.keys(T)) if (!['fight', 'at', 'after', 'teach', 'holding'].includes(key)) no(`[${k}] has no '${key}' (fight, at, after, teach, holding)`);
    // (teach: the controls the fight teaches as it is fought, combat-lessons.js; holding: the weapon in hand as it begins)
    if (T.teach !== undefined) { try { readTeach(T.teach, `${at}[${k}].teach`); } catch (e) { no(e.message.slice(at.length)); } }
    if (T.holding !== undefined && !(typeof T.holding === 'string' && T.teach !== undefined)) no(`[${k}].holding is the id of the weapon in hand as the fight begins (its lessons name its specials): with teach`);
    // (after: the scene whose end opens it, its first wave woken where it stands: patrons a scene turned into its foes)
    if (T.after !== undefined && !(typeof T.after === 'string' && /^[a-z][a-z0-9-]*$/.test(T.after))) no(`[${k}].after is the id of the scene whose end opens the fight (a story moment's or the level's scene)`);
    if (fights !== null && !names.includes(T.fight)) no(`[${k}].fight '${T.fight}' is not a fight the world keeps (${names.join(', ') || 'it keeps none: fights: { <name>: { kind } }'})`);
  });
  if (new Set(v.map((T) => T.at)).size !== v.length) no(': a room holds one fight');
  return v;
}

