import { describe, it, expect } from 'vitest';
import { readInfiltration } from './infiltration-words.js';
import { infiltrationStage, infiltrationCast, infiltrationEnds, infiltrationMechanics } from './infiltration-level.js';
import { siteOf, SITE } from './infiltration-site.js';

// A STEALTH LEVEL ON A SITE: the geocube's own words, built by it; nothing of ours drawn; places carried onto its land
describe('a stealth level on a site', () => {
  const v = { night: true, start: [-22, -46], heading: 90, tasks: [{ act: 'x' }, { reach: [0, -25], r: 3 }],
    ground: { site: { cube: 'upland-morning', buildings: [{ use: 'lab-building', look: { construction: 'military', palette: 'military' }, yard: { depth: 50, fence: true, stacks: [{ at: [-8, -40], along: 'x', half: true }], barriers: [{ at: [-2, -22], along: 'x' }], masts: [[-6, -28]] } }],
      parked: [{ vehicle: 'cargo-truck', at: [33, -42], heading: 1.5708 }], tallGrass: [{ at: [-23, -40], r: 3 }] } },
    guards: [{ id: 'g', kind: 'patrol', at: [-16, -34.5], to: [11, -34.5] }, { id: 'look', kind: 'post', at: [-18, -9], facing: [0, -30], z: 3.2 }], backup: { count: 1, from: [0, -1.6] } };
  const P = readInfiltration(v), T = siteOf(P);

  it('is the geocube\'s recipe, in the seventh generation: its buildings, its yard in the plan\'s metres, its trucks and grass on the land', () => {
    const St = infiltrationStage({}, P);
    expect(St.kind).toBe('geocube');
    expect(St.cube).toMatchObject({ from: 'upland-morning', era: 'gen-7' });
    expect(St.faces).toBeUndefined();
    const B = St.buildings[0];
    expect(B.at).toMatchObject(SITE.at);
    // (a yard's piece from the door's frame to the builder's plan metres: the door's own plan place added)
    expect(B.yard.stacks[0].at[1]).toBe(-40);
    expect(St.parked[0].at).toEqual([...T.world([33, -42]), T.floor]);
    expect(St.tallGrass.patches[0].at).toEqual(T.world([-23, -40]));
    // (its ground and its boulders the trail's own, in the land's metres)
    const R = siteOf(readInfiltration({ ...v, ground: { site: { ...v.ground.site, ground: { cliff: { height: 34, pattern: 'blocky' }, water: { ends: true } }, rocks: { boulders: 12 }, run: 21 } } })).recipe;
    expect(R.trail.ground.cliff).toEqual({ height: 34, pattern: 'blocky' });
    expect(R.trail.rocks).toEqual({ boulders: 12 });
    expect(R.trail.run).toBe(21);
    expect(R.trail.ground.water).toEqual({ ends: true });
    expect(St.trail.rocks).toBeUndefined();
  });

  it('carries every place onto the land at the apron\'s floor, a raised guard over it', () => {
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, P), at = (id) => C.entities.find((e) => e.id === id).transform.pos;
    expect(at('hero').slice(0, 2)).toEqual(T.world(v.start));
    expect(at('hero')[2]).toBeGreaterThan(T.floor);
    expect(at('look')[2]).toBeGreaterThan(T.floor + 3);
    expect(at('g').slice(0, 2)).toEqual(T.world(v.guards[0].at));
    expect(infiltrationEnds(P).spawn).toEqual([...T.world(v.start), T.floor]);
    expect(infiltrationMechanics(P)[0].tasks[1].at).toEqual([...T.world([0, -25]), T.floor]);
    expect(C.castLight).toBeUndefined();                                            // (the cube lights its cast)
  });

  it('moors a ship on it: its deck at the floor, the boat water under it at its waterline on a calm swell', () => {
    const Pm = readInfiltration({ ...v, ground: { site: { ...v.ground.site, ship: { vehicle: 'supply ship', at: [-4, -50] } } } }), Tm = siteOf(Pm);
    const St = infiltrationStage({}, Pm), C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, Pm), ship = C.entities.find((e) => e.id === 'ship');
    expect(ship.body).toEqual({ type: 'figure-rig', figure: 'ship' });
    // (stood from its keel, its deck at the floor: the keel well under it, under its own waterline)
    expect(ship.transform.pos.slice(0, 2)).toEqual(Tm.world([-4, -50]));
    expect(ship.transform.pos[2]).toBeLessThan(Tm.floor - 5);
    expect(C.figures.ship).toBeTruthy();
    expect(St.shipSea.at).toEqual(Tm.world([-4, -50]));
    expect(St.shipSea.speed).toBe(0);
    expect(St.shipSea.z).toBeLessThan(Tm.floor - 1);                                // (its water under its deck)
    expect(St.shipSea.z).toBeGreaterThan(ship.transform.pos[2]);                      // (and over its keel)
    expect(Math.max(...St.shipSea.sea.swell.map((w) => w.amp))).toBeLessThan(0.15);   // (a third of the open sea's 0.3 m)
    expect(() => readInfiltration({ ...v, ground: { site: { ...v.ground.site, ship: { vehicle: 'supply ship' } } } })).toThrow(/ship is \{ vehicle, at/);
    // (its deck walked: the shelf's walk at the floor where the ship lies, its rails and house colliders, on the land)
    expect(St.moored.faces.some((f) => f.group === 'ship:walk')).toBe(true);
    const walk = St.moored.faces.filter((f) => f.group === 'ship:walk').flatMap((f) => f.corners);
    expect(Math.max(...walk.map((c) => Math.abs(c[2] - Tm.floor)))).toBeLessThan(0.1);
    expect(St.moored.colliders.some((c) => c.of === 'ship:house')).toBe(true);
    const Pg = readInfiltration({ ...v, ground: { site: { ...v.ground.site, ship: { vehicle: 'supply ship', at: [-4, -50], gangway: { side: 'port', at: -12, reach: 3 } } } } });
    expect(infiltrationStage({}, Pg).moored.faces.some((f) => f.group === 'ship:gangway')).toBe(true);
    expect(() => readInfiltration({ ...v, ground: { site: { ...v.ground.site, ship: { vehicle: 'supply ship', at: [0, 0], gangway: { side: 'left', at: 0, reach: 3 } } } } })).toThrow(/gangway is \{ side/);
  });

  it('refuses a box of our own on a site: its cover is the yard\'s', () => {
    expect(() => readInfiltration({ ...v, cover: [{ id: 'c', at: [0, -10], size: [1, 1, 1] }] })).toThrow(/yard/);
    expect(() => readInfiltration({ ...v, ground: { site: { buildings: [] } } })).toThrow(/buildings/);
  });
});
