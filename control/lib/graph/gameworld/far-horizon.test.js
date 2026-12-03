import { describe, it, expect } from 'vitest';
import { horizonOf, horizonLaws, HORIZON } from './far-horizon.js';
import { stampMegaworld, worldPlaces, worldBearing } from './megaworld.js';
import { gameStages, stageLevelOrder } from './levels.js';
import { readGameworld } from './world.js';
import { farSignatures } from './far-signature.js';

// THE HORIZON COMPOSED BY BEARING: what a zone sees of the rest of its world, by geography (rise, distance, the land
// between), never by rule.

const zone = () => ({ glyphs: { tile: 24, plan: { size: 3, rows: ['A B'], route: ['A', 'B'], key: { A: { name: 'a' }, B: { name: 'b' } } } } });
const ids = ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'core', 'isle'];
const levels = Object.fromEntries(ids.map((z) => [z, zone()]));
const M = { shape: 'mandala', rings: [['a1', 'a2', 'a3', 'a4'], ['b1', 'b2'], ['core']], gates: { core: { key: 'k', keyAt: 'b2' } }, crossings: [{ from: 'a1', to: 'isle', by: 'ship' }] };
const world = (far) => stampMegaworld({ id: 'w', levels, megaworld: { ...M, ...(far ? { far } : {}) } });
const HIGH = { core: { landmark: 'keep', rise: 260, why: 'the citadel stands on a mountain the map does not show' } };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

describe('the horizon composed by bearing', () => {
  it('sees the core where it clears the land between: a low one hidden behind the ring before it, a high one over it', () => {
    const low = horizonOf(world(), [], 'a1');
    expect(low.slots.some((s) => s.zone === 'core')).toBe(false);
    expect(low.hidden).toContainEqual(expect.objectContaining({ zone: 'core', role: 'core', by: 'b1' }));
    const high = horizonOf(world(HIGH), [], 'a1');
    expect(high.slots[0]).toMatchObject({ zone: 'core', role: 'core', signature: { landmark: 'keep' } });
    // (and from the ring next to it too, taller in the sky the nearer it is)
    const nearer = horizonOf(world(HIGH), [], 'b1').slots.find((s) => s.zone === 'core');
    expect(nearer.angle).toBeGreaterThan(high.slots[0].angle);
    // (the way into the core is gated: its slot says so)
    expect(nearer.shut).toBe(true);
  });

  it('lays each slot at its bearing from the way on, the reverse bearing seen back, within the budget', () => {
    const W = world(HIGH), P = worldPlaces(W.megaworld, { seed: 0 }), H = horizonOf(W, [], 'a1');
    // (ahead: the way on, out of a1 to b1)
    expect(H.ahead).toBeCloseTo(worldBearing(P, 'a1', 'b1').bearing, 3);
    for (const s of H.slots.filter((x) => x.role !== 'edge')) expect(s.turn).toBeCloseTo(wrap(worldBearing(P, 'a1', s.zone).bearing - H.ahead), 3);
    const back = horizonOf(W, [], 'b1').slots.find((s) => s.zone === 'a1'), there = H.slots.find((s) => s.zone === 'b1');
    expect(Math.cos(back.bearing - there.bearing)).toBeCloseTo(-1, 6);
    expect(H.slots.length).toBeLessThanOrEqual(HORIZON.slots);
    // (a way aboard: the isle across the water, its vessel on its slot)
    expect(H.slots.find((s) => s.zone === 'isle') ?? H.hidden.find((h) => h.zone === 'isle')).toMatchObject({ role: 'crossing' });
  });

  it('fills the gaps with the home zone\'s own land, never over a zone it sees', () => {
    // (a zone with room in its sky, found in code: the edges stand only where no zone is seen)
    const H = ids.map((z) => horizonOf(world(), [], z)).find((h) => h.slots.some((s) => s.role === 'edge')), edges = H.slots.filter((s) => s.role === 'edge'), zones = H.slots.filter((s) => s.role !== 'edge');
    for (const e of edges) {
      expect(e.zone).toBe(H.zone);
      for (const z of zones) expect(Math.abs(wrap(e.turn - z.turn))).toBeGreaterThan(z.arc / 2);
    }
    // (a narrower field sees less)
    for (const s of horizonOf(world(), [], 'core', { field: Math.PI / 3 }).slots) expect(Math.abs(s.turn)).toBeLessThanOrEqual(Math.PI / 3 + 1e-6);
    // (pure; none without a megaworld)
    expect(horizonOf(world(HIGH), [], 'b1')).toEqual(horizonOf(world(HIGH), [], 'b1'));
    expect(horizonOf({ id: 'w', levels }, [], 'a1')).toBeNull();
  });

  it('is laid on every painted backdrop of a zone by the game\'s stages, its world\'s horizon turning it on', () => {
    const W = { ...world(HIGH), style: { horizon: true } }, stages = gameStages(W), maps = stages.filter((s) => s.section === 'map');
    expect(maps.length).toBeGreaterThan(0);
    // (each map's backdrop carries its zone's slots, as composed from the stages)
    const F = farSignatures(W, stages);
    for (const s of maps) expect(s.manifest.level.backdrop.slots).toEqual(horizonOf(W, stages, s.level, { signatures: F }).slots);
    expect(maps.find((s) => s.level === 'a1').manifest.level.backdrop.slots[0]).toMatchObject({ zone: 'core', role: 'core' });
    // (no horizon, no backdrop: as it was; no megaworld, as it was; a backdrop's own slots kept)
    expect(gameStages(world(HIGH)).some((s) => s.manifest?.level?.backdrop !== undefined)).toBe(false);
    const { megaworld: _m, links: _l, topology: _t, start: _s, ...flat } = W;
    expect(gameStages({ ...flat, links: W.links, start: W.start, topology: 'interconnected' }).some((s) => s.manifest?.level?.backdrop?.slots)).toBe(false);
    const own = [{ ...horizonOf(W, stages, 'a1').slots[0], turn: 0.25 }];
    const kept = gameStages({ ...W, levels: { ...W.levels, a1: { ...W.levels.a1, style: { horizon: { slots: own } } } } }).find((s) => s.level === 'a1' && s.section === 'map');
    expect(kept.manifest.level.backdrop.slots).toEqual(own);
  });

  it('is checked by its laws, which hold over a composed horizon and say where one does not', () => {
    const W = world(), law = (L, zone, name) => L.find((l) => l.zone === zone && l.law === name);
    const L = horizonLaws(W, []);
    // (composed, every zone's horizon holds, but a low core hidden: the law names what hides it, and the way to raise it)
    for (const l of L.filter((x) => x.law !== 'core-seen')) expect(l.ok, `${l.zone} ${l.law}: ${l.says}`).toBe(true);
    expect(law(L, 'a1', 'core-seen')).toMatchObject({ ok: false, says: expect.stringMatching(/b1 stands before it.*megaworld\.far\.core, with why/) });
    expect(law(horizonLaws(world(HIGH), []), 'a1', 'core-seen')).toMatchObject({ ok: true });
    expect(L.some((l) => l.zone === 'core' && l.law === 'core-seen')).toBe(false);
    // (the laws read horizons as data: each broken by hand, each says so)
    const H = Object.fromEntries(ids.map((z) => [z, horizonOf(W, [], z)])), with_ = (z, h) => horizonLaws(W, [], { horizons: { ...H, [z]: { ...H[z], ...h } } });
    const there = H.a1.slots.find((s) => s.zone === 'b1');
    // (reciprocal: b1 does not see a1 back, though a way joins them and a1 stands as high; or sees it at the wrong bearing)
    expect(law(with_('b1', { slots: H.b1.slots.filter((s) => s.zone !== 'a1'), hidden: [...H.b1.hidden, { zone: 'a1', role: 'neighbour', by: 'a2' }] }), 'a1', 'horizon-reciprocal')).toMatchObject({ ok: false, says: expect.stringMatching(/a2 stands before it.*a way joins them/) });
    expect(law(with_('b1', { slots: H.b1.slots.map((s) => (s.zone === 'a1' ? { ...s, bearing: s.bearing + 0.3 } : s)) }), 'a1', 'horizon-reciprocal').ok).toBe(false);
    // (depth: a farther zone's water, a ship's crossing to it, painted in front of a nearer zone on its bearing; a landmark
    // never is, drawn behind its own land; overlap: a lower zone hid behind it)
    const isle = { ...there, zone: 'b2', role: 'crossing', by: 'ship', distance: there.distance + 40 };
    expect(law(with_('a1', { slots: [...H.a1.slots, isle] }), 'a1', 'horizon-depth')).toMatchObject({ ok: false, says: expect.stringMatching(/^b2 .* not behind b1/) });
    const keep = { ...there, zone: 'b2', distance: there.distance + 40, signature: { ...there.signature, landmark: 'keep' } };
    expect(law(with_('a1', { slots: [...H.a1.slots, keep] }), 'a1', 'horizon-depth').ok).toBe(true);
    expect(law(with_('a1', { slots: [...H.a1.slots, keep] }), 'a1', 'horizon-feet').ok).toBe(true);
    expect(law(with_('a1', { slots: [...H.a1.slots, { ...there, zone: 'b2', distance: there.distance * 2, angle: there.angle / 2 }] }), 'a1', 'horizon-overlap')).toMatchObject({ ok: false, says: expect.stringMatching(/b2 hides 100% behind b1/) });
    // (a farther zone over a nearer one is no overlap: the core's keep over a ring's ridge)
    expect(law(with_('a1', { slots: [...H.a1.slots, { ...there, zone: 'b2', distance: there.distance * 2, angle: there.angle * 2 }] }), 'a1', 'horizon-overlap').ok).toBe(true);
  });

  it('rides each painted page of a zone as its advice', () => {
    const W = { ...world(), style: { horizon: true } }, stages = gameStages(W), a1 = stages.find((s) => s.level === 'a1' && s.section === 'map');
    expect(a1.horizonLaws.map((l) => l.law)).toEqual(['horizon-reciprocal', 'horizon-depth', 'horizon-feet', 'horizon-overlap', 'core-seen']);
    expect(a1.horizonLaws.find((l) => l.law === 'core-seen')).toMatchObject({ concern: 'horizon', holds: false });
    const order = stageLevelOrder(readGameworld(W), a1);
    expect(order.laws).toEqual(expect.arrayContaining(a1.horizonLaws));
    // (no horizon on the page: no laws on it)
    expect(gameStages(world()).some((s) => s.horizonLaws)).toBe(false);
  });
});

