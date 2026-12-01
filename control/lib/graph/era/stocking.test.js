// A military base's stocking (stocking.js, laid by compose-dress.js layProps): a composed base building's rooms hold
// what a supply chain stocks them with, in place of the register's generic clusters, an extinguisher by each doorway,
// and the supply chain's laws read the result. One building stands for the procedure (the armoury: its weapons and its
// rounds); the laws are shown failing on things moved by hand, as an operator's patch would move them.
import { describe, expect, it } from 'vitest';
import { resolveCompose } from './compose.js';
import { resolveProps } from './compose-lay.js';
import { planStage } from './stage.js';
import { withProgram } from './programs.js';
import { stockLaws, roleOf, STOCK } from './stocking.js';
import { PIECES, propFaces } from './compose-dress.js';

const composed = (use) => resolveProps(resolveCompose({ kind: 'stage', program: { use, seed: 1 }, compose: 'military greys' }));
const lawOf = (laws, id) => laws.find((l) => l.id === id);

describe('a base building stocked', () => {
  const m = composed('armoury'), plan = planStage(withProgram(m)), kinds = (role) => new Set(m.props.filter((it) => roleOf(it.room) === role).map((it) => it.kind));

  it('each room its stock: the cages their weapon racks, the magazine its rounds, an extinguisher by the doors', () => {
    expect(kinds('cage').has('weapon-rack')).toBe(true);
    expect(kinds('magazine').has('ammo-crate')).toBe(true);
    expect(m.props.some((it) => it.kind === 'extinguisher')).toBe(true);
    // (no generic cluster: a drum, the military set's fuel, stands nowhere in an armoury)
    expect(m.props.some((it) => it.kind === 'drum')).toBe(false);
    for (const l of plan.compose.dress) expect(l.ok, `${l.id}: ${l.says}`).toBe(true);
    // every piece a stock line names is a piece the build knows
    for (const lines of Object.values(STOCK)) for (const [k] of lines) expect(PIECES[k], k).toBeDefined();
  });

  it('a sea pen\'s quays: its freight along its walls, and nothing over the basin its floor is opened for', () => {
    const pen = resolveProps(resolveCompose({ kind: 'stage', program: { use: 'sea-pen', seed: 1, basement: { hall: 9, lift: { w: 20, d: 82 } } }, compose: 'military greys' }));
    const P2 = planStage(withProgram(pen)), lift = P2.lifts[0], on = pen.props.filter((it) => roleOf(it.room) === 'pen');
    expect(on.filter((it) => it.kind === 'container').length).toBeGreaterThanOrEqual(STOCK.pen[0][1][0]);
    const [x0, y0, x1, y1] = lift.rect;
    // (its rim lined: pieces along the basin's edge, the walkway at the edge kept, a lane between them)
    const rim = on.filter((it) => it.id.includes('/rim/') && !it.id.includes('@'));
    expect(rim.length).toBeGreaterThan(8);
    for (const it of rim) { const d = Math.min(Math.abs(it.at[0] - x0), Math.abs(it.at[0] - x1), Math.abs(it.at[1] - y0), Math.abs(it.at[1] - y1)); expect(d).toBeGreaterThan(2.4); }
    // (no piece's middle over the opening: the dressing keeps off a lift's hole as off a stair's)
    expect(on.filter((it) => it.at && it.at[0] > x0 && it.at[0] < x1 && it.at[1] > y0 && it.at[1] < y1)).toEqual([]);
  });

  it('a test bay\'s floor: its instruments and consoles along its walls, its crated parts, carts and barriers round the floor', () => {
    const bay = resolveProps(resolveCompose({ kind: 'stage', program: { use: 'test-bay', seed: 1 }, compose: 'military greys' }));
    const on = bay.props.filter((it) => roleOf(it.room) === 'test-bay'), n = (k) => on.filter((it) => it.kind === k && !it.id.includes('@')).length;
    for (const [k, [least]] of STOCK['test-bay']) expect(n(k), k).toBeGreaterThanOrEqual(least);
    expect(bay.props.some((it) => roleOf(it.room) === 'test-control' && it.kind === 'radio-console')).toBe(true);
  });

  it('a test console\'s three screens are listed for the page to stream, on its glass, facing the way it faces', () => {
    const plan = planStage(withProgram(resolveCompose({ kind: 'stage', program: { use: 'test-bay', seed: 1 }, compose: 'military greys' })));
    const hall = plan.rooms.find((r) => roleOf(r.id) === 'test-bay'), it = { id: 'c', kind: 'test-console', room: hall.id, at: [(hall.x0 + hall.x1) / 2, (hall.y0 + hall.y1) / 2], facing: '+y' };
    const { faces, screens } = propFaces(plan, [it], (k) => ({ key: k, scale: 1, group: `stage:${k}` }));
    expect(screens.map((q) => q.show)).toEqual(['text', 'numbers', 'diagram']);
    for (const q of screens) {
      expect(q.n).toEqual([0, 1, 0]);
      expect(q.at[1]).toBeGreaterThan(it.at[1] - PIECES['test-console'].d / 2);    // (on the glass, out the way it faces)
      expect(q.w).toBeCloseTo(0.7, 3); expect(q.h).toBeCloseTo(0.64, 3);
    }
    expect(faces.filter((f) => f.emissive).length).toBe(18);                       // (the three panes of glass, lit dark)
    expect(propFaces(plan, [{ ...it, kind: 'desk' }], (k) => ({ key: k, scale: 1, group: `stage:${k}` })).screens).toBeUndefined();
  });

  it('a drawing floor laid in islands keeps its wall stock: its console, and its design boards beside it on the one wall', () => {
    const lab = resolveProps(resolveCompose({ kind: 'stage', program: { use: 'engineering', seed: 1, layouts: { 'drawing-floor': { layout: 'islands', lane: 2.8, margin: 2.6 } } }, compose: 'military greys' }));
    const on = lab.props.filter((it) => roleOf(it.room) === 'drawing-floor'), con = on.find((it) => it.kind === 'test-console'), boards = on.filter((it) => it.kind === 'design-board');
    expect(on.some((it) => it.id.includes('/layout/'))).toBe(true);                // (the figure laid)
    expect(boards.length).toBeGreaterThanOrEqual(STOCK['drawing-floor'][1][1][0]);  // (and the walls' stock round it)
    // (the boards on the console's wall, the first of them its neighbour)
    const wall = (it) => it.id.split('/')[1];
    for (const b of boards) expect(wall(b)).toBe(wall(con));
    const along = (it) => (wall(con).endsWith('y') ? it.at[0] : it.at[1]), d = Math.min(...boards.map((b) => Math.abs(along(b) - along(con))));
    expect(d).toBeLessThan(PIECES['test-console'].w / 2 + PIECES['design-board'].w / 2 + 0.6);
  });

  it('a design board\'s blueprint is lit: its drawing glowing over its dark ground', () => {
    const plan = planStage(withProgram(resolveCompose({ kind: 'stage', program: { use: 'engineering', seed: 1 }, compose: 'military greys' })));
    const hall = plan.rooms.find((r) => roleOf(r.id) === 'drawing-floor'), it = { id: 'b', kind: 'design-board', room: hall.id, at: [(hall.x0 + hall.x1) / 2, (hall.y0 + hall.y1) / 2], facing: '+y' };
    const lit = propFaces(plan, [it], (k) => ({ key: k, scale: 1, group: `stage:${k}` })).faces.filter((f) => f.emissive);
    expect(new Set(lit.map((f) => f.fill)).size).toBeGreaterThanOrEqual(3);          // (its ground, the drawing, its dimensions)
    expect(lit.filter((f) => f.fill === '#8fd3ff').length).toBeGreaterThan(60);      // (the walker drawn: a dozen and more lines)
  });

  it('laid the same twice', () => {
    expect(JSON.stringify(composed('armoury').props)).toBe(JSON.stringify(m.props));
  });

  it('the laws say what a hand moved wrong', () => {
    const rack = m.props.find((it) => it.kind === 'weapon-rack'), ammo = m.props.find((it) => it.kind === 'ammo-crate');
    const fuel = { ...ammo, id: `${ammo.room}/+x/drum-1`, kind: 'drum', at: [ammo.at[0] + 1, ammo.at[1]] };
    const none = () => [];
    expect(lawOf(stockLaws({ ...plan, use: 'barracks' }, [rack], none), 'weapons-in-armoury')).toMatchObject({ ok: false, says: expect.stringMatching(/weapons stand only in an armoury/) });
    expect(lawOf(stockLaws(plan, [ammo, fuel], none), 'fuel-apart')).toMatchObject({ ok: false, says: expect.stringMatching(/fuel within 3 m of ammunition/) });
    expect(lawOf(stockLaws(plan, [ammo], () => [[ammo.at[0] + 10, ammo.at[1]]]), 'extinguisher-by-exit').ok).toBe(false);
    expect(lawOf(stockLaws(plan, [], none), 'stocked').ok).toBe(false);
  });
});

describe('every other stage is dressed as it was', () => {
  it('a composed office lays its register\'s clusters, no stock and no stocking laws', () => {
    const m = resolveProps(resolveCompose({ kind: 'stage', program: { use: 'office', storeys: 1, bays: 2, seed: 1 }, compose: 'an office' }));
    expect(m.props.some((it) => it.kind === 'extinguisher')).toBe(false);
    expect(planStage(withProgram(m)).compose.dress.some((l) => l.id === 'stocked')).toBe(false);
  });
});
