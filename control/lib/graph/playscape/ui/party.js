/**
 * PARTY — the characters who join the pilot. A member is one of the level's entities, run by the escort motive
 * (worlds/controllable/mind.js: `rule: { type: 'ai', mind: { motivation: 'escort' }, escort: '<pilot id>' }`, on a team of its own): it keeps
 * near the pilot, walks back when left behind, and fights what is hittable and not of its team. Until it joins, it is
 * held where it stands, or not there at all; it joins when its flag is set here (`flag:<name>`: a scene's sets, an
 * answer) or carried in (`flag-carried:<name>`), and stays joined until it LEAVES: a member with `leaves` is gone from the
 * level when that flag is set or carried in (`vanish`: a fairy whose light goes out, a companion who falls), and does not
 * join again, in this level or the next.
 *
 *   play.party: [{ who, joins?: '<flag>', at?: '<spot>', leaves?: '<flag>' }]   (no joins: with the pilot from the start)
 *     at    held at that spot until it joins (a walk there, `then: stay`); without it the entity is minted asleep
 *           (`dormant: true`) and wakes where it was placed
 *
 * With `play.carry` the flag rides between levels as the scenes' flags do, so a member who joined in one level is
 * there from the start of the next.
 *
 *   readParty(play)    → [{ who, joins?, at?, leaves? }] or throws, teaching
 *   partyFlags(play)   → the flags they join and leave on
 *   partyCues(play)    → the cues: the hold at start, the join (stop or spawn) on the flag, set here or carried in
 *   withPartyCues(play) → play with those cues appended (the same object without a party)
 */
const ID = /^[a-z][a-z0-9_-]*$/i;
const FLAG = /^[a-z][a-z0-9-]{0,47}$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const errOf = (label) => (m) => new Error(`${label}${m}`);
// (the scenes' own names, scenes.js flagVar and FLAGS_READY: spelled here, as scenes.js reads this module; party.test.js
// holds them equal)
export const PARTY_FLAG_VAR = (name) => `flag-${name}`, PARTY_FLAGS_READY = 'flags-ready';

export const readParty = (play) => readMembers(play && play.party, 'play.party', 'the characters who join the pilot');

/** A list of followers read (the party's; companion lights', lights.js): [{ who, joins?, at?, leaves? }], or throws under
 * `label`, teaching */
export function readMembers(P, label, what) {
  const err = errOf(label);
  if (P === undefined) return [];
  if (!Array.isArray(P)) throw err(` is a list of { who, joins?, at?, leaves? }: ${what}`);
  const seen = new Set();
  return P.map((p, i) => {
    const at = `[${i}]`;
    if (!isObj(p)) throw err(`${at} is { who, joins?, at?, leaves? }`);
    for (const k of Object.keys(p)) if (!['who', 'joins', 'at', 'leaves'].includes(k)) throw err(`${at}.${k} is not part of a member (who, joins, at, leaves)`);
    if (typeof p.who !== 'string' || !ID.test(p.who)) throw err(`${at}.who is the member's entity id`);
    if (seen.has(p.who)) throw err(`${at}.who '${p.who}' appears twice`);
    seen.add(p.who);
    if (p.joins !== undefined && !FLAG.test(p.joins)) throw err(`${at}.joins is the flag that makes them join (a lowercase name: joined-teodor); leave it out for one with the pilot from the start`);
    if (p.at !== undefined && !(typeof p.at === 'string' && p.at)) throw err(`${at}.at is the spot they wait at until they join`);
    if (p.at !== undefined && p.joins === undefined) throw err(`${at}.at is where one waits to join; a member with the pilot from the start waits nowhere`);
    if (p.leaves !== undefined && !FLAG.test(p.leaves)) throw err(`${at}.leaves is the flag that takes them from the party (a lowercase name: ramba-falls)`);
    if (p.leaves !== undefined && p.leaves === p.joins) throw err(`${at}.leaves is another flag than the one they join on`);
    return { who: p.who, ...(p.joins ? { joins: p.joins } : {}), ...(p.at ? { at: p.at } : {}), ...(p.leaves ? { leaves: p.leaves } : {}) };
  });
}

export const partyFlags = (play) => [...new Set(readParty(play).flatMap((p) => [p.joins, p.leaves].filter(Boolean)))].sort();

export const partyCues = (play) => memberCues(readParty(play), 'party');

/** The cues that hold, wake and take away a list of followers (readMembers'), each id `<tag>-<who>-…` */
export function memberCues(members, tag) {
  const cues = [];
  for (const p of members) {
    // (one who leaves: never joined again once it has left; its leaving set here or carried in, and, as the carried flags
    // come in any order, looked at once more when they are all in)
    const stay = p.leaves ? { if: [{ var: PARTY_FLAG_VAR(p.leaves), eq: 0 }] } : {};
    // with the pilot from the start: woken as the level starts
    if (!p.joins) cues.push({ id: `${tag}-${p.who}-start`, when: { start: true }, ...stay, then: { spawn: p.who } });
    else {
      if (p.at) cues.push({ id: `${tag}-${p.who}-wait`, when: { start: true }, ...stay, then: { walk: { who: p.who, to: p.at, then: 'stay' } } });
      const join = p.at ? { stop: p.who } : { spawn: p.who };
      // set here, or carried in: either joins, and joining twice is harmless (a stop or a spawn of one already there)
      cues.push({ id: `${tag}-${p.who}-joins`, when: { on: `flag:${p.joins}` }, ...stay, then: join });
      cues.push({ id: `${tag}-${p.who}-joined`, when: { on: `flag-carried:${p.joins}` }, ...stay, then: join });
    }
    if (p.leaves) {
      const go = { vanish: p.who };
      cues.push({ id: `${tag}-${p.who}-leaves`, when: { on: `flag:${p.leaves}` }, then: go });
      cues.push({ id: `${tag}-${p.who}-left`, when: { on: `flag-carried:${p.leaves}` }, then: go });
      cues.push({ id: `${tag}-${p.who}-gone`, when: { on: PARTY_FLAGS_READY }, if: [{ var: PARTY_FLAG_VAR(p.leaves), eq: 1 }], then: go });
    }
  }
  return cues;
}

export function withPartyCues(play) {
  if (!play || play.party === undefined) return play;
  return { ...play, cues: [...(play.cues || []), ...partyCues(play)] };
}
