import { describe, it, expect } from 'vitest';
import { shipDeck, SHIP_DECK } from './ship-deck.js';
import { BOAT_ODM } from '../craft-shelf/boat-odm.js';
import { readInfiltration } from './infiltration-words.js';
import { infiltrationStage, infiltrationCast } from './infiltration-level.js';

// A SHIP'S DECK TO PLAY ON: a boat of the craft shelf by its word, held still with its deck at the floor, its sea below
describe('a ship\'s deck', () => {
  const S = shipDeck('supply ship', { speed: 10, night: true });

  it('stands its weather deck at the floor, the sea under it by its freeboard, its bow along +y', () => {
    expect(S.archetype).toBe('supplyShip');
    expect(S.at[2]).toBeCloseTo(-S.deckZ, 5);
    expect(S.seaZ).toBeLessThan(-2.5);                     // (lower than a vault lands: never a way down to it)
    expect(S.seaZ).toBeGreaterThan(-6);
    expect(S.heading).toBeCloseTo(Math.PI / 2, 6);
    expect(S.figure).toEqual({ craft: { archetype: 'supplyShip', look: 'naval' } });
  });

  it('walks inside its rail: the deck\'s outline is the hull\'s, its taper closed at the bow, its house a wall to go round', () => {
    expect(S.inside(0, 0)).toBe(true);
    expect(S.inside(S.halfAt(0) + 0.5, 0)).toBe(false);
    expect(S.inside(0, S.yEnd + 1)).toBe(false);
    const rails = S.colliders.filter((c) => c.of === 'ship:rail'), house = S.colliders.find((c) => c.of === 'ship:house');
    for (const c of rails) expect(c.max[2]).toBe(SHIP_DECK.rail);
    // (each side's rail deeper than a vault crosses, free-run.js depth 1.6)
    for (const c of rails.filter((c) => c.max[1] - c.min[1] <= SHIP_DECK.step + 1e-6)) expect(c.max[0] - c.min[0]).toBeGreaterThan(1.6);
    expect(house.max[0] - house.min[0]).toBeLessThan(2 * S.halfAt((house.min[1] + house.max[1]) / 2) - 2);   // (side decks round it)
  });

  it('moored alongside, opens its rail for a gangway: a plank out over the water level with the deck, railed each side', () => {
    const G = shipDeck('supply ship', { speed: 0, gangway: { side: -1, at: -12, reach: 3 } });
    // (put over at the hull's own brow nearest where it was asked: its rail opened there, the brow's width)
    const B = BOAT_ODM['hull-supply-70'].build.fittings.brows[0], by = -BOAT_ODM['hull-supply-70'].dims.length / 2 + B.at * BOAT_ODM['hull-supply-70'].dims.length;
    const gw = G.faces.filter((f) => f.group === 'ship:gangway'), xs = gw.flatMap((f) => f.corners.map((c) => c[0])), ys = gw.flatMap((f) => f.corners.map((c) => c[1]));
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(by, 0);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(B.width, 1);
    // (its plank's top level with the deck; stanchions and rails up to the deck rail's height along each side)
    expect(Math.max(...gw.flatMap((f) => f.corners.map((c) => c[2])))).toBeCloseTo(SHIP_DECK.rail + 0.01, 2);
    expect(gw.length).toBeGreaterThan(60);
    expect(Math.min(...xs)).toBeLessThan(-G.halfAt(by) - 2.9);                         // (out past the hull by its reach)
    expect(Math.max(...xs)).toBeGreaterThan(-G.halfAt(by));                            // (in over the deck's edge)
    // (the port rail open the brow's width, the starboard rail whole; a rail along each side of the plank)
    const portRail = (y) => G.colliders.some((c) => c.of === 'ship:rail' && c.max[0] < 0 && c.min[1] < y && c.max[1] > y);
    expect(portRail(by)).toBe(false);
    expect(portRail(by - 2)).toBe(true);
    expect(G.colliders.some((c) => c.of === 'ship:rail' && c.min[0] > 0 && c.min[1] < by && c.max[1] > by)).toBe(true);
    expect(G.colliders.filter((c) => c.of === 'ship:gangway')).toHaveLength(2);
    // (absent, the rail as it was: whole at the brow on the side the gangway would go over; the opening is the gangway's,
    // and its rails are never climbed nor gone over, climb: false, free-run.js)
    expect(S.colliders.some((c) => c.of === 'ship:rail' && c.max[0] < 0 && c.min[1] < by && c.max[1] > by)).toBe(true);
    expect(G.colliders.filter((c) => c.of === 'ship:rail' || c.of === 'ship:gangway').every((c) => c.climb === false && c.hold === false)).toBe(true);
  });

  it('puts a gangway over each side when asked two: the second the first mirrored, the one alone as it was', () => {
    const one = { side: 1, at: -6, reach: 3 }, A = shipDeck('supply ship', { speed: 0, gangway: one }), B = shipDeck('supply ship', { speed: 0, gangway: [one] });
    expect(B.faces).toEqual(A.faces);
    expect(B.colliders).toEqual(A.colliders);
    const T = shipDeck('supply ship', { speed: 0, gangway: [one, { ...one, side: -1 }] }), g = (D) => D.colliders.filter((c) => c.of === 'ship:gangway');
    expect(g(T)).toHaveLength(4);
    const mirror = (c) => ({ ...c, min: [-c.max[0], c.min[1], c.min[2]], max: [-c.min[0], c.max[1], c.max[2]] });
    expect(g(T).slice(2)).toEqual(g(T).slice(0, 2).map(mirror));
    // (each side's rail opened where its gangway goes over, and closed either side of it)
    const at = g(T)[0].max[1] + 0.5, railAt = (D, sd) => D.colliders.some((c) => c.of === 'ship:rail' && Math.sign(c.min[0] + c.max[0]) === sd && c.min[1] < at && c.max[1] > at);
    expect([railAt(T, 1), railAt(T, -1)]).toEqual([false, false]);
    expect(railAt(A, -1)).toBe(true);
  });

  it('lays its sea as a ship making way, the water reflecting the night', () => {
    expect(S.speed).toBeCloseTo(10 * 0.514444, 2);
    expect(S.sea.kind).toBe('ocean');
    expect(S.sea.wakes.length).toBeGreaterThan(0);
    expect(S.sea.foamCol).toBeTruthy();
  });

  it('is an infiltration level\'s ground by its word: the ship a body of the cast, its places held to its deck', () => {
    const P = readInfiltration({ ground: { ship: 'supply ship', speed: 8 }, night: true, start: [0, -32], tasks: [{ take: [0, 27] }] });
    const St = infiltrationStage({}, P);
    expect(St.shipSea).toMatchObject({ speed: expect.any(Number), z: expect.any(Number) });
    expect(St.faces.some((f) => f.group === 'sea')).toBe(false);   // (the live water, not a sheet)
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, P);
    expect(C.figures.ship).toEqual({ craft: { archetype: 'supplyShip', look: 'naval' } });
    expect(C.entities.find((e) => e.id === 'ship').body).toEqual({ type: 'figure-rig', figure: 'ship' });
    expect(() => infiltrationStage({}, readInfiltration({ ground: { ship: 'supply ship' }, start: [7.4, 0], tasks: [{ act: 'x' }] }))).toThrow(/off the .* deck/);
    expect(() => readInfiltration({ ground: { ship: 'supply ship', half: 10 }, start: [0, 0], tasks: [{ act: 'x' }] })).toThrow(/ground is/);
  });
});
