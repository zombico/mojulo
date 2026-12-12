import { describe, it, expect } from 'vitest';
import { resolveMount } from './build.js';
import { bodyMesh } from './body.js';
import { mountPack } from './export.js';
import { MOUNT_PAGE } from './game.js';

describe('game mount at page resolution', () => {
  for (const register of ['realistic', 'stylized']) it(register + ' keeps the body connected and both ears on their own joints', () => {
    const B = resolveMount('horse', { register });
    const mesh = bodyMesh(B, { cells: register === 'stylized' ? MOUNT_PAGE.stylizedCells : MOUNT_PAGE.cells, gameDetail: true });
    expect(mesh.stats).toMatchObject({ open: 0, nonManifold: 0 });
    const links = mesh.vertices.map(() => new Set());
    for (const q of mesh.quads) for (const v of q) for (const w of q) links[v].add(w);
    const reached = new Set([0]);
    for (const v of reached) for (const w of links[v]) reached.add(w);
    expect(reached.size).toBe(mesh.vertices.length);
    const pack = mountPack(B, { mesh, hair: false });
    const count = pack.parts.reduce((n, p) => n + (p?.faces ?? 0), 0);
    expect(count - mesh.stats.triangles).toBeLessThan(800);
    for (const id of ['earL', 'earR']) {
      const index = pack.bones.findIndex((b) => b.id === id);
      const ear = pack.parts[index];
      expect(ear.faces).toBeGreaterThan(0);
      expect(Buffer.from(ear.jnt, 'base64').every((v, i) => i % 4 || v === index)).toBe(true);
    }
    const head = pack.parts[pack.bones.findIndex((b) => b.id === 'head')];
    expect(Buffer.from(head.col, 'base64').includes(255)).toBe(true); // eye glints
  }, 60000);
});
