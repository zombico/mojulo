import { describe, it, expect } from 'vitest';
import { applyHardSurface, hardSurfaceFinish, hardSurfaceShot, checkHardSurface } from './hard-surface.js';
import { resolveMaterial, validateMaterialRef } from '../polygonizer/materials.js';
import { shadeHexMat } from '../polygonizer/vexar.js';
import { faceListToMesh } from '../figures/face-mesh.js';

const panel = {
  group: 'case', fill: '#ad683e',
  corners: [[0, 0, 0], [1, 0, 0], [1, 4, 0], [0, 4, 0]],
  cornerNormals: [[0, 0, 1], [1, 0, 0], [1, 0, 0], [0, 0, 1]],
};
const finishes = { case: 'enamel', knob: 'brushed', base: 'bare', label: 'matte' };

describe('hard-surface studies', () => {
  it('keeps legacy material names unchanged and does not allocate a shot by default', () => {
    const faces = [panel];
    expect(applyHardSurface(faces)).toEqual({ faces });
    expect(applyHardSurface(faces).faces).toBe(faces);
    expect(resolveMaterial('enamel')).toEqual(resolveMaterial('satin'));
    for (const name of [...Object.values(finishes), 'rubber', 'glass']) {
      expect(validateMaterialRef(hardSurfaceFinish(name))).toBeNull();
    }
  });

  it('routes paint, hardware and labels to different native channels, preserving other groups', () => {
    const src = ['case', 'knob', 'base', 'label', 'other'].map((group) => ({ ...panel, group }));
    const { faces } = applyHardSurface(src, { finishes });
    expect(faces[0].spec).toEqual([0.42, 52]);
    expect(faces[0].pbr[0]).toBe(0);
    expect(faces[0].smoothSpec).toBe(true);
    expect(faces[0].fill).toBe(panel.fill);
    expect(faces[0].cornerFills).toBeUndefined();
    for (const f of faces.slice(1, 3)) {
      expect(f.metal).toBeDefined();
      expect(f.pbr[0]).toBe(1);
      expect(f.spec).toBeUndefined();
      expect(f.smoothSpec).toBeUndefined();
    }
    expect(faces[1].metal.s).not.toBe(faces[2].metal.s);
    expect(faces[3].pbr).toEqual([0, 1]);
    expect(faces[3].spec).toBeUndefined();
    expect(faces[4]).toBe(src[4]);
    expect(src.every((f) => !f.pbr)).toBe(true);
  });

  it('bakes raw albedo at each corner using the shot key, not a second pass over the flat fill', () => {
    const opts = { finishes, shot: 'studio', shade: true };
    const { faces, light } = applyHardSurface([panel], opts);
    const mat = resolveMaterial(hardSurfaceFinish('enamel'));
    expect(faces[0].cornerFills).toEqual(panel.cornerNormals.map((n) => shadeHexMat(panel.fill, n, mat, { light })));
    expect(new Set(faces[0].cornerFills).size).toBe(2);
    expect(applyHardSurface([panel], opts).faces).toEqual(faces);
    expect(faceListToMesh(faces).colors).not.toEqual(faceListToMesh([{ ...faces[0], cornerFills: undefined }]).colors);
    const painted = { ...panel, cornerFills: ['#110011', '#220022', '#330033', '#440044'] };
    expect(applyHardSurface([painted], opts).faces[0].cornerFills).toBe(painted.cornerFills);
    for (const f of [panel, { ...panel, alpha: 0.5 }, { ...panel, cornerNormals: [[0, 0, 0], ...panel.cornerNormals.slice(1)] }]) {
      const result = applyHardSurface([f], { ...opts, smooth: f !== panel }).faces[0];
      expect(result.smoothSpec).toBeUndefined();
      expect(result.cornerFills).toBeUndefined();
    }
  });

  it('keeps explicit tags and textures unless asked to replace tags; never stacks incompatible responses', () => {
    const hardware = applyHardSurface([panel], { finishes: { case: 'bare' } }).faces[0];
    const wrapped = { ...panel, texture: 'label' };
    expect(applyHardSurface([hardware], { finishes }).faces[0]).toBe(hardware);
    const [paint, untouched] = applyHardSurface([hardware, wrapped], { finishes, replace: true }).faces;
    expect(paint.metal).toBeUndefined();
    expect(paint.spec).toBeDefined();
    expect(untouched).toBe(wrapped);
    const [matte] = applyHardSurface([paint], { finishes: { case: 'matte' }, replace: true }).faces;
    expect(matte.spec).toBeUndefined();
    expect(matte.smoothSpec).toBeUndefined();
  });

  it('uses one nonreflecting key and a bounded contact pass; unknowns fail before lowering', () => {
    const { light, ao } = hardSurfaceShot('studio');
    expect(light.toLight[2]).toBeGreaterThan(hardSurfaceShot('grazing').light.toLight[2]);
    expect(light.ambient).toBeLessThan(hardSurfaceShot('overcast').light.ambient);
    expect(light.finish).toBeUndefined();
    expect(ao.strength).toBeGreaterThan(0);
    for (const bad of [{ shot: 'toString' }, { finishes: { case: 'constructor' } }, { finishes: [] }, { smooth: 1 }, { shade: true }]) {
      expect(() => checkHardSurface(bad)).toThrow(/hardSurface/);
    }
  });
});
