import { expect, it } from 'vitest';
import { speciesPlan } from './species.js';
import { winterPlan } from './winter-coats.js';
import { packFaunaRig, withMotion, faunaBones } from './rig.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';
import { facesToGlb } from '../scene/scene-gltf.js';

it.each(['houseCat', 'wolf', 'fox', 'lynx', 'brownBear'])('preserves %s skin, geometry and clips through both surface treatments', id => {
  const plan = withMotion(id === 'houseCat' ? speciesPlan(id) : winterPlan(id), id, ['walk'], 8);
  const recipe = expandPlan(JSON.parse(JSON.stringify(plan))), mesh = compileLayered(recipe), skin = bindLayered(mesh, recipe, faunaBones(id));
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

it.each(['fox', 'lynx', 'brownBear'])('keeps the %s winter ruff on the skull when opening the jaw', id => {
  const plan = withMotion(winterPlan(id), id, ['walk'], 8);
  const recipe = expandPlan(JSON.parse(JSON.stringify(plan)));
  const rest = compileLayered(recipe), open = compileLayered(recipe, { jawOpen: 30 });
  expect(rest.groups.every(g => recipe.palette[g])).toBe(true);
  expect(open.parts.jaw.points).not.toEqual(rest.parts.jaw.points);
  for (const side of ['R','L']) {
    const name = 'fur.ruff0' + side;
    expect(open.parts[name].points).toEqual(rest.parts[name].points);
  }
  const skin = bindLayered(rest, recipe, faunaBones(id));
  expect(skin.weights.every(w => Math.abs(w.reduce((a,b) => a+b, 0)-1) < 1e-6)).toBe(true);
});
