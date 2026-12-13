// THE METRO'S HIGHWAYS: its expressways elevated over its arterials and along its shore (a lakeshore expressway, a
// crosstown, two cross highways flying over it and joining the shore's), held to their grade and clear of the ground,
// drawn as decks on piers, the street's tall kit cleared from under them, driven by the metro's traffic.
import { describe, it, expect } from 'vitest';
import { designGeocity } from './design.js';
import { readGeocity } from './metro.js';
import { diamondsOf, nextExit, highwaysOf, highwayLaws, deckAt, deckWidth, HIGHWAY, corridorHalf } from './highways.js';
import { highwayDetail } from './highway-detail.js';
import { assembleGeocityScene } from './scene.js';

const d = designGeocity({ evoke: 'neighbourhood' }, { seed: 2 }), H = d.highways;
const role = (r) => H.filter((h) => h.role === r);

describe('the metro\'s highways, planned', () => {
  it('runs four by default: one along its shore (over its waterfront\'s boulevard, waterfront.js), a crosstown over the arterial farthest from it, two cross highways over its outermost arterials the other way', () => {
    expect(H).toHaveLength(4);
    const [shore] = role('shore'), [cross0, cross1] = role('cross'), [town] = role('crosstown');
    expect(shore.boulevard).toBe(true);
    expect(shore.at).toBeLessThan(d.land.rect[1]);
    // (over the water where its shore is not reclaimed)
    expect(designGeocity({ evoke: 'neighbourhood', waterfront: false }, { seed: 2 }).highways.find((h) => h.role === 'shore').water).toBe(true);
    const ew = d.lines.filter((l) => l.axis === 'ew' && l.rank !== 'spine');
    expect(town.along).toBe(ew.slice().sort((p, q) => q.at - p.at)[0].id);
    const ns = d.lines.filter((l) => l.axis === 'ns' && l.rank !== 'spine').map((l) => l.at);
    expect([cross0.at, cross1.at].sort((p, q) => p - q)).toEqual([Math.min(...ns), Math.max(...ns)]);
    for (const h of [cross0, cross1]) { expect(h.joins).toEqual([shore.id]); expect(h.over).toEqual([town.id]); }
  });

  it('holds each to its grade, clear of the ground under it, a flyover clear of the deck it crosses, its join at the shore\'s level', () => {
    for (const l of highwayLaws(d, H)) expect(l.ok, l.value).toBe(true);
    const [shore] = role('shore'), [town] = role('crosstown');
    for (const h of role('cross')) {
      expect(deckAt(h, town.at) - HIGHWAY.depth - deckAt(town, h.at)).toBeGreaterThanOrEqual(HIGHWAY.clear);
      expect(Math.abs(deckAt(h, h.lo) - deckAt(shore, h.at))).toBeLessThan(0.5);
    }
  });

  it('keeps its corridor clear: the arterial it rides laid to its deck and its clearance, no neighbourhood within it', () => {
    for (const h of H.filter((x) => x.line || x.along !== 'shore')) {
      const l = d.lines.find((x) => x.id === h.along);
      if (!l) continue;
      expect(l.half).toBeGreaterThanOrEqual(corridorHalf(h.lanes) - 1e-6);
      const c = h.corridor;
      expect(c[2] - c[0] === h.hi - h.lo || c[3] - c[1] === h.hi - h.lo).toBe(true);
      for (const r of d.regions) expect(Math.min(c[2], r.rect[2]) - Math.max(c[0], r.rect[0]) <= 0.01 || Math.min(c[3], r.rect[3]) - Math.max(c[1], r.rect[1]) <= 0.01, `${r.id} in ${h.id}`).toBe(true);
    }
    expect(highwayLaws(d, H).find((l) => l.law === 'highway-corridor').ok).toBe(true);
  });

  it('stands its piers in its arterial\'s kerb lanes and never in a crossing', () => {
    for (const h of H.filter((x) => x.role !== 'shore')) {
      const l = d.lines.find((x) => x.id === h.along), kerb = l.bands.filter((b) => b.kind === 'parking').map((b) => (b.from + b.to) / 2);
      for (const p of h.piers) {
        expect(p.cols).toEqual(kerb);
        for (const o of d.lines.filter((x) => x.axis !== l.axis)) expect(Math.abs(p.u - o.at)).toBeGreaterThan(o.half);
      }
    }
    expect(deckWidth(3)).toBeCloseTo(2 * (3 * HIGHWAY.lane + 2 * HIGHWAY.shoulder) + HIGHWAY.median, 6);
  });

  it('runs none where its recipe says `highways: false`, those it names where it says, and refuses a line it has not', () => {
    expect(designGeocity({ evoke: 'neighbourhood', highways: false }, { seed: 2 }).highways).toBeUndefined();
    const one = designGeocity({ evoke: 'neighbourhood', highways: { along: ['ew-1'] } }, { seed: 2 }).highways;
    expect(one.map((h) => h.along)).toEqual(['ew-1']);
    expect(() => highwaysOf({ ...d, metro: { ...d.metro, highways: { count: 1, lanes: 3, height: 10, along: ['ns-99'] } } })).toThrow(/not an arterial/);
    expect(() => readGeocity({ highways: { count: 9 } })).toThrow(/highways is false or/);
  });
});

describe('the metro\'s highways, built', () => {
  const p = assembleGeocityScene({ kind: 'geocube', cube: 'valley-morning', show: 'geocity', seed: 2, geocity: { evoke: 'neighbourhood' } });
  it('lays each deck on its piers, driven by its traffic, the street\'s lamps and trees cleared from under it', () => {
    expect(p.geocity.highways.map((h) => h.role)).toEqual(H.map((h) => h.role));
    const deck = p.faces.filter((f) => f.group === 'geocity:highway');
    expect(deck.length).toBeGreaterThan(H.reduce((a, h) => a + h.stations.length / 2 - 1, 0) - 1);
    // (a column a walker's box where the evocation masses its neighbourhoods; none out past them)
    const piers = p.colliders.filter((c) => c.of.endsWith(':pier')), massed = d.regions.filter((r) => d.evoked.regions.includes(r.id));
    expect(piers.length).toBeLessThanOrEqual(H.reduce((a, h) => a + h.piers.reduce((b, q) => b + q.cols.length, 0), 0));
    for (const c of piers) expect(massed.some((r) => c.min[0] >= r.rect[0] - 2 && c.max[0] <= r.rect[2] + 2 && c.min[1] >= r.rect[1] - 2 && c.max[1] <= r.rect[3] + 2)).toBe(true);
    expect(p.flow.lanes.filter((L) => H.some((h) => h.id === L.line)).length).toBe(H.reduce((a, h) => a + 2 * h.lanes, 0));
    // (no street lamp under a deck lower than it)
    const town = role('crosstown')[0];
    const lamps = p.repeats.filter((r) => r.group === 'geocity:lamp').flatMap((r) => r.transforms);
    const under = lamps.filter((t) => Math.abs(t.pos[1] - town.at) < town.w / 2 && t.pos[0] > town.lo && t.pos[0] < town.hi && t.pos[2] < deckAt(town, t.pos[0]) - 1);
    expect(under).toHaveLength(0);
    for (const id of ['highway-grade', 'highway-clear', 'faces']) expect(p.geocity.laws.find((l) => l.law === id).ok).toBe(true);
  });
});

describe('a district with a dock: a port on its shore, its highways given ramps', () => {
  const D = designGeocity({ evoke: 'neighbourhood', dock: true }, { seed: 2 });
  it('the main shore\'s segment before the evocation a port; ramps beside the decks, each from the deck\'s top down to the street short of an arterial, and one into the port', async () => {
    const { RAMP, rampsOf } = await import('./highways.js');
    const port = D.waterfront.find((w) => w.main).segments.filter((g) => g.kind === 'port');
    expect(port).toHaveLength(1);
    // (without the word: no port, no ramps, the corridor its own)
    expect(d.waterfront.flatMap((w) => w.segments).some((g) => g.kind === 'port')).toBe(false);
    expect(d.ramps).toBeUndefined();
    const toPort = D.ramps.filter((r) => r.port);
    expect(toPort).toHaveLength(1);
    expect(toPort[0].u1).toBeGreaterThan(port[0].a0);
    for (const r of D.ramps) {
      const h = D.highways.find((x) => x.id === r.highway);
      expect(h.water).toBeFalsy();
      // (beside its deck, in the room its corridor keeps, never on it)
      expect(Math.abs(r.at - h.at)).toBeCloseTo(h.w / 2 + RAMP.room / 2, 2);
      expect(r.z0).toBeCloseTo(deckAt(h, r.u0), 1);
      if (!r.port) expect((r.z0 - r.z1) / Math.abs(r.u1 - r.u0)).toBeLessThanOrEqual(RAMP.grade * 1.03);
    }
    expect(D.highways.every((h) => h.water || (h.axis === 'x' ? h.corridor[3] - h.corridor[1] : h.corridor[2] - h.corridor[0]) >= h.w + 2 * (HIGHWAY.side + RAMP.room) - 0.01)).toBe(true);
    expect(rampsOf({ highways: [] })).toEqual([]);
  });
});

describe('ramps as interchanges (`ramps: \'diamond\'`): each on a slip road to its crossing', () => {
  const D = designGeocity({ evoke: 'neighbourhood', dock: true, ramps: 'diamond' }, { seed: 2 });
  it('lays off ramps before a crossing and on ramps after it, the way the traffic runs, each foot on its slip road to the crossing street\'s kerb', async () => {
    const { RAMP, DIAMOND } = await import('./highways.js');
    const land = D.ramps.filter((r) => !r.port);
    expect(land.length).toBeGreaterThan(0);
    expect(new Set(land.map((r) => r.kind))).toEqual(new Set(['off', 'on']));
    for (const r of land) {
      const h = D.highways.find((x) => x.id === r.highway), c = D.lines.find((l) => l.id === r.crossing);
      expect(h.role === 'shore' || h.boulevard).toBeFalsy();
      // (its foot at the slip road's far end, the near end the crossing street's kerb)
      const kerb = [c.at - c.road / 2, c.at + c.road / 2];
      expect(r.slip.some((u) => kerb.some((k) => Math.abs(u - k) < 0.02))).toBe(true);
      expect(r.slip.some((u) => Math.abs(u - r.u1) < 0.02)).toBe(true);
      expect(r.slip[1] - r.slip[0]).toBeGreaterThanOrEqual(DIAMOND.lead - 0.01);
      // (the traffic keeps right: on the east side it runs north, on the north side west; an off ramp comes down the way it runs, toward
      // its crossing, and an on ramp climbs the way it runs, away from it)
      const run = h.axis === 'x' ? -r.side : r.side, down = Math.sign(r.u1 - r.u0);
      expect(down).toBe(r.kind === 'off' ? run : -run);
      expect(Math.sign(c.at - r.u1)).toBe(r.kind === 'off' ? run : -run);
      expect(Math.abs(r.u1 - r.u0)).toBeLessThanOrEqual(DIAMOND.most);
      expect(r.w).toBe(RAMP.w);
    }
    // (none over another on a side of a deck; the law says it and why the rest were left out)
    const law = D.laws.find((l) => l.law === 'ramps');
    expect(law.ok, law.value).toBe(true);
    expect(law.value).toMatch(/left out/);
    expect(D.slips).toHaveLength(land.length);
    expect(D.ramps.filter((r) => r.port)).toHaveLength(1);
    expect(() => readGeocity({ evoke: 'neighbourhood', ramps: 'cloverleaf' })).toThrow(/ramps is 'diamond'/);
  });

  it('draws each slip road as road where the walk was, and each ramp\'s foot at the road\'s height', () => {
    const P = assembleGeocityScene({ kind: 'geocube', cube: 'valley-morning', show: 'geocity', seed: 2, geocity: { evoke: 'neighbourhood', dock: true, ramps: 'diamond' } });
    expect(P.repeats.filter(r => r.group === 'geocity:guide').length).toBeGreaterThanOrEqual(D.ramps.length);
    const inside = (f, x, y) => { const c = f.corners; let w = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > y) !== (c[j][1] > y) && x < ((c[j][0] - c[i][0]) * (y - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) w = !w; return w; };
    for (const s of D.slips.slice(0, 4)) {
      const x = (s.rect[0] + s.rect[2]) / 2, y = (s.rect[1] + s.rect[3]) / 2;
      expect(P.faces.some((f) => f.group === 'geocity:walk' && inside(f, x, y))).toBe(false);
      expect(P.faces.some((f) => f.group === 'geocity:road' && inside(f, x, y))).toBe(true);
    }
  });
});

describe('highway wayfinding', () => {
  it('keeps left and right traffic on the correct side on both axes', () => {
    for (const traffic of ['left', 'right']) {
      const D = designGeocity({ evoke: 'neighbourhood', ramps: 'diamond' }, { seed: 2 });
      const city = { ...D, grammar: { ...D.grammar, traffic } };
      const { ramps } = diamondsOf(city);
      const detail = highwayDetail({ ...city, ramps }, 320, {});
      const count = key => detail.find(g => g.group === 'geocity:' + key)?.transforms.length ?? 0;
      expect(count('merge-yield')).toBe(ramps.filter(r => r.kind === 'on').length);
      expect(count('split-marker')).toBe(ramps.filter(r => r.kind === 'off').length);
      expect(new Set(ramps.map(r => r.axis))).toEqual(new Set(['x', 'y']));
      for (const r of ramps) {
        const dir = Math.sign(r.u1 - r.u0) * (r.kind === 'on' ? -1 : 1);
        expect(r.side).toBe(dir * (traffic === 'right' ? 1 : -1) * (r.axis === 'x' ? -1 : 1));
        const paint = detail.find(g => g.group === 'geocity:ramp-paint-' + r.id);
        const { pos, rotZ } = paint.transforms[0];
        const forward = r.axis === 'x' ? -Math.sin(rotZ) : Math.cos(rotZ);
        expect(forward).toBeCloseTo(dir);
        for (const [,y,z] of paint.template.flatMap(f => f.corners)) {
          const t = y * forward / (r.u1 - r.u0);
          expect(t).toBeGreaterThanOrEqual(-1e-6);
          expect(t).toBeLessThanOrEqual(1.000001);
          expect(pos[2] + z).toBeCloseTo(r.z0 + t * (r.z1 - r.z0) + .035, 4);
        }
        const h = city.highways.find(x => x.id === r.highway);
        const apron = detail.find(g => g.group === 'geocity:apron-paint-' + r.id);
        for (const [,y,z] of apron.template.flatMap(f => f.corners))
          expect(r.z0 + z).toBeCloseTo(deckAt(h, r.u0 + y * forward) + .04, 4);
        if (r.kind === 'on') {
          const exit = ramps.find(x => x.id === r.exit);
          expect(exit.kind).toBe('off');
          expect(exit.crossing).not.toBe(r.crossing);
        }
      }
    }
  });

  it('routes through a real junction or an open return, never a flyover', () => {
    const shore = { id: 'shore', lo: 0, hi: 500, at: 0 };
    const cross = { id: 'cross', lo: 14, hi: 400, at: 250 };
    const D = { highways: [shore, cross] };
    const on = { highway: 'cross', u0: 100, u1: 200, kind: 'on' };
    const off = { highway: 'shore', u0: 300, u1: 400, kind: 'off' };
    expect(nextExit(D, [on, off], on)).toBeUndefined();
    cross.joins = ['shore'];
    expect(nextExit(D, [on, off], on)).toBe(off);
    const back = { ...off, highway: 'cross' };
    expect(nextExit(D, [on, back], on)).toBeUndefined();
    D.spec = { ramps: 'diamond' };
    expect(nextExit(D, [on, back], on)).toBe(back);
  });
});

describe('highway structures', () => {
  it('fits the steelwork into the existing deck depth and keeps boards away from signs and merges', async () => {
    const { aboveDeck, underDeck } = await import('./highway-structure.js');
    const { highwayGuides } = await import('./highway-guides.js');
    const { RAMP } = await import('./highways.js');
    const city = designGeocity({ evoke: 'neighbourhood', ramps: 'diamond' }, { seed: 2 });
    const spans = underDeck(city, 320, {}).filter(g => g.group.startsWith('geocity:girders-'));
    expect(spans.flatMap(g => g.transforms)).toHaveLength(city.highways.reduce((n,h) => n+h.stations.length/2-1, 0));
    for (const span of spans) {
      const heights = span.template.flatMap(f => f.corners.map(p => p[2]));
      expect(Math.min(...heights)).toBeCloseTo(-HIGHWAY.depth, 5);
      expect(Math.max(...heights)).toBeLessThan(0);
    }
    const guides = highwayGuides(city, 2, 320, {});
    const boards = aboveDeck(city, guides, 2, 320, {});
    expect(boards.some(g => g.group.startsWith('geocity:billboard-'))).toBe(true);
    expect(boards.some(g => g.group.startsWith('geocity:lane-gantry-'))).toBe(true);
    const sites = [];
    for (const { pos: [x,y,z] } of boards.flatMap(g => g.transforms)) {
      for (const [a,b] of sites) expect(Math.hypot(x-a,y-b)).toBeGreaterThanOrEqual(120);
      sites.push([x,y]);
      for (const { pos: [a,b] } of guides.flatMap(g => g.transforms))
        expect(Math.hypot(x-a,y-b)).toBeGreaterThan(60);
      const road = city.highways.find(h => Math.abs(h.at-(h.axis === 'x' ? y : x)) <= h.w/2);
      const u = road.axis === 'x' ? x : y;
      expect(z).toBeCloseTo(deckAt(road,u), 5);
      for (const r of city.ramps.filter(r => r.highway === road.id))
        expect(Math.abs(r.u0-u)).toBeGreaterThanOrEqual(RAMP.open+30);
    }
  });
});
