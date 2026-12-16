import { describe, it, expect } from 'vitest';
import { relationalHead } from '../polygonizer/head-relational.js';
import { eyeTile, paintEyes } from './dermal-eye.js';
import { browAt, browStrokes } from './dermal-brow.js';

const H = relationalHead({ sex: 'female', seat: 2, relations: { orbitalWrap: 1, lidDetail: 1 } });
describe('realistic laws 31, eye paint', () => {
  it('keeps the pupil dark, shades the iris and sclera and pairs the glints', () => {
    for (const globe of H.globes) {
      const { sample } = eyeTile(globe, H.relational.V, {});
      expect(sample(0, 0)[0]).toBeLessThan(30);
      expect(sample(-0.158, 0.143)[0]).toBeGreaterThan(240);
      expect(sample(0.6, 0.25)[0]).toBeLessThan(sample(0.6, -0.25)[0]);
      expect(sample(0.28, 0)).not.toEqual(sample(-0.28, 0));
      expect(eyeTile(globe, H.relational.V, { Iris: '#984218' }).sample(0.31, 0)[0]).toBeGreaterThan(sample(0.31, 0)[0]);
    }
  });
  it('addresses separate tiles for the two globes and leaves other faces alone', () => {
    const mesh = { vertices: [], provenance: [], faces: [] };
    for (const g of H.globes) {
      const i = mesh.vertices.length;
      for (const x of [-0.001, 0, 0.001]) {
        mesh.vertices.push({ ...g.centre, x: g.centre.x + x, y: g.centre.y + 0.007 });
        mesh.provenance.push({ part: 'globe' + g.side });
      }
      mesh.faces.push([i, i + 1, i + 2]);
    }
    mesh.provenance.push({ part: 'headSkin' });
    mesh.faces.push([6, 6, 6]);
    const uv = paintEyes(mesh, { H, stand: (p) => p }, {}, new Uint8Array(128 * 128 * 4), 128, 128, 64, 64);
    expect(uv.size).toBe(2);
    expect(uv.get(0)[1][0]).toBeCloseTo(0.25, 1);
    expect(uv.get(1)[1][0]).toBeCloseTo(0.75, 1);
  });
  it('carries the tear line on both lids without a hair groom', () => {
    const B = browStrokes(H, { hair: { brows: false } }, { tears: true });
    for (const sign of [-1, 1]) {
      const [x, y, u, v] = B.segs.find((s) => s[4] === 2 && s[0] * sign > 0 && s[5] > 0.95);
      expect(browAt(B, (x + u) / 2, (y + v) / 2, 0.4).wet).toBeGreaterThan(0.8);
    }
  });
});
