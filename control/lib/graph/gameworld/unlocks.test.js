// THE OPEN WORLD DISCLOSED AS IT IS EARNED (unlocks.js): a world's beats read and refused, each word's gate; the gated
// take on the bus (errand-mechanics.js lowerTask `open`), the phone's apps and tasks (phone-ui.js) and the map's marks
// (city-map.js) as the flags stand. One case per concept; the whole starter laid is the e2e tier's (jobsified.e2e).
import { describe, it, expect } from 'vitest';
import { readUnlocks, unlockGate, UNLOCK_SHOPS } from './unlocks.js';
import { hijackCityWorld, HIJACK_UNLOCKS } from './hijack-city.js';
import { readGameworld } from './world.js';
import { lowerTask } from '../game/errand-mechanics.js';
import { phoneUi, phoneTasks, phoneOpen, PHONE_UI } from './phone-ui.js';
import { cityMap } from './city-map.js';

const ERRANDS = [
  { id: 'pickup', giver: 'district', contact: 'vince' },
  { id: 'fare', giver: 'district', app: 'taskfu' },
  { id: 'bins', giver: 'district', vehicle: 'garbage', app: 'jobsified' },
  { id: 'haul', giver: 'district', vehicle: 'heavy', app: 'jobsified' },
  { id: 'orders', giver: 'district', vehicle: 'freight', app: 'jobsified' },
];
const WORLD = { errands: ERRANDS, factions: [{ id: 'reds' }], shops: { respray: { price: 40 }, guns: { price: 30 } }, municipal: null };

describe('unlocks: the beats an open world is disclosed in', () => {
  it('reads each beat, its flag the errand it waits on; a word\'s gate is its own before its app\'s; none is open', () => {
    const U = readUnlocks([{ after: 'pickup', open: ['jobsified', 'respray', 'reds'], from: 'Vince', says: 'Work is on your phone.' }, { after: 'bins', open: ['haul'] }], WORLD);
    expect(U).toEqual([{ after: 'pickup', open: ['jobsified', 'respray', 'reds'], flag: 'unlock-pickup', from: 'Vince', says: 'Work is on your phone.' }, { after: 'bins', open: ['haul'], flag: 'unlock-bins' }]);
    const gate = unlockGate(U);
    expect(gate('bins', 'jobsified')).toBe('unlock-pickup');
    expect(gate('haul', 'jobsified')).toBe('unlock-bins');
    expect(gate('fare', 'taskfu')).toBeNull();
    expect(gate('guns')).toBeNull();
    expect(readUnlocks(undefined, WORLD)).toBeNull();
    expect(UNLOCK_SHOPS).toEqual(['respray', 'guns', 'forger']);
  });
  it('refuses what the world does not have, a word twice, a contact\'s or an HQ\'s job, and a beat that can never open', () => {
    const no = (U, m) => expect(() => readUnlocks(U, WORLD)).toThrow(m);
    no([], /beats/);
    no([{ after: 'nope', open: ['jobsified'] }], /after is the errand/);
    no([{ after: 'pickup', open: ['forger'] }], /shop the world does not have/);
    no([{ after: 'pickup', open: ['casino'] }], /nothing the world has/);
    no([{ after: 'pickup', open: ['pickup'] }], /contact's job/);
    no([{ after: 'pickup', open: ['orders'] }], /faction's HQ/);
    no([{ after: 'pickup', open: ['respray'] }, { after: 'fare', open: ['respray'] }], /earlier beat/);
    no([{ after: 'pickup', open: ['respray'], when: 1 }], /not part of a beat/);
    no([{ after: 'pickup', open: ['respray'] }, { after: 'pickup', open: ['guns'] }], /two beats/);
    // (the bins open on the haul paid, the haul on the bins paid: neither ever opens)
    no([{ after: 'haul', open: ['bins'] }, { after: 'bins', open: ['haul'] }], /can never open/);
  });
  it('Hijack City starts with all civilian apps and unlocks optional map marks; read by the book; unlocks: false is all of it at once', () => {
    const W = hijackCityWorld();
    const G = readGameworld(W);
    expect(G.unlocks.map((B) => B.after)).toEqual(HIJACK_UNLOCKS.map((B) => B.after));
    expect(G.unlocks.flatMap((B) => B.open)).toEqual(['respray', 'guns']);
    expect(W.ui.map).toEqual({ shops: false });
    const all = hijackCityWorld({ unlocks: false });
    expect(all.unlocks).toBeUndefined(); expect(all.ui.map).toBeUndefined();
  });
});

describe('a beat\'s gate where the player meets it', () => {
  const step = (frag, vars, type) => {
    // (the reactions run as the bus runs them: an event, each reaction on it whose guard holds, its emits after)
    const V = { ...frag.world.vars, ...vars }, out = [], q = [type];
    while (q.length) {
      const t = q.shift();
      out.push(t);
      for (const R of frag.world.reactions) {
        if (R.on !== t) continue;
        if (R.if && !(R.if.eq !== undefined ? (V[R.if.var] ?? 0) === R.if.eq : (V[R.if.var] ?? 0) >= R.if.gte)) continue;
        if (R.do === 'set') V[R.var] = R.to; else if (R.do === 'emit') q.push(R.type);
      }
    }
    return { out, V };
  };
  it('a gated task is taken on the phone only once its beat has called; an ungated one as it always was', () => {
    const T = lowerTask({ id: 'bins', app: 'jobsified', flag: 'took-bins', open: 'unlock-pickup' }, { i: 0 });
    expect(step(T, {}, 'app:take:bins').V['flag-took-bins']).toBe(0);
    expect(step(T, { 'flag-unlock-pickup': 1 }, 'app:take:bins').V['flag-took-bins']).toBe(1);
    const plain = lowerTask({ id: 'bins', app: 'jobsified', flag: 'took-bins' }, { i: 0 });
    expect(step(plain, {}, 'app:take:bins').V['flag-took-bins']).toBe(1);
    expect(JSON.stringify(plain)).not.toMatch(/unlock/);
    expect(() => lowerTask({ id: 'bins', app: 'jobsified', flag: 'took-bins', open: 'Not A Flag' }, { i: 0 })).toThrow(/open is the flag/);
  });
  it('the phone lists a task once its beat has called, and an app once one of its tasks is open', () => {
    const level = { game: { mechanics: [
      { kind: 'task', id: 'bins', app: 'jobsified', flag: 'took-bins', open: 'unlock-pickup' },
      { kind: 'deliver', id: 'bins', at: [10, 0, 0], wants: [] },
      { kind: 'task', id: 'fare', app: 'taskfu', flag: 'took-fare' },
      { kind: 'deliver', id: 'fare', at: [20, 0, 0], wants: [] },
    ] } };
    const P = phoneUi(level), jobs = P.apps.find((a) => a.id === 'jobsified'), fares = P.apps.find((a) => a.id === 'taskfu');
    expect(jobs.tasks[0].open).toBe('flag-unlock-pickup');
    expect(phoneOpen(jobs, {})).toBe(false); expect(phoneOpen(fares, {})).toBe(true);
    expect(phoneOpen(jobs, { 'flag-unlock-pickup': 1 })).toBe(true);
    const sub = { 'flag-sub-jobsified': 1 };
    expect(phoneTasks(jobs, sub, PHONE_UI)).toEqual([]);
    expect(phoneTasks(jobs, { ...sub, 'flag-unlock-pickup': 1 }, PHONE_UI).map((r) => r.id)).toEqual(['task:bins']);
  });
  it('a disclosed level\'s map marks a job\'s stops while it is taken, a contact while it opens, a shop once opened; a level without beats marks all', () => {
    const PLAN = { box: [0, 0, 200, 200], shapes: [{ kind: 'road', r: [0, 0, 200, 200] }], places: [] };
    const M0 = [
      { kind: 'offer', id: 'pickup', at: [20, 20, 0], flag: 'took-pickup', contact: 'vince' },
      { kind: 'deliver', id: 'pickup', at: [20, 20, 0], wants: [], home: true },
      { kind: 'respray', at: [100, 100, 0], price: 40, open: 'unlock-pickup' },
      { kind: 'join', faction: 'reds', at: [150, 150, 0], name: 'The Reds', after: 'done-pickup', turf: [100, 100, 200, 200], colour: '#c00' },
    ];
    const plain = cityMap(PLAN, { game: { mechanics: M0 } });
    expect(plain.markers.some((m) => m.when || m.unless)).toBe(false);
    expect(plain.shapes.some((m) => m.when)).toBe(false);
    const D = cityMap(PLAN, { game: { mechanics: [...M0, { kind: 'call', id: 'unlock-pickup', flag: 'unlock-pickup', on: 'errand:done:pickup', opens: ['respray'] }] } });
    const by = (re) => D.markers.find((m) => re.test(m.label));
    expect(by(/Meet vince/)).toMatchObject({ unless: 'flag-took-pickup' });
    expect(by(/Bring/)).toMatchObject({ when: 'flag-took-pickup', unless: 'flag-done-pickup' });
    expect(by(/Respray/)).toMatchObject({ when: 'flag-unlock-pickup' });
    expect(by(/join here/)).toMatchObject({ when: 'join-open-reds' });
    expect(D.shapes.find((s) => s.kind === 'turf')).toMatchObject({ when: 'join-open-reds' });
  });
});
