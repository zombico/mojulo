import { describe, it, expect } from 'vitest';
import { warlordsOfMarsStart, warlordsOperationsStart, OPERATIONS, WARLORDS_OF_MARS } from './warlords-of-mars.js';
import { CAMPAIGN_LEVELS, CAMPAIGN_FRONT } from './warlords-campaign.js';
import { defaultFlow } from '../game/flow.js';
import { FRAME_TRACKS } from './frame-score.js';
import { readOperation, operationMechanics, OPERATION } from './frame-goal.js';
import { readGameworld } from './world.js';
import { runSteps } from './runner.js';
import { composeGameworld } from './compose.js';
import { pitchStart } from './pitch-start.js';
import { frameField } from '../assault-frame/field.js';
import { ACES } from '../assault-frame/aces.js';
import { MTS } from '../assault-frame/mts.js';
import { assembleFrame } from '../assault-frame/assemble.js';
import { nearestRails } from './rails.js';
import { gameStore } from './levels.js';
import { operationBriefingData } from '../campaign/operation-brief.js';
import { HANGAR_SLICE, PARTS_SLICE, WALLET_SLICE, garageOwned, partPrice } from '../assault-frame/hangar.js';

// WARLORDS OF MARS (warlords-of-mars.js): an assault frame's operations on Mars, on the level path Wolf Squadron and Rebel
// Storm laid. One case per concept: the starter reads, a level is a frame's (its pilot, its groups, its tasks), words reach
// it from both doors, and an operation's tasks lower onto the objectives.
const W = () => ({ id: 'wom', name: 'Warlords of Mars', ...warlordsOperationsStart({}).world });
const first = OPERATIONS[0].id;

describe('Warlords of Mars', () => {
  it('starts as its operations, each a field on Mars with the pilot\'s frame and an operation goal', () => {
    const G = readGameworld(W());
    expect(G.ids).toEqual(OPERATIONS.map((o) => o.id));
    for (const id of G.ids) {
      expect(G.levels[id].airspace.frame.build).toBe(WARLORDS_OF_MARS.frame);
      expect(G.levels[id].airspace.ground.geocube).toBe('mars');
      expect(G.levels[id].goal.operation).toBeTruthy();
    }
  });

  it('lays a level whose pilot is a frame and whose foes are its groups, a later task\'s asleep', () => {
    const steps = runSteps({ ...W(), levels: { [first]: W().levels[first] }, start: first }, { ref: 'wom' });
    const m = steps.find((s) => s.key.startsWith('level-')).order.manifest;
    const P = m.entities.find((e) => e.pilotable);
    expect(P.rule.type).toBe('frame');
    expect(Object.keys(P.rule.slots)).toEqual(['armR', 'armL', 'backR', 'backL']);
    expect(m.figures[P.body.figure].assault.build).toBe(WARLORDS_OF_MARS.frame);
    const foes = m.entities.filter((e) => e.team === 'foes');
    const op = readOperation(OPERATIONS[0].groups && { groups: OPERATIONS[0].groups, tasks: OPERATIONS[0].tasks });
    expect(foes.length).toBe(op.groups.reduce((a, g) => a + g.count, 0));
    expect(foes.filter((e) => e.dormant).length).toBe(op.groups.filter((g) => op.tasks.slice(1).some((t) => t.down?.includes(g.id))).reduce((a, g) => a + g.count, 0));
    expect(m.game.mechanics.map((x) => x.kind)).toEqual(expect.arrayContaining(['objectives', 'fail-on-death']));
    // (it stands the save's build, the hangar's: the level consumes the slice, the game's store keeps it)
    expect(m.game.consumes).toEqual(expect.arrayContaining([{ slice: HANGAR_SLICE }, { slice: PARTS_SLICE }]));
    expect(gameStore(W(), null).slices).toEqual(expect.arrayContaining([{ name: HANGAR_SLICE, kind: 'flags' }, { name: PARTS_SLICE, kind: 'inventory' }]));
    // (fitted in its hangar before it goes out: the parts it starts with its stock's, the build it fits kept)
    expect(P.rule.garage.owned).toEqual(garageOwned(WARLORDS_OF_MARS.frame));
    expect(m.game.produces.events).toEqual(expect.arrayContaining([{ type: 'setFlag', slice: HANGAR_SLICE }]));
    // (its win adds its reward to the garage: each part granted to the save's parts as it is won)
    expect(m.game.wins).toEqual(OPERATIONS[0].reward.map((item) => ({ type: 'grant', slice: PARTS_SLICE, item, count: 1 })));
    expect(m.game.produces.events).toEqual(expect.arrayContaining([{ type: 'grant', slice: PARTS_SLICE }]));
    // (told on the holo table before the drop: the briefing channel's data on the level, campaign/operation-brief.js)
    expect(m.briefing.data.things.some((t) => t.pilot)).toBe(true);
    expect(m.briefing.data.steps.length).toBeGreaterThan(1);
    // (fought on Mars's own land in the seventh generation, assault-frame/field.js: pure terrain, no trail, no flight map;
    // the frame and every foe stood on the land's height, inside the field's bound)
    expect(m).toMatchObject({ kind: 'geocube', show: 'land', cube: { from: 'mars', era: 'gen-7', outside: { island: { walk: 'none', open: true } } } });
    expect(m.map).toBeUndefined();
    const F = frameField(m.cube), [x0, y0, x1, y1] = P.rule.bound;
    for (const e of [P, ...foes]) {
      const [x, y, z] = e.transform.pos;
      expect(Math.abs(z - F.heightAt(x, y))).toBeLessThan(0.01);
      expect(x >= x0 && x <= x1 && y >= y0 && y <= y1).toBe(true);
    }
  });

  it('the Gnat Screen stands its drones in the air over the land, quick fliers that weave in close', () => {
    const id = 'gnat-screen', steps = runSteps({ ...W(), levels: { [id]: W().levels[id] }, start: id }, { ref: 'wom' });
    const m = steps.find((s) => s.key.startsWith('level-')).order.manifest, F = frameField(m.cube);
    const gnats = m.entities.filter((e) => e.id.startsWith('screen-'));
    expect(gnats.length).toBe(8);
    for (const g of gnats) {
      const [x, y, z] = g.transform.pos;
      expect(z - F.heightAt(x, y)).toBeCloseTo(OPERATION.units.gnat.air, 0);
      expect(g.rule).toMatchObject({ type: 'ai', space: true, standoff: OPERATION.units.gnat.standoff });
    }
    expect(m.figures['unit-gnat']).toEqual({ unit: { kind: 'gnat', form: true } });
  });

  it('Long Guns stands its carriers with a launcher and no gun, hanging back behind the tanks', () => {
    const id = 'long-guns', steps = runSteps({ ...W(), levels: { [id]: W().levels[id] }, start: id }, { ref: 'wom' });
    const m = steps.find((s) => s.key.startsWith('level-')).order.manifest;
    const H = m.entities.filter((e) => e.id.startsWith('carriers-')), T = m.entities.filter((e) => e.id.startsWith('screen-'));
    expect(H.length).toBe(3);
    for (const h of H) { expect(h.rule.missiles).toMatchObject({ impact: OPERATION.units.hammer.missiles.impact }); expect(h.weapon).toBeUndefined(); }
    const mid = (L) => L.reduce((a, e) => a + e.transform.pos[1], 0) / L.length;
    expect(mid(H)).toBeGreaterThan(mid(T) + 80);
  });

  it('the Shield Line stands its walkers behind their shields, raised again after a break', () => {
    const id = 'shield-line', steps = runSteps({ ...W(), levels: { [id]: W().levels[id] }, start: id }, { ref: 'wom' });
    const m = steps.find((s) => s.key.startsWith('level-')).order.manifest;
    const B = m.entities.filter((e) => e.id.startsWith('line-'));
    expect(B.length).toBe(3);
    for (const b of B) { expect(b.body.shield).toEqual(OPERATION.units.bastion.shield); expect(b.rule.shieldRaise).toBe(OPERATION.units.bastion.shieldRaise); }
  });

  it('the Jackal Pack stands MTs: smaller frames off their shelf, less armour, the heavy one held till the pack is down', () => {
    const id = 'jackal-pack', steps = runSteps({ ...W(), levels: { [id]: W().levels[id] }, start: id }, { ref: 'wom' });
    const m = steps.find((s) => s.key.startsWith('level-')).order.manifest;
    const J = m.entities.filter((e) => e.id.startsWith('pack-')), R = m.entities.find((e) => e.id === 'rhino'), T = MTS.jackal;
    expect(J.length).toBe(3);
    expect(J[0].rule.type).toBe('frame');
    expect(J[0].body.hp).toBe(Math.round(assembleFrame(T.build).ap * T.ap));
    expect(m.figures[J[0].body.figure].assault).toMatchObject({ scale: T.scale, palette: T.palette });
    expect(J[0].rule.eyeH).toBeCloseTo((assembleFrame(T.build).move.height + 2) * T.scale, 1);
    expect(R.dormant).toBe(true);
    expect(R.rule.slots.backR.handling).toBe('brace');
    expect(() => readOperation({ groups: [{ id: 'a', kind: 'tank', mt: 'jackal', at: [0, 0] }], tasks: [{ down: 'a' }] })).toThrow(/mt is a frame's/);
  });

  it('the path ladders up to an ace: its own build and paint, more armour, its phases on its mind, its reserve held back', () => {
    const id = 'vermilion', steps = runSteps({ ...W(), levels: { [id]: W().levels[id] }, start: id }, { ref: 'wom' });
    const m = steps.find((s) => s.key.startsWith('level-')).order.manifest;
    const ace = m.entities.find((e) => e.ace), V = ACES[id];
    expect(ace.ace).toEqual({ id, name: V.name });
    expect(ace.rule.mind.phases.map((p) => p.style)).toEqual(V.phases.map((p) => p.style));
    expect(ace.body.hp).toBe(Math.round(assembleFrame(V.build).ap * V.ap));
    expect(m.figures[ace.body.figure].assault.palette).toBe(V.palette);
    const reserve = m.entities.filter((e) => e.id.startsWith('reserve-'));
    expect(reserve.length).toBeGreaterThan(0);
    expect(reserve.every((e) => e.dormant)).toBe(true);
    expect(() => readOperation({ groups: [{ id: 'a', kind: 'tank', ace: id, at: [0, 0] }], tasks: [{ down: 'a' }] })).toThrow(/ace is a frame's/);
  });

  it('an operation\'s tasks lower onto the objectives: its downs as clears of their groups, a reach on the ground', () => {
    const op = readOperation({ groups: [{ id: 'a', kind: 'turret', count: 2, at: [0, 0.2] }, { id: 'b', kind: 'frame', at: [0, 0.6] }], tasks: [{ down: 'a' }, { down: 'b' }, { reach: [0.3, 0.5] }] });
    const ends = { spawn: [0, -300, 0], ground: () => 12, frame: { half: 600 } };
    const [O] = operationMechanics(op, ends);
    expect(O.tasks.map((t) => t.kind)).toEqual(['clear', 'clear', 'reach']);
    expect(O.tasks[0].foes).toEqual(['a-1', 'a-2']);
    expect(O.tasks[1].foes).toEqual(['b']);
    expect(O.tasks[2].at).toEqual([180, 300, 12]);
    expect(() => readOperation({ groups: [{ id: 'a', kind: 'dragon', at: [0, 0] }], tasks: [{ down: 'a' }] })).toThrow(/kind is one of turret, tank, walker, .*frame/);
  });

  it('is reached from words by both doors: the producer\'s rail and the sentence door\'s starter', () => {
    expect(nearestRails('an armored core style mech game')[0].id).toBe('warlords-of-mars');
    const C = composeGameworld({ prompt: 'an armored core style mech game', seed: 1 });
    expect(C.rail).toEqual({ from: 'warlords-of-mars', size: 'designed' });
    expect(C.intent).toEqual({ from: 'mech-action' });
    const L = pitchStart({ id: 'w', rail: { from: 'warlords-of-mars', size: 'designed', locked: true } });
    expect(L.laid.by).toBe('warlords-of-mars');
    expect(L.laid.levels).toEqual(CAMPAIGN_LEVELS.map(([id]) => id));
  });

  it("the rail's starter is its campaign, Warlords of Mars: the Survey, the Escort, Bloomquarry, then X2-A78, linked, in the game's own look", () => {
    const W = warlordsOfMarsStart({}).world, G = readGameworld({ id: 'wom', ...W });
    expect(W.name).toBe('Warlords of Mars');
    expect(Object.keys(G.levels)).toEqual(['survey', 'escort', 'bloomquarry', 'prospect']);
    expect(W.start).toBe('survey');
    expect(W.links).toEqual([{ from: 'survey', to: 'escort' }, { from: 'escort', to: 'bloomquarry' }, { from: 'bloomquarry', to: 'prospect' }]);
    expect(W.ui.theme.name).toBe('Field');
    // (none of the operations on Mars: those are their own starter's)
    expect(OPERATIONS.some((o) => W.levels[o.id])).toBe(false);
    expect(Object.keys(warlordsOperationsStart({}).world.levels)).toEqual(OPERATIONS.map((o) => o.id));
    // (the creator's own words win; a shorter campaign is its first levels)
    expect(warlordsOfMarsStart({ name: 'Mine' }).world.name).toBe('Mine');
    expect(Object.keys(warlordsOfMarsStart({}, { levels: 1 }).world.levels)).toEqual(['survey']);
    // (the captain heard on the comms by his portrait, a still, not a figure on the page)
    expect(W.levels.escort.goal.operation.script.speakers.quattro.portrait).toMatch(/^data:image\/jpeg;base64,/);
    expect(W.levels.escort.goal.operation.crew).toBeUndefined();
  });

  it('docks at Bloomquarry with no fight: the docking first, then the hangar with the yard\'s shop; the chapters before it pay', () => {
    const W = warlordsOfMarsStart({}).world;
    expect(W.levels.survey.goal.operation.pay).toBeGreaterThan(0);
    expect(W.levels.escort.goal.operation.pay).toBeGreaterThan(0);
    const one = { id: 'wom', ...W, start: 'bloomquarry', levels: { bloomquarry: W.levels.bloomquarry }, links: [] };
    const m = runSteps(one, { ref: 'wom' }).find((s) => s.key.startsWith('level-')).order.manifest, P = m.entities.find((e) => e.pilotable);
    // (no fight: no foe on the field, its tasks the docking's end and the pilot going out of the hangar)
    expect(m.entities.some((e) => e.team === 'foes')).toBe(false);
    expect(m.game.mechanics.find((x) => x.kind === 'objectives').tasks.map((t) => t.act ?? t.on ?? t.kind)).toHaveLength(2);
    expect(JSON.stringify(m.game.mechanics)).toContain('garage:sortie');
    // (the hangar opens once the docking is over; its shop sells what the pilot does not have, each at its price)
    expect(P.rule.garage.after).toBe('scene-end:dock');
    for (const [id, price] of Object.entries(P.rule.garage.shop)) { expect(P.rule.garage.owned).not.toContain(id); expect(price).toBe(partPrice(id)); }
    expect(m.game.consumes).toEqual(expect.arrayContaining([{ slice: WALLET_SLICE }]));
    // (the yard's machines stood for the scene: the driver, the cradle, the Iron Rose)
    for (const id of ['driver', 'cradle', 'rose']) expect(m.entities.some((e) => e.id === id)).toBe(true);
  });

  it('X2-A78 opens on a real briefing that knows the refinery and its reported escort, never its guns; the refinery goes into fortress mode', () => {
    const W = warlordsOfMarsStart({}).world;
    const one = { id: 'wom', ...W, start: 'prospect', levels: { prospect: W.levels.prospect }, links: [] };
    const B = operationBriefingData(readGameworld(one), 'prospect'), shown = B.things.map((t) => t.id);
    expect(shown).toEqual(expect.arrayContaining(['pickets', 'crawlers', 'jackals', 'refinery-cells']));
    expect(shown).not.toContain('refinery-guns');
    expect(shown).not.toContain('wasps');
    expect(B.things.find((t) => t.id === 'refinery-cells').name).toBe('Mobile refinery');
    const m = runSteps(one, { ref: 'wom' }).find((s) => s.key.startsWith('level-')).order.manifest;
    expect(m.briefing.data.steps.length).toBe(W.levels.prospect.goal.operation.briefing.steps.length);
    // (its fortress mode: shell, guns and cells asleep on the hull till the task it wakes with)
    const asleep = m.entities.filter((e) => /^refinery-/.test(e.id) && e.dormant).map((e) => e.id);
    expect(asleep).toContain('refinery-shell');
    expect(asleep.filter((id) => id.includes('-gun-')).length).toBeGreaterThan(0);
    expect(asleep.filter((id) => id.includes('-cell-')).length).toBeGreaterThan(0);
    expect(m.entities.find((e) => e.id === 'refinery').overfield.alt).toBe(0);
  });

  it('opens on its front: its title and a start menu, start playing the chapters in order and nothing loaded before it', () => {
    const W = warlordsOfMarsStart({}).world;
    expect(W.front).toEqual(CAMPAIGN_FRONT);
    // (the shell's flow: the title first, its start the first chapter; a level won goes on to the result and its next)
    const F = defaultFlow({ front: W.front, levels: Object.keys(W.levels), links: W.links });
    expect(F.start ?? Object.keys(F.steps)[0]).toBe('title');
    expect(F.steps.title.on.play).toBe('$first');
    expect(F.steps.title.on.levels).toBe('levels');                               // (a chapter picked alone)
    expect(F.steps.result.on.next).toBe('$next');
  });

  it('its screens play the hangar: a run mints the frames\' Bay Nine as the game\'s menu music; its levels their own loops', () => {
    const W = warlordsOfMarsStart({}).world, steps = runSteps({ id: 'wom', ...W }, { ref: 'wom' });
    const cue = steps.find((s) => s.key === 'cue-menu');
    expect(cue.order.composition.parts).toEqual(FRAME_TRACKS.hangar.parts);
    // (the game names it: its screens' score)
    expect(JSON.stringify(steps.find((s) => s.key === 'game').order)).toContain(`"menu":"${cue.ref}"`);
    expect(W.levels.escort.goal.operation.score).toEqual({ explore: 'basalt', combat: 'overdrive' });
  });
});

it('carries Survey direction, crew finishes and a pre-claim field through the starter', () => {
  const W = warlordsOfMarsStart({}, { levels: 1 }).world;
  const op = W.levels.survey.goal.operation;
  expect(op.tasks.filter(t => t.scan).map(t => t.seconds)).toEqual([10, 10, 10]);
  const m = runSteps({ id: 'wom', ...W }, { ref: 'wom' }).find(s => s.key.startsWith('level-')).order.manifest;
  expect(m.camera).toMatchObject({ frameDirection: 'cinematic', surveyIntro: true });
  expect(m.entities[0].rule.slots.backR).toMatchObject({kind:'cutter',burn:4,vent:3});
  expect(m.entities[0].rule.slots.backL).toBeUndefined();
  expect(m.figures['frame-ally-cole'].assault).toMatchObject({ palette: 'signal', profile: 'command', wear: 'battered' });
  expect(m.entities.filter(e => /^candle/.test(e.id) && e.dormant)).toHaveLength(2);
  expect(m.play.scenes.find(s => s.id === 'opening').beats.filter(b => b.wait).map(b => b.wait)).toEqual([3, 19]);
  expect(() => readOperation({ ...op, allies: [{ ...op.allies[0], wear: 'unknown' }] })).toThrow(/wear/);
});
