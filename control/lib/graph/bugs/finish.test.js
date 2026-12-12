import { describe, it, expect } from 'vitest';
import { bugParams, buildBug } from './species.js';
import { withBugMotion, bugBones, packBugRig } from './rig.js';
import { speciesPlan } from '../fauna/species.js';
import { withMotion, faunaBones, packFaunaRig } from '../fauna/rig.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';
import { facesToGlb } from '../scene/scene-gltf.js';

function exportAnimal(id) {
  const bug = bugParams(id);
  const plan = expandPlan(bug ? withBugMotion(buildBug(bug), bug, id, ['walk'], 6)
    : withMotion(speciesPlan(id), id, ['walk'], 6));
  const mesh = compileLayered(plan);
  const skin = bindLayered(mesh, plan, bug ? bugBones(plan.motion) : faunaBones(id));
  const body = (bug ? packBugRig : packFaunaRig)(mesh, skin, plan.motion, { palette: plan.palette });
  function glb(lit) {
    const { bytes } = facesToGlb({ faces: [], figures: { body } }, { skinned: true, lit, clips: '_all' });
    const b = Buffer.from(bytes);
    const doc = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    const parts = doc.meshes[0].primitives;
    expect(parts.reduce((n, p) => n + doc.accessors[p.indices].count, 0)).toBe(mesh.faces.length * 3);
    for (const p of parts) expect(p.attributes).toEqual(parts[0].attributes);
    expect(doc.animations[0].name).toBe('body:walk');
    return doc;
  }
  expect(glb(false).meshes[0].primitives).toHaveLength(1);
  return glb(true);
}

describe('lit animal skins', () => {
  it('gives tiger beetles thin film and leaves matte scarabs matte', () => {
    const doc = exportAnimal('tigerBeetle');
    expect(doc.extensionsUsed).toContain('KHR_materials_iridescence');
    expect(doc.materials.find(m => m.name.endsWith(':jewel')).extensions.KHR_materials_iridescence.iridescenceFactor).toBeGreaterThan(0);
    expect(exportAnimal('dungBeetle').materials.map(m => m.name)).toEqual(['fig:body', 'fig:body:lens']);
  });
  it('keeps scales opaque and blends only the thin membranes', () => {
    const doc = exportAnimal('dragonfly');
    expect(doc.materials.filter(m => m.alphaMode === 'BLEND').map(m => m.name)).toEqual(['fig:body:membrane']);
    expect(exportAnimal('monarch').materials.some(m => m.alphaMode === 'BLEND')).toBe(false);
  });
  it('distinguishes worn margins from scutes', () => {
    const doc = exportAnimal('tortoise');
    const roughness = slot => doc.materials.find(m => m.name.endsWith(':' + slot)).pbrMetallicRoughness.roughnessFactor;
    expect(roughness('worn')).toBeGreaterThan(roughness('scute'));
  }, 30000);
});
