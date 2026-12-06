import { describe, it, expect } from 'vitest';
import { FIGHT_PLACES, FIGHT_PLACE_IDS, PLACE_STRIP, placeLevel, readPlaceLight } from './versus-places.js';
import { resolveWorldScene } from '../worlds/world-scene.js';
import { fightLevel, readFightLevel } from './versus-levels.js';
import { lanePoint } from './versus-lane.js';
import { assembleSideStrip, SIDE_LANDMARKS, SIDE_SETS, SCENERIES } from '../era/geocube-side.js';

// one place per landmark the strip draws (a minaret on the sea, an amphitheatre on the hills): each its own drawing
const byLandmark = Object.keys(SIDE_LANDMARKS).map((k) => FIGHT_PLACE_IDS.find((id) => FIGHT_PLACES[id].landmark === k)).filter(Boolean);

describe('versus places: a fight in a real place, its stage in 3D before its backdrop in layers', () => {
  it('every place names a scenery, a set and a landmark the strip draws', () => {
    for (const id of FIGHT_PLACE_IDS) {
      expect(SCENERIES[FIGHT_PLACES[id].scenery]).toBeTruthy();
      expect(SIDE_LANDMARKS[FIGHT_PLACES[id].landmark]).toBeTruthy();
      expect(SIDE_SETS[FIGHT_PLACES[id].set]).toBeTruthy();
    }
    expect(() => placeLevel({ place: 'atlantis' })).toThrow(/casablanca/);
    expect(() => readFightLevel({ kind: 'place', place: 'rome', kit: 'x' })).toThrow(/place level's word/);
  });

  it('lays the lane on the strip\'s paved floor, the camera on the strip\'s side (+x), the lane inside the strip', () => {
    const { manifest, lane } = placeLevel({ place: byLandmark[0] });
    expect(manifest).toMatchObject({ kind: 'geocube', show: 'side' });
    const [floor] = manifest.side.boxes;
    // (the camera's side, the lane's right, is +x: where the side strip's camera stands)
    expect(lanePoint(lane, 0, -1)[0]).toBeGreaterThan(lanePoint(lane, 0, 0)[0]);
    for (const p of [lanePoint(lane, -lane.half), lanePoint(lane, lane.half)]) {
      expect(p[1]).toBeGreaterThan(0);
      expect(p[1]).toBeLessThan(PLACE_STRIP.length);
      expect(p[0]).toBeGreaterThan(floor.min[0]);
      expect(p[0]).toBeLessThan(floor.max[0]);
    }
    expect(lane.floor).toBe(floor.max[2]);
  });

  it('paints every face and adds no light: the fight\'s one key lights its bodies alike in every place', () => {
    for (const id of byLandmark) {
      const m = fightLevel({ kind: 'place', place: id }, { register: 'western', fair: true });
      const p = assembleSideStrip(m, {});
      expect(p.lights).toEqual([]);
      expect(m.versus.sun).toBeUndefined();
      expect(p.faces.some((f) => f.group === 'side:landmark')).toBe(true);
      // (the stage in 3D: its set behind the lane, on the floor the fight stands on, the paving over that floor)
      const set = p.faces.filter((f) => f.group === 'side:set'), T = SIDE_SETS[FIGHT_PLACES[id].set];
      expect(set.length).toBeGreaterThan(0);
      const xs = set.flatMap((f) => f.corners.map((c) => c[0]));
      expect(Math.max(...xs)).toBeLessThan(m.side.boxes[0].max[0]);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(m.side.boxes[0].min[0] - 1e-6);
      expect(Math.max(...set.flatMap((f) => f.corners.map((c) => c[2])))).toBeGreaterThanOrEqual(T.h);
      expect(p.faces.some((f) => f.group === 'side:paving')).toBe(true);
      expect(p.faces.every((f) => /^#[0-9a-f]{6}$/i.test(f.fill))).toBe(true);
      // (no low shapes before the lane: the fight's camera stands where they would)
      expect(p.side.fore).toEqual([]);
    }
  });

  it('is the same bytes for the same words', () => {
    const a = assembleSideStrip(placeLevel({ place: byLandmark[0] }).manifest, {}), b = assembleSideStrip(placeLevel({ place: byLandmark[0] }).manifest, {});
    expect(JSON.stringify(a.faces)).toBe(JSON.stringify(b.faces));
  });

  it('a fair game lights a greybox\'s bodies by the one key too: no level carries its own sun', () => {
    expect(fightLevel({ kind: 'greybox', preset: 'training' }, { register: 'western' }).versus.sun).toBeTruthy();
    expect(fightLevel({ kind: 'greybox', preset: 'training' }, { register: 'western', fair: true }).versus.sun).toBeUndefined();
  });

  it('lights a place to its look by default, all of it at the full tier when advanced, none when plain', () => {
    const id = byLandmark[0], { manifest: m } = placeLevel({ place: id });
    expect(m).toMatchObject({ grade: FIGHT_PLACES[id].look.grade, light: { finish: FIGHT_PLACES[id].look.finish }, fire: FIGHT_PLACES[id].look.fire, occlusion: true });
    expect(m.cube).toEqual({ from: FIGHT_PLACES[id].cube, ...(FIGHT_PLACES[id].cubeOwn ?? {}), light: { air: FIGHT_PLACES[id].look.air } });
    expect(m.light.tier).toBeUndefined();
    expect(placeLevel({ place: id, light: 'advanced' }).manifest.light.tier).toBe('full');
    // (plain: the painted strip as it was, and no live light)
    const plain = placeLevel({ place: id, light: 'plain' }).manifest;
    expect(plain.light).toEqual({ tier: 'off' });
    for (const k of ['grade', 'fire', 'occlusion']) expect(plain[k]).toBeUndefined();
    // (its cube without the look's air: the place's preset, or its own words over it)
    expect(typeof plain.cube === 'string' || plain.cube.light === undefined).toBe(true);
    // (a part said: its own words over the place's, false none of it)
    const own = placeLevel({ place: id, light: { tier: 'half', grade: 'noir', fire: false } }).manifest;
    expect(own).toMatchObject({ light: { tier: 'half' }, grade: 'noir', occlusion: true });
    expect(own.fire).toBeUndefined();
    expect(() => readPlaceLight({ sun: [0, 0, 1] }, id)).toThrow(/not a part of it/);
    expect(() => readPlaceLight({ tier: 'ultra' }, id)).toThrow(/tier/);
    expect(() => readPlaceLight({ fire: { sources: [{ kind: 'torch', at: [0, 0] }] } }, id)).toThrow(/set's/);
    expect(() => readFightLevel({ kind: 'place', place: id, light: 'bright' })).toThrow(/advanced \| plain/);
  });

  it('the page takes the look, and no part of it is a light on the bodies: the fires light the set, never the lane', async () => {
    for (const id of byLandmark) {
      const m = fightLevel({ kind: 'place', place: id, light: 'advanced' }, { register: 'western', fair: true });
      const { payload: p } = await resolveWorldScene({ ref: `place-${id}`, manifest: m });
      expect(p.grade).toBeTruthy();
      expect(p.finish && p.finish.bloom).toBeTruthy();
      expect(p.air).toBeTruthy();
      expect(p.motes && p.motes.count).toBe(FIGHT_PLACES[id].look.air.motes.count);
      expect(p.lightTier.tier).toBe('full');
      expect(p.lights).toEqual([]);
      // (the set's fires, a pair about the lane's middle, standing behind the lane)
      const S = p.fire.sources, mid = m.versus.lane.at[1];
      expect(S.length).toBe(2);
      expect(S[0].at[1] + S[1].at[1]).toBeCloseTo(2 * mid, 4);
      for (const s of S) expect(s.at[0]).toBeLessThan(-2);
      expect(p.fireSources).toBeUndefined();
    }
  }, 60000);

  it('weathers its set as a stage\'s walls are: cells near the lane, damp at the foot, soot over its fires, its walls dressed', () => {
    for (const id of byLandmark) {
      const m = placeLevel({ place: id }).manifest, p = assembleSideStrip(m, {}), set = p.faces.filter((f) => f.group === 'side:set');
      const W = SIDE_SETS[FIGHT_PLACES[id].set].weather, mid = m.side.length / 2, lum = (h) => [1, 3, 5].reduce((a, i) => a + parseInt(h.slice(i, i + 2), 16), 0);
      expect(set.every((f) => Array.isArray(f.cornerFills) && f.cornerFills.length === f.corners.length)).toBe(true);
      // (its walls carry relief: a dressed tile, world-locked)
      expect(set.some((f) => typeof f.texture === 'string' && f.texture.startsWith('detail:dressed-') && f.textureLit)).toBe(true);
      // (cut into cells by the lane, so a wall's foot and its head are different corners)
      // (its upright rectangles: an arch's spandrels and its curve are cut as they are)
      const rect = (f) => f.corners.length === 4 && new Set(f.corners.map((c) => c[1])).size === 2 && new Set(f.corners.map((c) => c[2])).size === 2;
      const near = set.filter((f) => f.texture && rect(f) && f.corners.every((c) => Math.abs(c[1] - mid) < 6));
      expect(Math.max(...near.map((f) => Math.max(...f.corners.map((c) => c[2])) - Math.min(...f.corners.map((c) => c[2]))))).toBeLessThan(1);
      // (a corner at the wall's foot darker than the same face's head: the damp rising)
      const footed = near.find((f) => Math.min(...f.corners.map((c) => c[2])) < 0.05 && Math.max(...f.corners.map((c) => c[2])) < W.foot);
      const lo = footed.corners.findIndex((c) => c[2] < 0.05), hi = footed.corners.findIndex((c) => c[2] > 0.05);
      expect(lum(footed.cornerFills[lo])).toBeLessThan(lum(footed.cornerFills[hi]));
    }
    // (a set's fires stand in its middle's pair, and its weather is the same bytes for the same words)
    const a = assembleSideStrip(placeLevel({ place: byLandmark[0] }).manifest, {}).faces.filter((f) => f.group === 'side:set');
    const b = assembleSideStrip(placeLevel({ place: byLandmark[0] }).manifest, {}).faces.filter((f) => f.group === 'side:set');
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('weathers its floor: its ground in cells on the slabs\' grid by the lane, dressed as paving, dust at the wall\'s foot', () => {
    for (const id of byLandmark) {
      const m = placeLevel({ place: id }).manifest, p = assembleSideStrip(m, {}), F = SIDE_SETS[FIGHT_PLACES[id].set].weather.floor;
      const lum = (h) => [1, 3, 5].reduce((a, i) => a + parseInt(h.slice(i, i + 2), 16), 0);
      const cells = p.faces.filter((f) => f.group === 'side:paving' && f.texture);
      expect(cells.length).toBeGreaterThan(0);
      for (const f of cells.slice(0, 50)) {
        expect(f.textureLit).toBe(true);
        expect(f.cornerFills).toHaveLength(4);
        // (a cell no larger than the floor's grid)
        expect(Math.max(...f.corners.map((c) => c[1])) - Math.min(...f.corners.map((c) => c[1]))).toBeLessThanOrEqual(F.cell + 1e-6);
      }
      // (at the wall's foot a cell's corner by the wall is darker than its corner toward the lane)
      // (the first cell before the wall's face: its near corner and its far one along one joint)
      const wx = SIDE_SETS[FIGHT_PLACES[id].set].x, x0 = (f) => Math.min(...f.corners.map((c) => c[0]));
      const atFoot = cells.filter((f) => x0(f) >= wx - 1e-6).sort((a, b) => x0(a) - x0(b))[0], wallX = x0(atFoot);
      const i0 = atFoot.corners.findIndex((c) => Math.abs(c[0] - wallX) < 1e-6), i1 = atFoot.corners.findIndex((c) => c[0] > wallX + 1e-6 && c[1] === atFoot.corners[i0][1]);
      expect(lum(atFoot.cornerFills[i0])).toBeLessThan(lum(atFoot.cornerFills[i1]));
    }
  });
});
