import { describe, it, expect } from 'vitest';
import { assembleStageScene, planStage, buildStageGeometry, STAGE_KITS, stageKitEraOf } from './stage.js';
import { withProgram } from './programs.js';
import { barDress, DEVIL_STROKES } from './bar-dress.js';
import { barTexture, BAR_KEYS } from './bar-tiles.js';
import { DIVE_BAR } from './style/dive-bar.js';
import { breakablesOf } from '../playscape/destruct/breakability.js';

// the dive bar (kit `dive-bar`): machine checks for the style card's principles, on a tavern's rooms (its taproom the
// bar room, a dive's size), its back wall carrying the doorway to the kitchen behind the bar
const BAR = withProgram({ kind: 'stage', kit: 'dive-bar', program: { use: 'tavern', seed: 157, rooms: { taproom: { w: 13, d: 10, h: 4.2 } } } });
const scene = assembleStageScene(BAR), plan = planStage(BAR), geom = buildStageGeometry(plan), dress = barDress(plan, geom);
const r = plan.rooms.find((x) => x.id === 'taproom');
const P = DIVE_BAR.principles, D = DIVE_BAR;
const centroid = (f) => f.corners.reduce((s, p) => [s[0] + p[0] / f.corners.length, s[1] + p[1] / f.corners.length, s[2] + p[2] / f.corners.length], [0, 0, 0]);
const inRoom = (p) => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1;
const anchor = (id) => dress.anchors.find((a) => a.id === id);

describe('the dive bar', () => {
  it('its tiles paint; its rooms are its own shell, lit by its dressing', () => {
    for (const k of BAR_KEYS) expect(barTexture(k)).toMatch(/^data:image\/png;base64,/);
    expect(STAGE_KITS['dive-bar'].shell).toBe('bar');
    expect(geom.seats).toEqual([]);
    expect(scene.faces.length).toBeGreaterThan(1000);
  });

  it(P[0], () => {
    const groups = new Set(scene.faces.map((f) => f.group));
    for (const g of ['stage:floor', 'stage:wall', 'stage:upper', 'stage:brick', 'stage:ceiling', 'stage:trim', 'stage:beam']) expect(groups.has(g), g).toBe(true);
    // (the brick on the back wall alone, in the bar room; plaster on the others)
    const brick = scene.faces.filter((f) => f.group === 'stage:brick' && inRoom(centroid(f).map((v, i) => (i === 1 ? v - 0.5 : v))));
    expect(brick.length).toBeGreaterThan(0);
    expect(brick.every((f) => Math.abs(centroid(f)[1] - r.y1) < 0.05)).toBe(true);
    // (a tall room's picture rail, its frieze darker than the plaster under it)
    const fr = geom.faces.find((f) => f.group === 'stage:frieze'), up = geom.faces.find((f) => f.group === 'stage:upper');
    expect(fr.tint[0]).toBeLessThan(up.tint[0]);
  });

  it(P[1], () => {
    const C = anchor('bar-counter');
    // (the counter along the back wall, most of its length, a lane behind it; the back-bar against the wall behind the lane,
    // split round the doorway to the back)
    expect(C.solid).toBe(true);
    // (broken in front of the doorway to the back: the way through kept clear)
    const counters = dress.anchors.filter((a) => a.id.startsWith('bar-counter'));
    expect(counters.reduce((s, a) => s + a.box.max[0] - a.box.min[0], 0)).toBeGreaterThan((r.x1 - r.x0) * D.counter.share * 0.6);
    for (const op of r.openings['+y']) for (const a of counters) expect(a.box.max[0] <= op.lo || a.box.min[0] >= op.hi).toBe(true);
    expect(r.y1 - C.box.max[1]).toBeCloseTo(D.counter.lane, 2);
    const backs = dress.anchors.filter((a) => a.id.startsWith('back-bar'));
    expect(backs.length).toBeGreaterThan(0);
    const door = r.openings['+y'][0];
    for (const b of backs) expect(b.box.max[0] <= door.lo + 1e-6 || b.box.min[0] >= door.hi - 1e-6).toBe(true);
    expect(scene.faces.filter((f) => f.group === 'stage:bottle').length).toBeGreaterThan(300);
    expect(scene.faces.some((f) => f.group === 'stage:mirror')).toBe(true);
  });

  it(P[2], () => {
    const pend = dress.lights.filter((l) => l.fixture === 'pendant'), scon = dress.lights.filter((l) => l.fixture === 'sconce');
    // (a pendant down the bar every `along`, one over each table and booth; none higher than `hang` in a tall room)
    expect(pend.length).toBeGreaterThan(3);
    for (const l of pend) expect(l.at[2]).toBeLessThanOrEqual(D.pendant.hang);
    expect(scon.length).toBeGreaterThan(1);
    // (darker toward the door: a front sconce weaker than one of the same kind further back)
    const ys = scon.map((l) => l.at[1]), byY = [...scon].sort((a, b) => a.at[1] - b.at[1]);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1);
    expect(byY[0].intensity).toBeLessThan(byY.at(-1).intensity);
    expect(byY[0].intensity).toBeLessThan(D.sconce.intensity * 0.6);
    // (warm, all of them)
    for (const l of [...pend, ...scon]) expect(parseInt(l.color.slice(1, 3), 16)).toBeGreaterThan(parseInt(l.color.slice(5, 7), 16));
  });

  it(P[3], () => {
    const neon = dress.lights.filter((l) => l.fixture === 'neon'), devil = neon.find((l) => l.color === D.neon.light.color);
    expect(devil).toBeTruthy();
    // (over the back-bar, on the brick)
    expect(r.y1 - devil.at[1]).toBeLessThan(1);
    expect(devil.at[2]).toBeGreaterThan(D.backbar.mirror.z1);
    expect(scene.faces.filter((f) => f.group === 'stage:neon').length).toBeGreaterThan(DEVIL_STROKES.length * 6);
    // (the side signs their own colours)
    expect(neon.map((l) => l.color).sort()).toEqual([D.neon.light.color, ...D.signs.map((s) => s.light)].sort());
  });

  it('the room is laid round its middle, where its fights are fought: stools, booths and tables solid at its edges', () => {
    const mid = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], keep = D.table.clear * Math.min(r.x1 - r.x0, r.y1 - r.y0);
    const solids = dress.anchors.filter((a) => a.solid);
    expect(solids.filter((a) => /^table-\d+$/.test(a.id)).length).toBeGreaterThan(1);
    expect(solids.filter((a) => a.id.startsWith('booth-')).length).toBe(D.booth.n);
    for (const a of solids.filter((x) => /^(table|booth)-\d+$/.test(x.id))) expect(Math.hypot(a.at[0] - mid[0], a.at[1] - mid[1]), a.id).toBeGreaterThan(keep);
    // (a booth never in front of the street door: the bar's own, drawn at the front wall's middle, its pane lit)
    const mx = (r.x0 + r.x1) / 2;
    for (const a of solids.filter((x) => x.id.startsWith('booth-'))) expect(a.box.max[0] <= mx - D.street.w / 2 || a.box.min[0] >= mx + D.street.w / 2).toBe(true);
    expect(scene.faces.some((f) => f.group === 'stage:glass' && Math.abs(centroid(f)[0] - mx) < 0.1)).toBe(true);
  });

  it('each table and each chair round it is a thing of its own, so a game whose destruction takes cover breaks them one by one', () => {
    const tables = dress.anchors.filter((a) => /^table-\d+$/.test(a.id)), chairs = dress.anchors.filter((a) => /^table-\d+-chair-\d+$/.test(a.id));
    expect(tables.every((a) => a.form === 'table' && a.solid)).toBe(true);
    expect(chairs.length).toBe(tables.length * D.table.chairs);
    expect(chairs.every((a) => a.form === 'chair' && a.solid)).toBe(true);
    // (each its own faces, by its id: the page hides what broke and swaps in its pieces)
    for (const a of [...tables, ...chairs]) expect(scene.faces.some((f) => f.node === a.id), a.id).toBe(true);
    const B = breakablesOf({ anchors: dress.anchors, faces: scene.faces, colliders: tables.concat(chairs).map((a) => ({ of: a.id, min: a.box.min, max: a.box.max })) }, 'cover');
    expect(B.things.map((t) => t.id).sort()).toEqual([...tables, ...chairs].map((a) => a.id).sort());
    expect(breakablesOf({ anchors: dress.anchors, faces: scene.faces, colliders: [] }, 'objects').breakables).toEqual([]);   // (objects: crates and pots, never the furniture)
  });

  it(P[4], () => {
    // (a short bar, few seats: a handful of stools, the card's booths, two tables; the jukebox in a front corner, the
    // dartboard on the side wall)
    const stools = new Set(scene.faces.filter((f) => f.group === 'stage:leather' && centroid(f)[2] > 0.6 && centroid(f)[2] < 0.9).map((f) => centroid(f)[0].toFixed(0)));
    expect(stools.size).toBeLessThanOrEqual(8);
    expect(dress.anchors.filter((a) => /^table-\d+$/.test(a.id)).length).toBeLessThanOrEqual(2);
    expect(anchor('jukebox')).toMatchObject({ solid: true });
    expect(anchor('jukebox').box.min[1] - r.y0).toBeLessThan(0.3);
    expect(scene.faces.some((f) => f.group === 'stage:dartboard')).toBe(true);
  });

  it('read in the form render by default (the seventh generation: its lamps light its materials and cast); a cube\'s era over it, and a kit that names none as it was', () => {
    expect(stageKitEraOf(BAR)).toBe('gen-7');
    expect(stageKitEraOf({ ...BAR, geocube: 'gothic-night' })).toBe(null);
    expect(stageKitEraOf({ kind: 'stage', kit: 'gothic-stone' })).toBe(null);
    // (and its own shade, black between the lamps: its people lit by the lamps where they stand; a stage's own over it)
    expect(plan.shade).toBe(STAGE_KITS['dive-bar'].shade);
    expect(planStage(withProgram({ kind: 'stage', kit: 'dive-bar', shade: 0.4, program: { use: 'tavern', seed: 157, rooms: { taproom: { w: 13, d: 10, h: 4.2 } } } })).shade).toBe(0.4);
    expect(planStage(withProgram({ kind: 'stage', kit: 'gothic-stone', program: { use: 'tavern', seed: 1 } })).shade ?? null).toBe(null);
  });

  it('deterministic: the same recipe, the same bar', () => {
    expect(JSON.stringify(barDress(plan, geom).lights)).toBe(JSON.stringify(dress.lights));
  });
});
