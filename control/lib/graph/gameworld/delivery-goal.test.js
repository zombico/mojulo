import { it, expect } from 'vitest';
import { loopLaws } from './core-loop.js';
import { runSteps } from './runner.js';
import { deliveryPlan } from './delivery-goal.js';
import { deriveLevelPlayer } from '../game/level-synth.js';
import { composeMechanics } from '../game/mechanics.js';
import { buildBus } from '../worlds/event-bus.js';
import { gridScene } from '../level/grid-scene.js';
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

it('catches a unique building with no path beside the door while reading the book', () => {
  expect(() => plan(route, ['~H.W.I~', '~#####~', '~~...~~', '~~.S.~~'])).toThrow(/bakery .*needs a path/);
});

it('guides by the nearest unpaid stop and lets a different stop count', async () => {
  const { guideScript } = await import('../scene/channels/guide.js');
  const { manifest } = plan(route);
  const { guide } = gridScene(manifest, {}, { buildStage: () => ({ faces: [], walk: {} }) });
  expect(guide).toEqual(manifest.guide);
  expect(plan(route).evidence.guided).toBe(true);
  const [cottage, bakery, workshop] = manifest.game.mechanics.filter((m) => m.kind === 'deliver');
  const vars = {}, transform = { pos: bakery.at, heading: 0 };
  const win = { __mojBus: { state: { vars } }, __mojCtrl: { world: { entities: [{ pilotable: true, transform }] } } };
  const el = () => ({ appendChild() {}, style: {} });
  let frame;
  new Function('window', 'document', 'requestAnimationFrame', 'setTimeout', guideScript(guide))(
    win, { head: el(), body: el(), createElement: el }, (f) => { frame = f; }, (f) => f());
  const target = () => { frame(); return win.__mojGuide.view().goal; };
  expect(target()).toMatchObject({ at: bakery.at, say: 'Deliver to Bakery by 18:00' });
  // Hold the bakery through a near tie. A clear move to the other side picks the workshop.
  transform.pos = [84, -35.6, 0];
  expect(target().at).toEqual(bakery.at);
  transform.pos = [84, -33, 0];
  expect(target().at).toEqual(workshop.at);
  transform.pos = bakery.at;
  vars['delivered-cottage'] = 1;
  expect(target().at).toEqual(bakery.at);
  vars['delivered-bakery'] = 1;
  transform.pos = cottage.at;
  expect(target()).toMatchObject({ at: workshop.at, say: 'Deliver to Workshop by 18:00' });
  vars['delivered-workshop'] = 1;
  vars['held:bag:receipt'] = 3;
  expect(target()).toBeNull();
  expect(win.__mojGuide.view().text).toBe('All parcels delivered');
  expect(JSON.stringify(plan({ stops }).manifest.guide)).not.toContain('18:00');
});

it('shows the deadline clock, counts towards the goal and names each handoff', () => {
  const { manifest, store } = plan(route);
  const { events } = composeMechanics(manifest.game.mechanics, { ...deriveLevelPlayer(manifest), storeSchema: store });
  expect(events.hud).toEqual(expect.arrayContaining([
    expect.objectContaining({ var: 'minute', as: 'clock' }),
    expect.objectContaining({ var: 'held:bag:receipt', as: 'bar', max: 3 }),
    expect.objectContaining({ on: 'errand:done:bakery', text: 'Delivered to Bakery' }),
  ]));
});

it('can keep the festival clock without losing at dusk or advertising a deadline', () => {
  const relaxed = { stops, clock: true };
  const { manifest, evidence } = plan(relaxed);
  expect(evidence).toMatchObject({ bound: true, guided: true, dusk: false });
  expect(manifest.game.mechanics).toEqual(plan(route).manifest.game.mechanics);
  expect(manifest.guide).toEqual(plan({ stops }).manifest.guide);
  const p = play(relaxed);
  p.visit('H');
  p.wait(600);
  expect(p.end()).toEqual([]);
  p.visit('S');
  p.visit('W');
  expect(p.end()).toEqual(['success']);
  expect(() => plan({ stops, clock: 'yes' })).toThrow(/clock/);
});

it('keeps map paint in the level order without moving any delivery target', () => {
  const paint = { foliage: ['#ad2525', '#ff9014'], haze: '#bc7980' };
  const world = { id: 'light', levels: { village: { glyphs: { rows: ['H.S.W', '#####'],
    key: { H: { use: 'house' }, S: { use: 'shop' }, W: { use: 'workshop' } } }, goal: { deliver: route } } } };
  const level = () => runSteps(world, { ref: 'sk_light' }).find(s => s.key === 'level-village-0').order.manifest;
  const base = level();
  world.levels.village.glyphs.paint = paint;
  expect(level()).toEqual({ ...base, level: { ...base.level, paint } });
  for (const invalid of [{ foliage: [] }, { ground: 'brown' }, { roof: ['#fefefe'] }, { house: '#abcdef' }]) {
    world.levels.village.glyphs.paint = invalid;
    expect(level).toThrow(/paint/);
  }
});

it('keeps dusk off the title and waits for the first walk, then runs even at rest', async () => {
  const { eventsChannelScript } = await import('../scene/channels/events.js');
  const { manifest, store } = plan(route);
  const { events } = composeMechanics(manifest.game.mechanics, { ...deriveLevelPlayer(manifest), storeSchema: store });
  const input = { ...events, hud: [] };
  expect(eventsChannelScript(input)).not.toContain('waitingForWalk');
  const pilot = { id: 'player', transform: { pos: [0, 0, 0] } };
  const world = { entities: [pilot], pilotId: pilot.id, byId: { player: pilot } };
  const win = { __mojWaitInit: true, __mojCtrl: { world } };
  const step = new Function('window', 'THREE', 'let stepEvents;\n' +
    eventsChannelScript(input, { timedDelivery: true }) + '\nreturn stepEvents;')(
    win, { Raycaster: class {}, Vector2: class {} });
  let t = 0;
  const seconds = n => { for (let i = 0; i < n * 20; i++) step(t += 50); };
  seconds(130);
  win.__mojWaitInit = false;
  pilot.transform.pos[2] = 1;
  seconds(130);
  const bus = win.__mojBus;
  expect(bus.waitingForWalk).toBe(true);
  expect(bus.state.vars.minute).toBe(900);
  pilot.transform.pos[0] += 0.2;
  seconds(119);
  expect(bus.waitingForWalk).toBe(false);
  expect(bus.state.vars.minute).toBeGreaterThan(900);
  expect(bus.state.log.some(e => e.type === 'dusk')).toBe(false);
  seconds(2);
  expect(bus.state.log.filter(e => e.type === 'dusk')).toHaveLength(1);
});
