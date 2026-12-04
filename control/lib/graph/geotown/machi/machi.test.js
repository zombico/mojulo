import { describe, it, expect } from 'vitest';
import { readMachi, designMachi, LAYOUT } from './design.js';
import { MACHI_LAWS, openShare } from './laws.js';
import { LOTS, SURFACES, REGIONS, PIECE_LETTERS, SACRED, BLOCKS } from './plan.js';
import { assembleGeotownScene } from '../scene.js';
import { readGeotown } from '../read.js';
import { designGeocity } from '../../geocity/design.js';
import { METROS, METRO_IDS } from '../../geocity/metro.js';

// the smallest town that holds the pieces' concepts: a crossing (a bend, a tee, a straight among its neighbours), a lane of
// houses, a shrine closing a lane, paddies, on a little hill
const G = { plan: 'machi', layout: ['HTF', 'TTT', 'FTS'], cell: 64, hills: { height: 5 } };
const D = designMachi(G, { seed: 2 });
const law = (d, id) => d.laws.find((l) => l.law === id);
const cell = (d, id) => d.cells.find((c) => c.id === id);

describe('the machi read: a geotown that names its plan', () => {
  it('refuses what is not a setting, a plan it does not know, a layout it cannot lay', () => {
    expect(() => readMachi({ plan: 'machi', pattern: 'old-town' })).toThrow(/'pattern' is not a setting of a machi/);
    expect(() => readMachi({ plan: 'grid' })).toThrow(/plan is 'machi'/);
    expect(() => readMachi({ plan: 'machi', layout: ['TQ'] })).toThrow(/layout is rows of letters/);
    expect(() => readMachi({ plan: 'machi', layout: ['TT', 'T'] })).toThrow(/all as long/);
    expect(() => readMachi({ plan: 'machi', layout: ['T'.repeat(LAYOUT.most + 1)] })).toThrow(/layout is rows/);
    expect(() => readMachi({ plan: 'machi', layout: ['FSR'] })).toThrow(/a piece with lots/);
    expect(() => readMachi({ plan: 'machi', cell: 10 })).toThrow(/cell is a piece's metres/);
    expect(Object.keys(PIECE_LETTERS).sort()).toEqual(['F', 'H', 'M', 'R', 'S', 'T']);
    expect(() => readMachi({ plan: 'machi', modern: 2 })).toThrow(/modern is the share/);
  });

  it('leaves the geotown as it was: its own reader still refuses a plan', () => {
    expect(() => readGeotown({ plan: 'machi' })).toThrow(/'plan' is not a setting of a geotown/);
  });
});

describe('the machi composed: pieces whose lanes join their neighbours', () => {
  it('shapes each piece\'s lane by its joins: a crossing, bends, a straight run through, a shrine joined once', () => {
    expect(cell(D, 'B2').arms.sort()).toEqual(['e', 'n', 's', 'w']);
    expect(cell(D, 'B3').arms.sort()).toEqual(['s', 'w']);
    // (one join runs straight through: the east piece's lane runs on out of the layout)
    expect(cell(D, 'C2').arms.sort()).toEqual(['e', 'w']);
    expect(cell(D, 'C1').arms).toEqual(['w']);
    expect(cell(D, 'C1').joins).toEqual(['w']);
    expect(cell(D, 'A1').arms).toEqual([]);
  });

  it('meets every neighbour\'s lane at their shared edge, one width, one line', () => {
    const lanes = D.lanes.filter((l) => !l.out);
    for (const c of D.cells) for (const s of c.joins ?? []) {
      const q = D.cells.find((x) => x.i === c.i + { w: -1, e: 1, s: 0, n: 0 }[s] && x.j === c.j + { w: 0, e: 0, s: -1, n: 1 }[s]);
      if (q.piece === 'shrine' || c.piece === 'shrine') continue;
      const edge = { w: c.rect[0], e: c.rect[2], s: c.rect[1], n: c.rect[3] }[s], ax = s === 'w' || s === 'e';
      const ends = (id) => lanes.filter((l) => l.cell === id && (ax ? l.rect[0] === edge || l.rect[2] === edge : l.rect[1] === edge || l.rect[3] === edge)).map((l) => (ax ? [l.rect[1], l.rect[3]] : [l.rect[0], l.rect[2]]));
      expect(ends(c.id)).toEqual(ends(q.id));
      expect(ends(c.id)).toHaveLength(1);
    }
  });

  it('opens a PORT where a lane leaves the layout, on the frame\'s edge, its ground read', () => {
    expect(D.ports.map((p) => p.id)).toEqual(['e-C2']);
    const p = D.ports[0];
    expect(p.from[0]).toBe(D.frame.W);
    expect(p.to[1] - p.from[1]).toBeCloseTo(D.lane.width, 3);
    expect(p.z).toHaveLength(2);
    // (a lone townhouse piece runs west to east: two ports)
    expect(designMachi({ plan: 'machi', layout: ['T'] }, { seed: 1 }).ports.map((q) => q.side).sort()).toEqual(['e', 'w']);
  });

  it('holds every law of its principles, on its pieces and on a long hilly street', () => {
    for (const d of [D, designMachi({ plan: 'machi', layout: ['TTTS'], hills: { height: 12 } }, { seed: 9 }), designMachi({ plan: 'machi', layout: ['HMF', 'TTM', 'FTS'] }, { seed: 2 })]) {
      for (const k of Object.keys(MACHI_LAWS)) expect(law(d, k), k).toBeDefined();
      for (const l of d.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    }
  });

  it('advises when a piece is apart, a shrine no lane reaches, a town with no shrine', () => {
    const apart = designMachi({ plan: 'machi', layout: ['TFS'] }, { seed: 1 });
    expect(law(apart, 'joined').ok).toBe(false);
    expect(law(apart, 'closes').ok).toBe(true);
    expect(law(designMachi({ plan: 'machi', layout: ['TT'] }, { seed: 1 }), 'sacred-in-reach').ok).toBe(false);
  });

  it('keeps a piece\'s lots its own: a piece added far away moves none of them', () => {
    const a = designMachi({ plan: 'machi', layout: ['TTS', 'FFF'] }, { seed: 4 }), b = designMachi({ plan: 'machi', layout: ['TTS', 'FFT'] }, { seed: 4 });
    const of = (d) => d.lots.filter((pl) => pl.cell === 'A2' || pl.cell === 'B2').map((pl) => [pl.id, pl.rect, pl.plan]);
    expect(of(b)).toEqual(of(a));
    expect(JSON.stringify(designMachi(G, { seed: 2 }).lots)).toBe(JSON.stringify(D.lots));
  });
});

describe('the machi\'s lots: rows along every lane, not plots round a back yard', () => {
  it('builds a townhouse to its lane and keeps its open ground behind its house, no yard between', () => {
    const M = D.lots.filter((pl) => pl.type === 'machiya');
    expect(M.length).toBeGreaterThan(20);
    expect(new Set(M.map((pl) => pl.ey.join())).size).toBe(4);
    for (const pl of M) {
      expect(pl.plan.house[1]).toBe(0);
      expect(pl.plan.court[1]).toBeGreaterThanOrEqual(pl.plan.house[3] - 1e-9);
      expect(pl.plan.garden[1]).toBeGreaterThan(pl.plan.court[1]);
      expect(openShare(pl)).toBeGreaterThanOrEqual(LOTS.machiya.open - 1e-9);
    }
    expect(law(D, 'clear').ok).toBe(true);
  });

  it('turns a free-standing house\'s garden to the south, whichever way its lane runs', () => {
    const I = D.lots.filter((pl) => pl.type === 'ie');
    expect(new Set(I.map((pl) => pl.ey.join())).size).toBeGreaterThan(2);
    expect(law(D, 'sun-side').ok).toBe(true);
  });

  it('lays no lawn, no verge, no kerb: every surface of its ledger is its own, and the ledger closes', () => {
    for (const k of Object.keys(D.ledger)) expect(SURFACES[k], k).toBeDefined();
    expect(Object.keys(D.ledger).some((k) => /lawn|verge|yard|walk|kerb/.test(k))).toBe(false);
    expect(Object.values(D.ledger).reduce((a, b) => a + b, 0)).toBeCloseTo(D.frame.W * D.frame.D, 0);
  });
});

describe('the machi contemporary: modern lots among its townhouses, a modern street', () => {
  const T = { plan: 'machi', layout: ['TTS'] }, old = designMachi({ ...T, modern: 0 }, { seed: 6 }), now = designMachi(T, { seed: 6 });
  it('rebuilds its townhouse pieces\' share of lots as shop buildings and coin car parks, a preserved district none', () => {
    expect(old.lots.some((pl) => pl.type === 'tenpo' || pl.type === 'parking')).toBe(false);
    const rebuilt = now.lots.filter((pl) => pl.type === 'tenpo' || pl.type === 'parking');
    expect(rebuilt.length).toBeGreaterThan(0);
    expect(rebuilt.length).toBeLessThan(now.lots.length / 2);
    for (const pl of rebuilt.filter((q) => q.type === 'tenpo')) expect(pl.plan.body[1]).toBe(0);
    // (each rebuilt by its own dice: the lots it leaves are the preserved district's own)
    const was = new Map(old.lots.map((pl) => [pl.id, pl]));
    for (const pl of now.lots.filter((q) => q.type === 'machiya')) expect(pl.plan).toEqual(was.get(pl.id).plan);
    expect(law(now, 'built-up').ok).toBe(true);
  });

  it('builds a modern street of its mix, a convenience store where it ends, on an asphalt lane', () => {
    const d = designMachi({ plan: 'machi', layout: ['FMF', 'TMS'] }, { seed: 3 }), M = d.lots.filter((pl) => pl.cell.startsWith('B'));
    expect(new Set(M.map((pl) => pl.type)).size).toBeGreaterThan(2);
    expect(M.some((pl) => pl.type === 'konbini')).toBe(true);
    expect(M.some((pl) => pl.type === 'machiya')).toBe(false);
    expect(d.lanes.filter((l) => l.cell.startsWith('B') && !l.out).every((l) => l.kind === 'street')).toBe(true);
    for (const l of d.laws.filter((x) => x.law !== 'sacred-in-reach')) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    expect(d.ledger.street).toBeGreaterThan(0);
    expect(d.ledger.carpark).toBeGreaterThan(0);
  });
});

describe('the machi\'s regions: a piece a role, a region its vocabulary', () => {
  it('fills every lot piece of every region with lot types it builds, and its sacred piece with a sacred place it knows', () => {
    for (const [id, Rg] of Object.entries(REGIONS)) {
      for (const piece of Object.keys(BLOCKS).filter((b) => ['shukuba', 'houses', 'modern'].includes(b))) {
        const P = Rg.pieces[piece], types = [P.street, P.ends, ...Object.keys(P.mix ?? {}), ...Object.keys(P.rebuilt ?? {})].filter(Boolean);
        for (const t of types) expect(LOTS[t], `${id} ${piece} ${t}`).toBeDefined();
      }
      expect(SACRED[Rg.pieces.shrine.sacred], id).toBeDefined();
    }
  });

  it('lays a Taiwanese town of the same layout: arcade shophouses, narrow tiled houses, villas, a temple on its plaza', () => {
    const tw = designMachi({ ...G, region: 'taiwan' }, { seed: 2 }), types = new Set(tw.lots.map((pl) => pl.type));
    for (const t of ['qilou', 'toutiancuo', 'bieshu']) expect(types.has(t), t).toBe(true);
    for (const t of ['machiya', 'ie', 'tenpo']) expect(types.has(t), t).toBe(false);
    expect(tw.shrines.map((s) => s.kind)).toEqual(['miao']);
    expect(tw.ledger.arcade).toBeGreaterThan(0);
    expect(tw.ledger.plaza).toBeGreaterThan(0);
    // (an arcade under the front of every shophouse, its building's upper storeys over it to the lane)
    for (const pl of tw.lots.filter((q) => q.type === 'qilou' || q.type === 'toutiancuo')) { expect(pl.plan.body[1]).toBe(0); expect(pl.plan.arcade).toBeGreaterThan(2); }
    // (the same layout's pieces, joins and ports: the region changes what fills them, not how they connect)
    expect(tw.cells.map((c) => [c.id, [...c.arms].sort()])).toEqual(D.cells.map((c) => [c.id, [...c.arms].sort()]));
    expect(tw.ports.map((p) => p.id)).toEqual(D.ports.map((p) => p.id));
    for (const l of designMachi({ plan: 'machi', region: 'taiwan' }, { seed: 1 }).laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
  });

  it('lays a Korean town of the same layout: hanok round their courts on the old alley, brick villas over their parking, a temple', () => {
    const kr = designMachi({ ...G, region: 'korea' }, { seed: 2 }), types = new Set(kr.lots.map((pl) => pl.type));
    for (const t of ['hanok', 'villa', 'dandok']) expect(types.has(t), t).toBe(true);
    expect(kr.shrines.map((s) => s.kind)).toEqual(['sachal']);
    // (a hanok's wings the alley's wall, its court inside them; a villa's storeys over its open parking, to the lane)
    for (const pl of kr.lots.filter((q) => q.type === 'hanok')) { expect(pl.plan.wings[0][1]).toBe(0); expect(pl.plan.court[1]).toBeCloseTo(pl.plan.wings[0][3], 6); expect(pl.alloc.court).toBeGreaterThan(0); }
    for (const pl of kr.lots.filter((q) => q.type === 'villa')) { expect(pl.plan.body[1]).toBe(0); expect(pl.plan.piloti).toBeGreaterThan(4); }
    expect(designMachi({ plan: 'machi', region: 'korea' }, { seed: 1 }).spec.hills.height).toBe(REGIONS.korea.hills.height);
    for (const l of designMachi({ plan: 'machi', region: 'korea' }, { seed: 1 }).laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
  });

  it('lays a Chinese town of the same layout: courtyard houses whose main hall faces south, self-built houses on their aprons, a temple', () => {
    const cn = designMachi({ ...G, region: 'china' }, { seed: 2 }), types = new Set(cn.lots.map((pl) => pl.type));
    for (const t of ['siheyuan', 'zijian', 'nongfang']) expect(types.has(t), t).toBe(true);
    expect(cn.shrines.map((s) => s.kind)).toEqual(['si']);
    // (its main hall on its court's north side: the court's middle south of the hall's, in the world)
    const mid = (pl, [u0, v0, u1, v1]) => pl.A[1] + pl.ex[1] * (u0 + u1) / 2 + pl.ey[1] * (v0 + v1) / 2;
    for (const pl of cn.lots.filter((q) => q.type === 'siheyuan' && Math.abs(q.ey[1]) > 0.5)) expect(mid(pl, pl.plan.court)).toBeLessThan(mid(pl, pl.plan.wings[pl.plan.hall]));
    // (a wide courtyard lot rebuilt as two or three narrow houses, each inside its rail)
    for (const pl of cn.lots.filter((q) => q.type === 'zijian')) expect(pl.w).toBeLessThanOrEqual(LOTS.zijian.frontage[1] + 1e-9);
    for (const l of designMachi({ plan: 'machi', region: 'china' }, { seed: 1 }).laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
  });

  it('lays developing towns, Thai and Vietnamese: old row houses, tube houses built up a storey at a time, vacant lots, a wat, a pagoda', () => {
    for (const [region, old, tube, house, sacred] of [['thailand', 'ruanthaew', 'tukthaew', 'ruanyok', 'wat'], ['vietnam', 'nhaco', 'nhaong', 'nhavuon', 'chua']]) {
      const d = designMachi({ plan: 'machi', region, layout: ['HMF', 'TTM', 'FTS'] }, { seed: 2 }), types = new Set(d.lots.map((pl) => pl.type));
      for (const t of [old, tube, house, 'vacant']) expect(types.has(t), `${region} ${t}`).toBe(true);
      expect(d.shrines.map((s) => s.kind)).toEqual([sacred]);
      expect(d.ledger.scrub).toBeGreaterThan(0);
      for (const l of designMachi({ plan: 'machi', region }, { seed: 1 }).laws) expect(l.ok, `${region} ${l.law}: ${l.value}`).toBe(true);
    }
  });

  it('lays South-East Asian towns: Straits shophouses over their five-foot ways and a mosque; stone-and-timber houses, block row houses and a church on its plaza', () => {
    for (const [region, types, sacred] of [['malaysia', ['straits', 'shoplot', 'teres'], 'masjid'], ['philippines', ['bahaynabato', 'pinoy', 'bungalow'], 'iglesia']]) {
      const d = designMachi({ plan: 'machi', region, layout: ['HMF', 'TTM', 'FTS'] }, { seed: 2 }), have = new Set(d.lots.map((pl) => pl.type));
      for (const t of types) expect(have.has(t), `${region} ${t}`).toBe(true);
      expect(d.shrines.map((s) => s.kind)).toEqual([sacred]);
      // (its sacred place on its plaza, counted as plaza; a Straits row's five-foot way under its front)
      expect(d.ledger.plaza).toBeGreaterThan(0);
      for (const l of designMachi({ plan: 'machi', region }, { seed: 1 }).laws) expect(l.ok, `${region} ${l.law}: ${l.value}`).toBe(true);
    }
    const my = designMachi({ plan: 'machi', region: 'malaysia', modern: 0 }, { seed: 1 });
    expect(my.lots.every((pl) => pl.plan.arcade > 0)).toBe(true);
  });

  it('lays a Javanese town: kampung houses along their gangs, ruko, walled houses, a mosque behind its serambi', () => {
    // (the region whose sacred place is the tiered mosque, found in code)
    const region = Object.keys(REGIONS).find((r) => REGIONS[r].pieces.shrine.sacred === 'tajug'), Rg = REGIONS[region];
    const d = designMachi({ plan: 'machi', region, layout: ['HMF', 'TTM', 'FTS'] }, { seed: 2 }), have = new Set(d.lots.map((pl) => pl.type));
    for (const t of [Rg.pieces.shukuba.street, Rg.pieces.shukuba.ends, Rg.pieces.houses.street]) expect(have.has(t), t).toBe(true);
    // (a row whose type keeps roji cut by its gangs; one whose type keeps none, uncut)
    expect(LOTS[Rg.pieces.shukuba.street].roji).toBe(true);
    expect(d.roji.length).toBeGreaterThan(0);
    const plain = Object.keys(REGIONS).find((r) => !LOTS[REGIONS[r].pieces.shukuba.street].roji && REGIONS[r].pieces.shukuba.street !== 'machiya');
    expect(designMachi({ plan: 'machi', region: plain, layout: ['HMF', 'TTM', 'FTS'] }, { seed: 2 }).roji).toEqual([]);
    // (its serambi before its square hall, its tower and its pool on its forecourt)
    const [S] = d.shrines, [u0, v0, u1, v1] = S.hall;
    expect(S.kind).toBe('tajug');
    expect(u1 - u0).toBeCloseTo(v1 - v0, 6);
    expect(S.serambi[3]).toBeCloseTo(v0, 6);
    expect(S.pool[1]).toBeLessThan(S.serambi[1]);
    for (const l of designMachi({ plan: 'machi', region }, { seed: 1 }).laws) expect(l.ok, `${region} ${l.law}: ${l.value}`).toBe(true);
  });

  it('lays an Indian town: havelis over their otlas along their gullies, dukaans, walled kothis, a mandir behind its kund', () => {
    // (the region whose sacred place is the shikhara temple, found in code)
    const region = Object.keys(REGIONS).find((r) => REGIONS[r].pieces.shrine.sacred === 'mandir'), Rg = REGIONS[region];
    const d = designMachi({ plan: 'machi', region, layout: ['HMF', 'TTM', 'FTS'] }, { seed: 2 }), have = new Set(d.lots.map((pl) => pl.type));
    for (const t of [Rg.pieces.shukuba.street, Rg.pieces.shukuba.ends, Rg.pieces.houses.street]) expect(have.has(t), t).toBe(true);
    expect(d.roji.length).toBeGreaterThan(0);
    // (its kund on its plaza, its hall behind the plaza, the gate at its mouth)
    const [S] = d.shrines, [u0, v0, u1] = S.hall;
    expect(S.kind).toBe('mandir');
    expect(S.kund[1]).toBeLessThan(S.plaza[3]);
    expect(v0).toBeGreaterThan(S.plaza[3]);
    expect(S.gate[1]).toBeLessThan(S.kund[1]);
    expect((u0 + u1) / 2).toBeCloseTo(S.gate[0], 6);
    for (const l of designMachi({ plan: 'machi', region }, { seed: 1 }).laws) expect(l.ok, `${region} ${l.law}: ${l.value}`).toBe(true);
  });

  it('lays an Egyptian town: old houses built to their lanes, blocks of the informal city on their aprons, a Mamluk mosque with its tomb and its minaret at its front corners', () => {
    // (the region whose sacred place is the Mamluk mosque, found in code)
    const region = Object.keys(REGIONS).find((r) => REGIONS[r].pieces.shrine.sacred === 'mamluk'), Rg = REGIONS[region];
    const d = designMachi({ plan: 'machi', region, layout: ['HMF', 'TTM', 'FTS'] }, { seed: 2 }), have = new Set(d.lots.map((pl) => pl.type));
    for (const t of [Rg.pieces.shukuba.street, Rg.pieces.shukuba.ends, Rg.pieces.houses.street]) expect(have.has(t), t).toBe(true);
    // (an old house built to its lane; a block on its apron, five storeys and more)
    for (const pl of d.lots.filter((q) => q.type === Rg.pieces.shukuba.street)) expect(pl.plan.body[1]).toBe(0);
    for (const pl of d.lots.filter((q) => q.type === Rg.pieces.houses.street)) { expect(pl.plan.apron).toBeGreaterThan(0); expect(pl.plan.storeys).toBeGreaterThanOrEqual(5); }
    // (its tomb's dome on its hall at one front corner, its minaret beside the hall at the other)
    const [S] = d.shrines, [u0, v0, u1, v1] = S.hall, m = (u0 + u1) / 2;
    expect(S.kind).toBe('mamluk');
    expect(S.dome[0]).toBeGreaterThan(u0); expect(S.dome[0]).toBeLessThan(m);
    expect(S.dome[1]).toBeGreaterThan(v0); expect(S.dome[1]).toBeLessThan((v0 + v1) / 2);
    expect(S.minaret[0]).toBeGreaterThan(u1);
    expect(S.minaret[1]).toBeLessThan((v0 + v1) / 2);
    expect(S.fountain[1]).toBeLessThan(v0);
    for (const l of designMachi({ plan: 'machi', region }, { seed: 1 }).laws) expect(l.ok, `${region} ${l.law}: ${l.value}`).toBe(true);
  });

  it('lays a Moroccan medina: riads blank to their lanes along their derbs, souk shops, walled dars, a mosque behind its sahn', () => {
    // (the region whose sacred place is the Maghrebi mosque, found in code)
    const region = Object.keys(REGIONS).find((r) => REGIONS[r].pieces.shrine.sacred === 'jamaa'), Rg = REGIONS[region];
    const d = designMachi({ plan: 'machi', region, layout: ['HMF', 'TTM', 'FTS'] }, { seed: 2 }), have = new Set(d.lots.map((pl) => pl.type));
    for (const t of [Rg.pieces.shukuba.street, Rg.pieces.shukuba.ends, Rg.pieces.houses.street]) expect(have.has(t), t).toBe(true);
    expect(d.roji.length).toBeGreaterThan(0);
    // (a riad built to its lane: its body from the lane's edge, no apron and no yard before it)
    for (const pl of d.lots.filter((q) => q.type === Rg.pieces.shukuba.street)) expect(pl.plan.body[1]).toBe(0);
    // (its sahn between its forecourt and its hall, its fountain on it, its minaret at the sahn's side)
    const [S] = d.shrines, [, h0] = S.hall, [cu0, c0, cu1, c1] = S.sahn;
    expect(S.kind).toBe('jamaa');
    expect(c0).toBeGreaterThan(S.plaza[3]);
    expect(c1).toBe(h0);
    expect(S.fountain[1]).toBeGreaterThan(c0);
    expect(S.fountain[1]).toBeLessThan(c1);
    expect(S.minaret[0]).toBeGreaterThan(cu1);
    expect(S.minaret[1]).toBeLessThan(c1);
    expect((cu0 + cu1) / 2).toBeCloseTo(S.gate[0], 6);
    for (const l of designMachi({ plan: 'machi', region }, { seed: 1 }).laws) expect(l.ok, `${region} ${l.law}: ${l.value}`).toBe(true);
  });

  it('keeps Japan\'s vocabulary its own', () => {
    expect(REGIONS.japan.pieces.shukuba.street).toBe('machiya');
    expect(REGIONS.japan.pieces.shrine.sacred).toBe('jinja');
    expect(new Set(D.lots.filter((pl) => D.cells.find((c) => c.id === pl.cell).piece === 'shukuba').map((pl) => pl.type))).toEqual(new Set(['machiya', 'ie', 'tenpo', 'parking']));
  });
});

describe('the machi urban: a city\'s neighbourhood, no paddies round it', () => {
  // (every piece a lane's, a shrine among them: the urban fit's concepts on the smallest layout that holds a crossing)
  const U = { plan: 'machi', urban: true, layout: ['MTH', 'TSM', 'HMT'], cell: 64, hills: false };
  const d = designMachi(U, { seed: 2 });
  it('lays no band: its frame its pieces, its lanes out to its edge on every side, its back lots never paddy', () => {
    expect([d.frame.W, d.frame.D, d.frame.band]).toEqual([3 * 64, 3 * 64, 0]);
    // (every lane piece on the layout's edge opens outward: a port at each, on the frame's edge)
    const edge = d.cells.filter((c) => c.lane && c.lane !== 'end').flatMap((c) => ['w', 'e', 's', 'n'].filter((s) => (s === 'w' && c.i === 0) || (s === 'e' && c.i === 2) || (s === 's' && c.j === 0) || (s === 'n' && c.j === 2)));
    expect(d.ports.length).toBe(edge.length);
    for (const p of d.ports) expect([p.from[0], p.from[1]].some((v) => v === 0 || v === d.frame.W)).toBe(true);
    expect(d.paddies.length).toBeGreaterThan(0);
    expect(new Set(d.paddies.map((p) => p.kind))).toEqual(new Set(d.paddies.map((p) => p.kind).filter((k) => ['carpark', 'garden', 'scrub'].includes(k))));
    expect(d.ledger.paddy + d.ledger.bund + d.ledger.grove).toBe(0);
    expect(d.laws.filter((l) => !l.ok)).toEqual([]);
  });
  it('runs to more pieces a side than a town, and refuses past them', () => {
    expect(() => readMachi({ ...U, layout: ['M'.repeat(LAYOUT.most + 1)] })).not.toThrow();
    expect(() => readMachi({ ...U, layout: ['M'.repeat(LAYOUT.urban + 1)] })).toThrow(/layout is rows/);
    expect(() => readMachi({ ...U, urban: 'yes' })).toThrow(/urban is true or false/);
    // (a town that does not say keeps its spec as it was)
    expect(readMachi({ plan: 'machi' }).urban).toBeUndefined();
  });
});

describe('the machi composed into a geocity\'s neighbourhood', () => {
  const SHORE = METRO_IDS.find((id) => METROS[id].water.sides.length === 1);
  const base = designGeocity({ metro: SHORE }, { seed: 3 }), out = base.regions.find((r) => r.builds === 'outskirts' && !r.park && !r.beyond.length);
  it('fits its pieces inside the neighbourhood, its lanes on the metro\'s streets\' ground, its ports at its edge', () => {
    const d = designGeocity({ metro: SHORE, geotowns: { [out.id]: { plan: 'machi' } } }, { seed: 3 }), T = d.regions.find((r) => r.id === out.id).geotown;
    expect(T.fits).toBe(true);
    expect(T.spec.layout.some((row) => row.includes('T'))).toBe(true);
    expect(T.design.ports.length).toBeGreaterThan(0);
    expect(d.laws.find((l) => l.law === 'geotowns').value).toMatch(/a machi of/);
    expect(() => designGeocity({ metro: SHORE, geotowns: { [out.blocks[0].id]: { plan: 'machi' } } }, { seed: 3 })).toThrow(/a machi \(plan\) is laid in a neighbourhood/);
  });
});

describe('the machi built: its map stood on the cube\'s land', () => {
  const M = { kind: 'geocube', cube: 'valley-morning', show: 'geotown', seed: 2, geotown: G };
  const P = assembleGeotownScene(M);
  it('draws every lot\'s building on its pad, its shrine and its paddies, under its budget, every law kept', () => {
    expect(P.geotown.plan).toBe('machi');
    for (const l of P.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    const houses = P.anchors.filter((a) => a.kind === 'house');
    expect(houses.length).toBe(D.lots.length);
    for (const h of houses) expect(h.floor).toBeCloseTo(D.lots.find((pl) => `house-${pl.id}` === h.id).pad, 4);
    expect(P.anchors.filter((a) => a.kind === 'shrine')).toHaveLength(1);
    const groups = new Set(P.faces.map((f) => f.group));
    for (const g of ['geotown:lane', 'geotown:gutter', 'geotown:road', 'geotown:roof', 'geotown:lattice', 'geotown:torii', 'geotown:paddy', 'geotown:wire']) expect(groups.has(g), g).toBe(true);
    expect([...groups].some((g) => /lawn|verge|kerb|front|back$/.test(g))).toBe(false);
  });

  it('keeps its plaster to a share: dark timber the rest', () => {
    const n = (g) => P.faces.filter((f) => f.group === g).length;
    expect(n('geotown:timber')).toBeGreaterThan(2 * n('geotown:plaster'));
    expect(REGIONS.japan.plaster).toBeLessThan(0.5);
  });

  it('parks its region\'s fleet in its houses\' stalls, and walks every lane piece into its shrine', () => {
    expect(P.geotown.counts.cars).toBeGreaterThanOrEqual(D.lots.filter((pl) => pl.type === 'ie').length);
    expect(Object.keys(REGIONS.japan.cars)).toContain('kei-car');
    const hall = P.anchors.find((a) => a.kind === 'shrine').at, near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 3;
    expect(P.route.some((p) => near(p, hall))).toBe(true);
    for (const c of D.cells.filter((x) => x.lane === 'lane')) expect(P.route.some((p) => near(p, c.centre)), c.id).toBe(true);
  });

  it('stands curve mirrors on a contemporary junction\'s corners, none in a preserved district\'s', () => {
    expect(P.geotown.counts.mirrors).toBeGreaterThan(0);
    expect(assembleGeotownScene({ ...M, geotown: { plan: 'machi', layout: ['FTF', 'TTT'], modern: 0 } }).geotown.counts.mirrors).toBe(0);
  });

  it('builds a Taiwanese town\'s arcades with their scooters and its temple, no torii', () => {
    const tw = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region: 'taiwan', layout: ['TTS'] } }), groups = new Set(tw.faces.map((f) => f.group));
    for (const l of tw.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    for (const g of ['geotown:arcade', 'geotown:grille', 'geotown:temple', 'geotown:pier']) expect(groups.has(g), g).toBe(true);
    expect(groups.has('geotown:torii')).toBe(false);
    expect(tw.anchors.find((a) => a.kind === 'shrine').use).toBe('temple');
    expect(tw.geotown.counts.scooters).toBeGreaterThan(10);
    expect(tw.repeats.some((r) => r.group === 'geotown:scooter-paint')).toBe(true);
    expect(P.geotown.counts.scooters).toBeUndefined();
  });

  it('builds a Korean town\'s hanok under their curved roofs, its villas\' green roofs, its temple and its pagoda', () => {
    const kr = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region: 'korea', layout: ['TTS'] } }), groups = new Set(kr.faces.map((f) => f.group));
    for (const l of kr.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    for (const g of ['geotown:greenroof', 'geotown:dancheong', 'geotown:gate', 'geotown:brick']) expect(groups.has(g), g).toBe(true);
    expect(groups.has('geotown:torii')).toBe(false);
    expect(kr.anchors.find((a) => a.kind === 'shrine').use).toBe('temple');
    expect(kr.geotown.counts.scooters).toBeUndefined();
  });

  it('builds a Chinese town\'s hutong walls and red gates, its white-tiled houses and their e-bikes, its temple', () => {
    const cn = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region: 'china', layout: ['TMS'] } }), groups = new Set(cn.faces.map((f) => f.group));
    for (const l of cn.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    for (const g of ['geotown:greybrick', 'geotown:gate', 'geotown:whitetile', 'geotown:blueglass', 'geotown:apron', 'geotown:marble']) expect(groups.has(g), g).toBe(true);
    expect(cn.anchors.find((a) => a.kind === 'shrine').use).toBe('temple');
    expect(cn.geotown.counts.scooters).toBeGreaterThan(5);
  });

  it('dresses a developing town\'s streets: stalls and motorbikes on its aprons, wires in tangles, no lines, no mirrors', () => {
    const th = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region: 'thailand', layout: ['FMF', 'TTS'] } }), groups = new Set(th.faces.map((f) => f.group));
    for (const l of th.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    for (const g of ['geotown:stool', 'geotown:tarp', 'geotown:gold', 'geotown:sheet']) expect(groups.has(g), g).toBe(true);
    // (its streets drawn as a lane is, their drains sunk: no painted edge strip, no concrete curb)
    expect(groups.has('geotown:curb')).toBe(false);
    expect(th.geotown.counts.mirrors).toBe(0);
    expect(th.geotown.counts.scooters).toBeGreaterThan(20);
    const wires = (p) => p.faces.filter((f) => f.group === 'geotown:wire').length / Math.max(1, p.geotown.counts.poles);
    expect(wires(th)).toBeGreaterThan(1.5 * wires(P));
  });

  it('builds a Malaysian town\'s mosque under its dome and its minaret, a Philippine town\'s church, its jeepneys and its tricycles', () => {
    const my = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region: 'malaysia', layout: ['FMF', 'TTS'] } }), ph = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region: 'philippines', layout: ['FMF', 'TTS'] } });
    for (const p of [my, ph]) for (const l of p.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    const g = (p) => new Set(p.faces.map((f) => f.group));
    for (const k of ['geotown:dome', 'geotown:stucco', 'geotown:roof']) expect(g(my).has(k), k).toBe(true);
    for (const k of ['geotown:capiz', 'geotown:cross', 'geotown:sheet', 'geotown:grille']) expect(g(ph).has(k), k).toBe(true);
    expect(my.anchors.find((a) => a.kind === 'shrine').use).toBe('mosque');
    expect(ph.anchors.find((a) => a.kind === 'shrine').use).toBe('church');
    // (a mosque's minaret and a church's bell tower stand as their own colliders)
    for (const p of [my, ph]) expect(p.colliders.some((c) => c.of.endsWith(':tower'))).toBe(true);
    expect(ph.geotown.counts.jeepneys + ph.geotown.counts.tricycles).toBeGreaterThan(0);
    expect(ph.repeats.some((r) => r.group === 'geotown:jeepney-paint' || r.group === 'geotown:tricycle-paint')).toBe(true);
    expect(my.geotown.counts.jeepneys).toBeUndefined();
  });

  it('builds a Javanese town\'s mosque under its three tiers, its tower its own collider, its angkot on its lanes', () => {
    const region = Object.keys(REGIONS).find((r) => REGIONS[r].angkots > 0), P = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region, layout: ['FMF', 'TTS'] } });
    for (const l of P.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    const sh = P.anchors.find((a) => a.kind === 'shrine'), g = new Set(P.faces.map((f) => f.group));
    expect(sh.use).toBe('mosque');
    for (const k of ['geotown:gold', 'geotown:brick', 'geotown:pot', 'geotown:shutter']) expect(g.has(k), k).toBe(true);
    // (its tiers: shingle slopes standing at three heights over its hall, its serambi's under them)
    const roofs = P.faces.filter((f) => f.group === 'geotown:roof' && f.corners.every((c) => c[0] >= sh.box.min[0] - 2 && c[0] <= sh.box.max[0] + 2 && c[1] >= sh.box.min[1] - 2 && c[1] <= sh.box.max[1] + 2));
    expect(new Set(roofs.map((f) => Math.round(Math.max(...f.corners.map((c) => c[2]))))).size).toBeGreaterThanOrEqual(4);
    expect(P.colliders.some((c) => c.of.endsWith(':tower'))).toBe(true);
    expect(P.geotown.counts.angkots).toBeGreaterThan(0);
    expect(P.repeats.some((r) => r.group === 'geotown:angkot-paint')).toBe(true);
    expect(P.geotown.counts.jeepneys).toBeUndefined();
  });

  it('builds an Indian town\'s mandir under its shikhara, its autos and its cows on its streets', () => {
    const region = Object.keys(REGIONS).find((r) => REGIONS[r].beasts?.key === 'ox'), P = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region, layout: ['FMF', 'TTS'] } });
    for (const l of P.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    const sh = P.anchors.find((a) => a.kind === 'shrine');
    expect(sh.use).toBe('temple');
    // (its shikhara: stone rising well over its hall's mandapa, a gold kalasha on its crown)
    const mine = P.faces.filter((f) => f.corners.every((c) => c[0] >= sh.box.min[0] - 2 && c[0] <= sh.box.max[0] + 2 && c[1] >= sh.box.min[1] - 2 && c[1] <= sh.box.max[1] + 2));
    const top = (g) => Math.max(...mine.filter((f) => f.group === g).flatMap((f) => f.corners.map((c) => c[2]))) - sh.at[2];
    expect(top('geotown:stone')).toBeGreaterThan(15);
    expect(top('geotown:gold')).toBeGreaterThan(top('geotown:stone') - 1);
    expect(P.geotown.counts.beasts).toBeGreaterThan(0);
    expect(P.faces.some((f) => f.group === 'geotown:beast')).toBe(true);
    expect(P.geotown.counts.tuktuks).toBeGreaterThan(0);
    expect(P.geotown.counts.angkots).toBeUndefined();
    // (a town whose region keeps no beasts draws none)
    const other = Object.keys(REGIONS).find((r) => !REGIONS[r].beasts && REGIONS[r].tuktuks > 0);
    const Q = assembleGeotownScene({ ...M, geotown: { plan: 'machi', region: other, layout: ['FMF', 'TTS'] } });
    expect(Q.geotown.counts.beasts).toBeUndefined();
    expect(Q.faces.some((f) => f.group === 'geotown:beast')).toBe(false);
  });

  it('builds a Moroccan town\'s jamaa under its square minaret, donkeys in its lanes, its petit taxis on its streets only', () => {
    const region = Object.keys(REGIONS).find((r) => REGIONS[r].taxis > 0 && !REGIONS[r].tuktuks), geotown = { plan: 'machi', region, layout: ['FMF', 'TTS'] }, P = assembleGeotownScene({ ...M, geotown });
    for (const l of P.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    const sh = P.anchors.find((a) => a.kind === 'shrine');
    expect(sh.use).toBe('mosque');
    // (its minaret its own collider, square and tall over its hall; its golden balls over its crown)
    const tower = P.colliders.find((c) => c.of.endsWith(':tower')), hall = P.colliders.find((c) => c.of.endsWith(':hall'));
    expect(tower.max[0] - tower.min[0]).toBeCloseTo(tower.max[1] - tower.min[1], 3);
    expect(tower.max[2] - sh.floor).toBeGreaterThan(2.5 * (hall.max[2] - sh.floor));
    const gold = P.faces.filter((f) => f.group === 'geotown:gold' && f.corners.every((c) => c[0] >= tower.min[0] && c[0] <= tower.max[0] && c[1] >= tower.min[1] && c[1] <= tower.max[1]));
    expect(Math.max(...gold.flatMap((f) => f.corners.map((c) => c[2])))).toBeGreaterThan(tower.max[2] - 2.5);
    // (its beasts the region's donkeys)
    expect(P.geotown.counts.beasts).toBeGreaterThan(0);
    expect(P.colliders.some((c) => c.of === REGIONS[region].beasts.key)).toBe(true);
    // (each petit taxi at a street's gutter, none in the old town's lanes)
    const d = designMachi(geotown, { seed: M.seed }), streets = d.lanes.filter((l) => l.kind === 'street').map((l) => l.rect);
    const at = P.repeats.find((r) => r.group === 'geotown:taxi-paint').transforms;
    expect(at.length).toBe(P.geotown.counts.taxis);
    for (const { pos: [x, y] } of at) expect(streets.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)).toBe(true);
    expect(P.geotown.counts.tuktuks).toBeUndefined();
  });

  it('builds an Egyptian town\'s Mamluk mosque under its minaret of tiers, its blocks of bare brick, its microbuses on its streets only', () => {
    const region = Object.keys(REGIONS).find((r) => REGIONS[r].microbuses > 0), geotown = { plan: 'machi', region, layout: ['FMF', 'TTS'] }, P = assembleGeotownScene({ ...M, geotown });
    for (const l of P.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    const sh = P.anchors.find((a) => a.kind === 'shrine');
    expect(sh.use).toBe('mosque');
    // (its minaret its own collider, square, standing over its hall and its tomb's dome)
    const tower = P.colliders.find((c) => c.of.endsWith(':tower')), hall = P.colliders.find((c) => c.of.endsWith(':hall'));
    expect(tower.max[0] - tower.min[0]).toBeCloseTo(tower.max[1] - tower.min[1], 3);
    expect(tower.max[2]).toBeGreaterThan(hall.max[2]);
    // (its blocks of the informal city in bare brick; its beasts the region's donkeys; its tuk-tuks on its aprons)
    expect(P.faces.some((f) => f.group === 'geotown:brick')).toBe(true);
    expect(P.colliders.some((c) => c.of === REGIONS[region].beasts.key)).toBe(true);
    expect(P.geotown.counts.tuktuks).toBeGreaterThan(0);
    // (each microbus at a street's gutter, none in the old city's lanes)
    const d = designMachi(geotown, { seed: M.seed }), streets = d.lanes.filter((l) => l.kind === 'street').map((l) => l.rect);
    const at = P.repeats.find((r) => r.group === 'geotown:microbus-paint').transforms;
    expect(at.length).toBe(P.geotown.counts.microbuses);
    for (const { pos: [x, y] } of at) expect(streets.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)).toBe(true);
  });

  it('casts the sun\'s shadows from its buildings by day, none at night, and bakes them itself in the form render', () => {
    expect(P.geotown.counts.shaded).toBeGreaterThan(100);
    const lane = P.faces.filter((f) => f.group === 'geotown:lane');
    expect(lane.some((f) => f.cornerFills && new Set(f.cornerFills).size > 1)).toBe(true);
    expect(assembleGeotownScene({ ...M, hour: 'night' }).geotown.counts.shaded).toBeUndefined();
    const form = assembleGeotownScene(M, { formBuildings: true });
    expect(form.form.town.lights).toHaveLength(1);
    expect(form.form.town.gloss['geotown:glass']).toBeDefined();
    expect(form.geotown.counts.shaded).toBeUndefined();
  });

  it('lays its materials as tiles over each face\'s own paint: concrete, render, siding, stone, the stone under its lots', () => {
    const dressed = (g) => P.faces.filter((f) => f.group === g && f.texture).length;
    for (const g of ['geotown:concrete', 'geotown:siding', 'geotown:skirt', 'geotown:block', 'geotown:roof', 'geotown:timber']) expect(dressed(g), g).toBeGreaterThan(0);
    // (the tile lit by the face's own colour: two shop buildings' fronts keep their own paints)
    expect(P.faces.filter((f) => f.group === 'geotown:concrete' && f.texture).every((f) => f.textureLit)).toBe(true);
  });

  it('is the same scene for the same recipe, and draws no wire where it is asked for none', () => {
    expect(assembleGeotownScene(M).faces.length).toBe(P.faces.length);
    const bare = assembleGeotownScene({ ...M, geotown: { ...G, wires: false } });
    expect(bare.faces.some((f) => f.group === 'geotown:wire')).toBe(false);
    expect(bare.geotown.counts.poles).toBe(0);
  });
});
