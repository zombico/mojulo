import { describe, it, expect } from 'vitest';
import { composeLive, emissionSource } from './compose.js';
import { emitThreeWorld } from '../../scene/scene-three.js';

// THE FLASK (flask.js, the Ebon Spirits rail's heal that commits): pressed where the body stands free, a flask is spent
// at once and the body drinks, slowed, nothing else taken; the heal lands at its moment; a blow before it spills it.
// One case a law.
const CW = composeLive(), DT = 1 / 60;
const FLASK = { charges: 3, heal: 0.4, drink: 66 / 60, at: 40 / 60, walk: 0.3 };
const world = (rule = {}) => {
  const w = CW.createWorld({ entities: [{ id: 'p', pilotable: true, rule: { type: 'platform', speed: 4.2, collideRadius: 0.3, collideHeight: 1.7, flask: FLASK, ...rule },
    body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 100, poise: 10, radius: 0.35 }, transform: { pos: [0, 0, 0], heading: 0 } }] });
  const p = w.byId.p, step = (inp = {}, n = 1) => { for (let i = 0; i < n; i++) CW.stepWorld(w, inp, DT, { ground: () => 0 }); };
  step({}, 2);
  return { w, p, step };
};

describe('the flask', () => {
  it('drunk: a flask spent at the press, the heal at its moment, the body slowed and its blows held off', () => {
    const A = world();
    A.p.body.hp = 30;
    A.step({ drink: 1 });
    expect(A.p.flask.left).toBe(2);
    expect(A.p.flask.t).not.toBe(null);
    A.step({ forward: 1, fire: 1 }, 30);
    expect(A.p.body.hp).toBe(30);   // (not yet: its moment is 40 frames in)
    const x = A.p.transform.pos[0];
    A.step({ forward: 1 }, 12);
    expect(A.p.body.hp).toBe(70);   // (four tenths of its most)
    expect((A.p.transform.pos[0] - x) / (12 * DT)).toBeLessThan(4.2 * 0.5);
    A.step({}, 30);
    expect(A.p.flask.t).toBe(null);
    expect(A.p.flask.drank).toBe(1);
  });
  it('a blow before the heal lands spills it: the flask gone, nothing healed', () => {
    const A = world();
    A.p.body.hp = 50;
    A.step({ drink: 1 }); A.step({}, 10);
    A.p.body.hp -= 10; A.p.hits = (A.p.hits || 0) + 1;   // (a blow landed: its count, as combat-melee.js keeps it)
    A.step({}, 40);
    expect(A.p.body.hp).toBe(40);
    expect(A.p.flask).toMatchObject({ left: 2, spilled: 1, drank: 0, t: null });
  });
  it('the bus hears the drink land; its `rest` fills the flasks again; a body with no health of its own drinks too', () => {
    const A = world({ flask: { ...FLASK, charges: 1 } });
    delete A.p.body.hp;
    let prev = CW.castFacts(A.w, null).prev;
    A.step({ drink: 1 }); A.step({}, 45);
    const F = CW.castFacts(A.w, prev);
    expect(F.events.filter((x) => x.type.startsWith('flask:'))).toEqual([{ type: 'flask:drink', entity: 'p' }, { type: 'flask:drunk', entity: 'p', heal: 0.4 }]);
    expect(A.p.flask.left).toBe(0);
    CW.castOps(A.w, [{ op: 'rest', who: 'p' }]);
    expect(A.p.flask.left).toBe(1);
  });
  it('none left, nothing; a rest fills them again', () => {
    const A = world({ flask: { ...FLASK, charges: 1 } });
    A.step({ drink: 1 }); A.step({}, 70);
    A.step({ drink: 1 });
    expect(A.p.flask).toMatchObject({ left: 0, t: null });
    CW.flaskRest(A.p);
    expect(A.p.flask.left).toBe(1);
  });
  it('a page whose hero carries none emits none of it: no source, no drink key', () => {
    expect(emissionSource({})).not.toContain('stepWithFlask');
    expect(emissionSource({ flask: true })).toContain('stepWithFlask');
    const page = (rule) => emitThreeWorld({ entities: [{ id: 'p', pilotable: true, rule: { type: 'platform', ...rule }, body: { type: 'none' }, transform: { pos: [0, 0, 0] } }], camera: { rule: 'follow', target: 'p' } });
    expect(page({})).not.toContain('drink a flask');
    expect(page({ flask: FLASK })).toContain('drink a flask');
  });
});
