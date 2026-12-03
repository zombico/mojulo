import { describe, it, expect } from 'vitest';
import { seaPen, SEA_PEN } from './sea-pen.js';
import { readInfiltration } from './infiltration-words.js';
import { infiltrationStage, infiltrationCast, infiltrationEnds } from './infiltration-level.js';

// THE SEA PEN: a covered dock round a moored ship, its quays at the floor, its water calm, its places named
describe('the sea pen', () => {
  const S = seaPen({ ship: 'supply ship', night: true });
  const B = S.bounds;

  it('lays its quays round the ship\'s basin, the ship moored in it with its deck at the quays\' height', () => {
    expect(S.ship.archetype).toBe('supplyShip');
    expect(B.bx).toBeGreaterThan(S.ship.beam / 2);                       // (the basin wider than the ship)
    expect(B.by0).toBeLessThan(S.ship.y0);                               // (the gate astern of its stern)
    expect(B.by1).toBeGreaterThan(S.ship.yEnd);                          // (the head quay beyond its bow)
    expect(S.inside((B.W - B.bx) / 2, 0)).toBe(true);                    // the west quay
    expect(S.inside((B.bx + B.E) / 2, 0)).toBe(true);                    // the east quay
    expect(S.inside(0, (B.by1 + B.H) / 2)).toBe(true);                   // the head quay
    expect(S.inside(0, 0)).toBe(false);                                  // the basin is never walked
    expect(S.inside(B.W - 1, 0)).toBe(false);                            // nor the rock
  });

  it('rails every quay\'s edge deeper than a vault crosses, and walls the rock in', () => {
    const rails = S.colliders.filter((c) => c.of === 'pen:rail'), rock = S.colliders.filter((c) => c.of === 'pen:rock');
    expect(rails.length).toBeGreaterThanOrEqual(3);
    for (const c of rails) {
      expect(c.max[2]).toBe(SEA_PEN.rail);
      // (free-run.js vaults 1.6 m: the rail's reach is more, so the free run never carries a body into the basin)
      expect(Math.min(c.max[0] - c.min[0], c.max[1] - c.min[1])).toBeGreaterThan(1.6 - 1e-6);
    }
    expect(rock.length).toBe(3);
    for (const c of rock) expect(c.max[2]).toBe(SEA_PEN.roof);
  });

  it('holds its water still under a calm swell, at the ship\'s waterline', () => {
    expect(S.shipSea.speed).toBe(0);
    expect(S.shipSea.z).toBe(S.ship.seaZ);
    S.shipSea.sea.swell.forEach((w, i) => expect(w.amp).toBeLessThan(S.ship.sea.swell[i].amp));
  });

  it('names its places on its quays and its raised posts', () => {
    for (const id of ['west-quay', 'head-quay', 'stair-door']) expect(S.inside(S.marks[id][0], S.marks[id][1])).toBe(true);
    expect(S.marks['control-room'][2]).toBeGreaterThan(S.raised.controlRoom);
    expect(S.marks.gantry[2]).toBeGreaterThan(S.raised.gantry);
    for (const id of Object.keys(S.marks)) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it('is an infiltration level\'s ground: its faces and colliders laid, its ship a body, its marks the level\'s, a place off its quays refused', () => {
    const v = { ground: { pen: { ship: 'supply ship' } }, night: true, start: [-15, -38], guards: [{ id: 'g', kind: 'post', at: [0, 46], facing: [0, 0], z: SEA_PEN.control.h }], tasks: [{ reach: [-15, 46], r: 4 }] };
    const P = readInfiltration(v);
    const St = infiltrationStage({}, P);
    expect(St.shipSea).toMatchObject({ speed: 0, z: S.shipSea.z, heading: S.shipSea.heading });
    expect(St.colliders.some((c) => c.of === 'pen:rail')).toBe(true);
    // (its roof never footing: a camera under it stays on the quay's side of it)
    expect(St.footless).toEqual(['pen:roof', 'pen:lintel', 'pen:beam', 'pen:lamp']);
    for (const g of St.footless) expect(St.faces.some((f) => f.group === g)).toBe(true);
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, P);
    expect(C.entities.find((e) => e.id === 'ship').body).toEqual({ type: 'figure-rig', figure: 'ship' });
    expect(C.entities.find((e) => e.id === 'g').transform.pos[2]).toBeGreaterThan(SEA_PEN.control.h);   // (its eye over the block)
    expect(infiltrationEnds(P).marks.map((m) => m.id)).toEqual(expect.arrayContaining(['stair-door', 'gantry']));
    expect(() => infiltrationStage({}, readInfiltration({ ...v, start: [0, 0] }))).toThrow(/off the sea pen's quays/);
    expect(() => readInfiltration({ ...v, ground: { pen: { boat: 'x' } } })).toThrow(/ground\.pen/);
  });
  it('dresses each guard as the garrison\'s made guard it wears, the yard\'s guard where none is made', () => {
    const v = { ground: { pen: { ship: 'supply ship' } }, start: [-15, -38], tasks: [{ reach: [-15, 46], r: 4 }], backup: { count: 1, from: [-15, 50], wears: 'rifleman' },
      guards: [{ id: 'a', kind: 'post', at: [-15, 0], facing: [-15, 10], wears: 'rifleman' }, { id: 'b', kind: 'post', at: [-15, 10], facing: [-15, 20], wears: 'breacher' }, { id: 'c', kind: 'post', at: [-15, 20], facing: [-15, 30] }] };
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration(v), { refs: { guards: { rifleman: 'sk_rifle' } } });
    const fig = (id) => C.entities.find((e) => e.id === id).body.figure;
    expect(fig('a')).toBe('guard-rifleman');
    expect(fig('backup-1')).toBe('guard-rifleman');
    expect(C.figures['guard-rifleman'].heroRef).toBe('sk_rifle');
    expect(C.figures['guard-rifleman'].hero).toBeUndefined();
    // (its weapon drawn on its own figure, never the yard guard's)
    for (const x of C.entities.find((e) => e.id === 'a').rule.loadout ?? []) if (x.figure) expect(x.figure).toBe('guard-rifleman');
    expect(fig('b')).toBe(fig('c'));                                    // (no breacher made: the yard's guard)
    expect(() => readInfiltration({ ...v, guards: [{ ...v.guards[0], wears: 'Rifle Man' }] })).toThrow(/wears/);
  });
  it('is built, not boxed: textured in the military kit, the lamps baked into its corners, its cover stood as pieces', () => {
    const v = { ground: { pen: { ship: 'supply ship' } }, night: true, start: [-15, -38], tasks: [{ reach: [-15, 46], r: 4 }],
      cover: [{ id: 'box-1', at: [-19.6, -24], size: [2.4, 6, 2.6], colour: '#6b3a2e', piece: 'container' }, { id: 'crates-1', at: [-13, 4], size: [1.2, 2.4, 1.0], piece: 'crate' }, { id: 'plain', at: [-13, 10], size: [1, 1, 1] }] };
    const St = infiltrationStage({}, readInfiltration(v));
    const quays = St.faces.filter((f) => f.group === 'pen:quay');
    for (const f of quays) { expect(f.texture).toMatch(/^gen:/); expect(f.cornerFills).toHaveLength(4); expect(f.tint).toBeUndefined(); }
    // (under a lamp its pool, between them the dark: the brightest quay corner well over the darkest)
    const lum = (h) => [1, 3, 5].reduce((t, i) => t + parseInt(h.slice(i, i + 2), 16), 0);
    const all = quays.flatMap((f) => f.cornerFills.map(lum));
    expect(Math.max(...all)).toBeGreaterThan(2 * Math.min(...all));
    // (a lamp's lens lit by its own light, never baked)
    expect(St.faces.some((f) => f.group === 'pen:lamp' && !f.texture && f.fill)).toBe(true);
    // (the container a piece of the kit, its paint the box's colour; the crates abreast; a box with no piece as it was)
    expect(St.faces.filter((f) => f.group === 'cover:box-1').every((f) => f.texture)).toBe(true);
    expect(St.faces.filter((f) => f.group === 'cover:crates-1').length).toBeGreaterThan(30);
    expect(St.faces.filter((f) => f.group === 'cover:plain').every((f) => !f.texture && f.fill)).toBe(true);
    expect(() => infiltrationStage({}, readInfiltration({ ...v, cover: [{ id: 'x', at: [-13, 10], size: [1, 1, 1], piece: 'piano' }] }))).toThrow(/piece 'piano'/);
  });
  it('lights its cast as the night lights it: the sodium of its lamps overhead, a faint rim, never the glow of a studio', () => {
    const v = { ground: { pen: { ship: 'supply ship' } }, night: true, start: [-15, -38], tasks: [{ reach: [-15, 46], r: 4 }] };
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration(v));
    expect(C.castLight.cube.light.moon.color).toBe(SEA_PEN.light.color);
    expect(C.castLight.cube.light.rim.strength).toBeLessThan(0.2);
    expect(C.castLight.hour).toBeUndefined();   // (a night cube is lit by its moon; an hour on it is the day's solve)
    // (by day, the room's own)
    const D = infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration({ ...v, night: undefined }));
    expect(D.castLight).toEqual({ cube: { from: 'theatre-grey' } });
  });
  it('marks the guard the aim is on quietly: the target highlight in the night light, a third as strong', () => {
    const v = { ground: { pen: { ship: 'supply ship' } }, night: true, start: [-15, -38], tasks: [{ reach: [-15, 46], r: 4 }], backup: { count: 1, from: [-15, 50] },
      guards: [{ id: 'g', kind: 'post', at: [-15, 0], facing: [-15, 10] }] };
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration(v));
    for (const id of ['g', 'backup-1']) { const r = C.entities.find((e) => e.id === id).body.targetRim; expect(Math.max(...r)).toBeLessThanOrEqual(0.35); expect(r[0]).toBeGreaterThan(r[2]); }
    const D = infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration({ ...v, night: undefined }));
    expect(Math.max(...D.entities.find((e) => e.id === 'g').body.targetRim)).toBeLessThanOrEqual(0.6);
  });
});
