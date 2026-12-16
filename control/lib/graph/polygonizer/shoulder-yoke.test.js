import { expect, it } from 'vitest';
import { expandLayeredManifest, heroRecord, validateHeroSpec } from '../../mcp/tools/layered.js';
import { auditLayered, compileLayered } from './station-loft.js';
import { validateKit } from './station-loft-adorn.js';
import { poseLayered } from './hero-gesture.js';

it('fits a separate collar and a yoke carried by both clavicles over detached sleeves', () => {
  const spec = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: ['rival'],
    outfit: { type: 'outfit', style: 'casual', language: { head: false, top: { sleeve: 'none' } },
      pieces: ['standCollar', 'shoulderYoke', 'detachedSleeve'].map(kind => ({ kind })) } };
  expect(validateHeroSpec(spec)).toEqual([]);
  const { recipe, plan } = expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) });
  expect(validateKit(plan.adorn, recipe.parts)).toEqual([]);
  const mesh = compileLayered(recipe), report = auditLayered(mesh), name = 'adorn.shoulderYoke';
  for (const id of [name, 'adorn.standCollar', 'adorn.detachedSleeveL', 'adorn.detachedSleeveR'])
    expect(report[id]).toMatchObject({ pass: true, boundaryEdges: 0 });
  const weights = recipe.parts[name].boneWeights;
  expect(Object.keys(weights).length).toBe(Object.keys(mesh.parts[name].points).length);
  const bones = new Set(Object.values(weights).flat().map(([bone]) => bone));
  for (const side of ['L', 'R']) expect(bones.has('clavicle' + side)).toBe(true);
  const pose = poseLayered(mesh, recipe, { armR: { x: 1, y: 0, z: 0 } }).mesh;
  const lift = sign => Math.max(...mesh.vertices.map(([x, , z], i) =>
    sign * x > .1 && mesh.provenance[i].part === name ? pose.vertices[i][2] - z : 0));
  expect(lift(1)).toBeGreaterThan(lift(-1) + .005);
}, 60000);
