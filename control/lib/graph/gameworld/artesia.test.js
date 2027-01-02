// CERES (gameworld/artesia.js): the world of Fable of Artesia, the rail's game, a megaworld chain of regions, each its own light,
// each opened by the shard freed from the dragon of the one before.
import { describe, it, expect } from 'vitest';
import { CERES, REGIONS, REGION_IDS, REGION_PLAINS, regionLevel, regionCube, ceresWorld, dragonKind, APPROACH, RAMBA, CERES_STORY, CERES_QUESTS, CERES_OPENING, CERES_FOLK, ceresApproach, COAST_COVE, CERES_ERA, CERES_BAND, CERES_ELITE, islandFolk, ceresIsland, CERES_ISLAND, CERES_SLICE } from './artesia.js';
import { DRAGONS } from '../boss/dragons.js';
import { readGameworld } from './world.js';
import { megaworldLaws, stampMegaworld } from './megaworld.js';
import { pitchStart } from './pitch-start.js';
import { castingCall } from './foe-casting.js';
import { gameworldBibleHtml } from './bible-html.js';
import { lairStage } from './lair.js';
import { stageLevelOrder, gameStore, gameStages, stageEnds, stageSpots, stageLane } from './levels.js';
import { bindStory, readGameQuests } from './story.js';
import { stageFolk, placeSidequests } from './folk-cast.js';
import { runSteps } from './runner.js';
import { gridEnds } from '../level/grid-ends.js';
import { guideOf } from '../level/guide.js';
import { levelGrid } from '../level/map-sketch.js';
import { buildGameStoreKernel } from '../game/store-kernel.js';
import { mergeContract } from '../game/level-synth.js';
import { readHour } from '../era/geocube-hours.js';

describe('the land of Ceres', () => {
  it('its regions a chain: each its own hour, each but the last a dragon of the shelf and its shard, the last its capital', () => {
    expect(new Set(REGION_IDS).size).toBe(REGIONS.length);
    expect(new Set(REGIONS.map((R) => R.hour)).size).toBe(REGIONS.length);
    for (const R of REGIONS) { expect(() => readHour(R.hour)).not.toThrow(); expect(R.blocks).toHaveLength(5 + REGION_PLAINS); }
    for (const R of REGIONS.slice(0, -1)) { expect(DRAGONS[R.dragon], R.id).toBeTruthy(); expect(R.shard).toBeTruthy(); }
    expect(REGIONS.at(-1).name).toBe(CERES.capital);
  });
  it('a region is a world map: its blocks named, lit at its hour, every block moved by its shift, its climax its dragon; none teaches (the approach does)', () => {
    const [R0, R1] = REGIONS, L0 = regionLevel(R0, 0), L1 = regionLevel(R1, 1);
    expect(L0.name).toBe(R0.name); expect(L0.style).toEqual({ hour: R0.hour });
    const K = L1.glyphs.plan.key;
    expect(L1.glyphs.plan.route.map((S) => K[S].name)).toEqual([...R1.blocks]);
    // (its own cube: the world's, its land and its palette moved; a world with no cube, none)
    const geo = { from: 'island-noon', palette: { seed: 3 } }, C = regionLevel(R1, 1, { geocube: geo }).style.geocube;
    expect(C).toEqual({ ...geo, ...(R1.biocube ? { biocube: R1.biocube } : {}), ...(R1.snow ? { snow: R1.snow } : {}), palette: { seed: 3, shift: { ...R1.shift } } });
    expect(regionCube('island-noon', R1)).toMatchObject({ from: 'island-noon' });
    expect(regionCube('island-noon', R1).palette).toBeUndefined();
    expect(regionCube(undefined, R1)).toBeNull();
    const snowy = REGIONS.find((R) => R.snow);
    if (snowy) expect(regionCube(geo, snowy).snow).toBe(snowy.snow);
    const climax = (L) => L.glyphs.sketch.scenario.beats.find((b) => b.kind === 'climax');
    expect(climax(L1).foes).toEqual({ [dragonKind(R1.dragon)]: 1 });
    for (const L of [L0, L1]) expect(L.glyphs.sketch.scenario.beats.some((b) => b.teach)).toBe(false);
  });
  it('the world laid as Ceres: the approach then its regions its levels, a chain whose every way into a region past the first waits on the shard freed before it; the creator\'s keys kept', () => {
    const W = ceresWorld({ id: 'c', name: 'Theirs', seed: 4, levels: { old: { name: 'old' } }, links: [{ from: 'old', to: 'old' }] });
    expect(Object.keys(W.levels)).toEqual([APPROACH.id, ...REGION_IDS]);
    expect(W).toMatchObject({ name: 'Theirs', seed: 4, start: APPROACH.id, topology: 'interconnected' });
    expect(W.links).toHaveLength(REGIONS.length);
    expect(W.links[0]).toMatchObject({ from: APPROACH.id, to: REGION_IDS[0], kind: 'road' });
    expect(W.links[0].key).toBeUndefined();
    W.links.slice(1).forEach((l, i) => expect(l).toMatchObject({ from: REGION_IDS[i], to: REGION_IDS[i + 1], kind: 'gate', key: REGIONS[i].shard, keyAt: REGION_IDS[i] }));
    // (a world with no people of its own gets no cast, so no story)
    expect(W.characters).toBeUndefined(); expect(W.story).toBeUndefined();
    for (const l of megaworldLaws(W.megaworld)) expect(l.ok, l.says).toBe(true);
  });
  it('laid from the rail: the composed Artesia, its one map the regions; each dragon cast on its region\'s climax', () => {
    const P = pitchStart({ id: 'g', name: 'Ceres', rail: { from: 'fable-of-artesia', locked: true } });
    expect(P.laid).toMatchObject({ levels: [APPROACH.id, ...REGION_IDS] });
    expect(P.world.feel).toBe('fable-of-artesia');
    expect(readGameworld(P.world).ids).toEqual([APPROACH.id, ...REGION_IDS]);
    // (the rail's start comes cast, its casting call's patch written: the foes, each level's stand and its beats)
    expect(castingCall(P.world)).toBeNull();
    const C = { foes: P.world.foes, levels: Object.fromEntries(Object.entries(P.world.levels).map(([id, L]) => [id, L.foes])) };
    for (const R of REGIONS.slice(0, -1)) {
      expect(C.foes[dragonKind(R.dragon)]).toMatchObject({ rank: 'boss', dragon: R.dragon });
      expect(C.levels[R.id].from).toContain(dragonKind(R.dragon));
    }
    // (the capital's climax the family's own boss: the hydra)
    expect(C.foes.boss.vehicle).toBe('hydra');
    // (THE BAND'S VARIATIONS: its own blow and its own walk each, its roles walking their own way)
    expect(C.foes['goblin-spear']).toMatchObject({ class: 'pursuer', attack: 'thrust', walk: 'march' });
    expect(C.foes['goblin-shield']).toMatchObject({ class: 'guard', attack: 'bash', walk: 'march' });
    expect(C.foes['goblin-shield'].skin.gear.left.item).toBe('shield');
    expect(C.foes['orc-stomper']).toMatchObject({ attack: 'maul', also: 'stomp', walk: 'lumber' });
    // (the casting call would make the elite a lurker, an opportunist's mind against a hero that plays strings; Ceres pins its
    // own, the orc captain who patrols and mauls, CERES_ELITE)
    expect([C.foes.grunt.walk, C.foes.elite.class, C.foes.elite.walk]).toEqual(['skitter', 'patrol', 'march']);
    // (each region meets its own kinds: the roster's count runs on from map to map)
    const met = (id) => new Set((P.world.levels[id]?.glyphs?.sketch?.scenario?.beats ?? []).flatMap((b) => Object.keys(b?.foes ?? {})));
    const [a, b] = [met(REGIONS[0].id), met(REGIONS[1].id)];
    expect([...a].some((k) => !b.has(k) && !['grunt', 'harrier', 'elite'].includes(k))).toBe(true);
    // THE BIBLE'S STORY AND REGIONS: the premise, then a card a region in the order played, each its light, its land, its
    // dragon by name, its shard, the key its way in waits on, its plan; the atlas a link away
    const W = P.world;
    const html = gameworldBibleHtml(W), part = html.slice(html.indexOf('id="regions"'), html.indexOf('id="civilizations"'));
    expect(html).toContain('<a href="#regions">Regions</a>');
    expect(part).toContain(CERES.premise.slice(0, 40));
    expect(part.match(/<article class="card">/g)).toHaveLength(REGIONS.length + 1);
    for (const R of REGIONS) expect(part).toContain(R.name);
    expect(part).toContain(DRAGONS[REGIONS[0].dragon].name);
    expect(part).toContain(`shut until the ${REGIONS[0].shard.replace(/-/g, ' ')} is held`);
    expect(part).toContain('the hydra');
    expect(part).toContain('href="?book=atlas"');
    // (a world with no chain has no such section)
    expect(gameworldBibleHtml({ ...W, megaworld: undefined, links: [] })).not.toContain('id="regions"');
  }, 60_000);
  it('a lair grants the keys its ways keep there as its boss is brought down; one that keeps none, as it was', () => {
    const G = readGameworld({ id: 'l', foes: { grunt: { class: 'brute' }, boss: { class: 'brute', rank: 'boss', dragon: REGIONS[0].dragon } }, levels: { a: { name: 'a', walk: { nodes: { a: { trail: true } } } } } });
    const S = lairStage('a', 1, { kind: 'boss', beat: 'climax' }, G);
    const keyed = stageLevelOrder(G, S, { ref: 'lair', heroRef: 'hero', map: { on: [], back: [], keys: [REGIONS[0].shard], powers: [] } }).args.manifest.game;
    expect(keyed.wins).toEqual([{ type: 'grant', slice: 'bag', item: REGIONS[0].shard, count: 1 }]);
    expect(keyed.produces.events).toContainEqual({ type: 'grant', slice: 'bag' });
    const plain = stageLevelOrder(G, S, { ref: 'lair', heroRef: 'hero' }).args.manifest.game;
    expect(plain.wins).toBeUndefined(); expect(plain.produces).toBeUndefined();
  });
});

describe('one palette for Ceres', () => {
  it('every region on the world\'s seed, its own shift over it: a seed already stamped kept, else settled from the world\'s', () => {
    const geo = { from: 'island-noon', palette: { intent: 'x' } };
    const W = ceresWorld({ seed: 7, style: { geocube: geo } }), seed = W.style.geocube.palette.seed;
    expect(Number.isInteger(seed)).toBe(true);
    expect(ceresWorld({ seed: 7, style: { geocube: geo } }).style.geocube.palette.seed).toBe(seed);
    for (const R of REGIONS) expect(W.levels[R.id].style.geocube.palette).toEqual({ intent: 'x', seed, shift: { ...R.shift } });
    const kept = ceresWorld({ seed: 7, style: { geocube: { ...geo, palette: { ...geo.palette, seed: 42 } } } });
    expect(kept.levels[REGIONS[0].id].style.geocube.palette.seed).toBe(42);
  });
});

import { withGeocube } from '../era/geocube.js';
describe('a region under snow (Letzo\'s)', () => {
  it('a map\'s tile under a snowy cube carries its snow onto its polygon land; under a cube with none, none', () => {
    const snowy = withGeocube({ kind: 'stage', geocube: { from: 'island-noon', snow: 'cover' }, tile: { r: 0, c: 0 } });
    expect(snowy.snow).toBe('cover'); expect(snowy.shading).toBeTruthy();
    expect(withGeocube({ kind: 'stage', geocube: 'island-noon', tile: { r: 0, c: 0 } }).snow).toBeUndefined();
  });
});

describe('the crossing from a freed dragon\'s lair to the next region', () => {
  it('on the store: shut before the dragon is down, the lair\'s win puts its shard in the bag, and the way on opens', () => {
    const W = ceresWorld({ id: 'c', seed: 3 }), K = buildGameStoreKernel(), schema = gameStore(W);
    expect(schema.slices.some((s) => s.name === 'bag' && s.kind === 'inventory')).toBe(true);
    const link = W.links.find((l) => l.key), gate = { has: link.key, slice: 'bag' };
    const G = readGameworld({ id: 'l', foes: { grunt: { class: 'brute' }, boss: { class: 'brute', rank: 'boss', dragon: REGIONS[0].dragon } }, levels: { a: { name: 'a', walk: { nodes: { a: { trail: true } } } } } });
    const game = stageLevelOrder(G, lairStage('a', 1, { kind: 'boss', beat: 'climax' }, G), { ref: 'lair', heroRef: 'hero', map: { on: [], back: [], keys: [link.key], powers: [] } }).args.manifest.game;
    const contract = mergeContract(game, { produces: [] }), state0 = K.createStore(schema);
    expect(K.evalGate(schema, state0, gate)).toBe(false);
    const out = K.applyOutcome(schema, state0, contract, { contractVersion: K.CONTRACT_VERSION, levelRef: 'lair', seed: 1, result: 'success', events: game.wins });
    expect(out.ok, (out.errors ?? []).join('; ')).toBe(true);
    expect(K.evalGate(schema, out.state, gate)).toBe(true);
  });
});

// THE APPROACH (artesia.js APPROACH, world-map.js approachLevel): the game's first page, one block, a lesson a step.
// Artesia comes ashore in the cove (the controls taught), climbs the cut to the crest, casts off her cloak at the goblins'
// camp (the first fight taught) and goes on to the harbour village; her first order of business, the quest from the
// start, is to free Ramba
describe('the approach', () => {
  const L = ceresApproach({ geocube: { from: 'island-noon', palette: { seed: 3 } } }), lv = { grid: { tile: L.glyphs.tile, plan: L.glyphs.plan, segments: L.glyphs.segments }, sketch: L.glyphs.sketch, play: L.glyphs.play };
  it('one block walked, in its region\'s light: ashore in the cove, the crest, the ambush walked into, the road on', () => {
    const R0 = REGIONS.find((R) => R.id === APPROACH.region);
    expect(L.glyphs.plan.route).toHaveLength(1);
    // (she comes home on foot: no horse on the road, Seimos met later on the plains)
    expect(L.glyphs.plan.key.A).toMatchObject({ name: APPROACH.name });
    expect(L.glyphs.plan.key.A.ride).toBeUndefined();
    expect(L.style).toMatchObject({ hour: R0.hour, geocube: { biocube: R0.biocube } });
    // (its trees the realistic crown, fewer and fuller, the crest's view of the smoke open)
    expect(L.glyphs.crowns).toBe('realistic');
    const E = gridEnds(lv), G = guideOf(lv, levelGrid(lv));
    expect(G.lessons.map((x) => x.fact)).toEqual(['move', 'look', 'jump', 'sprint']);
    expect(G.steps.map((x) => x.id)).toEqual(['crest', 'ambush', 'ambush-rest', 'road-on']);
    expect(G.steps.at(-1).say).toBe(`On to ${REGIONS[0].blocks[0]}`);
    // (the fights shown as where they are, never as what waits there: the HUD spoils no ambush)
    expect(G.steps.slice(1, 3).map((x) => x.say)).toEqual(['The coast road', 'The coast road']);
    // (the cove written: the ways and heights as COAST_COVE says, the arrival set out facing the crest, the jump's rock
    // on the cove floor)
    expect(L.glyphs.segments.A.rows).toEqual([...COAST_COVE.rows]);
    expect(L.glyphs.sketch.segments.A.height).toEqual([...COAST_COVE.height]);
    expect(L.glyphs.sketch.scenario.beats[0].faces).toBe('crest');
    expect(L.glyphs.play.A.pieces[0]).toMatchObject({ kind: 'obstacle', of: 'ledge' });
    // (the smoke: the goblins' campfire at the ambush, its crates spilled round it, all of the ambush's beat)
    const camp = L.glyphs.play.A.pieces.filter((p) => p.beat === 'ambush');
    expect(camp.filter((p) => p.kind === 'marker').map((p) => p.of)).toEqual(['campfire']);
    expect(camp.filter((p) => p.of === 'crate').length).toBeGreaterThanOrEqual(2);
    // (the ambush is a place a story stands its people at, on the road below the crest, far up the way from the beach
    // and out of sight of it: she walks into it)
    const H = (t) => +COAST_COVE.height[t[0]].split(' ')[t[1]], spawnTile = [2, 0];
    expect(H(COAST_COVE.crest) - H(spawnTile)).toBe(3);   // (9 m over the beach)
    const ambush = stageSpots(E).find((x) => x.id === 'ambush');
    expect(ambush.at[0] - E.spawn[0]).toBeGreaterThan(50);
    expect(ambush.at[0]).toBeLessThan(E.exit[0]);
  });

  it('the cove is closed: from the beach the only way up is the cut, a step a tile, to the crest', () => {
    const rows = COAST_COVE.rows.map((r) => r.split(' ')), hs = COAST_COVE.height.map((r) => r.split(' ').map(Number)), n = rows.length;
    // (ground walked: any tile not water; a step is one height at most between neighbours, more a scarp)
    const seen = new Set(['2,0']), todo = [[2, 0]];
    while (todo.length) {
      const [r, c] = todo.pop();
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const R = r + dr, C = c + dc;
        if (R < 0 || C < 0 || R >= n || C >= n || rows[R][C] === '~' || seen.has(`${R},${C}`) || Math.abs(hs[R][C] - hs[r][c]) > 1) continue;
        seen.add(`${R},${C}`); todo.push([R, C]);
      }
    }
    // (the cove's floor at the beach's height; every tile reached above it is reached by the cut, [1,1])
    const cove = [...seen].filter((k) => hs[k.split(',')[0]][k.split(',')[1]] === 0);
    expect(cove.sort()).toEqual(['2,0', '2,1', '3,1', '4,1']);
    // (the one step up out of it is onto the cut: every other edge of the cove floor is water or a scarp)
    const ups = [];
    for (const k of cove) { const [r, c] = k.split(',').map(Number); for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const R = r + dr, C = c + dc; if (R >= 0 && C >= 0 && R < n && C < n && rows[R][C] !== '~' && hs[R][C] === 1) ups.push(`${R},${C}`); } }
    expect(ups).toEqual(['1,1']);
    expect(seen.has('1,1') && seen.has(COAST_COVE.crest.join())).toBe(true);
    // (every way tile is reached: the walk goes beach, cut, crest, road, ambush, way on)
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (rows[r][c] === '#') expect(seen.has(`${r},${c}`), `${r},${c}`).toBe(true);
  });

  it('its story: the opening, the cloak cast off at the camp, the quest to free Ramba from the start, done where the ruins\' captain falls; Rhayu in no cast', () => {
    const P = pitchStart({ id: 'g', name: 'Ceres', rail: { from: 'fable-of-artesia', locked: true } }), W = P.world;
    expect(W.characters.cast.rhayu).toBeUndefined();
    expect(Object.keys(W.characters.cast)).toEqual(expect.arrayContaining(['casval', 'olric', 'ramba', 'amara']));
    expect(W.story).toEqual(CERES_STORY); expect(W.quests).toEqual(CERES_QUESTS);
    const G = readGameworld(W);
    expect(() => readGameQuests(W.quests, W.story)).not.toThrow();
    const B = bindStory(G, gameStages(G), { layout: { stageEnds, stageSpots, stageLane } });
    expect(B.unplaced).toEqual([]);
    // (the quest on from the start, done when Ramba is freed: the flag his rescue sets)
    expect(CERES_QUESTS[0].starts).toBeUndefined();
    expect(B.unset).toEqual([]);
    // (the opening a slideshow: the flow's, bound to no stage; she returns from exile, her first order Ramba)
    expect(CERES_STORY[0]).toMatchObject({ when: { slot: 'opening' }, slides: CERES_OPENING });
    expect(CERES_OPENING.map((x) => x.say).join(' ')).toMatch(/returns from exile.*free Ramba/);
    // (no cloak in it: she is in her own outfit, and her silhouette, should she not be cut out, the guard's)
    expect(CERES_OPENING.map((x) => [x.plate.figure.kind, x.plate.figure.wear ?? null])).toEqual([['guard', null], ['guard', null]]);
    // (and Ramba freed where the drowned ruins' captain falls: on the shore road and the ruins' page, the zone's second)
    expect(B.bound).toEqual([
      { id: 'ramba-freed', level: REGIONS[0].id, node: 'B+C', place: 'gate-fight' },
    ]);
    const freed = B.byStage[`${REGIONS[0].id}/B+C`].scenes.find((x) => x.id === 'ramba-freed');
    expect(freed).toMatchObject({ when: { on: 'won:gate-fight' }, sets: [RAMBA.joins] });
    expect(freed.beats.filter((b) => b.line).map((b) => b.line.who)).toEqual(['ramba', 'ramba', 'ramba']);
    // (no cloak cast off on the way: she starts in her own outfit, so the approach has no moment)
    expect(B.byStage[`${APPROACH.id}/A`]?.scenes ?? []).toEqual([]);
    // (the creator's own story wins)
    expect(ceresWorld({ ...W, story: [], quests: [] }).story).toEqual([]);
  }, 60_000);

  it('its bands: goblins at a minion\'s health in the kit\'s strings, three and four on the coast road, two more in each of Lagoona\'s grunt fights', async () => {
    const W = pitchStart({ id: 'g', name: 'Ceres', rail: { from: 'fable-of-artesia', locked: true } }).world;
    const gob = Object.entries(W.foes).filter(([, e]) => e.skin?.people === 'goblin');
    expect(gob.length).toBeGreaterThan(0);
    for (const [id, e] of gob) expect(e.hp, id).toBe(CERES_BAND.hp);
    // (its elite pinned, whatever the casting call chooses: the orc captain with his spiked staff)
    expect(W.foes.elite).toEqual(CERES_ELITE);
    const fights = (id) => W.levels[id].glyphs.sketch.scenario.beats.filter((b) => b.foes).map((b) => b.foes.grunt ?? 0);
    expect(fights(APPROACH.id).slice(0, 2)).toEqual([...CERES_BAND.ambush]);
    // (each over the casting call's own count: the climax keeps its dragon alone)
    const own = (id) => W.levels[id].glyphs.sketch.scenario.beats.filter((b) => b.foes && !b.own).map((b) => b.foes.grunt ?? 0);
    expect(own(REGIONS[0].id).every((n) => n === 0 || n >= 3)).toBe(true);
    // (but the drowned ruins' captain as written: a mini-boss, the same orc, and his two, nothing joining them, no
    // family monster and no two more)
    const gate = W.levels[REGIONS[0].id].glyphs.sketch.scenario.beats.find((b) => b.id === 'gate-fight');
    expect([gate.foes, gate.own]).toEqual([{ captain: 1, grunt: 2 }, true]);
    expect(W.foes.captain).toEqual({ ...CERES_ELITE, rank: 'miniboss', lantern: RAMBA.glow.colour });
    expect(W.levels[REGIONS[0].id].foes.from).toContain('captain');
    const steps = runSteps(W, { ref: 'g' }), m = steps.find((x) => x.key === `level-${APPROACH.id}-0`).order.manifest;
    const g = m.entities.filter((e) => e.team === 'foes');
    expect([g.length, g.filter((e) => !e.dormant).length]).toEqual([CERES_BAND.ambush[0] + CERES_BAND.ambush[1], CERES_BAND.ambush[0]]);
    // (each at its health as the game plays it: armed with the room's kit, one whole string of it, the band's three cuts
    // on the kit's scale, over the genre's scaling)
    const { arsenalOfGame, foeHealth } = await import('./arsenal.js'), { genreHero } = await import('./hero-rows.js');
    expect([...new Set(g.map((e) => e.body.hp))]).toEqual([Math.round(foeHealth('minion', arsenalOfGame(W).arsenal) * (genreHero(W)?.foes?.hp ?? 1))]);
    // (a band: each wave a group, two pressing in at a time, each aware of her within 20 m whichever way it faces)
    for (const e of g) expect(e.rule).toMatchObject({ mind: { group: { attackers: CERES_BAND.band.attackers, shareSight: true } }, near: { r: CERES_BAND.band.aware, back: 0 } });
    expect([...new Set(g.map((e) => e.rule.mind.group.id))]).toEqual([`band-${APPROACH.id}-ambush`, `band-${APPROACH.id}-ambush-rest`]);
    // (a level whose foes write their own band keeps it; every other level of Ceres's with foes is a band)
    for (const [id, Lv] of Object.entries(W.levels)) if (Lv.foes !== undefined) expect(Lv.foes.band, id).toMatchObject(CERES_BAND.band);
  });
  it('its page: on foot in her own outfit, no fairy and no guard yet, the second wave asleep till its turn', () => {
    const P = pitchStart({ id: 'g', name: 'Ceres', rail: { from: 'fable-of-artesia', locked: true } }), W = P.world;
    const steps = runSteps(W, { ref: 'g' }), m = steps.find((x) => x.key === `level-${APPROACH.id}-0`).order.manifest;
    expect(m.mounts).toBeUndefined();
    // (its interface in the world's look with nothing laid over play: no vignette darkening the screen's edges)
    expect(W.ui.theme).toEqual({ from: 'world', overlay: 'none' });
    // (in her own outfit from the start, as she plays: no outfit worn home and cast off)
    const hero = m.entities.find((e) => e.pilotable);
    expect(hero.body.figure).toBe('hero-sheathed');
    expect(hero.rule.combat).toMatchObject({ drawn: 'hero', sheathed: 'hero-sheathed' });
    expect(hero.wears).toBeUndefined();
    expect(m.events?.reactions?.filter((r) => r.on === 'flag:robe-off') ?? []).toEqual([]);
    // (no fairy on the road: Ramba joins once freed, and gives back her guard, the ward, held on his flag till then)
    expect(m.play.lights.find((l) => l.who === 'ramba')).toMatchObject({ joins: 'freed-ramba' });
    expect(hero.rule.guardHeld).toBe('flag-freed-ramba');
    expect(hero.rule.guardTint).toBe(RAMBA.glow.colour);   // (the ward his to give, its light his blue)
    expect(W.loadout).toEqual({ held: { guard: RAMBA.joins } });
    const rest = m.entities.filter((e) => e.dormant && /^foe-/.test(e.id)).map((e) => e.id);
    expect(rest).toHaveLength(CERES_BAND.ambush[1]);
    // (no moment waits on the fight's win now that Rhayu is parked: no win counted)
    expect((m.play.cues ?? []).some((c) => /^won-/.test(c.id))).toBe(false);
    expect(m.entities.some((e) => e.id === 'rhayu')).toBe(false);
    // (the region after it: no horse on its first page)
    // (a new game opens on the premise, a slideshow over it, then the coast road: its start screen's New Game, CERES_FRONT)
    const game = steps.find((x) => x.order?.flow?.steps?.opening).order;
    expect([game.flow.start, game.flow.steps.title.on.play]).toEqual(['attract', 'opening']);
    expect(game.flow.steps.opening).toMatchObject({ kind: 'cutscene', slides: [...CERES_OPENING] });
    // (its people the game's own, each settled to the figure the run makes of them: Artesia in her own outfit, cut out of
    // it when painted)
    const people = game.flow.steps.opening.slides.flatMap((x) => [x.plate?.figure, x.plate?.crystal]).filter((G) => G?.who);
    expect(people.map((G) => G.ref)).toEqual(people.map((G) => steps.find((st) => st.ref === G.ref)?.ref));
    expect(people.map((G) => G.ref.replace(/^g-/, ''))).toEqual(['hero-equipped', 'hero-equipped']);
    // (each stood on a stage built in 3D: the shore she lands on, the road home)
    expect(CERES_OPENING.map((x) => x.plate.stage ?? null)).toEqual(['shore', 'road']);
    const L0 = steps.find((x) => x.key === `level-${REGIONS[0].id}-0`).order.manifest;
    expect(L0.mounts).toBeUndefined();
    // (every map page its region's map on M and its radar, in the game's look, gameworld/city-map.js planMap)
    for (const [k, region] of [[`level-${APPROACH.id}-0`, APPROACH.id], [`level-${REGIONS[0].id}-0`, REGIONS[0].id]]) {
      const pm = steps.find((x) => x.key === k).order.manifest;
      // (and the player's pins on it, its region's, kept in the store's pins slice)
      expect(pm.mapUi).toMatchObject({ theme: expect.anything(), pins: region });
      expect(pm.game.mechanics).toContainEqual({ kind: 'pins', slice: 'pins' });
    }
    expect(gameStore(W).slices).toContainEqual({ name: 'pins', kind: 'flags' });
    // (the townsfolk: the harbour village's people at their doors with its errand; the demo goes from the ruins straight
    // on to the storm reef, so the lagoon town, its people and theirs are not on it, ISLAND_DEMO)
    expect(W.characters.folk).toEqual(islandFolk(CERES_FOLK, [REGIONS[0].id]));
    expect(W.characters.folk.named[`${REGIONS[0].id}/D`]).toBeUndefined();
    // (each region's errands in its own village and town, never all in the first towns alike: their `where`; the whole
    // island built, every region's; the slice the rail builds, its own, the rest waiting with their regions)
    const { slice: _slice, ...island } = W.megaworld;
    const G2 = readGameworld({ ...W, megaworld: island }), st2 = gameStages(G2), plans = st2.map((s) => stageFolk(G2, s));
    expect(placeSidequests(plans)).toEqual([]);
    const G3 = readGameworld(W), st3 = gameStages(G3);
    expect(placeSidequests(st3.map((s) => stageFolk(G3, s))).sort()).toEqual(CERES_FOLK.sidequests.filter((x) => !CERES_SLICE.includes(x.where)).map((x) => x.id).sort());
    for (const R of REGIONS) {
      const mine = W.characters.folk.sidequests.filter((x) => x.where === R.id).map((x) => x.id).sort();
      expect(mine.length, R.id).toBe(R.id === REGIONS[0].id ? 1 : 2);
      expect(st2.flatMap((s, i) => (s.level === R.id && plans[i]?.sidequests ? plans[i].sidequests.map((x) => x.id) : [])).sort()).toEqual(mine);
    }
    // (each region's people by name, its village (A) and its town (D, the island's dense regions: no plains before it): the names drifting west to east, the priest the
    // Amber Sister in every town, a named person's words their own, turning once the region's shard is held)
    const at = (level, node) => plans[st2.findIndex((s) => s.level === level && s.node === node)];
    const person = (P, role) => P.folk.people.find((x) => x.role === role);
    // (a name by the pole the person was rolled: he or she)
    const named = (P, role, he, she) => { const x = person(P, role); expect(x.name).toBe(x.sheet.facets.pole === 'female' ? she : he); return x; };
    named(at('lagoona', 'A'), 'elder', 'Old Gwil', 'Old Gwenna');
    // (the demo's Lagoona ends at the storm reef: no town there, ISLAND_DEMO; a town's people read in Khabar's)
    expect(at('lagoona', 'D')?.folk ?? null).toBeNull();
    const lt = at('khabar', 'D'), zarah = named(lt, 'keeper', 'Zahir', 'Zarah');
    expect(lt.say[zarah.path]).toEqual([{ if: { has: REGIONS.find((R) => R.id === 'khabar').shard }, say: expect.any(String) }, { say: expect.any(String) }]);
    const keeper = person(lt, 'priest');
    expect(keeper).toMatchObject({ recurring: 'amber-keeper', name: keeper.sheet.facets.pole === 'female' ? 'Sister Amberine' : 'Brother Amberin' });
    const tm = steps.find((x) => x.key === `level-${REGIONS[0].id}-0`).order.manifest;
    expect(tm.entities.filter((e) => /^folk-/.test(e.id)).length).toBeGreaterThan(3);
    expect(tm.play.quests.map((q) => q.name)).toContain('The harbour beacon');
    // (the lagoon town's errand waits with its town, off the demo's route)
    expect(steps.filter((x) => x.key.startsWith(`level-${REGIONS[0].id}-`)).flatMap((x) => x.order?.manifest?.play?.quests ?? []).map((q) => q.name)).not.toContain('A blade for the temple');
    expect(L0.entities.some((e) => e.id === 'rhayu')).toBe(false);
  }, 120_000);

  it('is built as its slice: the coast road and Lagoona played to the dragon, the rest of the island on their horizons', () => {
    const W = pitchStart({ id: 'g', name: 'Ceres', rail: { from: 'fable-of-artesia', locked: true } }).world;
    expect(W.megaworld.slice).toEqual([...CERES_SLICE]);
    expect(megaworldLaws(W.megaworld).find((l) => l.law === 'slice').says).toMatch(/coast-road, lagoona built.*athlan, letzo, khabar, imperial-city on the horizon only/);
    const { slice: _s, ...island } = W.megaworld, whole = stampMegaworld({ ...W, megaworld: island });
    const cut = gameStages(W), all = gameStages(whole);
    expect([...new Set(cut.map((s) => s.level))]).toEqual([...CERES_SLICE]);
    // (each built page's horizon the same as the whole island's: the zones not built still stand on it, read from their words)
    const sky = (st) => st.map((s) => JSON.stringify(s.manifest.level?.backdrop?.slots ?? s.manifest.trail?.backdrop?.slots ?? null));
    expect(sky(cut)).toEqual(sky(all.filter((s) => CERES_SLICE.includes(s.level))));
    // (the citadel on every built page's sky, its mountain the island's highest)
    for (const s of cut.filter((x) => x.section === 'map')) expect((s.manifest.level.backdrop?.slots ?? []).map((x) => x.zone), `${s.level} ${s.node}`).toContain('imperial-city');
    // (its end the storm drake's lair; the shard freed there still found, the way it opens not built)
    const steps = runSteps(W, { ref: 'g' }), game = steps.find((x) => x.key === 'game').order;
    expect(game.final).toBe(steps.find((x) => x.key === `level-${REGIONS[0].id}-${cut.filter((s) => s.level === REGIONS[0].id).length - 1}`).ref);
    expect(cut.at(-1)).toMatchObject({ level: REGIONS[0].id, section: 'lair' });
    expect(steps.some((x) => /^level-(athlan|letzo|khabar|imperial-city)/.test(x.key))).toBe(false);
    // (the skins its shards cannot reach in the slice are not made: only the storm shard's, the parade and the exile)
    expect(game.wardrobe.map((x) => x.id)).toEqual(Object.keys(W.characters.hero.wardrobe).filter((id) => { const h = W.characters.hero.wardrobe[id].unlock?.has; return !h || h === REGIONS[0].shard; }));
    expect(steps.filter((x) => /-skin-(pilgrim|frostguard|sandrunner)$/.test(x.key))).toEqual([]);
    // (on every page her run, walk and sprint are fitted to her own legs once her figure is built, player.js heroGaitFit)
    // (and every page, the lair's too, runs her at her feel's speeds on the held run: the library's sprint her run, aside and
    // her sprint, in a fight and out of one; the sprint held over the run, faster, on her stamina, never the run itself)
    const field = steps.find((k) => k.key === 'level-coast-road-0').order.manifest.entities.find((e) => e.id === 'hero').rule;
    for (const x of steps.filter((k) => /^level-/.test(k.key))) {
      const m = x.order.manifest, h = m.entities.find((e) => e.id === 'hero');
      expect(h.rule.gaitFit, x.key).toEqual({ reach: 1 });
      expect([h.rule.speed, h.rule.stamina, h.rule.boostSpeed], x.key).toEqual([field.speed, true, field.boostSpeed]);
      expect(m.figures[h.body.figure].clips, x.key).toMatchObject({ forward: 'Sprint_Loop', strafe: 'Sprint_Loop', sprint: 'Sprint_Loop' });
      expect(h.rule.runSprint, x.key).toBeUndefined();
      expect(h.rule.boostSpeed, x.key).toBeGreaterThan(h.rule.speed);
    }
  }, 120_000);
});

import { CASVAL, OLRIC, AMARA } from './artesia.js';
describe('Casval in Ceres\'s cast', () => {
  it('the prince is a cast member in the hero door\'s pages, read with the world; his sister\'s skin and the house\'s gold', () => {
    const W = ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', body: 'game' } } });
    expect(W.characters.cast.casval).toBe(CASVAL);
    expect(() => readGameworld(W)).not.toThrow();
    expect(CASVAL.looks.body.cast).toBe('male');
    expect(CASVAL.looks.underlayer.style.tones.Trim).toBe('#c9a24a');
    expect(CASVAL.looks.underlayer.pieces.map((p) => p.kind)).toEqual(expect.arrayContaining(['bands', 'placket', 'pauldron', 'belt']));
  });
});
describe('Olric in Ceres\'s cast', () => {
  it('the court mage is a cast member beside the prince: fully robed, the house\'s fleurs and gold, piped panels', () => {
    const W = ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', body: 'game' } } });
    expect(W.characters.cast.olric).toBe(OLRIC);
    expect(() => readGameworld(W)).not.toThrow();
    const U = OLRIC.looks.underlayer;
    expect(U.style.language.outer.hem).toBe('maxi');
    expect(U.style.tones.Trim).toBe(CASVAL.looks.underlayer.style.tones.Trim);
    expect(U.pieces.filter((p) => p.motif === 'fleur').map((p) => p.kind)).toEqual(expect.arrayContaining(['bands', 'belt']));
    expect(U.detail).toContainEqual({ prim: 'binding', role: 'panelEdge', group: 'Piping' });
    // (his bun tied in a ring of the house's gold: a hair piece coated in the trim's colour)
    expect(OLRIC.looks.hair.hair[1].shapes.carrots.map((c) => c.coat?.color)).toContain(U.style.tones.Trim);
  });
});
describe('Ramba in Ceres\'s cast', () => {
  it('the fairy is a cast member at a fairy\'s size on the light register: portly, moustached, winged', () => {
    const W = ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', body: 'game' } } });
    expect(W.characters.cast.ramba).toBe(RAMBA);
    expect(() => readGameworld(W)).not.toThrow();
    expect(RAMBA.looks.body.cast.build).toBe('chibi');
    expect(RAMBA.looks.body.tune.stature).toBeLessThan(0.5);
    expect(RAMBA.looks.body.register).toBe('lowpoly');
    expect(RAMBA.looks.hair.hair[1].moustache).toBeTruthy();
    expect(RAMBA.looks.underlayer.pieces.map((p) => p.kind)).toEqual(expect.arrayContaining(['wings', 'belt']));
    expect(RAMBA.looks.underlayer.pieces.find((p) => p.kind === 'belt')).toMatchObject({ painted: true });   // painted at the hips
  });
});
describe('Amara in Ceres\'s cast', () => {
  it('Artesia\'s own fairy beside Ramba: a girl of the chibi fairy folk on the light register, winged, her hair her own', () => {
    const W = ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', body: 'game' } } });
    expect(W.characters.cast.amara).toBe(AMARA);
    expect(() => readGameworld(W)).not.toThrow();
    expect(AMARA.looks.body.cast).toEqual({ pole: 'female', build: 'chibi' });
    expect(AMARA.looks.body.register).toBe(RAMBA.looks.body.register);
    expect(AMARA.looks.underlayer.pieces.map((p) => p.kind)).toContain('wings');
    expect(AMARA.looks.colour.palette.Hair).not.toBe(AMARA.looks.underlayer.style.tones.Bottom);   // her hair stands apart from her amber
  });
});
describe('Ceres fights as the practice room does', () => {
  it('its levels take the feel\'s kit, the room\'s arsenal (the cuts, the held spin, the ward), unless the creator writes one', async () => {
    const { arsenalOfGame } = await import('./arsenal.js');
    const W = ceresWorld({ id: 'c', seed: 2, feel: 'fable-of-artesia' }), A = arsenalOfGame(W);
    expect(W.arsenal).toBe('auto');
    expect(A).toMatchObject({ from: 'feel', template: 'fable-of-artesia' });
    const sword = A.arsenal.weapons[0];
    expect(sword.guard).toBe('ward');
    expect(JSON.stringify(sword)).toMatch(/spin/);
    expect(ceresWorld({ id: 'c', seed: 2, feel: 'fable-of-artesia', arsenal: false }).arsenal).toBe(false);
  });
});
describe('Ceres\'s look: its land in the seventh generation, its people anime as the sixth draws them', () => {
  it('its cube on gen-7 unless the creator names an era; its characters baked, unlined, unless the creator says', async () => {
    const { levelBaked } = await import('./runner.js');
    const W = ceresWorld({ id: 'c', seed: 2, style: { geocube: { from: 'island-noon', palette: { intent: 'x' } } }, characters: { direction: { tradition: 'anime', body: 'game' } } });
    expect(W.style.geocube.era).toBe(CERES_ERA);
    for (const R of REGIONS) expect(W.levels[R.id].style.geocube.era).toBe(CERES_ERA);
    expect(ceresWorld({ id: 'c', seed: 2, style: { geocube: 'island-noon' } }).style.geocube).toEqual({ from: 'island-noon', era: CERES_ERA });
    expect(ceresWorld({ id: 'c', seed: 2, style: { geocube: { from: 'island-noon', era: 'gen-6' } } }).style.geocube.era).toBe('gen-6');
    const G = readGameworld(W);
    expect(G.characters.direction).toMatchObject({ light: 'baked' });
    expect(G.characters.direction.outline).toBeUndefined();
    // (a level of it lights none of its bodies with the form's rig: castLight false; a world with the rig keeps none)
    const args = { manifest: { kind: 'map', entities: [] } };
    expect(levelBaked(G, args).manifest.castLight).toBe(false);
    expect(levelBaked(readGameworld(ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', light: 'rig' } } })), args)).toBe(args);
    expect(() => readGameworld(ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', light: 'flat' } } }))).toThrow(/direction\.light/);
  });
});
describe('Ceres drawn with no outline', () => {
  it('its characters carry no ink (the pastel look: the baked anime bodies on the form\'s land); the creator\'s own word inks them', async () => {
    const { OUTLINE } = await import('./characters.js');
    const W = ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', body: 'game' } } });
    expect(readGameworld(W).characters.direction.outline).toBeUndefined();
    const on = ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', body: 'game', outline: true } } });
    expect(readGameworld(on).characters.direction.outline).toEqual({ colour: OUTLINE.colour, width: OUTLINE.width });
    expect(() => readGameworld(ceresWorld({ id: 'c', seed: 2, characters: { direction: { tradition: 'anime', outline: { width: 1 } } } }))).toThrow(/direction\.outline\.width/);
  });
});

// SEEN, PINNED, GONE TO (CERES_SPOTS, a beat's `spot`): each goal of the slice named from afar before it is reached: the
// goblins' camp below the coast road's crest, the drowned ruins' captain and their top; the map's spots where they stand
describe('Ceres\'s places seen from afar', () => {
  it('the coast road\'s camp, the ruins\' captain and their top named on their beats, and on the map', async () => {
    const { CERES_SPOTS, spotted, islandRegionLevel } = await import('./artesia.js');
    const { planMap } = await import('./city-map.js');
    const spotsOf = (L) => Object.fromEntries(L.glyphs.sketch.scenario.beats.filter((b) => b.spot).map((b) => [b.id, b.spot]));
    expect(spotsOf(ceresApproach())).toEqual({ ...CERES_SPOTS[APPROACH.id] });
    const lagoona = islandRegionLevel(REGIONS[0]);
    expect(spotsOf(lagoona)).toEqual({ ...CERES_SPOTS[REGIONS[0].id] });
    // (none a secret's; each on the map, its tile's middle in the world's metres)
    expect(lagoona.glyphs.sketch.scenario.beats.filter((b) => b.spot).every((b) => b.tile && b.kind !== 'secret')).toBe(true);
    const M = planMap({ grid: { tile: lagoona.glyphs.tile, plan: lagoona.glyphs.plan, ...(lagoona.glyphs.segments ? { segments: lagoona.glyphs.segments } : {}) }, sketch: lagoona.glyphs.sketch });
    expect(M.spots.map((s) => s.label).sort()).toEqual(Object.values(CERES_SPOTS[REGIONS[0].id]).sort());
    // (a beat the level does not hold refused)
    expect(() => spotted(lagoona, { nowhere: 'x' })).toThrow(/no beat 'nowhere'/);
  });
  it('the harbour village tells of the captain\'s blue lantern, and that its light is gone once Ramba is freed', () => {
    const say = CERES_FOLK.named['lagoona/A'].townie.say;
    expect(say.at(-1).say).toMatch(/lantern that burns blue/);
    expect(say.find((p) => p.if?.flag === RAMBA.joins).say).toMatch(/blue light has gone out/);
  });
});

// ALL THE WAY TO THE DRAGON (ISLAND_DEMO, ISLAND_LAIR): the demo's Lagoona the harbour village, the shore road, the
// drowned ruins and on to the storm reef, the lagoon town and the flats on the horizon; under the reef a cave run, a band
// of goblins in its hall and a find in its niche, and the storm dragon in its lair, fought to be won or lost
describe('Ceres\'s demo runs on to the storm dragon', () => {
  it('the ruins straight on to the storm reef, a cave run under it, and the dragon in its lair', async () => {
    const { ISLAND_DEMO, ISLAND_LAIR } = await import('./artesia.js');
    const { LAIR_RUN, lairRunWalls } = await import('./lair.js');
    const W = pitchStart({ id: 'g', name: 'Ceres', rail: { from: 'fable-of-artesia', locked: true } }).world, R = REGIONS[0];
    const plan = W.levels[R.id].glyphs.plan;
    expect(plan.route.map((l) => plan.key[l].name)).toEqual(ISLAND_DEMO[R.id].map((j) => R.blocks[j]));
    expect(W.levels[R.id].glyphs.lair).toEqual({ ...ISLAND_LAIR[R.id], run: { ...ISLAND_LAIR[R.id].run } });
    const steps = runSteps(W, { ref: 'g' }), lair = steps.filter((x) => x.order?.manifest?.kind === 'dungeon');
    expect(lair.map((x) => x.key)).toEqual([`level-${R.id}-${ISLAND_DEMO[R.id].length - 1}`]);
    const m = lair[0].order.manifest;
    expect(m.chambers.map((c) => c.id)).toEqual(['lair', 'mouth', 'hall', 'niche']);
    expect(m.colliders).toEqual(lairRunWalls());
    // (she comes in at the mouth; the band stands in the hall; the dragon waits at the lair's back, met there)
    const hero = m.entities.find((e) => e.pilotable), boss = m.entities.find((e) => e.id === 'foe-boss-1');
    expect(hero.transform.pos.slice(0, 2)).toEqual(LAIR_RUN.hero);
    expect(hero.body).toMatchObject({ hittable: true });
    expect(hero.rule).toMatchObject({ guardHeld: 'flag-' + RAMBA.joins, guardTint: RAMBA.glow.colour });
    expect(m.play.held).toContain(RAMBA.joins);
    expect(m.play.carry).toBe('story');
    const band = m.entities.filter((e) => /^foe-grunt-/.test(e.id));
    expect(band.length).toBe(ISLAND_LAIR[R.id].run.grunt);
    for (const e of band) expect(Math.hypot(e.transform.pos[0] - LAIR_RUN.hall[0], e.transform.pos[1] - LAIR_RUN.hall[1])).toBeLessThan(LAIR_RUN.chambers.find((c) => c.id === 'hall').radius);
    expect(boss.rule.boss).toMatchObject({ room: LAIR_RUN.room, meet: true, counts: true });
    expect(m.camera.faceIn).toEqual({ id: 'foe-boss-1', y: LAIR_RUN.room.slice(0, 2) });
    expect(m.camera.face).toBeUndefined();
    // (won by the dragon down, not the band; lost as the field's fights are; the find picked up; the shard granted)
    expect(m.game.mechanics).toContainEqual({ kind: 'defeat-all', who: 'foe-boss-*', count: 1, label: 'Down' });
    expect(m.game.mechanics.find((x) => x.kind === 'fail-on-death')).toMatchObject({ hits: expect.any(Number) });
    expect(m.game.mechanics.find((x) => x.kind === 'collect').pickups).toEqual([{ item: ISLAND_LAIR[R.id].find, at: [...LAIR_RUN.niche, 0], radius: 1.6 }]);
    expect(m.game.wins).toContainEqual({ type: 'grant', slice: 'bag', item: R.shard, count: 1 });
    // (its blows twice a goblin's touch; its name a banner as she first comes into the lair; her hearts and her draught
    // on its key as on the way here, so she can drink it mid-fight)
    const { bossBlowCost } = await import('./foes.js');
    const touch = m.game.mechanics.find((x) => x.kind === 'fail-on-death').hits;
    expect(m.events.reactions).toContainEqual({ on: `hit:${hero.id}`, match: { by: 'foe-boss-1' }, do: 'inc', var: 'hp', by: touch - bossBlowCost(), min: 0 });
    expect(bossBlowCost()).toBe(2 * touch);
    expect(m.events.hud).toContainEqual({ on: 'boss:met:foe-boss-1', text: boss.rule.boss.name, slot: 'center', ttl: 2.6 });
    expect(m.events.grammar).toBeTruthy();
    expect(m.manaHud).toBeUndefined();
    expect(m.game.mechanics).toContainEqual({ kind: 'bag', slice: 'bag' });
    expect(m.play.items['healing draught']).toMatchObject({ kind: 'consumable' });
    expect(m.play.cues).toContainEqual({ id: 'quick-item', when: { on: 'quick-item' }, then: { use: 'healing draught' } });
    // (one journey: no level says "complete" on its own; the game says so on its end card, after the dragon)
    const pages = steps.map((x) => x.order?.manifest ?? x.order?.args?.manifest).filter((x) => x?.game?.levelRef);
    expect(pages.length).toBe(ISLAND_DEMO[R.id].length + 1);
    for (const p of pages) expect(p.game.complete, p.game.levelRef).toBe(false);
  }, 120_000);
});

// CERES'S START SCREEN (CERES_FRONT): press any key, then the title with Artesia posed large and its menu; New Game plays
// the opening
describe('Ceres opens on its start screen', () => {
  it('an attract screen, then the title over Artesia, before any level; the ending and its end card after the lair; the creator\'s own front wins', async () => {
    const { CERES_FRONT } = await import('./artesia.js');
    const W = pitchStart({ id: 'g', name: 'Ceres', rail: { from: 'fable-of-artesia', locked: true } }).world;
    expect(W.front).toEqual(CERES_FRONT);
    const g = runSteps(W, { ref: 'g' }).find((x) => x.key === 'game').order;
    expect(g.front).toMatchObject({ press: CERES_FRONT.press, tagline: CERES_FRONT.tagline, menu: [...CERES_FRONT.menu], stage: { composition: 'hero-pose' } });
    expect(g.flow.start).toBe('attract');
    expect(g.flow.steps.title.on).toMatchObject({ play: 'opening', continue: '$continue', levels: 'levels' });
    // (the dragon's lair cleared: the ending's two slides, then the end card that says so)
    const { CERES_ENDING } = await import('./artesia.js');
    expect(g.front.end).toEqual({ text: CERES_FRONT.end.text });
    expect(g.flow.steps.play.on.won[0]).toEqual({ when: 'complete', go: 'ending' });
    expect(g.flow.steps.ending).toMatchObject({ kind: 'cinematic', next: 'end' });
    expect(g.flow.steps.ending.slides.map((x) => x.say)).toEqual(CERES_ENDING.map((x) => x.say));
    expect(ceresWorld({ id: 'c', seed: 2, front: { press: true } }).front).toEqual({ press: true });
  }, 120_000);
});
