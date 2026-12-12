import { describe, expect, it } from 'vitest';
import { assembleRoomScene, buildRoomShellFaces, renderRoomManifestToHtml } from './scene-css3d.js';
import { decollideFaces, faceListToMesh } from '../figures/face-mesh.js';
import { FLAT_LIGHT } from '../polygonizer/vexar.js';

const border = { axis: 'y', centers: [0.75, -0.75], width: 0.48, pitch: 0.5, origin: 0.25, diamond: '#ffbb44' };
const room = {
  xRange: [-1, 1], yRange: [-1, 1], zRange: [1.25, 4], light: FLAT_LIGHT, gravityDarken: false,
  doorways: [{ wall: 'xMax', u0: 0.1, u1: 0.45, v0: 0, v1: 0.8 }],
};
const floor = (faces, z) => faces.filter((f) => f.corners.every((p) => p[2] === z));
const area = (corners) => corners.reduce((sum, [x, y], i) => {
  const [u, v] = corners[(i + 1) % corners.length];
  return sum + x * v - y * u;
}, 0) / 2;

describe('room floor border', () => {
  it.each(['x', 'y'])('partitions the floor on %s without moving the doorway, ceiling or walk plane', (axis) => {
    const plain = buildRoomShellFaces(room);
    const decorated = buildRoomShellFaces({ ...room, floorBorder: { ...border, axis } });
    const tiles = floor(decorated, room.zRange[0]);
    expect(decorated.slice(tiles.length)).toEqual(plain.slice(1));
    expect(tiles.filter((f) => f.fill === border.diamond)).toHaveLength(8);
    expect(tiles.every((f) => area(f.corners) > 0)).toBe(true);
    expect(tiles.reduce((sum, f) => sum + area(f.corners), 0)).toBeCloseTo(4, 12);
    expect(decollideFaces(decorated)).toEqual(decorated);
    const { positions } = faceListToMesh(tiles);
    let total = 0;
    for (let i = 0; i < positions.length; i += 9) {
      const [x, y, z, u, v, w, a, b, c] = positions.subarray(i, i + 9);
      expect([z, w, c]).toEqual([1.25, 1.25, 1.25]);
      total += area([[x, y], [u, v], [a, b]]);
    }
    expect(total).toBeCloseTo(4, 6);
  });

  it('registers independent tiles across grout, omitting incomplete motifs and leaving unrelated tiles identical', () => {
    const tile = { ...room, xRange: [-0.996, -0.504], yRange: [-0.496, -0.004] };
    const faces = buildRoomShellFaces({ ...tile, floorBorder: border });
    const diamonds = faces.filter((f) => f.fill === border.diamond);
    expect(diamonds).toHaveLength(1);
    expect(diamonds[0].corners[0][0]).toBe(-0.75);
    expect(diamonds[0].corners[1][1]).toBe(-0.25);
    const cut = buildRoomShellFaces({ ...tile, yRange: [-0.32, -0.004], floorBorder: border });
    expect(cut).toEqual(buildRoomShellFaces({ ...tile, yRange: [-0.32, -0.004] }));
    const plain = { ...tile, xRange: [-0.496, -0.004] };
    for (const axis of ['x', 'y']) {
      expect(buildRoomShellFaces({ ...plain, floorBorder: { ...border, axis } })).toEqual(buildRoomShellFaces(plain));
    }
  });

  it('takes the same stored two-point recipe through World and CSS, including lighting and shell omission', () => {
    const manifest = {
      kind: 'room', cameraPrimitive: { kind: 'two-point' },
      polygonizer: { pureMandala: { room: { floor: { x: [-1, 1], y: [-1, 1] }, ceilingZ: 3 } } },
      scene: { floorBorder: { ...border, band: '#006655' }, lighting: { vexar: { ambient: 1, diffuse: 0 }, gravity: false } },
    };
    const scene = assembleRoomScene(manifest);
    const tiles = scene.faces.filter((f) => f.group === 'shell:floor');
    expect(tiles.every((f) => f.normal[2] === 1 && f.doubleSided)).toBe(true);
    expect(tiles.filter((f) => f.fill === border.diamond)).toHaveLength(8);
    expect(tiles.some((f) => f.fill === '#006655')).toBe(true);
    expect(renderRoomManifestToHtml(manifest)).toContain(border.diamond);
    manifest.scene.lighting.tint = [0.5, 1, 1];
    expect(assembleRoomScene(manifest).faces.some((f) => f.fill === border.diamond)).toBe(false);
    manifest.scene.shellOmit = ['floor'];
    expect(assembleRoomScene(manifest).faces.some((f) => f.group === 'shell:floor')).toBe(false);
  });

  it('rejects overlapping strips and unsafe repeat counts', () => {
    for (const bad of [{ centers: [0, 0.1] }, { pitch: 0 }, { pitch: 0.001 }, { origin: 1e30 }]) {
      expect(() => buildRoomShellFaces({ ...room, floorBorder: { ...border, ...bad } })).toThrow(/floorBorder/);
    }
  });
});
