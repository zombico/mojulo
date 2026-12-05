// A BOSS'S LAIR (gameworld/lair.js): a world map whose climax calls a boss of the boss shelf has it taken off the climax
// and fought in a cave chamber of its own, a page more after the last; a climax whose boss is a foe like any, as it was.
import { describe, it, expect } from 'vitest';
import { LAIR, LAIR_RUN, lairBossOf, withoutLairBoss, lairStage, lairArena, readLairRun, lairRunWalls } from './lair.js';
import { controllableChannelScript } from '../scene/channels/controllable/index.js';
import { faceInScript } from '../scene/channels/controllable/face-in.js';
import { VEHICLES, VEHICLE_IDS } from '../boss/vehicles.js';
import { DRAGONS, DRAGON_IDS, DRAGON_RISE } from '../boss/dragons.js';
import { standFoe, readBestiary } from './foes.js';
import { composeLive } from '../worlds/controllable/compose.js';

const beast = VEHICLE_IDS.find((k) => VEHICLES[k].figure);
const sketch = { scenario: { beats: [{ id: 'pack', kind: 'fight', foes: { grunt: 2 } }, { id: 'climax', kind: 'climax', foes: { boss: 1 } }] } };
const G = (vehicle) => ({ foes: { grunt: { class: 'brute' }, boss: { class: 'brute', rank: 'boss', ...(vehicle ? { vehicle } : {}) } } });
// (a dragon whose rise brings an arena event: the one that shows the event runs)
const drake = DRAGON_IDS.find((k) => DRAGONS[k].rise.event) ?? DRAGON_IDS[0];
const GD = { foes: { grunt: { class: 'brute' }, boss: { class: 'brute', rank: 'boss', dragon: drake } } };

describe('a boss\'s lair', () => {
  it('a climax whose boss stands as a boss of the shelf is taken off its page and fought in a lair of its own', () => {
    const b = lairBossOf(G(beast), { sketch });
    expect(b).toEqual({ kind: 'boss', beat: 'climax' });
    const g = withoutLairBoss({ sketch }, b);
    expect(g.sketch.scenario.beats.find((x) => x.id === 'climax').foes).toBeUndefined();
    expect(g.sketch.scenario.beats.find((x) => x.id === 'pack').foes).toEqual({ grunt: 2 });
    // (read as the grid carries it, too)
    expect(withoutLairBoss({ grid: { sketch } }, b).grid.sketch.scenario.beats[1].foes).toBeUndefined();
    const S = lairStage('lvl', 4, b, G(beast));
    expect(S).toMatchObject({ level: 'lvl', section: 'lair', index: 4, boss: 'boss' });
    expect(S.manifest).toMatchObject({ kind: 'dungeon', fire: true, castLight: { cave: LAIR.cast } });
    expect(S.manifest.chambers[0].radius).toBe(LAIR.chamber.radius);
    expect(S.label).toContain(VEHICLES[beast].name.replace(/^The /, ''));
  });
  it('a climax whose boss is a foe like any keeps it: no lair', () => {
    expect(lairBossOf(G(null), { sketch })).toBeNull();
  });
  it('a dragon is fought in its lair: on four legs, then risen, its rise its element\'s', () => {
    expect(lairBossOf(GD, { sketch })).toEqual({ kind: 'boss', beat: 'climax' });
    expect(lairStage('lvl', 4, { kind: 'boss', beat: 'climax' }, GD).label).toBe(`${DRAGONS[drake].name}'s lair`);
    expect(() => readBestiary({ boss: { class: 'brute', dragon: 'wyrm-of-nowhere' } })).toThrow(/dragon/);
    // (stood: its body the primary form, its risen form the figure its rise swaps on, its class's weapon left off)
    const part = { figures: {}, entities: [] };
    const e = standFoe(GD, part, { id: 'foe-boss-1', eid: 'boss', entry: GD.foes.boss, at: [...LAIR.boss], heading: 0 }, { more: { arena: lairArena() } });
    expect(part.figures['foe-boss']).toEqual({ dragon: { id: drake, form: 'primary' } });
    expect(part.figures['foe-boss-risen']).toEqual({ dragon: { id: drake, form: 'risen' } });
    expect(e.body.figure).toBe('foe-boss');
    expect(e.rule.boss).toMatchObject({ kind: 'human', figures: ['foe-boss-risen'], arena: lairArena() });
    expect(e.rule.boss.phases[0].figure).toBeUndefined();
    expect(e.rule.boss.phases.slice(1).every((ph) => ph.figure === 'foe-boss-risen')).toBe(true);
    expect(e.rule.mind).toMatchObject({ rank: 'boss' });
    expect(e.rule.mind.phases[0].below).toBe(DRAGON_RISE.below);
    expect(e.rule.loadout).toBeUndefined();
    // (on the live runtime: crossing into its rise it wears the risen form and its rise's event runs)
    const E = composeLive(), hooks = { ground: () => 0 };
    const pilot = { id: 'p', pilotable: true, team: 'hero', rule: { type: 'platform', speed: 5, eye: 0, jumpSpeed: 0 }, body: { type: 'mesh', hittable: true, hp: 100, egg: { a: 0.35, c: 0.9, cz: 0.9 } }, transform: { pos: [8, 0, 0], heading: Math.PI } };
    const s = E.createWorld({ camera: { rule: 'follow', target: 'p' }, entities: [pilot, { ...e, rule: { ...e.rule, type: 'none' }, transform: { pos: [0, 0, 0], heading: 0 } }] });
    for (let k = 0; k < 2; k++) E.stepWorld(s, {}, 0.05, hooks);
    expect(s.byId['foe-boss-1'].body.figure).toBe('foe-boss');
    s.byId['foe-boss-1'].mindPhase = 0;
    for (let k = 0; k < 2; k++) E.stepWorld(s, {}, 0.05, hooks);
    expect(s.byId['foe-boss-1'].body.figure).toBe('foe-boss-risen');
    if (DRAGONS[drake].rise.event === 'burn') expect(s.bossHazards.length).toBeGreaterThan(0);
  });

  it('a lone lair is one chamber, its boss counting each blow it lands: no run, no tunnels, no walls', () => {
    const S = lairStage('lvl', 4, { kind: 'boss', beat: 'climax' }, GD);
    expect(S.run).toBeUndefined();
    expect(S.manifest.chambers.map((c) => c.id)).toEqual(['lair']);
    expect(S.manifest.tunnels).toBeUndefined(); expect(S.manifest.colliders).toBeUndefined();
    const part = { figures: {}, entities: [] };
    const e = standFoe(GD, part, { id: 'foe-boss-1', eid: 'boss', entry: GD.foes.boss, at: [...LAIR.boss], heading: 0 }, { more: { arena: lairArena(), counts: true } });
    expect(e.rule.boss.counts).toBe(true);
    expect([e.rule.boss.room, e.rule.boss.meet, e.rule.post]).toEqual([undefined, undefined, undefined]);
    expect(e.rule.mind.motivation).not.toBe('guard');
  });

  it('reached down a cave run: a mouth, a hall, a niche off it and the lair, joined by tunnels and walled where a body walks', () => {
    const run = readLairRun({ run: { grunt: 3 }, find: 'healing draught' }, 'x');
    const S = lairStage('lvl', 4, { kind: 'boss', beat: 'climax' }, GD, run);
    expect(S.run).toEqual({ run: { grunt: 3 }, find: 'healing draught' });
    expect(S.manifest.chambers.map((c) => c.id)).toEqual(['lair', ...LAIR_RUN.chambers.map((c) => c.id)]);
    expect(S.manifest.tunnels.map((t) => `${t.from}>${t.to}`)).toEqual(['mouth>hall', 'hall>niche', 'hall>lair']);
    expect(S.manifest.colliders).toEqual(lairRunWalls());
    // (the walls: a body walked down each tunnel's line, from chamber to chamber, meets no box; one that strays off a
    // chamber's floor past its rock, or out of a tunnel's lane, stands in one)
    const W = lairRunWalls(), inBox = (x, y) => W.some((b) => x > b.min[0] && x < b.max[0] && y > b.min[1] && y < b.max[1]);
    const at = Object.fromEntries(S.manifest.chambers.map((c) => [c.id, c]));
    for (const t of S.manifest.tunnels) {
      const A = at[t.from].at, B = at[t.to].at;
      for (let k = 0; k <= 40; k++) { const u = k / 40; expect(inBox(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u), `${t.from}>${t.to} ${u}`).toBe(false); }
      // (a step to the side of the tunnel's middle, past its lane, is walled)
      const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], side = A[0] === B[0] ? [t.radius, 0] : [0, t.radius];
      expect(inBox(mid[0] + side[0], mid[1] + side[1])).toBe(true); expect(inBox(mid[0] - side[0], mid[1] - side[1])).toBe(true);
    }
    for (const c of S.manifest.chambers) {
      const ways = S.manifest.tunnels.filter((t) => t.from === c.id || t.to === c.id).map((t) => { const o = at[t.from === c.id ? t.to : t.from].at; return Math.atan2(o[1] - c.at[1], o[0] - c.at[0]); });
      let walled = 0, n = 0;
      for (let k = 0; k < 36; k++) {
        const a = (k / 36) * 2 * Math.PI;
        if (ways.some((w) => Math.abs(Math.atan2(Math.sin(a - w), Math.cos(a - w))) < 0.6)) continue;
        n++; if (inBox(c.at[0] + (c.radius + 0.9) * Math.cos(a), c.at[1] + (c.radius + 0.9) * Math.sin(a))) walled++;
      }
      expect(walled, c.id).toBe(n);
      expect(inBox(c.at[0], c.at[1]), c.id).toBe(false);
    }
  });

  it('a lair\'s word is its band and its find; anything else is refused', () => {
    expect(readLairRun({ run: { grunt: 2 } }, 'x')).toEqual({ run: { grunt: 2 } });
    expect(() => readLairRun(null, 'x')).toThrow(/run: \{ <foe>: n \}/);
    expect(() => readLairRun({ run: { grunt: 2 }, boss: 1 }, 'x')).toThrow(/x\.boss is not a lair's word/);
    expect(() => readLairRun({ run: {} }, 'x')).toThrow(/x\.run is the band/);
    expect(() => readLairRun({ run: { grunt: 9 } }, 'x')).toThrow(/x\.run is the band/);
    expect(() => readLairRun({ run: { grunt: 1 }, find: ' ' }, 'x')).toThrow(/x\.find is the item/);
  });

  it('on a run its boss guards the lair and waits there: no move, and not on the HUD, till she first comes into its room, its entrance said once', () => {
    const part = { figures: {}, entities: [] };
    const e = standFoe(GD, part, { id: 'foe-boss-1', eid: 'boss', entry: GD.foes.boss, at: [...LAIR_RUN.boss], heading: Math.PI / 2 }, { more: { arena: lairArena(), counts: true, room: [...LAIR_RUN.room], guard: LAIR_RUN.guard, meet: true } });
    expect(e.rule.boss).toMatchObject({ room: LAIR_RUN.room, meet: true, counts: true });
    expect(e.rule).toMatchObject({ post: LAIR_RUN.boss, guardRadius: LAIR_RUN.guard, mind: { motivation: 'guard' } });
    const E = composeLive(), hooks = { ground: () => 0 };
    const pilot = { id: 'p', pilotable: true, team: 'hero', rule: { type: 'platform', speed: 5, eye: 0, jumpSpeed: 0 }, body: { type: 'mesh', hittable: true, egg: { a: 0.35, c: 0.9, cz: 0.9 } }, transform: { pos: [0, 60, 0], heading: -Math.PI / 2 } };
    const s = E.createWorld({ camera: { rule: 'follow', target: 'p' }, entities: [pilot, { ...e, transform: { pos: [...LAIR_RUN.boss], heading: Math.PI / 2 } }] });
    // (its entrance said on the bus the first time she comes in, `boss:met:<id>`, and never again)
    const met = []; let prev = null;
    const step = () => { E.stepWorld(s, {}, 0.05, hooks); const F = E.castFacts(s, prev); prev = F.prev; met.push(...F.events.filter((x) => x.type === 'boss:met:foe-boss-1')); };
    for (let k = 0; k < 20; k++) step();
    expect(met).toEqual([]);
    expect(s.bosses?.['foe-boss-1']).toBeUndefined();
    expect(Math.hypot(s.byId['foe-boss-1'].transform.pos[0] - LAIR_RUN.boss[0], s.byId['foe-boss-1'].transform.pos[1] - LAIR_RUN.boss[1])).toBeLessThan(0.5);
    s.byId.p.transform.pos = [0, 10, 0];
    for (let k = 0; k < 2; k++) step();
    expect(s.bosses['foe-boss-1']).toMatchObject({ hp: e.body.hp });
    expect(met).toEqual([{ type: 'boss:met:foe-boss-1', entity: 'foe-boss-1' }]);
    // (met once, it stays on the HUD)
    s.byId.p.transform.pos = [0, 60, 0];
    for (let k = 0; k < 2; k++) step();
    s.byId.p.transform.pos = [0, 10, 0];
    for (let k = 0; k < 2; k++) step();
    expect(s.bosses['foe-boss-1']).toBeDefined();
    expect(met.length).toBe(1);
  });

  it('the chase faces the boss only while she stands in its room (`faceIn`), and a page that never asks carries none of it', () => {
    const hero = { id: 'hero', kind: 'walker', transform: { pos: [0, 0, 1], heading: 0 }, rule: {}, body: {} };
    expect(controllableChannelScript([hero], { rule: 'follow', face: 'b' }, {})).not.toContain('__faceIn');
    expect(controllableChannelScript([hero], { rule: 'follow', faceIn: { id: 'b', y: [-28, 28] } }, {})).toContain(faceInScript().trim());
    // (run a frame of it against a world: in the span it faces the boss, out of it it lets go)
    const cam = { rule: { faceIn: { id: 'b', y: [-28, 28] }, face: null } }, W = { pilotId: 'hero', byId: { __camera: cam, hero: { transform: { pos: [0, 10, 0] } } } };
    const frame = () => new Function('window', 'requestAnimationFrame', faceInScript())({ __mojCtrl: { world: W } }, () => {});
    frame(); expect(cam.rule.face).toBe('b');
    W.byId.hero.transform.pos = [0, 62, 0]; frame(); expect(cam.rule.face).toBeNull();
  });
});
