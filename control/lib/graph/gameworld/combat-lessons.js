/**
 * COMBAT LESSONS — a fight that teaches the kit as it is fought (a level task's `teach`, tasks.js): one control at a
 * time on the guide (scene/channels/guide.js), kept up until the hero does it in the fight, then the next. The keys are
 * the input map's (input-map.js: the same keys the legend and the pause sheet say), the words the kit's own where it
 * names them (a special's name: the push kick).
 *
 *   COMBAT_LESSONS          the words a fight may teach, each { fact, keys: [input id, …], says }: what the guide reads
 *                           off the hero to call it done (`fact`), the controls pressed, and what it is
 *   COMBAT_FACTS            the facts the guide reads off a fighting hero (the moveset's press taken, its string's count,
 *                           the sidearm's rounds, a dodge, the lock, the weapon changed)
 *   readTeach(v, at)        → v, checked (throws, teaching): a list of COMBAT_LESSONS words, each once (again only after a
 *                           switch: another weapon's special)
 *   combatLessons(teach, { weapons?, holding?, sidearm?, when? }) → the guide's lessons [{ keys: '<caps>  <words>', fact,
 *                           when? }] in order: `weapons` the hero's lowered weapons (combos.js lowerArsenal), `holding` the
 *                           one in hand as the fight begins (its id; the first by default), each `switch` the next as the
 *                           cycle steps, so a special is named as the weapon in hand names it (the fist's push kick);
 *                           `sidearm` the sidearm's name; `when` the bus condition the first waits on (the fight begun); `until` the
 *                           one each is let go on (the fight won: one left untaught then has nothing to be done on)
 *
 * Pure.
 */
import { inputMap } from './input-map.js';
import { buildControlsKernel } from '../controls/controls-kernel.js';
import { SCHEMES } from '../controls/schemes.js';
import { DEVICES } from '../controls/devices.js';

const f = Object.freeze;
export const COMBAT_LESSONS = f({
  light: f({ fact: 'light', keys: f(['light']), says: 'Light attack' }),
  string: f({ fact: 'string', keys: f(['light', 'light', 'light']), says: 'Three in a row: a string' }),
  heavy: f({ fact: 'heavy', keys: f(['heavy']), says: 'Heavy attack' }),
  launch: f({ fact: 'launch', keys: f(['moveBack', 'heavy']), says: 'Back and heavy: the launcher' }),
  air: f({ fact: 'air', keys: f(['jump', 'light']), says: 'In the air: after a launch, or a jump' }),
  'special-light': f({ fact: 'mL', keys: f(['modifier', 'light']), says: 'Special' }),
  'special-heavy': f({ fact: 'mH', keys: f(['modifier', 'heavy']), says: 'Special' }),
  'special-guns': f({ fact: 'mS', keys: f(['modifier', 'special']), says: 'Special' }),
  guns: f({ fact: 'guns', keys: f(['special']), says: 'Sidearm: hold' }),
  dodge: f({ fact: 'dodge', keys: f(['boost', 'boost']), says: 'Dodge: tap twice' }),
  lock: f({ fact: 'lock-on', keys: f(['lock']), says: 'Lock on' }),
  switch: f({ fact: 'switch', keys: f(['cycleWeapon']), says: 'Switch weapon' }),
});
export const TEACH_WORDS = f(Object.keys(COMBAT_LESSONS));
export const COMBAT_FACTS = f([...new Set(Object.values(COMBAT_LESSONS).map((L) => L.fact))]);

export function readTeach(v, at = 'teach') {
  if (!Array.isArray(v) || !v.length || v.some((w) => !TEACH_WORDS.includes(w))) throw new Error(`${at} is the controls the fight teaches, in order: ${TEACH_WORDS.join(', ')}`);
  // (a control taught again only once the weapon has changed: a special is the weapon in hand's)
  let since = new Set();
  for (const w of v) { if (since.has(w)) throw new Error(`${at} teaches each control once (again only after a switch: '${w}')`); since = w === 'switch' ? new Set() : since.add(w); }
  return v;
}

// a control's key on keys and mouse as one cap (the input map's word, its spaces closed up: 'right click' → 'Right-click')
const K = buildControlsKernel(), B = K.resolve(SCHEMES.pilot, { keyboard: DEVICES.keyboard, mouse: DEVICES.mouse, gamepad: DEVICES.gamepad });
const MAPPED = Object.fromEntries(inputMap({ moveset: true, sprint: true, dodge: true, lock: true }).map((r) => [r.id, r.keys]));
const keyOf = (id) => {
  const w = MAPPED[id] ?? (() => { const c = (B.bind.keyboard?.[id] ?? [])[0]; return c ? K.label(DEVICES, 'keyboard', c) : null; })();
  return w ? String(w).split(' ').map((p) => p[0].toUpperCase() + p.slice(1)).join('-') : '?';
};
export function combatLessons(teach, { weapons = null, holding = null, sidearm = null, when = null, until = null } = {}) {
  // (the weapon in hand as the lessons go: the one the fight begins with, the next at each switch, as the cycle steps)
  const Ws = Array.isArray(weapons) ? weapons : [];
  let wi = Math.max(0, Ws.findIndex((W) => W?.id === holding));
  return readTeach(teach).map((w, i) => {
    const L = COMBAT_LESSONS[w], special = /^m[LHS]$/.test(L.fact) ? Ws[wi]?.moveset?.specials?.[L.fact]?.name ?? null : null;
    const says = special ?? (w === 'guns' && sidearm ? `${sidearm}: hold` : w === 'switch' && Ws.length > 1 ? `Switch to the ${String(Ws[(wi + 1) % Ws.length].name ?? Ws[(wi + 1) % Ws.length].id).toLowerCase()}` : L.says);
    if (w === 'switch' && Ws.length) wi = (wi + 1) % Ws.length;
    return { keys: `${L.keys.map(keyOf).join(' ')}  ${says}`, fact: L.fact, ...(when && i === 0 ? { when: { ...when } } : {}), ...(until ? { until: { ...until } } : {}) };
  });
}
