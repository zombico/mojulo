import { describe, it, expect } from 'vitest';
import { readInfiltration } from './infiltration-words.js';
import { infiltrationStage, infiltrationCast, infiltrationEnds, LANDING } from './infiltration-level.js';
import { buildingOf, LINE } from './infiltration-building.js';
import { assembleStageScene, planStage } from '../era/stage.js';
import { withProgram, planProgram } from '../era/programs.js';
import { parkedSize } from '../vehicle-registry/parked.js';
import { gaitOf } from '../mecha-shelf/mecha-gait.js';
import { footprintOf, PIECES } from '../era/compose-dress.js';

// A STEALTH LEVEL IN A BUILDING: a sea pen its program builds, played in its hall; nothing of ours drawn, the places
// carried from the hall's middle onto its floor, a ship moored in the basin its floor's opening is
describe('a stealth level in a building', () => {
  const v = { night: true, start: [0, -37.6], tasks: [{ act: 'x' }, { reach: [0, 45], r: 4 }],
    ground: { building: { use: 'sea-pen', look: { construction: 'bunker', palette: 'military' }, basement: { hall: 9, lift: { w: 20, d: 82, at: [0.5, 0.45] } },
      ship: { vehicle: 'supply ship', at: [0, -5.6], gangway: { side: 'starboard', at: -12, reach: 3.2 } } } },
    guards: [{ id: 'g', kind: 'patrol', at: [16, -30], to: [16, 25] }] };
  const P = readInfiltration(v), T = buildingOf(P);
  it("carries the authored harbor through to the live sea only when enabled", () => {
    const building = { ...v.ground.building, harbor: true };
    const St = infiltrationStage({}, readInfiltration({ ...v, ground: { building } }));
    expect(St.shipSea.harbor).toMatchObject({ vessel: 'supply ship', floor: T.floor, opening: T.opening, cargo: [] });
    expect(infiltrationStage({}, P).shipSea.harbor).toBeUndefined();
  });

  it('is the building\'s own recipe: its program, its look, its basement; its hall the frame its places are said in', () => {
    const St = infiltrationStage({}, P);
    expect(St.kind).toBe('stage');
    expect(St.program).toMatchObject({ use: 'sea-pen', basement: { hall: 9 } });
    expect(St.compose).toMatchObject({ construction: 'bunker' });
    // (the hall's middle, on its floor; the opening through it the basin, under the ship)
    expect(T.world([0, 0])).toEqual([(T.hall.min[0] + T.hall.max[0]) / 2, (T.hall.min[1] + T.hall.max[1]) / 2]);
    expect(T.floor).toBe(T.hall.min[2]);
    const [x0, y0, x1, y1] = T.opening, at = T.world([0, -5.6]);
    expect(at[0]).toBeGreaterThan(x0); expect(at[0]).toBeLessThan(x1);
    expect(at[1]).toBeGreaterThan(y0); expect(at[1]).toBeLessThan(y1);
  });

  it('carries every place onto the hall\'s floor, and moors its ship with its deck at that floor, its gangway walked', () => {
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, P), St = infiltrationStage({}, P);
    expect(C.entities.find((e) => e.id === 'hero').transform.pos.slice(0, 2)).toEqual(T.world(v.start));
    expect(infiltrationEnds(P).spawn).toEqual([...T.world(v.start), T.floor]);
    expect(C.entities.find((e) => e.id === 'ship').transform.pos[2]).toBeLessThan(T.floor - 5);       // (its keel)
    expect(St.shipSea.z).toBeLessThan(T.floor);
    expect(St.moored.faces.some((f) => f.group === 'ship:gangway')).toBe(true);
  });

  it('moors with a gangway over each side when asked two, the quay at each one\'s foot kept clear; shut, its hall walled off from the building', () => {
    const two = [{ side: 'starboard', at: -12, reach: 3.2 }, { side: 'port', at: -12, reach: 3.2 }];
    const Pt = readInfiltration({ ...v, ground: { building: { ...v.ground.building, shut: true, ship: { ...v.ground.building.ship, gangway: two } } } }), St = infiltrationStage({}, Pt);
    const G = St.moored.colliders.filter((c) => c.of === 'ship:gangway'), mid = (T.hall.min[0] + T.hall.max[0]) / 2;
    expect(G.filter((c) => c.max[0] < mid)).toHaveLength(2);
    expect(G.filter((c) => c.min[0] > mid)).toHaveLength(2);
    // (nothing stands on the quay where either comes down: LANDING out from its end, its own width and a stride either side)
    for (const g of [G.filter((c) => c.max[0] < mid), G.filter((c) => c.min[0] > mid)]) {
      const out = g[0].max[0] < mid ? -1 : 1, end = out > 0 ? Math.max(...g.map((c) => c.max[0])) : Math.min(...g.map((c) => c.min[0])), y0 = Math.min(...g.map((c) => c.min[1])), y1 = Math.max(...g.map((c) => c.max[1]));
      const on = St.props.filter((it) => it.at && (it.at[0] - end) * out >= 0 && (it.at[0] - end) * out <= LANDING.out && it.at[1] >= y0 - LANDING.side && it.at[1] <= y1 + LANDING.side);
      expect(on).toEqual([]);
    }
    // (the hall's doorway into the building's corridor gone, its basement's under it too; the open one has both)
    const doors = (St2) => planProgram(St2.program).links.filter((l) => /^pen(-under)?$/.test(l.from) || /^pen(-under)?$/.test(l.to));
    expect(doors(St)).toEqual([]);
    expect(doors(infiltrationStage({}, P)).length).toBeGreaterThan(0);
    expect(() => readInfiltration({ ...v, ground: { building: { ...v.ground.building, ship: { ...v.ground.building.ship, gangway: [two[0], two[0]] } } } })).toThrow(/one over each side/);
    expect(() => readInfiltration({ ...v, ground: { building: { ...v.ground.building, shut: 'yes' } } })).toThrow(/shut is true/);
  }, 120000);

  it('carries its ship\'s cargo on its deck, the load it had at sea, in the ship\'s own frame', () => {
    const cargo = [{ id: 'container', at: [0, 11], size: [14.2, 6, 2.1], colour: '#7a3b2e' }, { id: 'crates', at: [0, 3], size: [6, 1.2, 1], piece: 'crate' }];
    const Pc = readInfiltration({ ...v, ground: { building: { ...v.ground.building, ship: { ...v.ground.building.ship, cargo } } } }), St = infiltrationStage({}, Pc);
    const box = St.moored.colliders.find((c) => c.of === 'cargo:container'), at = T.world([0, -5.6 + 11]);
    expect((box.min[0] + box.max[0]) / 2).toBeCloseTo(at[0], 5);
    expect((box.min[1] + box.max[1]) / 2).toBeCloseTo(at[1], 5);
    expect(box.min[2]).toBeCloseTo(T.floor, 5);
    expect(St.moored.faces.filter((f) => f.group === 'cargo:crates').length).toBeGreaterThan(10);
    expect(() => readInfiltration({ ...v, ground: { building: { ...v.ground.building, ship: { ...v.ground.building.ship, cargo: [{ id: 'x' }] } } } })).toThrow(/cargo is a list/);
  });

  it('parks its vehicles on the wider end past the opening, away from its doorway, never in the basin', () => {
    const Pp = readInfiltration({ ...v, ground: { building: { ...v.ground.building, parked: true } } }), Tp = buildingOf(Pp);
    const [x0, y0, x1, y1] = Tp.opening, mid = (Tp.hall.min[0] + Tp.hall.max[0]) / 2;
    expect(Tp.recipe.parked.length).toBeGreaterThan(0);
    for (const p of Tp.recipe.parked) {
      expect(p.at[0] > x0 && p.at[0] < x1 && p.at[1] > y0 && p.at[1] < y1).toBe(false);
      expect(p.at[0]).toBeGreaterThan(mid);                                          // (the doorway is on the west wall)
    }
  });

  it('plays a whole building from its way in: the lobby\'s front doorway the frame, its corridors and rooms the level', () => {
    const w = { night: true, start: [0, 3], tasks: [{ reach: [30, 19], r: 3 }], guards: [{ id: 'g', kind: 'patrol', at: [13, 19], to: [43, 19] }],
      ground: { building: { use: 'lab-building', in: 'building', scale: 2, basement: true } } }, Tw = buildingOf(readInfiltration(w));
    // (the lobby's front: the frame's y 0 its front wall, x 0 its middle, on its floor over the basement)
    expect(Tw.world([0, 0])).toEqual([(Tw.hall.min[0] + Tw.hall.max[0]) / 2, Tw.hall.min[1]]);
    expect(Tw.floor).toBeGreaterThan(4);
    expect(Tw.recipe.program).toMatchObject({ use: 'lab-building', basement: true });
    // (the far end of its corridor reachable: a place 40 m off the door is within the building's reach)
    expect(() => readInfiltration({ ...w, start: [-45, 19], tasks: [{ reach: [66, 30] }] })).not.toThrow();
    expect(() => readInfiltration({ night: true, start: [0, 3], tasks: [{ reach: [0, 9] }], guards: [], ground: { building: { use: 'lab-building', in: 'wing' } } })).toThrow(/'hall'.*'building'/);
    expect(() => readInfiltration({ night: true, start: [0, 3], tasks: [{ reach: [0, 9] }], guards: [], ground: { building: { use: 'lab-building', in: 'building', scale: 3 } } })).toThrow(/scale is 1 to 2/);
  });

  it('lays its halls as a fighting map where asked, its cover kept off a vehicle parked there', () => {
    const w = { night: true, start: [-10, 0], tasks: [{ reach: [10, 0], r: 3 }], guards: [], ground: { building: { use: 'test-bay', fight: { cover: true }, parked: ['all-terrain walker'] } } };
    const Tc = buildingOf(readInfiltration(w)), cover = Tc.recipe.props.filter((it) => it.id.includes('/cover/'));
    expect(Tc.recipe.program.fight).toEqual({ cover: true });
    expect(cover.length).toBeGreaterThan(4);
    const [p] = Tc.recipe.parked, v = parkedSize(p.vehicle);
    for (const it of Tc.recipe.props) {
      if (it.wall) continue;
      const f = footprintOf(it), clear = f.max[0] <= p.at[0] - v.L / 2 || f.min[0] >= p.at[0] + v.L / 2 || f.max[1] <= p.at[1] - v.W / 2 || f.min[1] >= p.at[1] + v.W / 2;
      expect(clear, it.id).toBe(true);
    }
    expect(() => readInfiltration({ ...w, ground: { building: { use: 'test-bay', fight: 'yes' } } })).toThrow(/fighting-map dials/);
  });

  it('cages its parked machine where asked: shut mesh round it to its height, a console of lit screens before it', () => {
    const w = { night: true, start: [-10, 0], tasks: [{ reach: [10, 0], r: 3 }], guards: [], ground: { building: { use: 'test-bay', cage: true, parked: ['all-terrain walker'] } } };
    const Tc = buildingOf(readInfiltration(w)), [p] = Tc.recipe.parked, v = parkedSize(p.vehicle);
    const mesh = Tc.recipe.props.filter((it) => it.kind === 'mesh-panel' && it.id.includes('/cage/')), con = Tc.recipe.props.find((it) => it.kind === 'test-console');
    // (round it on every side, no gate: each side's mesh runs its length)
    const fs = mesh.map(footprintOf), box = [Math.min(...fs.map((f) => f.min[0])), Math.min(...fs.map((f) => f.min[1])), Math.max(...fs.map((f) => f.max[0])), Math.max(...fs.map((f) => f.max[1]))];
    expect(box[0]).toBeLessThan(p.at[0] - v.L / 2); expect(box[2]).toBeGreaterThan(p.at[0] + v.L / 2);
    expect(box[1]).toBeLessThan(p.at[1] - v.W / 2); expect(box[3]).toBeGreaterThan(p.at[1] + v.W / 2);
    const side = (y) => fs.filter((f) => Math.abs((f.min[1] + f.max[1]) / 2 - y) < 0.1).reduce((t, f) => t + f.max[0] - f.min[0], 0);
    expect(side((fs[0].min[1] + fs[0].max[1]) / 2)).toBeGreaterThan(box[2] - box[0] - 0.2);   // (its length but the end panels' thickness)
    // (stood to the machine's height and roofed)
    expect(PIECES['mesh-panel'].h * mesh[0].scale).toBeGreaterThan(v.H);
    expect(Tc.recipe.props.some((it) => it.kind === 'mesh-roof' && it.over)).toBe(true);
    // (its console outside the mesh, its screens to the hall)
    expect(con.at[1] > box[3] || con.at[1] < box[1]).toBe(true);
    expect(() => readInfiltration({ ...w, ground: { building: { use: 'test-bay', cage: true } } })).toThrow(/needs `parked`/);
  });

  it('stands its machines in a line down its hall where asked, the line\'s floor clear, its console at the far end', () => {
    const w = { night: true, start: [0, -30], tasks: [{ reach: [0, 20], r: 3 }], guards: [], ground: { building: { use: 'assembly-bay', line: true,
      layouts: { line: { layout: 'islands', piece: 'bench', per: 2, lane: 3.2 } }, parked: ['field walker', 'field walker', 'field walker'] } } };
    const Tl = buildingOf(readInfiltration(w)), h = Tl.hall, mid = (h.min[0] + h.max[0]) / 2, ys = Tl.recipe.parked.map((p) => p.at[1]);
    // (down the middle, along its length, in order, evenly spaced)
    for (const p of Tl.recipe.parked) expect(p.at[0]).toBeCloseTo(mid, 3);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(ys[2] - ys[1]).toBeCloseTo(ys[1] - ys[0], 3);
    // (the benches either side, none on the line's floor; its console past the last station, facing back down the line)
    const benches = Tl.recipe.props.filter((it) => it.kind === 'bench');
    expect(benches.length).toBeGreaterThan(20);
    const con0 = Tl.recipe.props.find((it) => it.id.endsWith('/line/console'));
    for (const it of benches.filter((q) => q.at[1] > ys[0] - 2 && q.at[1] < con0.at[1])) { const f = footprintOf(it); expect(f.max[0] <= mid - LINE.aisle / 2 + 1e-6 || f.min[0] >= mid + LINE.aisle / 2 - 1e-6, it.id).toBe(true); }
    const con = Tl.recipe.props.find((it) => it.id.endsWith('/line/console'));
    expect(con).toMatchObject({ kind: 'test-console', facing: '-y' });
    expect(con.at[1]).toBeGreaterThan(ys[2]);
    expect(() => readInfiltration({ ...w, ground: { building: { use: 'assembly-bay', line: true } } })).toThrow(/needs `parked`/);
  });

  it('opens its floor more than once where asked, each its own opening; a ship seen, not walked, lays no deck', () => {
    const w = { night: true, start: [-20, 40], tasks: [{ act: 'x' }], guards: [], ground: { building: { use: 'sea-pen', basement: { hall: 12, lift: [{ w: 20, d: 70, at: [0.5, 0.4] }, { w: 12, d: 12, at: [0.5, 0.9] }] },
      ship: { vehicle: 'supply ship', at: [0, -8], walked: false } } } };
    const P2 = readInfiltration(w), D = assembleStageScene(buildingOf(P2).recipe), lifts = D.anchors.filter((a) => a.kind === 'lift');
    expect(lifts.map((a) => a.id)).toEqual(['lift-pen-under-pen', 'lift-pen-under-pen-2']);
    expect(lifts[1].rect[1]).toBeGreaterThan(lifts[0].rect[3]);                     // (the second past the first, on the head quay)
    const St = infiltrationStage({}, P2);
    expect(St.moored).toBeUndefined(); expect(St.shipSea).toBeTruthy();
    // (the second opening a well kept dry of the basin's water: the ship's sea is clipped out of it)
    expect(buildingOf(P2).wells).toEqual([lifts[1].rect]); expect(St.shipSea.dry).toEqual(lifts[1].rect);
    expect(() => readInfiltration({ ...w, ground: { building: { ...w.ground.building, ship: { vehicle: 'supply ship', at: [0, -8], walked: true } } } })).toThrow(/walked is false/);
  });

  it('stands its machines, the shelves\' figures a scene moves: a frame in its stance, a craft; refused unknown', () => {
    const w = { night: true, start: [-20, 40], tasks: [{ act: 'x' }], guards: [], ground: { building: { use: 'test-bay' } },
      machines: [{ id: 'siege', mecha: 'siegeWalker', at: [0, 0], z: -2, heading: -90 }, { id: 'tank', mecha: 'siegeWalker', pose: 'roll', at: [0, 0], hidden: true }, { id: 'sub', craft: 'attackSub', at: [0, 5] }] };
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration(w)), T2 = buildingOf(readInfiltration(w));
    const siege = C.entities.find((e) => e.id === 'siege'), tank = C.entities.find((e) => e.id === 'tank');
    expect(C.figures[siege.body.figure]).toEqual({ mecha: { archetype: 'siegeWalker' } });
    expect(C.figures[tank.body.figure]).toEqual({ mecha: { archetype: 'siegeWalker', pose: 'roll' } });
    expect(tank.dormant).toBe(true);
    expect(siege.transform.pos[2]).toBeCloseTo(T2.floor - 2, 5);
    expect(C.figures[C.entities.find((e) => e.id === 'sub').body.figure]).toEqual({ craft: { archetype: 'attackSub' } });
    expect(() => infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration({ ...w, machines: [{ id: 'x', mecha: 'nope', at: [0, 0] }] }))).toThrow(/no mecha frame/);
    expect(() => readInfiltration({ ...w, machines: [{ id: 'x', at: [0, 0] }] })).toThrow(/names one shelf figure/);
  });

  it('a machine painted and rigged: the frame on its bones, its walk\'s stride, its two forms', () => {
    const w = { night: true, start: [-20, 40], tasks: [{ act: 'x' }], guards: [], ground: { building: { use: 'test-bay' } },
      machines: [{ id: 'siege', mecha: 'siegeWalker', palette: 'arcticWhite', rig: true, at: [0, 0], heading: -90 }] };
    const C = infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration(w)), e = C.entities.find((x) => x.id === 'siege');
    expect(C.figures[e.body.figure]).toEqual({ frame: { frame: 'siege-walker', palette: 'arcticWhite' } });
    expect(e.body.stride).toBeCloseTo(gaitOf('siegeWalker').stride, 3);
    expect(Object.keys(e.forms)).toEqual(['walker', 'tank']); expect(e.form).toBe('walker');
    expect(() => readInfiltration({ ...w, machines: [{ ...w.machines[0], rig: 1 }] })).toThrow(/rig is true/);
    expect(() => infiltrationCast({ id: 's', feel: 'steel-serpents' }, readInfiltration({ ...w, machines: [{ ...w.machines[0], palette: 'nope' }] }))).toThrow(/no mecha paint/);
  });

  it('a hall cleared: none of its stock laid', () => {
    const b = { use: 'sea-pen', seed: 1 };
    const kinds = (B) => { const T = buildingOf(readInfiltration({ ...v, ground: { building: B } })); return (planStage(withProgram(T.recipe)).props ?? []).filter((p) => /^pen/.test(p.room ?? '')).map((p) => p.kind); };
    expect(kinds(b).some((k) => k === 'container')).toBe(true);
    expect(kinds({ ...b, clear: true }).some((k) => k === 'container' || k === 'crate' || k === 'drum')).toBe(false);
    expect(() => readInfiltration({ ...v, ground: { building: { ...b, clear: 1 } } })).toThrow(/clear is true/);
  });

  it('refuses a box of our own and a use with no hall to play in', () => {
    expect(() => readInfiltration({ ...v, cover: [{ id: 'c', at: [0, 0], size: [1, 1, 1] }] })).toThrow(/stock/);
    expect(() => buildingOf(readInfiltration({ ...v, ground: { building: { use: 'barracks' } } }))).toThrow(/no hall of its own/);
  });
});

it('passes a cargo conversion to the harbor only for the named submarine', () => {
  const building = { use: 'sea-pen', ship: { vehicle: 'supply ship', at: [0,-5.6] }, harbor: true, cargoBay: 'carrier' };
  const level = { ground: { building }, start: [0,-37.6], tasks: [{ act: 'x' }], machines: [{id:'carrier',craft:'attackSub',at:[0,0]}] };
  expect(infiltrationStage({}, readInfiltration(level)).shipSea.harbor.cargoBay).toBe('carrier');
  expect(() => readInfiltration({...level, machines:[]})).toThrow(/cargoBay/);
});
