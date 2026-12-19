import { expect, it } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveHandoff } from './handoff.js';
import { bakePack } from '../../../scripts/webgpu-geocube/pack.mjs';
import { standSkin } from './webgpu-skin.js';

it('morphs before blending two bones and rotates normals without translating them', () => {
  const json = {
    nodes: [{}, { translation: [1,0,0] }, {}, { mesh: 0 }],
    meshes: [{ weights: [1] }],
    skins: [{ name: 'hero:skin', joints: [1,2], inverseBindMatrices: 0 }],
    animations: [{ name: 'hero:idle', channels: [{ sampler: 0, target: { node: 2, path: 'rotation' } }], samplers: [{ input: 5, output: 1 }] }],
  };
  const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const inverse = [...identity];
  inverse[12] = -1;
  const streams = [[...inverse, ...identity], [0,0,Math.SQRT1_2,Math.SQRT1_2, 0,0,0,1], [0,1,0,0], [.5,.5,0,0], [1,0,0], [0,1]];
  const skin = standSkin(json, i => Float64Array.from(streams[i]), new Map([[1,0],[2,0]]), 0, 0, { hero: 'hero:idle' });
  const p = [1,0,0], n = [1,0,0];
  skin.deform(3, { attributes: { JOINTS_0: 2, WEIGHTS_0: 3 }, targets: [{ POSITION: 4 }] }, p, n);
  expect(p).toEqual([expect.closeTo(1),expect.closeTo(1),0]);
  expect(n).toEqual([expect.closeTo(Math.SQRT1_2),expect.closeTo(Math.SQRT1_2),0]);
});

it('packs a real level hero at its entity position, with the selected pose and a rest fallback', async () => {
  const root = mkdtempSync(join(tmpdir(), 'webgpu-skin-'));
  try {
    const level = await resolveHandoff({ ref: 'sk_stand', title: 'stand', manifest: {
      kind: 'controllable', faces: [{ corners: [[-5,-5,0],[5,-5,0],[5,5,0],[-5,5,0]], fill: '#abcdef', group: 'floor' }],
      figures: { hero: { hero: { cast: 'male', register: 'lowpoly', head: 'none' } } },
      entities: [{ id: 'p1', pilotable: true, rule: { type: 'walk' }, body: { type: 'figure-rig', figure: 'hero' }, transform: { pos: [2,3,0.5] } }],
    } }, { what: 'level', copies: 'list' });
    writeFileSync(join(root,'level.glb'), level.exported.bytes);
    async function pack(stands) {
      writeFileSync(join(root,'handoff.json'), JSON.stringify({ stands }));
      const stats = await bakePack(root,'World',root);
      const scene = JSON.parse(readFileSync(join(root,'packs/World/scene.json')));
      const bytes = readFileSync(join(root,'packs/World/scene.bin'));
      const draw = scene.draws.find(d => scene.meshes[d.mesh].name.startsWith('hero:body'));
      expect(draw).toBeDefined();
      const offset = scene.vertexBytes + scene.indexBytes + draw.first * 48;
      expect([0,4,8].map(i => bytes.readFloatLE(offset+i))).toEqual([2,3,0.5]);
      const mesh = scene.meshes[draw.mesh];
      expect(mesh.vertices).toBeGreaterThan(100);
      expect(stats.skipped).toBe(0);
      return { stats, vertices: bytes.subarray(mesh.baseVertex*28,(mesh.baseVertex+mesh.vertices)*28) };
    }
    const posed = await pack(level.stands), rest = await pack({});
    expect(posed.stats.figures).toEqual([{ figure: 'hero', clip: 'hero:idle' }]);
    expect(rest.stats.figures[0].clip).toBeNull();
    expect(posed.vertices.equals(rest.vertices)).toBe(false);
  } finally { rmSync(root, { recursive: true, force: true }); }
}, 60000);
