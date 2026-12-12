import { describe, expect, it } from 'vitest';
import { emitThreeWorld } from '../scene/scene-three.js';
import { assembleWorkbenchScene, lowerObjectFaces, planWorkbench, studioSceneFromFaces, WORKBENCH_LIGHT } from './workbench.js';
import { hardSurfaceShot } from '../materials/hard-surface.js';
import { FLAT_LIGHT } from '../polygonizer/vexar.js';

const bench = {
  grid: false,
  extrudes: [{ group: 'case', axisFrom: [0, 0, 0], axisTo: [0, 0, 1], profile: { rect: { w: 5, h: 3 } }, tint: '#ae591b' }],
  lathes: [{ group: 'knob', axisFrom: [0, 0, 1], axisTo: [0, 0, 1.5], profile: [{ t: 0, radius: 0.6 }, { t: 1, radius: 0.54 }] }],
};

describe('workbench hardSurface', () => {
  it('leaves a legacy bench byte-identical to the original neutral assembly path', () => {
    const legacy = studioSceneFromFaces(lowerObjectFaces(bench, WORKBENCH_LIGHT), bench);
    expect(emitThreeWorld(assembleWorkbenchScene(bench)) === emitThreeWorld(legacy)).toBe(true);
  });

  it('couples shot with native material channels but keeps unshaded export flat', () => {
    const hardSurface = { shot: 'studio', finishes: { case: 'enamel', knob: 'brushed' } };
    const payload = assembleWorkbenchScene({ ...bench, hardSurface });
    expect(payload.light).toEqual(hardSurfaceShot('studio').light);
    expect(payload.ao).toEqual(hardSurfaceShot('studio').ao);
    expect(payload.faces.find((f) => f.group === 'case').spec).toEqual([0.42, 52]);
    expect(payload.faces.find((f) => f.group === 'knob').metal.s).toContain('brushed');
    const html = emitThreeWorld(payload);
    expect(html.includes('specular channel') && html.includes('metal channel')).toBe(true);
    const raw = assembleWorkbenchScene({ ...bench, hardSurface, light: FLAT_LIGHT });
    expect(raw.ao).toBeUndefined();
    expect(raw.light.flat).toBe(true);
  });

  it('checks names in the mint gate, and a targeted finish edit leaves other groups and geometry intact', () => {
    const recipe = (paint) => ({ ...bench, hardSurface: { shot: 'studio', finishes: { case: paint, knob: 'brushed' } } });
    expect(() => planWorkbench(recipe('unknown'))).toThrow(/hardSurface/);
    const before = assembleWorkbenchScene(recipe('enamel'));
    const after = assembleWorkbenchScene(recipe('matte'));
    expect(after.faces.find((f) => f.group === 'case').spec).toBeUndefined();
    expect(after.faces.map((f) => f.corners)).toEqual(before.faces.map((f) => f.corners));
    const knobs = (p) => p.faces.filter((f) => f.group === 'knob');
    expect(knobs(after)).toEqual(knobs(before));
  });
});
