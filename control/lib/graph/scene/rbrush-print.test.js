import { it, expect } from 'vitest';
import { expandRBrush } from '../polygonizer/rbrush-generator.js';
import { sweepToFaces } from '../polygonizer/sweep-faces.js';
import { preparePrint } from './prepare-print.js';
import { facesToStl } from './scene-stl.js';
import { facesTo3mf } from './scene-3mf.js';

// Eight closed sweeps from the Workbench lantern example. The collar is a
// simple annulus with positive overlap, independent of any mesh repair.
it('distinguishes loose RBrush ribs from a joined lantern', async () => {
  const field = { at: [0, 0, 0], radius: 1.5, height: 5, turns: .24, lift: 1.5, chirality: 'left', seed: 17 };
  const { sweeps } = expandRBrush({ rbrush: [{ id: 'shade', form: 'lantern', ribs: 8, field, brush: 'fluted-glass' }] });
  const ribs = sweeps.flatMap(s => sweepToFaces(s));
  const loose = await preparePrint({ faces: ribs }, { union: true });
  expect(loose.result).toMatchObject({ applied: true, components: 8 });
  const collar = [];
  const ring = i => {
    const t = i % 64 * Math.PI / 32;
    const p = (r, z) => [r * Math.cos(t), r * Math.sin(t), z];
    return [p(.49, -.12), p(.49, .12), p(.2, .12), p(.2, -.12)];
  };
  for (let i = 0; i < 64; i++) {
    const a = ring(i), b = ring(i + 1);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      collar.push({ corners: [a[j], b[j], b[k], a[k]], fill: '#d4a464' });
    }
  }
  const joined = await preparePrint({ faces: [...ribs, ...collar] }, { union: true });
  expect(joined.result).toMatchObject({ applied: true, components: 1, unioned: 9 });
  const stl = facesToStl(joined.payload, { scale: 10 });
  const mf = facesTo3mf(joined.payload, { scale: 10 });
  expect(mf.triangleCount).toBe(stl.triangleCount);
  expect(mf.bounds.size).toEqual(stl.bounds.size);
}, 20000);
