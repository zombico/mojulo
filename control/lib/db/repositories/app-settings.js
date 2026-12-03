/**
 * THE OPERATOR'S PREFERENCES — `app_settings` (db/index.js): key/value, a key's absence its fresh-install default.
 *
 *   AppSettingsRepository.get(key) → the value (text) or null · set(key, value) · remove(key)
 *
 *   CreditDefaults: how the operator is credited on the games they make (gameworld/credits.js), a default only: each
 *   game's recipe holds its own `credits`, stamped from here when the game is first stored, so a recipe rolls the same
 *   credits on any machine.
 *     get() → { by?, agent? }       by: the name, alias or tag the creator is credited as; agent: the label beside the
 *                                    studio ('with Claude'), the operator's, never guessed
 *     set({ by?, agent? })          a value saves it, null forgets it, undefined leaves it as it is
 *     stamp(world) → world          a NEW world's credits with the defaults it does not say itself (its `by`, its
 *                                    `agent`); the world as given when there is no default, or it names its own
 */
import { getDb } from '../index.js';
import { readCredits } from '../../graph/gameworld/credits.js';

export const AppSettingsRepository = {
  get(key) {
    return getDb().prepare('SELECT value FROM app_settings WHERE key = ?').get(key)?.value ?? null;
  },
  set(key, value) {
    getDb().prepare(
      `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    ).run(key, String(value), Date.now());
  },
  remove(key) {
    getDb().prepare('DELETE FROM app_settings WHERE key = ?').run(key);
  },
};

const KEYS = Object.freeze({ by: 'credits.alias', agent: 'credits.agent' });

export const CreditDefaults = {
  get() {
    const out = {};
    for (const [k, key] of Object.entries(KEYS)) {
      const v = AppSettingsRepository.get(key);
      if (v) out[k] = v;
    }
    return out;
  },
  set(values = {}) {
    const given = Object.fromEntries(Object.entries(values).filter(([k, v]) => KEYS[k] && v !== undefined && v !== null).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
    // (the same checks a recipe's credits are held to: a name, a label)
    readCredits(given);
    for (const [k, key] of Object.entries(KEYS)) {
      if (values[k] === null) AppSettingsRepository.remove(key);
      else if (given[k] !== undefined) AppSettingsRepository.set(key, given[k]);
    }
    return CreditDefaults.get();
  },
  stamp(world) {
    if (!world || typeof world !== 'object') return world;
    const D = CreditDefaults.get(), C = world.credits && typeof world.credits === 'object' ? world.credits : {};
    // (a label alone credits no one: a world is credited from here only once the operator has a name to give it)
    if (!D.by && world.credits === undefined) return world;
    const add = Object.fromEntries(Object.entries(D).filter(([k]) => C[k] === undefined));
    return Object.keys(add).length ? { ...world, credits: { ...C, ...add } } : world;
  },
};
