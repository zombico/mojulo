import { it, expect } from 'vitest';
import { encodePngRgba } from '../landscape/surface-textures.js';
import { decodePng } from '../era/tone.js';
import { mapDecorScript } from '../scene/channels/map-decor.js';
import { paintMapTextures } from './map-paint.js';

it('retains texture alpha and shade, without recoloring other texture roles', () => {
  const original = 'data:image/png;base64,' + encodePngRgba(Buffer.from([10, 80, 20, 0, 170, 209, 170, 222]), 2, 1).toString('base64');
  const key = 'isekai:isekai-meadow:blades-lit';
  const textures = { [key]: original, 'isekai:isekai-meadow:rock-lit': original };
  paintMapTextures(textures, { grass: '#e89730' });
  const { px } = decodePng(textures[key]);
  expect([px[3], px[7]]).toEqual([0, 222]);
  expect(px[4]).toBeGreaterThan(px[0]);
  expect(px[4]).toBeGreaterThan(px[5]);
  expect(textures['isekai:isekai-meadow:rock-lit']).toEqual(original);
});

it('keeps the same leaf pattern at the same simulation time with four batches for the whole lane', () => {
  class V {
    set(...p) { this.p = p; return this; }
    clone() { return new V(); }
    sub() { return this; }
    copy() { return this; }
    lerp() { return this; }
    normalize() { return this; }
    length() { return 1; }
    distanceTo() { return 3; }
    setScalar() {}
    setFromUnitVectors() {}
    identity() {}
    moveTo() {}
    lineTo() {}
  }
  class Obj {
    position = new V(); rotation = new V(); scale = new V(); quaternion = new V();
    updateMatrix() { this.matrix = this.position.p; }
  }
  class Instances {
    instanceMatrix = {};
    constructor(geo, mat, count) { this.count = count; this.values = []; }
    setColorAt() {}
    setMatrixAt(i, m) { this.values[i] = m; }
  }
  const THREE = { Object3D: Obj, InstancedMesh: Instances, Vector3: V, MeshBasicMaterial: V, CylinderGeometry: V,
    SphereGeometry: V, Shape: V, ShapeGeometry: V, Color: V, DoubleSide: 2 };
  const span = [[1, 2, 0], [1, 10, 0]], batches = [];
  const source = mapDecorScript({ spans: [span, span], seed: 2, lanterns: '#ffaa33', leaves: ['#aa3300'] });
  const step = new Function('THREE', 'scene', 'camera', source + '\nreturn stepMapDecor;')(
    THREE, { add: (...args) => batches.push(...args) }, { position: { x: 1, y: 1, z: 2 } });
  step(0);
  expect(batches).toHaveLength(4);
  for (const b of batches) expect(b.values.length).toBe(b.count);
  const first = batches[3].values[0];
  step(1000);
  expect(batches[3].values[0]).not.toEqual(first);
  step(0);
  expect(batches[3].values[0]).toEqual(first);
});

it('paints generated meadow grass after the texture bank resolves', async () => {
  const { resolveWorldScene } = await import('../worlds/world-scene.js');
  const level = { paint: { grass: '#d89138' }, kit: 'isekai-meadow', seed: 2555,
    grid: { tile: 24, rows: ['...', '###'] } };
  const { payload } = await resolveWorldScene({ ref: 'autumn', title: 'Autumn', manifest: { kind: 'map', level } });
  const { px } = decodePng(payload.textures['isekai:isekai-meadow:blades-lit']);
  let painted = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] && px[i] > px[i + 1]) painted++;
  expect(painted).toBeGreaterThan(0);
}, 45000);
