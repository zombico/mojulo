import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { bindLayered, validateRig, layeredClip } from './station-loft-rig.js';
import { poseLayered } from './hero-gesture.js';

const base = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: 'heroine',
  tune: { upperArm: 1.045, forearm: .84 } };
const build = spec => expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) }).recipe;

it('keeps earlier recipes unchanged and restricts the fit to compatible frames', () => {
  expect(heroRecord({ ...base, animeElbows: false })).toEqual(heroRecord(base));
  for (const change of [{ head: 'landmark' }, { core: 'streamlined' }, { laws: 21 }, { animeElbows: 1 }])
    expect(validateHeroSpec({ ...base, animeElbows: true, ...change }).join()).toMatch(/animeElbows/);
});

it('keeps both elbow rims together throughout a wave with closed, independently exportable arms', () => {
  const spec = { ...base, animeElbows: true };
  expect(validateHeroSpec(spec)).toEqual([]);
  const original = build(base), recipe = build(spec);
  expect(recipe.rig).toEqual(original.rig);
  const mesh = compileLayered(recipe), audit = auditLayered(mesh);
  const R = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, R);
  const clip = layeredClip(recipe.clips.wave, R);
  const pairs = [];
  for (const side of ['R', 'L']) {
    const a = 'upperArm' + side, b = 'foreArm' + side;
    for (const part of [a, b]) expect(audit[part]).toMatchObject({ pass: true, boundaryEdges: 0 });
    expect(recipe.parts[a].bind.blend.tip).toEqual({ ['elbowFold' + side]: 1 });
    expect(recipe.parts[b].bind.blend.back).toEqual({ ['elbowFold' + side]: 1 });
    for (const slot of recipe.parts[a].slots) {
      const pair = [mesh.pointIds.indexOf(a + '/st2.' + slot), mesh.pointIds.indexOf(b + '/st0.' + slot)];
      expect(Math.min(...pair)).toBeGreaterThanOrEqual(0);
      pairs.push(pair);
    }
  }
  for (let i = 0; i < 24; i++) {
    const { vertices } = poseLayered(mesh, recipe, clip(i / 24), { R, skin }).mesh;
    for (const [a, b] of pairs) expect(vertices[a]).toEqual(vertices[b]);
  }
});
