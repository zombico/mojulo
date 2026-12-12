import { expect, it } from 'vitest';
import { speciesPlan } from './species.js';
import { winterWolfPlan } from './winter-wolf.js';
import { packFaunaRig, withMotion, faunaBones } from './rig.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';
import { facesToGlb } from '../scene/scene-gltf.js';

it.each(['houseCat', 'wolf'])('preserves %s skin, geometry and clips through both surface treatments', id => {
  const plan = withMotion(id === 'wolf' ? winterWolfPlan() : speciesPlan(id), id, ['walk'], 8);
  const recipe = expandPlan(plan), mesh = compileLayered(recipe), skin = bindLayered(mesh, recipe, faunaBones(id));
  function exportRig(surface) {
    const body = packFaunaRig(mesh, skin, { ...plan.motion, surface }, { palette: recipe.palette });
    const { bytes } = facesToGlb({ faces: [], figures: { body } }, { clips: '_all', skinned: true });
    const end = 20 + bytes.readUInt32LE(12), doc = JSON.parse(bytes.subarray(20, end));
    const attrs = doc.meshes[0].primitives[0].attributes;
    function read(key) {
      const view = doc.bufferViews[doc.accessors[attrs[key]].bufferView];
      return bytes.subarray(end + 8 + view.byteOffset, end + 8 + view.byteOffset + view.byteLength);
    }
    return { body, read, doc, bytes };
  }
  const base = exportRig(), vertex = exportRig('vertex-v1'), painted = exportRig('painted-v1');
  for (const result of [vertex, painted]) {
    for (const key of ['POSITION', 'WEIGHTS_0', 'JOINTS_0']) expect(result.read(key).equals(base.read(key))).toBe(true);
    expect(result.read('COLOR_0').equals(base.read('COLOR_0'))).toBe(false);
    expect(result.body.clips).toEqual(base.body.clips);
  }
  expect(vertex.bytes.length).toBe(base.bytes.length);
  expect(painted.doc.images).toHaveLength(1);
  expect(painted.read('TEXCOORD_0').length).toBe(mesh.faces.length * 3 * 8);
  expect(painted.bytes.equals(exportRig('painted-v1').bytes)).toBe(true);
});
