import { describe, it, expect } from 'vitest';
import { cliffYard, CLIFF_YARD } from './cliff-yard.js';
import { readInfiltration } from './infiltration-words.js';
import { infiltrationStage, infiltrationCast, infiltrationEnds } from './infiltration-level.js';

// THE CLIFF YARD: a fenced compound on a clifftop at night, built in the military kit, its floods' pools baked
describe('the cliff yard', () => {
  const Y = cliffYard();

  it('walks the apron inside its fence and the cliff rail, never through a building, the tower or a mast', () => {
    expect(Y.inside(0, 28)).toBe(true);
    expect(Y.inside(0, -CLIFF_YARD.shelf.w - 1)).toBe(false);                    // over the cliff's edge, past the shelf
    expect(Y.inside(CLIFF_YARD.x1 + 1, 30)).toBe(false);                          // past the fence
    const [x0, y0, x1, y1] = CLIFF_YARD.buildings.barracks.box;
    expect(Y.inside((x0 + x1) / 2, (y0 + y1) / 2)).toBe(false);
    expect(Y.inside(...CLIFF_YARD.tower.at)).toBe(false);
    // (the cliff's rail: a collider out over the drop, deeper than a vault crosses, free-run.js depth 1.6)
    const rail = Y.colliders.find((c) => c.of === 'yard:rail');
    expect(rail.max[1] - rail.min[1]).toBeGreaterThan(1.6);
  });

  it('names its places where a scene frames them and a level lays by them', () => {
    for (const id of ['stair-head', 'apron', 'wing-door', 'barracks', 'motor-shed']) expect(Y.inside(Y.marks[id][0], Y.marks[id][1])).toBe(true);
    expect(Y.marks.tower[2]).toBeGreaterThan(Y.raised.tower);
    for (const id of Object.keys(Y.marks)) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it('is built, not boxed, and lit by its floods: a pool on the apron under a mast, the dark between', () => {
    const v = { ground: { yard: true }, night: true, start: [-28.5, 9.4], tasks: [{ act: 'x' }],
      guards: [{ id: 'look', kind: 'post', at: CLIFF_YARD.tower.at, facing: [0, 28], z: CLIFF_YARD.tower.h }] };
    const St = infiltrationStage({}, readInfiltration(v));
    const apron = St.faces.filter((f) => f.group === 'yard:apron');
    for (const f of apron) { expect(f.texture).toMatch(/^gen:/); expect(f.cornerFills).toHaveLength(4); }
    const lum = (h) => [1, 3, 5].reduce((t, i) => t + parseInt(h.slice(i, i + 2), 16), 0), all = apron.flatMap((f) => f.cornerFills.map(lum));
    expect(Math.max(...all)).toBeGreaterThan(2 * Math.min(...all));
    expect(St.footless).toEqual(expect.arrayContaining(['yard:floodhead']));
    expect(St.shipSea).toBeUndefined();
    // (its marks the level's; a raised lookout on the tower; a place on a building refused)
    expect(infiltrationEnds(readInfiltration(v)).marks.map((m) => m.id)).toEqual(expect.arrayContaining(['wing-door', 'stair-head']));
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration(v));
    expect(C.entities.find((e) => e.id === 'look').transform.pos[2]).toBeGreaterThan(CLIFF_YARD.tower.h);
    expect(C.castLight.cube.light.moon.color).not.toBe('#ffb066');                 // (out here the moon is the key)
    expect(() => infiltrationStage({}, readInfiltration({ ...v, start: [25, 35] }))).toThrow(/cliff yard's apron/);
    expect(() => readInfiltration({ ...v, ground: { yard: { big: true } } })).toThrow(/ground\.yard/);
  });
  it('opens more than one way across: a shelf under the edge reached by its gaps, a lip so the sea is never a way down', () => {
    const S = CLIFF_YARD.shelf;
    expect(Y.inside(-23, CLIFF_YARD.y0 - S.w / 2)).toBe(true);                   // on the shelf
    expect(Y.inside(-23, CLIFF_YARD.y0 - S.w - 1)).toBe(false);                  // past its lip
    const rails = Y.colliders.filter((c) => c.of === 'yard:rail');
    for (const [g0, g1] of S.gaps) expect(rails.some((c) => c.min[0] < (g0 + g1) / 2 && c.max[0] > (g0 + g1) / 2)).toBe(false);
    const lip = Y.colliders.find((c) => c.of === 'yard:shelf-lip');
    expect(lip.max[1] - lip.min[1]).toBeGreaterThan(1.6);                        // (deeper than a vault crosses)
    expect(-S.z).toBeLessThanOrEqual(2.2);                                       // (climbed back up: free-run.js climb)
    for (const id of ['cliff-shelf', 'shelf-climb', 'east-lane']) expect(Y.inside(Y.marks[id][0], Y.marks[id][1])).toBe(true);
  });

  it('stands a pipe rack a body crawls under: pipes raised off the floor on their supports', () => {
    const v = { ground: { yard: true }, night: true, start: [-28.5, 9.4], tasks: [{ act: 'x' }], cover: [{ id: 'pipes', at: [-24, 43], size: [1.2, 16, 0.5], z: 0.55, piece: 'pipes' }] };
    const St = infiltrationStage({}, readInfiltration(v));
    const pf = St.faces.filter((f) => f.group === 'cover:pipes');
    expect(pf.length).toBeGreaterThan(20);
    const c = St.colliders.find((k) => k.min[0] === -24.6 && k.min[2] === 0.55);
    expect(c).toBeTruthy();
    expect(c.min[2]).toBeGreaterThan(0.45);                                      // (over a crawling body: stance.js prone 0.45)
  });
});
