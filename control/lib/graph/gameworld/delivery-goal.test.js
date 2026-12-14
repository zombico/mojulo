import { it, expect } from 'vitest';
import { loopLaws } from './core-loop.js';
import { runSteps } from './runner.js';
import { deliveryPlan } from './delivery-goal.js';
import { deriveLevelPlayer } from '../game/level-synth.js';
import { composeMechanics } from '../game/mechanics.js';
import { buildBus } from '../worlds/event-bus.js';
import { gridEnds } from '../level/grid-ends.js';

const stops = { cottage: 'H', bakery: 'S', workshop: 'W' };
const route = { stops, before: 'dusk' };
function plan(deliver, rows) {
  const glyphs = { tile: 24, rows: rows ?? ['~H.W.I~', '~#####~', '~~.S.~~', '~~~~~~~'],
    key: { H: { use: 'house' }, S: { use: 'shop' }, W: { use: 'workshop' }, I: { use: 'tavern', goal: true } } };
  const world = { id: 'post', camera: 'top-down', levels: { harbor: { glyphs, ...(deliver ? { goal: { deliver } } : {}) } },
    loop: { moment: ['walk', 'deliver parcels'], encounter: 'Visit the village', reward: 'Thanks', session: 'One round' } };
  const steps = runSteps(world, { ref: 'sk_post' });
  const manifest = steps.find((s) => s.key === 'level-harbor-0').order.manifest;
  const store = steps.find((s) => s.key === 'game').order.store;
  return { manifest, store, evidence: deliveryPlan(world, steps).delivery };
}

// Walk the bus at real door coordinates, without making any claim about traversing the terrain between them.
function play(deliver, rows) {
  const { manifest, store, evidence } = plan(deliver, rows);
  const { player, spawn } = deriveLevelPlayer(manifest);
  const { events, on } = composeMechanics(manifest.game.mechanics, { player, spawn, storeSchema: store });
  const outcomes = { ...on, ...manifest.game.on };
  const B = buildBus(), s = B.createBusState(events, events.entities);
  s.vars['held:bag:parcel'] = store.slices.find((x) => x.name === 'bag').init.items.parcel;
  const pump = (list) => {
    B.processEvents(s, list);
    let w = B.watchEvents(s);
    while (w.length) { B.processEvents(s, w); w = B.watchEvents(s); }
  };
  pump([]);
  let prev;
  const places = gridEnds(manifest.level).places;
  const visit = (glyph) => {
    const position = places.find((p) => p.glyph === glyph).at;
    const z = B.deriveZoneEvents([{ id: player, position }], prev, events.sources);
    prev = z.prev;
    pump(z.events);
  };
  const wait = (seconds) => { for (let i = 0; i < seconds; i++) pump(B.tickTimers(s, 1)); };
  return { evidence, visit, wait, vars: s.vars, end: () => s.log.map((r) => outcomes[r.type]?.end).filter(Boolean) };
}

it('checks the goal independently of powers, including a prose moment', () => {
  const map = { glyphs: {} };
  const world = { levels: { harbor: map }, loop: { moment: 'walk and deliver parcels' },
    characters: { hero: { actions: { powers: [{ verb: 'deliver parcels' }] } } } };
  expect(loopLaws(world).filter((l) => !l.holds).map((l) => l.law)).toEqual(['delivery']);
  map.goal = { deliver: route };
  delete world.characters;
  expect(loopLaws(world).every((l) => l.holds)).toBe(true);
  delete map.goal;
  world.topology = 'interconnected';
  expect(loopLaws(world).some((l) => l.law === 'delivery')).toBe(false);
});

it('reports the exit gap without silently replacing a written map', () => {
  expect(plan().evidence).toMatchObject({ bound: false, stops: [], exit: true });
});

it.each(['HSW', 'HWS', 'SHW', 'SWH', 'WHS', 'WSH'])('requires every distinct door in order %s', (order) => {
  const p = play(route);
  expect(p.evidence).toMatchObject({ bound: true, required: 3, dusk: true, exit: false });
  p.visit('I');
  p.visit(order[0]);
  p.visit('I');
  p.visit(order[0]);
  expect(p.vars['held:bag:parcel']).toBe(2);
  p.visit(order[1]);
  expect(p.vars['held:bag:receipt']).toBe(2);
  expect(p.end()).toEqual([]);
  p.visit(order[2]);
  expect(p.vars['held:bag:parcel']).toBe(0);
  expect(p.end()).toEqual(['success']);
});

it('fails at dusk only when requested', () => {
  const p = play(route);
  p.visit('H');
  p.wait(119);
  expect(p.end()).toEqual([]);
  p.wait(1);
  expect(p.end()).toEqual(['fail']);
  const free = play({ stops: { shop: 'S' } });
  free.wait(121);
  expect(free.end()).toEqual([]);
  free.visit('S');
  expect(free.end()).toEqual(['success']);
});

it('rejects invalid bindings instead of silently falling back to an exit', () => {
  expect(() => plan({ stops: { a: 'H', b: 'H' } })).toThrow(/share/);
  expect(() => plan({ stops: { a: 'X' } })).toThrow(/exactly one/);
  expect(() => plan({ stops, before: 'noon' })).toThrow(/dusk/);
});

// Study 17's original 13 × 11 page. The smaller bus fixture above deliberately has a different layout.
it('follows the original Bramble Bay buildings without copying compact-map coordinates', () => {
  const p = play(route, [
    '~~~~~~~~~~~~~', '~~~.........~', '~~.#.H.#.W..~', '~~.#######..~',
    '~~...#...#..~', '~~.S.#.I.#..~', '~~.#######..~', '~~...#......~',
    '~~~..#......~', '~~~~.......~~', '~~~~~~~~~~~~~',
  ]);
  p.visit('I');
  expect(p.end()).toEqual([]);
  for (const [glyph, id] of Object.entries({ W: 'workshop', S: 'bakery', H: 'cottage' })) {
    p.visit(glyph);
    expect(p.vars['delivered-' + id]).toBe(1);
  }
  expect(p.end()).toEqual(['success']);
});
