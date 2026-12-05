/**
 * THE OPEN WORLD DISCLOSED AS IT IS EARNED (a world's `unlocks`): an open city that hands the player everything on the
 * first frame (every app on the phone, every job's stops and every shop on the map) is a wall of choices before the
 * player has a reason for any of them. Unlocks open it in BEATS: each beat waits on an errand paid, and as it pays a
 * contact calls with its words and what the beat names appears. What no beat names is open from the start, so a world
 * without `unlocks` plays as it always did.
 *
 *   unlocks: [{ after: '<errand id>', open: ['<word>', …], from?: 'Vince', says?: '…' }]
 *     after   the errand whose pay opens the beat (any errand of the world's: a contact's job, an app's, a shift)
 *     open    what it opens, each named once across every beat:
 *               an APP (taskfu, jobsified, placeholder, cityline, or a `ui.phone.apps` key): off the phone until opened,
 *                 with every task on it no beat names by its own id
 *               a JOB by its id (an app's task or a shift on an app, a municipal request): off its app until opened,
 *                 and not to be taken; its stops unmarked
 *               a SHOP (respray, guns, forger): off the map until opened (found by walking past it, it serves)
 *               a FACTION by its id: its contact and its turf off the map until opened, and joined only then (its
 *                 contact otherwise opens on the first job done, as it always has)
 *     from    who calls (a contact's name), `says` what they say: the call's toast (game/errand-mechanics.js lowerCall)
 *
 * Refused (malformed): an unknown key; an `after` no errand of the world's; a word nothing in the world answers to; a
 * word twice; a contact's job or a job given at a faction's HQ (they open by their own calls); a beat that can never
 * open (its `after` errand on something only a later beat opens).
 *
 *   readUnlocks(U, world)  → [{ after, open: [word], flag, from?, says? }] | null
 *       world: { errands, factions, shops, municipal, apps }, as the world reads them (errands' `app` resolved)
 *   unlockGate(unlocks)    → (…words) → the flag (`unlock-<after>`) of the first word a beat opens, or null
 *   UNLOCK_SHOPS           the shop words
 *   UNLOCK_SAY             the seconds a beat's words stay up
 *
 * Pure, no dice.
 */
import { APP_NAMES } from './city-guide.js';
import { SHIFTS } from './jobsified.js';
import { MUNICIPAL } from './municipal.js';

export const UNLOCK_SHOPS = Object.freeze(['respray', 'guns', 'forger']);
/** The seconds a beat's words stay on the screen (its call's toast): longer than a job's call, since it says more. */
export const UNLOCK_SAY = 8;
const KEYS = ['after', 'open', 'from', 'says'], WORD = /^[a-z][a-z0-9-]{0,47}$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const err = (m) => new Error(`gameworld: unlocks${m}`);

export function readUnlocks(U, { errands = null, factions = null, shops = null, municipal = null, apps = null } = {}) {
  if (U === undefined || U === null) return null;
  if (!Array.isArray(U) || !U.length) throw err(' is [{ after, open: [word], from?, says? }]: the beats the open world is disclosed in, each opened by an errand paid');
  const E = errands ?? [], byId = new Map(E.map((x) => [x.id, x]));
  const requests = (municipal?.requests ?? []).map((R) => R.id);
  const appIds = new Set([...Object.keys(APP_NAMES), ...(isObj(apps) ? Object.keys(apps) : []), ...E.map((x) => x.app).filter(Boolean), ...(requests.length ? [MUNICIPAL.app] : [])]);
  const factionIds = new Set((factions ?? []).map((F) => F.id));
  const shopWords = UNLOCK_SHOPS.filter((s) => isObj(shops) && shops[s]);
  const what = (w) => {
    if (byId.has(w)) {
      const J = byId.get(w);
      if (J.vehicle && SHIFTS[J.vehicle]?.given) return `'${w}' is given at a faction's HQ, which its own call opens`;
      if (!J.app) return `'${w}' is a contact's job: a contact's jobs open by their calls, one after another`;
      return 'job';
    }
    if (requests.includes(w)) return 'job';
    if (appIds.has(w)) return 'app';
    if (UNLOCK_SHOPS.includes(w)) return shopWords.includes(w) ? 'shop' : `'${w}' is a shop the world does not have (shops.${w === 'guns' ? 'guns' : w})`;
    if (factionIds.has(w)) return 'faction';
    return `'${w}' is nothing the world has: an app (${[...appIds].join(', ')}), a job (an app's errand or request), a shop (${shopWords.join(', ') || 'none'}) or a faction (${[...factionIds].join(', ') || 'none'})`;
  };
  const seen = new Set(), out = [];
  U.forEach((B, k) => {
    const at = `[${k}]`;
    if (!isObj(B)) throw err(`${at} is { after, open: [word], from?, says? }`);
    for (const key of Object.keys(B)) if (!KEYS.includes(key)) throw err(`${at}.${key} is not part of a beat (${KEYS.join(', ')})`);
    if (typeof B.after !== 'string' || !byId.has(B.after)) throw err(`${at}.after is the errand whose pay opens it (${[...byId.keys()].join(', ') || 'the world has none'})`);
    if (!Array.isArray(B.open) || !B.open.length) throw err(`${at}.open is what it opens: apps, jobs, shops, factions, each a word`);
    for (const w of B.open) {
      if (typeof w !== 'string' || !WORD.test(w)) throw err(`${at}.open: each is a word (lower case, dashes)`);
      const kind = what(w);
      if (!['job', 'app', 'shop', 'faction'].includes(kind)) throw err(`${at}.open: ${kind}`);
      if (seen.has(w)) throw err(`${at}.open: '${w}' is opened by an earlier beat`);
      seen.add(w);
    }
    for (const key of ['from', 'says']) if (B[key] !== undefined && !(typeof B[key] === 'string' && B[key].trim() && B[key].length <= (key === 'from' ? 40 : 280))) throw err(`${at}.${key} is words (${key === 'from' ? 'who calls' : 'what they say'})`);
    out.push({ after: B.after, open: B.open.slice(), flag: `unlock-${B.after}`, ...(B.from ? { from: B.from.trim() } : {}), ...(B.says ? { says: B.says.trim() } : {}) });
  });
  if (new Set(out.map((B) => B.after)).size !== out.length) throw err(': two beats wait on one errand; name both beats\' words in one');
  // (every beat opens: its errand is open from the start or opened by a beat that opens before it)
  const gate = unlockGate(out), opened = new Set();
  const open = (J) => { const f = gate(J.id, J.app); return !f || opened.has(f); };
  for (let moved = true; moved;) { moved = false; for (const B of out) if (!opened.has(B.flag) && open(byId.get(B.after))) { opened.add(B.flag); moved = true; } }
  const stuck = out.filter((B) => !opened.has(B.flag));
  if (stuck.length) throw err(`: ${stuck.map((B) => `the beat after '${B.after}'`).join(', ')} can never open: its errand is only opened by a beat that waits on it`);
  return out;
}

/** The flag that opens a thing: its first word a beat names (a task's own id before its app's), or null for one open
 * from the start. */
export function unlockGate(unlocks) {
  const at = new Map();
  for (const B of unlocks ?? []) for (const w of B.open) at.set(w, B.flag);
  return (...words) => { for (const w of words) if (typeof w === 'string' && at.has(w)) return at.get(w); return null; };
}
