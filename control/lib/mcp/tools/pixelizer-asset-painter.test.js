process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect } from 'vitest';

import { pixelizerAssetPainterHandler as paint } from './pixelizer-asset-painter.js';
import { createPixelizerGameHandler } from './pixelizer-game.js';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { SketchRevisionRepository } from '@/lib/db/repositories/sketch-revisions';
import { classifyBucket, validateSketchManifest } from '@/lib/graph/sketch/sketch-manifest';
import { emitPixelizerGame } from '@/lib/graph/pixelizer/pixelizer-games';

describe('pixelizer_asset_painter', () => {
  it('creates an asset row in the illustration bucket that the sketch validator accepts', async () => {
    const res = await paint({ op: 'create', title: 'dot', size: [4, 4], register: '8bit', palette: ['#000000'], frames: [{ id: 'base', cells: ['....', '.11.', '.11.', '....'] }] });
    expect(res.ok).toBe(true);
    expect(res.painterUrl).toBe(`/pixelizer-asset-painter?ref=${res.ref}`);
    expect(res.cells.base).toContain(' 1 .11.');
    const row = SketchRepository.getByRef(res.ref);
    expect(classifyBucket(row.manifest)).toBe('illustration');
    expect(validateSketchManifest(row.manifest).ok).toBe(true);
  });

  it('paints in place and keeps the overwritten asset as a revision', async () => {
    const { ref } = await paint({ op: 'create', size: [4, 4], register: '8bit' });
    const res = await paint({ ref, ops: [{ op: 'fill', at: [0, 0], n: 2 }] });
    expect(res.op).toBe('paint');
    expect(SketchRepository.getByRef(ref).manifest.frames[0].cells[0]).toBe('2222');
    expect(SketchRevisionRepository.list(ref).length).toBe(1);
  });

  it('places a frame into a pixelizer game slot, and clear gives the game its own tile back', async () => {
    const game = await createPixelizerGameHandler({ reducer: 'brickster', music: false });
    const slots = await paint({ op: 'slots', game: game.ref });
    const slot = slots.slots[0];
    const asset = await paint({ op: 'create', from: { game: game.ref, slot: slot.id } });
    expect(asset.size).toEqual(slot.size);
    await paint({ ref: asset.ref, ops: [{ op: 'fill', at: [0, 0], n: 1 }, { op: 'rect', at: [0, 0], size: slot.size, n: 1 }] });
    const placed = await paint({ op: 'place', ref: asset.ref, game: game.ref, slot: slot.id });
    expect(placed.wearing).toEqual([slot.id]);
    const m = SketchRepository.getByRef(game.ref).manifest;
    expect(m.art[slot.id].from).toEqual({ ref: asset.ref });
    expect(emitPixelizerGame(m)).toContain('Object.assign(BANK');
    await paint({ op: 'place', game: game.ref, slot: slot.id, clear: true });
    expect(SketchRepository.getByRef(game.ref).manifest).not.toHaveProperty('art');
  });

  it('refuses an asset that does not fit the slot, naming the slot size', async () => {
    const game = await createPixelizerGameHandler({ reducer: 'brickster', music: false });
    const { ref } = await paint({ op: 'create', size: [5, 5], register: '8bit' });
    const slot = (await paint({ op: 'slots', game: game.ref })).slots[0];
    await expect(paint({ op: 'place', ref, game: game.ref, slot: slot.id })).rejects.toThrow(/the slot is/);
  });

  it('places a clip as an animated tile, and sync carries a repaint to every game wearing it', async () => {
    const game = await createPixelizerGameHandler({ reducer: 'brickster', music: false });
    const slot = (await paint({ op: 'slots', game: game.ref })).slots[0];
    const asset = await paint({ op: 'create', from: { game: game.ref, slot: slot.id } });
    await paint({ ref: asset.ref, ops: [{ op: 'add_frame', id: 'lit', from: 'base' }, { op: 'fill', frame: 'lit', at: [0, 0], n: 1 }, { op: 'clip', id: 'glow', frames: ['base', 'lit'], fps: 4 }] });
    await paint({ op: 'place', ref: asset.ref, game: game.ref, slot: slot.id, clip: 'glow' });
    let art = SketchRepository.getByRef(game.ref).manifest.art[slot.id];
    expect(art.from).toEqual({ ref: asset.ref, clip: 'glow' });
    expect(art.frames).toHaveLength(2);
    expect(emitPixelizerGame(SketchRepository.getByRef(game.ref).manifest)).toContain('const ART_CLIPS = ');
    expect((await paint({ op: 'slots', game: game.ref })).slots[0].worn).toMatchObject({ frames: 2, fps: 4 });

    await paint({ ref: asset.ref, ops: [{ op: 'clip', id: 'glow', frames: ['base', 'lit', 'lit'], fps: 8 }] });
    const res = await paint({ op: 'place', ref: asset.ref, sync: true });
    expect(res.updated).toEqual([{ game: game.ref, title: expect.any(String), slots: [slot.id] }]);
    art = SketchRepository.getByRef(game.ref).manifest.art[slot.id];
    expect(art.frames).toHaveLength(3);
    expect(art.fps).toBe(8);
    expect((await paint({ ref: asset.ref })).placed).toEqual([{ game: game.ref, title: expect.any(String), slot: slot.id, clip: 'glow' }]);
  });
});
