import { describe, it, expect } from 'vitest';
import { readMegaworld, megaworldLinks, megaworldLaws, stampMegaworld, atlasOf, coreOf, worldPlaces, worldBearing, ATLAS_SLICE, WORLD_STEP } from './megaworld.js';
import { gameStages, gameStore, gameLevels, mapPlan, stageLevelOrder, storyCarried } from './levels.js';
import { readGameworld } from './world.js';
import { validateGameManifest } from '../game/game-manifest.js';

// THE MEGAWORLD: a game's maps as a topology, written once in rings and lowered into the links a map world already walks.

const zone = (goal) => ({ glyphs: { tile: 24, plan: { size: 3, rows: ['A B'], route: ['A', 'B'], key: { A: { name: 'near' }, B: { name: 'far', ...(goal ? { goal: { use: 'temple' } } : {}) } } } } });
const levels = { town: zone(), woods: zone(), meadows: zone(), citadel: zone(true) };
const M = { shape: 'mandala', rings: [['town'], ['woods', 'meadows'], ['citadel']], gates: { citadel: { key: 'seal', keyAt: 'meadows' } } };
const world = stampMegaworld({ id: 'w', levels, megaworld: M });

describe('the megaworld', () => {
  it('lowers each shape into links, its gates on the ways in', () => {
    expect(megaworldLinks(M)).toEqual([
      { from: 'town', to: 'woods', kind: 'road' }, { from: 'town', to: 'meadows', kind: 'road' },
      { from: 'woods', to: 'citadel', kind: 'gate', key: 'seal', keyAt: 'meadows' },
    ]);
    expect(megaworldLinks({ shape: 'chain', rings: [['a'], ['b'], ['c']] }).map((l) => `${l.from}-${l.to}`)).toEqual(['a-b', 'b-c']);
    expect(megaworldLinks({ shape: 'hub', rings: [['h'], ['a', 'b']] }).map((l) => `${l.from}-${l.to}`)).toEqual(['h-a', 'h-b']);
    expect(megaworldLinks({ shape: 'open', rings: [['a', 'b', 'c']] }).map((l) => `${l.from}-${l.to}`)).toEqual(['a-b', 'b-c', 'c-a']);
    expect(megaworldLinks({ shape: 'open', rings: [['a', 'b']] }).map((l) => `${l.from}-${l.to}`)).toEqual(['a-b']);
  });

  it('holds WCD\'s laws at the world\'s scale: they advise', () => {
    const law = (m, n) => megaworldLaws(m).find((l) => l.law === n);
    for (const l of megaworldLaws(M)) expect(l.ok, l.says).toBe(true);
    const { gates: _, ...open } = M;
    expect(law(open, 'gated').ok).toBe(false);
    // (a key behind the gate it opens is never reached)
    const behind = { shape: 'mandala', rings: [['t'], ['c']], gates: { c: { key: 'k', keyAt: 'c' } } };
    expect(law(behind, 'reached').ok).toBe(false);
    expect(law(behind, 'keys-inside').ok).toBe(false);
  });

  it('refuses what it cannot read, by name', () => {
    const bad = (m, re) => expect(() => readMegaworld(m, levels)).toThrow(re);
    bad({ shape: 'spiral', rings: [['town'], ['woods']] }, /\.shape is/);
    bad({ shape: 'chain', rings: [['town'], ['nowhere']] }, /'nowhere' is no level/);
    bad({ shape: 'chain', rings: [['town'], ['town']] }, /stands in two places/);
    bad({ shape: 'mandala', rings: [['town'], ['woods', 'citadel']] }, /last ring is its core/);
    bad({ shape: 'hub', rings: [['town', 'woods'], ['citadel']] }, /home alone/);
    bad({ shape: 'chain', rings: [['town'], ['woods']], gates: { town: { needs: 'x' } } }, /never shut/);
    bad({ shape: 'chain', rings: [['town'], ['woods']], gates: { woods: { needs: 'x', key: 'y', keyAt: 'town' } } }, /one or the other/);
    expect(() => readGameworld({ id: 'w', levels, megaworld: { shape: 'chain', rings: [['x'], ['y']] } })).toThrow(/'x' is no level/);
  });

  it('is laid into the recipe at authoring; a world without one is handed back as it came', () => {
    const none = { id: 'w' };
    expect(stampMegaworld(none)).toBe(none);
    expect(world).toMatchObject({ topology: 'interconnected', start: 'town' });
    expect(world.links).toEqual(megaworldLinks(M));
    expect(stampMegaworld({ id: 'w', levels, megaworld: { shape: 'hub', rings: [['town'], ['woods', 'meadows']] } }).hub).toBe('town');
  });

  it('makes glyph maps zones: each with its ways out, keeping where the player is in the store, carrying what was won', () => {
    const G = readGameworld(world), stages = gameStages(world), refs = stages.map((s) => `ref-${s.level}`);
    expect(stages.map((s) => s.section)).toEqual(['map', 'map', 'map', 'map']);
    const plan = mapPlan(G, stages, refs), L = gameLevels(stages, refs, plan);
    expect(L.find((l) => l.ref === 'ref-town').exits.map((x) => x.to)).toEqual(['ref-woods', 'ref-meadows']);
    expect(L.find((l) => l.ref === 'ref-woods').exits.find((x) => x.to === 'ref-citadel').gate).toEqual({ has: 'seal', slice: 'bag' });
    // (each stage lays its ways: a reach-exit on the map's own ground, the way back arrived at)
    const at = stages.findIndex((s) => s.level === 'woods'), O = stageLevelOrder(G, stages[at], { ref: refs[at], heroRef: null, map: plan[at] });
    const exits = O.args.manifest.game.mechanics.filter((x) => x.kind === 'reach-exit');
    expect(exits.map((x) => x.exit).sort()).toEqual(['back', 'on']);
    expect(O.args.manifest.game.arrive).toContain('ref-citadel');
    // (the core has no way on: reaching its goal is the level's win, no exit taken, and the game's end)
    const c = stages.findIndex((s) => s.level === 'citadel'), core = stageLevelOrder(G, stages[c], { ref: refs[c], heroRef: null, map: plan[c] }).args.manifest.game.mechanics.filter((x) => x.kind === 'reach-exit');
    expect(core.map((x) => x.exit ?? null).sort()).toEqual(['back', null]);
    expect(coreOf(G.megaworld, stages, refs)).toBe('ref-citadel');
    // (a chain ends at its last zone; a hub or an open world at its `end`, else nowhere)
    expect(coreOf({ shape: 'chain', rings: [['town'], ['woods']] }, stages, refs)).toBe('ref-woods');
    expect(coreOf({ shape: 'hub', rings: [['town'], ['woods']] }, stages, refs)).toBeNull();
    expect(coreOf({ shape: 'hub', rings: [['town'], ['woods']], end: 'woods' }, stages, refs)).toBe('ref-woods');
    // (the store: the atlas slice, and the story flags a won pack is kept in)
    const store = gameStore(world, null);
    expect(store.slices.find((s) => s.name === ATLAS_SLICE)).toEqual({ name: ATLAS_SLICE, kind: 'flags' });
    expect(storyCarried(G)).toBe(true);
    const atlas = atlasOf(G.megaworld, stages, refs);
    expect(atlas).toEqual({ slice: ATLAS_SLICE, shape: 'mandala', rings: [['ref-town'], ['ref-woods', 'ref-meadows'], ['ref-citadel']] });
    const game = { kind: 'game', title: 'w', shell: 'play', store, levels: L, atlas, allow_unaudited: true };
    expect(validateGameManifest(game).errors.filter((e) => /atlas/.test(e))).toEqual([]);
    expect(validateGameManifest({ ...game, atlas: { ...atlas, slice: 'hero' } }).errors.join(' ')).toMatch(/atlas\.slice is a flags slice/);
  });

  it('takes crossings aboard: a way beside the rings\' own, its vessel on the link, shut until its flag', () => {
    const C = { ...M, crossings: [{ from: 'town', to: 'meadows', by: 'ship' }, { from: 'woods', to: 'citadel', by: 'airship', needs: 'airship-won' }] };
    const L = megaworldLinks(readMegaworld(C, levels));
    expect(L.slice(-2)).toEqual([{ from: 'town', to: 'meadows', kind: 'gate', by: 'ship' }, { from: 'woods', to: 'citadel', kind: 'gate', by: 'airship', needs: 'airship-won' }]);
    expect(() => readMegaworld({ ...M, crossings: [{ from: 'town', to: 'meadows', by: 'balloon' }] }, levels)).toThrow(/ship or airship/);
    expect(() => readMegaworld({ ...M, crossings: [{ from: 'town', to: 'nowhere', by: 'ship' }] }, levels)).toThrow(/no level/);
    // (the way aboard rides to the game's exits: out and back)
    const W2 = stampMegaworld({ id: 'w', levels, megaworld: { ...M, crossings: [{ from: 'town', to: 'meadows', by: 'ship' }] } });
    const stages = gameStages(W2), refs = stages.map((s) => `ref-${s.level}`), plan = mapPlan(readGameworld(W2), stages, refs), Lv = gameLevels(stages, refs, plan);
    expect(Lv.find((l) => l.ref === 'ref-town').exits.filter((x) => x.crossing)).toEqual([expect.objectContaining({ to: 'ref-meadows', crossing: { by: 'ship' } })]);
    expect(Lv.find((l) => l.ref === 'ref-meadows').exits.filter((x) => x.crossing)).toEqual([expect.objectContaining({ to: 'ref-town', crossing: { by: 'ship' } })]);
  });

  it('lays each zone on one world plane: joined zones a step apart, the core at the middle, an isle across the sea', () => {
    const S = WORLD_STEP, d = (P, a, b) => worldBearing(P, a, b).distance;
    // (a mandala: concentric, each inner zone beside the outer one it joins, the core at the middle)
    const big = { shape: 'mandala', rings: [['a', 'b', 'c', 'd'], ['e', 'f'], ['g']] }, P = worldPlaces(big, { seed: 7 });
    expect(Object.keys(P).sort()).toEqual(big.rings.flat().sort());
    expect(P.g).toMatchObject({ x: 0, y: 0, ring: 2 });
    for (const [z, r] of [['a', 2], ['e', 1]]) expect(Math.hypot(P[z].x, P[z].y)).toBeCloseTo(r * S, 1);
    for (const l of megaworldLinks(big)) {
      const ring = big.rings.find((r) => r.includes(l.from));
      expect(d(P, l.from, l.to)).toBeLessThan(1.6 * S);
      for (const o of ring) expect(d(P, l.from, l.to)).toBeLessThanOrEqual(d(P, o, l.to) + 1e-6);
    }
    // (one zone setting out: its inner ring spreads a step either side of its bearing, not round the world)
    const Q = worldPlaces(M);
    expect(d(Q, 'town', 'woods')).toBeLessThan(d(Q, 'town', 'citadel'));
    expect(d(Q, 'woods', 'meadows')).toBeCloseTo(2 * S * Math.sin(0.5), 0);
    // (a chain bends gently, a step a zone; a hub's spokes and an open ring a step apart)
    const C = worldPlaces({ shape: 'chain', rings: [['a'], ['b'], ['c'], ['d']] }, { seed: 3 });
    for (const [a, b] of [['a', 'b'], ['b', 'c'], ['c', 'd']]) expect(d(C, a, b)).toBeCloseTo(S, 1);
    const legs = [['a', 'b'], ['b', 'c'], ['c', 'd']].map(([a, b]) => worldBearing(C, a, b).bearing);
    for (let i = 1; i < legs.length; i++) expect(Math.abs(Math.atan2(Math.sin(legs[i] - legs[i - 1]), Math.cos(legs[i] - legs[i - 1])))).toBeLessThanOrEqual(0.25 + 1e-3);
    const H = worldPlaces({ shape: 'hub', rings: [['h'], ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'i']] });
    expect(H.h).toMatchObject({ x: 0, y: 0 });
    expect(d(H, 'a', 'b')).toBeCloseTo(S, 1);
    expect(d(H, 'h', 'a')).toBeGreaterThan(S);
    const O = worldPlaces({ shape: 'open', rings: [['a', 'b', 'c']] });
    for (const [a, b] of [['a', 'b'], ['b', 'c'], ['c', 'a']]) expect(d(O, a, b)).toBeCloseTo(S, 1);
    // (an isle reached only aboard: two steps out, away from the middle; a crossing between ringed zones moves neither)
    const I = worldPlaces({ ...M, crossings: [{ from: 'town', to: 'isle', by: 'ship' }, { from: 'woods', to: 'citadel', by: 'airship' }] });
    expect(I.isle).toMatchObject({ ring: null, by: 'ship' });
    expect(d(I, 'town', 'isle')).toBeCloseTo(2 * S, 1);
    expect(Math.hypot(I.isle.x, I.isle.y)).toBeGreaterThan(Math.hypot(I.town.x, I.town.y));
    expect(I.citadel).toEqual(Q.citadel);
    // (the seed turns the whole, nothing else: the same seed the same bytes; reciprocal bearings)
    expect(worldPlaces(big, { seed: 7 })).toEqual(P);
    const P2 = worldPlaces(big, { seed: 8 });
    expect(P2.a).not.toEqual(P.a);
    expect(d(P2, 'a', 'e')).toBeCloseTo(d(P, 'a', 'e'), 1);
    const there = worldBearing(P, 'a', 'e').bearing, back = worldBearing(P, 'e', 'a').bearing;
    expect(Math.abs(Math.cos(there - back) + 1)).toBeLessThan(1e-9);
  });

  it('builds a slice of it: its zones played, the rest on the horizon only, the key a way off it opens still found', () => {
    const cut = stampMegaworld({ id: 'w', levels, megaworld: { ...M, slice: ['town', 'meadows'] } });
    // (every way kept in the world's words; only the slice's zones built)
    expect(cut.links).toEqual(world.links);
    const G = readGameworld(cut), stages = gameStages(cut), refs = stages.map((s) => `ref-${s.level}`);
    expect(stages.map((s) => s.level)).toEqual(['town', 'meadows']);
    const plan = mapPlan(G, stages, refs);
    expect(plan[0].on.map((w) => w.to)).toEqual(['ref-meadows']);
    expect(plan[1].keys).toEqual(['seal']);
    // (it ends at its deepest zone; the atlas only what is built)
    expect(coreOf(G.megaworld, stages, refs)).toBe('ref-meadows');
    expect(atlasOf(G.megaworld, stages, refs).rings).toEqual([['ref-town'], ['ref-meadows']]);
    expect(megaworldLaws(G.megaworld).find((l) => l.law === 'slice').says).toMatch(/town, meadows built.*woods, citadel on the horizon only/);
    // (no slice: as it was)
    expect(gameStages(world)).toHaveLength(4);
    // (where the world sets out, joined through its own zones, its gates' keys inside it)
    expect(() => readMegaworld({ ...M, slice: ['woods'] }, levels)).toThrow(/slice holds 'town'/);
    expect(() => readMegaworld({ ...M, slice: ['town', 'citadel'] }, levels)).toThrow(/citadel not reached through the slice/);
    expect(() => readMegaworld({ ...M, slice: ['town', 'woods', 'citadel'] }, levels)).toThrow(/key found in 'meadows', outside the slice/);
    expect(() => readMegaworld({ ...M, slice: ['town', 'moor'] }, levels)).toThrow(/'moor' is no zone/);
  });

  it('ends a game at its end zone\'s goal: a zoned map\'s page holding the route\'s end, a boss\'s lair', () => {
    const st = [{ level: 'town', section: 'map' }, { level: 'citadel', section: 'map', zone: 'A', manifest: { level: { grid: { tile: 24, plan: levels.citadel.glyphs.plan } } } }, { level: 'citadel', section: 'map', zone: 'B', manifest: { level: { grid: { tile: 24, plan: levels.citadel.glyphs.plan } } } }];
    expect(coreOf(M, st, ['t', 'c-a', 'c-b'])).toBe('c-b');
    expect(coreOf(M, [...st, { level: 'citadel', section: 'lair' }], ['t', 'c-a', 'c-b', 'c-lair'])).toBe('c-lair');
  });
});

