import { describe, it, expect } from 'vitest';
import { heroRecord, heroPlanOf, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { poseLayered } from './hero-gesture.js';

function build(cast, dress, enabled, laws) {
  const top = { family: 'woven', fit: 'fitted', sleeve: 'long', hem: 'waist' };
  const language = dress ? { top, dress, bottom: { kind: 'skirt', leg: 'midi', cut: 'aline' }, tuck: true }
    : { top, bottom: { family: 'woven', fit: 'fitted', leg: 'long' } };
  const hero = heroRecord({ cast, head: 'anime', animeStyle: 'modern-anime', hair: 'none',
    look: cast === 'female' ? 'heroine' : 'lead',
    outfit: { type: 'outfit', laws, style: dress ? 'sundress' : 'casual', language } });
  const plan = heroPlanOf(hero);
  if (enabled) plan.tailoring = { ...plan.tailoring, transitions: { knees: !dress, waist: dress } };
  const { recipe } = expandLayeredManifest({ kind: 'layered', hero, plan }, { from: 'plan' });
  const mesh = compileLayered(recipe);
  expect(Object.entries(auditLayered(mesh)).filter(([, a]) => !a.pass).map(([k]) => k)).toEqual([]);
  return { recipe, mesh };
}

describe.each(['male', 'female'])('garment transitions on %s', cast => {
  it('rounds the overlap without touching the knee rig or the seat', () => {
    const a = build(cast, false, false), b = build(cast, false, true);
    expect(b.recipe.rig).toEqual(a.recipe.rig);
    expect(b.recipe.parts.bottomSeat_pelvis).toEqual(a.recipe.parts.bottomSeat_pelvis);
    for (const side of ['R', 'L']) for (const key of ['bottomLeg_thigh', 'bottomShin_shank']) {
      const name = key + side;
      expect(b.recipe.parts[name].stations.length).toBe(a.recipe.parts[name].stations.length + 3);
    }
    const { mesh } = poseLayered(b.mesh, b.recipe, { support: 'L', hipR: { yaw: 0, pitch: 35, roll: 0 }, kneeR: 87 });
    // Measure the bow relative to each posed panel's own chord.
    for (const [part, start, end, row, t] of [
      ['bottomLeg_thighR', 'st3', 'st4', 'st_knee2', .75],
      ['bottomShin_shankR', 'st0', 'st1', 'st_knee0', .25],
    ]) {
      const forward = id => mesh.vertices[mesh.pointIds.indexOf(part + '/' + id + '.front')][1];
      expect(forward(row)).toBeGreaterThan((1 - t) * forward(start) + t * forward(end));
    }
  }, 60000);
  it('grades the lower bodice into the belt without altering the skirt', () => {
    const a = build(cast, true, false), b = build(cast, true, true);
    const { top_torso: top, belt_skirt: belt, skirt_skirt: skirt } = b.recipe.parts;
    expect(skirt).toEqual(a.recipe.parts.skirt_skirt);
    const lip = skirt.stations[0].points;
    expect(top.stations[0].points.sideR[0]).toBeLessThan(lip.sideR[0] * 1.08);
    expect(belt.stations[0].points.front[2]).toBeLessThan(lip.front[2]);
    expect(belt.stations.at(-1).points.front[2]).toBeGreaterThan(lip.front[2]);
  }, 60000);
});

it('shapes the fitted front without changing the body, belt or waist', () => {
  const before = build('female', true, true, 12).recipe.parts;
  const after = build('female', true, true).recipe.parts;
  for (const key of ['torso', 'bustR', 'bustL', 'belt_skirt', 'skirt_skirt']) {
    expect(after[key]).toEqual(before[key]);
  }
  const rows = after.top_torso.stations;
  const start = rows.findIndex(row => row.id === 'st1');
  expect(rows.slice(0, start + 1)).toEqual(before.top_torso.stations.slice(0, start + 1));
  const [lower, apex, upper] = rows.slice(start + 2, start + 5).map(row => row.points);
  expect(apex).not.toEqual(before.top_torso.stations[start + 3].points);
  expect(apex.frontR[1]).toBeGreaterThan(Math.max(lower.frontR[1], upper.frontR[1], apex.front[1]));
  expect(apex.frontL[1]).toEqual(apex.frontR[1]);
  expect(apex.frontL[0]).toEqual(-apex.frontR[0]);
}, 60000);
