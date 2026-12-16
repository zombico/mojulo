/**
 * The land's field (scene/land-field.js): a level's land as heights and grounds, read off the form render's land
 * (gen-7) and nothing else. Held to the land's own corners: a corner of a part the field stands for is at the field's
 * height. The handoff with `land: 'field'` keeps only the parts a field cannot hold, and its images are the field's.
 */
process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, expect, it } from 'vitest';
import zlib from 'node:zlib';

import { resolveHandoff } from './handoff.js';
import { landField, fieldFiles, fieldAt, fieldStandsForPart, grey16Png, LAND_FIELD } from './land-field.js';
import { ATLAS_LAYERS } from '../form/land-read.js';

// (an island's trail under its cliffs, the form render's land: form/land-read.js)
const TRAIL = { ref: 'sk_trail', title: 'trail', manifest: { kind: 'geocube', cube: 'island-noon', show: 'trail', seed: 1 } };
// (the same shell painted, no form land: a stage)
// (a green valley's path: grass on it, undergrowth under the grass)
const VALLEY = { ref: 'sk_valley', title: 'valley', manifest: { kind: 'geocube', cube: 'valley-morning', show: 'path', seed: 1 } };
const MEADOW = { ref: 'sk_meadow', title: 'meadow', manifest: { kind: 'stage', kit: 'isekai-meadow', seed: 5, trail: { run: 14 } } };
const BAY = { ref: 'sk_bay', title: 'bay', manifest: { kind: 'stage', kit: 'bay-military', rooms: [{ id: 'low', x: 0, y: 0, w: 6, d: 8, h: 3.5 }] } };

const at = fieldAt;
// (a grey PNG read back: its rows as written)
const greyRows = (png, bytes) => {
  const b = Buffer.from(png), w = b.readUInt32BE(16), h = b.readUInt32BE(20), len = b.readUInt32BE(33), raw = zlib.inflateSync(b.subarray(41, 41 + len));
  return { w, h, depth: b[24], at: (r, i) => (bytes === 2 ? raw.readUInt16BE(r * (1 + w * 2) + 1 + i * 2) : raw[r * (1 + w) + 1 + i]) };
};

describe('the land as a field', () => {
  it('a green land: the undergrowth is a ground over its soil, and where its grass grows is a map beside the grounds', async () => {
    const h = await resolveHandoff(VALLEY, { land: 'field' }), F = h.field, land = h.payload.form.land;
    const shares = Object.fromEntries(F.grounds.map((G) => [G.id, G.share])), under = F.grounds.find((G) => G.id === 'undergrowth');
    expect(shares.undergrowth).toBeGreaterThan(0.2);
    expect(shares.soil).toBeGreaterThan(0);
    expect(under).toMatchObject({ tint: 'own', metres: land.layers.tile[ATLAS_LAYERS.indexOf('undergrowth')] });
    expect(F.grounds.reduce((a, G) => a + G.share, 0)).toBeCloseTo(1, 2);
    expect(F.grass.cover.length).toBe(F.nx * F.ny);
    expect(F.grass.share).toBeGreaterThan(0.1);
    expect(F.grass.colour).toMatch(/^#[0-9a-f]{6}$/);
    // (no grass on the trail: where the path's weight is whole, the cover is none)
    let onPath = 0, grown = 0;
    for (let k = 0; k < F.nx * F.ny; k++) if (F.weights.path[k] > 250) { onPath++; if (F.grass.cover[k] > 8) grown++; }
    expect(onPath).toBeGreaterThan(0);
    expect(grown).toBe(0);
    // (and one tuft of it leaves with the level, where the grass is thickest, for the engine to scatter)
    const tuft = h.instances.filter((x) => x.name === 'form:grass:tuft');
    expect(tuft).toHaveLength(1);
    expect(tuft[0].transforms).toHaveLength(1);
    expect(fieldAt(F, tuft[0].transforms[0].translation[0], tuft[0].transforms[0].translation[1])).toBeCloseTo(tuft[0].transforms[0].translation[2], 1);
    const { field, files } = fieldFiles(F, 'mojulo/field');
    expect(field.grass).toMatchObject({ cover: 'mojulo/field/grass.png', colour: F.grass.colour });
    expect(files.some((f) => f.file === 'mojulo/field/grass.png')).toBe(true);
    expect(files.some((f) => f.file === 'mojulo/field/layers/undergrowth_base.png')).toBe(true);
  }, 240_000);

  it('a trail: its field is the form land\'s own, its soil and its sand standing at its heights, its grounds the atlas\'s layers', async () => {
    const mesh = await resolveHandoff(TRAIL), F = landField(mesh.payload), land = mesh.payload.form.land;
    expect(F).toMatchObject({ version: LAND_FIELD });
    expect(F.heights.length).toBe(F.nx * F.ny);
    expect(F.colour.length).toBe(F.nx * F.ny * 3);
    expect(F.z1 - F.z0).toBeGreaterThan(1);
    // (the grounds are the atlas's layers, each with the atlas's own tile span and mean: no setting of the field's)
    for (const G of F.grounds) {
      const li = ATLAS_LAYERS.indexOf(G.id);
      expect(li).toBeGreaterThanOrEqual(0);
      expect(G.metres).toBe(land.layers.tile[li]);
      expect(G.mean).toEqual(land.layers.mean[li]);
      expect(G.colour).toMatch(/^#[0-9a-f]{6}$/);
    }
    const shares = Object.fromEntries(F.grounds.map((G) => [G.id, G.share]));
    expect(shares.path).toBeGreaterThan(0);
    // (a bare island: no undergrowth among its grounds, no grass)
    expect(shares.undergrowth).toBeUndefined();
    expect(F.grass).toBeUndefined();
    expect(F.grounds.reduce((a, G) => a + G.share, 0)).toBeCloseTo(1, 2);
    expect(F.stands.every(fieldStandsForPart)).toBe(true);
    expect(F.stands).not.toContain('cliff');
    // (the land's own corners against the field, part by part: a corner the field stands for is on it or under it, where
    // another part lies over it)
    const pos = Buffer.from(land.pos, 'base64'), P = new Float32Array(pos.buffer.slice(pos.byteOffset, pos.byteOffset + pos.byteLength)), off = {};
    for (const R of land.ranges) {
      if (!fieldStandsForPart(R.key)) continue;
      const d = [];
      for (let v = R.start; v < R.start + R.count; v++) { const z = at(F, P[v * 3], P[v * 3 + 1]); if (z !== null) d.push(z - P[v * 3 + 2]); }
      d.sort((x, y) => x - y);
      off[R.key] = { n: d.length, median: Math.round(Math.abs(d[d.length >> 1]) * 1e3) / 1e3, under: d.filter((x) => x < -0.25).length };
    }
    console.log('[land-field]', JSON.stringify({ grid: [F.nx, F.ny, F.dx], z: [F.z0, F.z1], water: F.water ?? null, stands: F.stands, grounds: F.grounds.map((G) => [G.id, G.share, G.colour]), off }));
    for (const k of ['soil', 'sand']) { expect(off[k].median).toBeLessThan(0.05); expect(off[k].under / off[k].n).toBeLessThan(0.05); }
  }, 240_000);

  it('land: field keeps the rock as polygons and no ground, and the images are the field north first', async () => {
    const h = await resolveHandoff(TRAIL, { land: 'field' }), F = h.field, mesh = await resolveHandoff(TRAIL);
    const kept = h.instances.filter((s) => s.name.startsWith('form:land:')).map((s) => s.name), all = mesh.instances.filter((s) => s.name.startsWith('form:land:')).map((s) => s.name);
    // (the parts the field stands for have left; a cliff's face and the boulders have not)
    expect(kept).toEqual(all.filter((n) => !fieldStandsForPart(n)));
    expect(kept).toContain('form:land:cliff');
    expect(kept.some((n) => /soil|sand|trail/.test(n))).toBe(false);
    expect(h.ledger.carried.field).toMatchObject({ points: [F.nx, F.ny], cell: F.dx, stands: all.length - kept.length });
    expect(h.ledger.carried.faces).toBe(mesh.ledger.carried.faces);
    expect(h.exported.bytes.length).toBeLessThan(mesh.exported.bytes.length);
    const { field, files } = fieldFiles(F, 'field');
    expect(field).toMatchObject({ rows: 'north-first', height: 'field/height.png', colour: 'field/colour.png' });
    for (const k of ['heights', 'weights', 'atlas']) expect(field[k]).toBeUndefined();
    expect(JSON.stringify(field).length).toBeLessThan(4000);
    const H = greyRows(files.find((f) => f.file === 'field/height.png').data, 2);
    expect([H.w, H.h, H.depth]).toEqual([F.nx, F.ny, 16]);
    expect(H.at(0, 3)).toBe(F.heights[(F.ny - 1) * F.nx + 3]);
    expect(H.at(F.ny - 1, 5)).toBe(F.heights[5]);
    const C = Buffer.from(files.find((f) => f.file === 'field/colour.png').data);
    expect([C.readUInt32BE(16), C.readUInt32BE(20)]).toEqual([F.nx, F.ny]);
    for (const G of field.grounds) {
      // (its tile: the atlas's cell for it, three images, and the mean an engine modulates it about)
      expect(G.layer).toMatchObject({ size: 512, metres: G.metres, base: `field/layers/${G.id}_base.png` });
      expect(G.layer.mean.every((v) => v > 0 && v < 1)).toBe(true);
      for (const k of ['base', 'normal', 'orm']) { const b = Buffer.from(files.find((f) => f.file === G.layer[k]).data); expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([512, 512]); }
      const W = greyRows(files.find((f) => f.file === G.weights).data, 1);
      expect([W.w, W.h, W.depth]).toEqual([F.nx, F.ny, 8]);
    }
    // (a point's grounds are shares of one: they sum to a whole at every point)
    let whole = 0;
    for (let p = 0; p < F.nx * F.ny; p++) { const sum = F.grounds.reduce((a, G) => a + F.weights[G.id][p], 0); if (Math.abs(sum - 255) <= F.grounds.length) whole++; }
    expect(whole).toBe(F.nx * F.ny);
    // (the same bytes twice)
    expect(Buffer.compare(grey16Png(F.heights, F.nx, F.ny), files[0].data)).toBe(0);
  }, 240_000);

  it('a level with no form land has no field, and says so: a painted stage, a room', async () => {
    await expect(resolveHandoff(MEADOW, { land: 'field' })).rejects.toThrow(/no land field: a field is read off the form render/);
    await expect(resolveHandoff(BAY, { land: 'field' })).rejects.toThrow(/no land field/);
    await expect(resolveHandoff(BAY, { land: 'voxels' })).rejects.toThrow(/land is mesh \| field/);
  }, 240_000);
});
