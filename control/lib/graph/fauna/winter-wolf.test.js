import { expressionPose } from './heads/expression.js';
import { winterPlan } from './winter-coats.js';
import { expect, it } from 'vitest';
import { winterWolfPlan } from './winter-wolf.js';
import { sculptedPlan } from './heads/sculpt.js';
import { withMotion, faunaBones, packFaunaRig } from './rig.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';

it('keeps the wolf rig, closed coat clumps, working jaw and reproducible stored geometry', () => {
  const base = sculptedPlan('wolf'), plan = winterWolfPlan();
  expect(plan.joints).toEqual(base.joints);
  expect(JSON.stringify(winterWolfPlan())).toBe(JSON.stringify(plan));
  expect(sculptedPlan('wolf')).toEqual(base);
  const fur = plan.include.find(i => i.name === 'pelage').parts;
  expect(fur['fur.cheek0R'].pin.parent).toBe('cranium');
  expect(fur['fur.brush0L'].pin.parent).toBe('tail');
  for (const [name, part] of Object.entries(fur)) {
    const edges = new Set();
    for (const face of Object.values(part.faces)) for (let i = 0; i < 3; i++) {
      const a = face[i], b = face[(i + 1) % 3];
      edges.add(a + '/' + b);
    }
    expect(edges.size, name).toBe(Object.keys(part.faces).length * 3);
    expect([...edges].every(e => edges.has(e.split('/').reverse().join('/'))), name).toBe(true);
  }
  const moving = withMotion(plan, 'wolf', ['walk', 'trot', 'gallop'], 8);
  const recipe = expandPlan(JSON.parse(JSON.stringify(moving))), mesh = compileLayered(recipe);
  expect(mesh.faces.length).toBeLessThan(12000);
  expect(mesh.groups.every(group => recipe.palette[group])).toBe(true);
  const open = compileLayered(recipe, { jawOpen: 35 });
  expect(open.parts['fur.cheek0R'].points).toEqual(mesh.parts['fur.cheek0R'].points);
  expect(open.parts.jaw.points).not.toEqual(mesh.parts.jaw.points);
  const skin = bindLayered(mesh, recipe, faunaBones('wolf'));
  expect(skin.weights.length).toBe(mesh.vertices.length);
  expect(skin.weights.every(w => Math.abs(w.reduce((a, b) => a + b) - 1) < 1e-6)).toBe(true);
  expect(Object.keys(packFaunaRig(mesh, skin, moving.motion).clips)).toEqual(moving.motion.gaits);
});

it('carries a winter wolf expression through the special coat builder', () => {
  const plan = winterPlan('wolf', undefined, expressionPose('fear'));
  expect(plan.heads[0].expression.browRaise).toBeGreaterThan(0);
  expect(plan.heads[0].plan.regions.orbit.open[0]).toBeGreaterThan(.56);
  expect(compileLayered(expandPlan(plan)).vertices.every(p=>p.every(Number.isFinite))).toBe(true);
},30000);
