// HOW THE HERO GOES ON FOOT (foot.js): the word read and refused, its rule, and the body that rule moves (rules-platform.js
// `accel`, `turnRun`, `turnAccel`, `sprintClip`): a pace reached in steps, a turn that builds and widens with speed, the
// sprint on its own clip, both arms swinging with the run (the figure's `arms`, world-scene.js); a rule without them as
// it was. The whole starter laid is the e2e tier's (jobsified.e2e).
import { describe, it, expect } from 'vitest';
import { FOOT, readFoot, footRule } from './foot.js';
import { hijackCityWorld, HIJACK_FOOT } from './hijack-city.js';
import { readGameworld } from './world.js';
import { gameStages, stageLevelOrder } from './levels.js';
import { standFoe } from './foes.js';
import { composeLive } from '../worlds/controllable/compose.js';

const CW = composeLive(), DT = 1 / 60;
const body = (rule) => {
  const w = CW.createWorld({ entities: [{ id: 'p', pilotable: true, rule: { type: 'platform', walkSpeed: 1.6, stride: 3, sprintStride: 2.9, collideRadius: 0.3, collideHeight: 1.7, ...rule }, transform: { pos: [0, 0, 0], heading: 0 } }] });
  const e = w.byId.p;
  const run = (input, frames) => { const out = []; for (let f = 0; f < frames; f++) { const p = e.transform.pos.slice(), h = e.transform.heading; CW.stepWorld(w, input, DT, { ground: () => 0 }); out.push({ v: Math.hypot(e.transform.pos[0] - p[0], e.transform.pos[1] - p[1]) / DT, w: (e.transform.heading - h) / DT }); } return out; };
  return { e, run };
};
const person = footRule(FOOT.person);

describe('foot: how the hero goes on foot', () => {
  it('reads a word or its numbers over a preset, refuses the rest, and lays the platform rule\'s fields', () => {
    expect(readFoot(undefined)).toBeNull();
    expect(readFoot(false)).toBeNull();
    expect(readFoot('person')).toEqual(FOOT.person);
    expect(readFoot({ sprint: 7 })).toEqual({ ...FOOT.person, sprint: 7 });
    expect(() => readFoot('robot')).toThrow(/from is/);
    expect(() => readFoot({ fly: 1 })).toThrow(/not part of how the hero goes on foot/);
    expect(() => readFoot({ accel: 0 })).toThrow(/accel is a number/);
    expect(() => readFoot({ jog: 7 })).toThrow(/slower than the jog/);
    expect(person).toEqual({ speed: 3.8, sprintSpeed: 6.5, walkSpeed: 1.5, accel: 8, decel: 12, turn: 2.6, turnRun: 1.5, turnAccel: 14 });
    expect(footRule(null)).toBeNull();
  });

  it('Hijack City goes on foot as a person, quicker than the preset, read by the book; foot: false is the arcade run', () => {
    const F = readGameworld(hijackCityWorld()).foot;
    expect(F).toEqual({ ...FOOT.person, jog: HIJACK_FOOT.jog, sprint: HIJACK_FOOT.sprint });
    expect(F.jog).toBeGreaterThan(FOOT.person.jog);
    expect(F.sprint).toBeGreaterThan(FOOT.person.sprint);
    expect(readGameworld(hijackCityWorld({ foot: 'person' })).foot).toEqual(FOOT.person);
    expect(hijackCityWorld({ foot: false })).not.toHaveProperty('foot');
  });

  it('its people walk under their walk\'s pace and jog over it, each on its measured stride; a world not on foot, the one walk', () => {
    const W = hijackCityWorld(), entry = W.foes.docker;
    const stood = (G) => { const part = { figures: {}, entities: [] }, e = standFoe(G, part, { id: 'd', eid: 'docker', entry, at: [0, 0, 0], heading: 0 }, { ref: 'docker-ref' }); return { e, F: part.figures[e.body.figure] }; };
    const on = stood(readGameworld(W)), off = stood(readGameworld(hijackCityWorld({ foot: false })));
    expect(on.e.rule.gaitFit).toBe(true);
    expect(on.F.clips.walk).not.toBe(on.F.clips.forward);
    expect(off.e.rule).not.toHaveProperty('gaitFit');
    expect(off.F.clips.forward).toBe('Walk_Loop');
  });

  it('walks its city\'s own crowd on its pavements (`crowd: \'none\'` its cast alone)', () => {
    expect(Object.values(readGameworld(hijackCityWorld()).levels)[0].geocity).not.toHaveProperty('crowd');
    expect(Object.values(readGameworld(hijackCityWorld({ crowd: 'none' })).levels)[0].geocity.crowd).toBe('none');
  });

  it('swings both arms: the hero it pilots plays its run as minted (`arms: \'swing\'`), the arcade run as it was', () => {
    const hero = (foot) => { const W = hijackCityWorld({ locale: 'los-angeles', foot }), G = readGameworld(W); return stageLevelOrder(G, gameStages(W)[0], { ref: 'x', heroRef: 'h', title: 't' }).args.manifest.figures.hero; };
    expect(hero('person').arms).toBe('swing');
    expect(hero(false)).not.toHaveProperty('arms');
    // (two reads of the city's stages, each some seconds since it is played two rings wide, hijack-city.js `round: 2`)
  }, 90_000);

  it('its hero runs and sprints on the strides its clips travel (`gaitFit: \'run\'`), so its feet plant at any pace', () => {
    const rule = (foot) => { const W = hijackCityWorld({ locale: 'los-angeles', foot }), G = readGameworld(W); return stageLevelOrder(G, gameStages(W)[0], { ref: 'x', heroRef: 'h', title: 't' }).args.manifest.entities.find((e) => e.body?.figure === 'hero')?.rule; };
    expect(rule(undefined)).toMatchObject({ gaitFit: 'run', sprintClip: true, speed: HIJACK_FOOT.jog, sprintSpeed: HIJACK_FOOT.sprint });
    // the arcade run keeps the body's own fit (`gaitFit: { reach }`, playerWorld `fit: true`), never the clips' run
    expect(rule(false)?.gaitFit).toEqual({ reach: expect.any(Number) });
  });
});

describe('a person\'s body on its rule (rules-platform.js)', () => {
  it('takes a few steps to reach its jog and a few to stop, where the arcade runner is at its run the first frame', () => {
    const P = body(person), go = P.run({ forward: 1 }, 60);
    expect(go[2].v).toBeLessThan(1);
    expect(go[59].v).toBeCloseTo(3.8, 1);
    const stop = P.run({}, 30);
    expect(stop[5].v).toBeGreaterThan(1);
    expect(stop[29].v).toBeLessThan(0.01);
    const arcade = body({ speed: 5.5 }).run({ forward: 1 }, 3);
    expect(arcade[1].v).toBeCloseTo(5.5, 1);
  });

  it('sprints with Shift on the sprint\'s clip and stride, and jogs on the jog\'s', () => {
    const P = body({ ...person, sprintClip: true });
    const v = P.run({ forward: 1, sprint: 1 }, 90);
    expect(v[89].v).toBeCloseTo(6.5, 1);
    expect(P.e.locomotion).toBe('sprint');
    P.run({ forward: 1 }, 90);
    expect(P.e.locomotion).toBe('forward');
    // (without the opt-in the Shift sprint keeps the jog's clip, as a feel's sprint always has)
    const F = body({ ...person });
    F.run({ forward: 1, sprint: 1 }, 90);
    expect(F.e.locomotion).toBe('forward');
  });

  it('builds its turn rather than snapping, and turns wider at a sprint than standing', () => {
    const stand = body(person).run({ turn: 1 }, 30);
    expect(Math.abs(stand[0].w)).toBeLessThan(0.5);
    expect(Math.abs(stand[29].w)).toBeCloseTo(2.6, 1);
    const S = body(person); S.run({ forward: 1, sprint: 1 }, 90);
    const carve = S.run({ forward: 1, sprint: 1, turn: 1 }, 30);
    expect(Math.abs(carve[29].w)).toBeLessThan(1.8);
    // (a rule without them: the tank turn at its full rate the first frame)
    expect(Math.abs(body({ speed: 4, turn: 2.6 }).run({ turn: 1 }, 1)[0].w)).toBeCloseTo(2.6, 1);
  });
});
