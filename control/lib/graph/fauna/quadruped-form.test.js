import { expect, it } from 'vitest';
import { SPECIES, speciesPlan } from './species.js';
import { sculptBody } from './quadruped-form.js';
import { winterPlan } from './winter-coats.js';
import { withMotion, faunaBones, motionGaits } from './rig.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';

it.each(['fox','horse','zebra','rabbit','elephant','triceratops','lynx'])('shapes %s without changing its joints or feet', id => {
  const base = id === 'lynx' ? winterPlan(id) : speciesPlan(id);
  const plan = id === 'lynx' ? winterPlan(id, sculptBody) : sculptBody(structuredClone(base), SPECIES[id].family);
  expect(plan.joints).toEqual(base.joints);
  expect(plan.segments[0]).not.toEqual(base.segments[0]);
  // A winter lynx carries a separate spotted skin. Only its profile
  // follows the trunk, keeping the original pattern and its topology.
  const unchanged = p => p.segments.filter(s => !['torso','neck','upperArmR','thighR'].includes(s.name))
    .map(s => s.name === 'spots' ? { ...s, stations:s.stations.length, frame:undefined } : s);
  expect(unchanged(plan)).toEqual(unchanged(base));
  const moved = withMotion(plan, id, [motionGaits(id)[0]], 8);
  const recipe = expandPlan(JSON.parse(JSON.stringify(moved)));
  for (const st of recipe.parts.torso.stations) expect(st.points.front[2]).toBeGreaterThan(st.points.back[2]);
  const mesh = compileLayered(recipe), skin = bindLayered(mesh, recipe, faunaBones(id));
  expect(mesh.vertices.every(p => p.every(Number.isFinite))).toBe(true);
  expect(mesh.faces.length - compileLayered(expandPlan(base)).faces.length).toBeLessThanOrEqual(192);
  expect(skin.weights.every(w => Math.abs(w.reduce((a,b) => a+b, 0)-1) < 1e-6)).toBe(true);
});

it('leaves an upright body alone', () => {
  const plan = speciesPlan('meerkat'), before = structuredClone(plan);
  expect(() => sculptBody(plan, 'mustelid')).toThrow(/quadruped/);
  expect(plan).toEqual(before);
});

it.each([['tiger','stripes'],['leopard','rosettes'],['cheetah','spots'],['giantPanda','shoulderBand'],['lynx','spots'],['jaguar','rosettes'],['hyena','spots']])('fits the patterned coat of %s to the sculpted trunk', (id,name) => {
  const plan = speciesPlan(id), coat = plan.segments.find(s => s.name === name);
  const before = structuredClone(coat);
  sculptBody(plan,SPECIES[id].family);
  expect(coat.bandGroups).toEqual(before.bandGroups);
  expect(coat.stations.some((s,i) => s.r[0] > before.stations[i].r[0])).toBe(true);
  expect(coat.frame).toBe('up');
});
