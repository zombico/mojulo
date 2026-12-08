/**
 * pixelizer_asset_painter — the door for pixel assets painted cell by cell, by Claude in words or by the person in
 * the dashboard's painter (/pixelizer-asset-painter), the same recipe either way.
 *
 * A pixel asset (`kind: 'pixelizer-asset'`, lib/graph/pixelizer/asset-painter.js) is frames of cells on one palette,
 * with clips that play them. It needs no image model: the cells ARE the picture, written as paint-by-numbers rows or
 * paint ops, which is how Claude designs sprites, tiles and their animation frames for a pixel game when no image
 * worker is there (the frame path that keyframe-animation and create_sprite_sheet take needs one). A baked sprite
 * sheet comes in too (`from: { sheet }`), so a worker's paint is repaired here.
 *
 * Ops, one door:
 *   create   a new asset: blank, from cells, from a game slot's own tile, from a baked sprite sheet, or a copy
 *   paint    paint ops on an asset (set, fill, line, rect, rows, mirror, shift, swap, palette, frames, clips)
 *   read     the asset as paint-by-numbers text, its frames and clips, and the URLs that draw it
 *   slots    a pixelizer game's slots (the tiles it can wear), with each default as text
 *   place    an asset's frame, or a clip (an animated tile), into a game's slot (copied, with its `from`); `clear`
 *            takes it out again; `sync: true` re-copies the asset into every slot placed from it
 *
 * The dashboard's API route (/api/pixelizer-asset-painter) calls this same handler, so the person and the agent
 * write the same rows through the same checks.
 */

import { registerTool } from '@/lib/mcp/server';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { SketchRevisionRepository } from '@/lib/db/repositories/sketch-revisions';
import {
  PIXELIZER_ASSET_KIND, ASSET_REGISTERS, PAINT_OPS, MAX_SIDE,
  makePixelAsset, applyPaint, assetFrame, assetClipRaster, paintByNumbersText, assetFromBakedSheet, assertPixelAsset, assetSheetLayout,
} from '@/lib/graph/pixelizer/asset-painter';
import { artSlots, validateArt, normalizeArt, ART_REDUCERS } from '@/lib/graph/pixelizer/game-art';

export const PAINTER_OPS = ['create', 'paint', 'read', 'slots', 'place'];
const REF_RE = /^[A-Za-z0-9_-]{1,64}$/;
const enc = encodeURIComponent;

const painterUrl = (q) => `/pixelizer-asset-painter?${new URLSearchParams(q).toString()}`;

function loadAsset(ref) {
  if (typeof ref !== 'string' || !ref) throw new Error('`ref` names the pixel asset (a pixelizer-asset sketch ref)');
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`Sketch '${ref}' not found`);
  if (sketch.manifest?.kind !== PIXELIZER_ASSET_KIND) throw new Error(`Sketch '${ref}' is kind '${sketch.manifest?.kind}', not a pixel asset (op: 'create' makes one)`);
  return sketch;
}

function loadGame(ref) {
  if (typeof ref !== 'string' || !ref) throw new Error('`game` names a pixelizer game (a create_pixelizer_game ref)');
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`Game '${ref}' not found`);
  const m = sketch.manifest;
  if (m?.kind !== 'game' || m.engine !== 'pixelizer') throw new Error(`Sketch '${ref}' is not a pixelizer game (create_pixelizer_game makes one)`);
  if (!ART_REDUCERS.includes(m.reducer)) throw new Error(`pixelizer game '${m.reducer}' has no paintable slots (games with slots: ${ART_REDUCERS.join(', ')})`);
  return sketch;
}

/** What an asset is, for an agent: its frames as paint-by-numbers text and the URLs that show it. */
const FRAME_OPS = new Set(['set', 'fill', 'line', 'rect', 'rows', 'clear', 'mirror', 'shift', 'swap']);

function readout(sketch, frameIds) {
  const m = sketch.manifest;
  const frames = Array.isArray(frameIds) ? frameIds : frameIds ? [frameIds] : m.frames.map((f) => f.id);
  return {
    ref: sketch.ref,
    title: m.title,
    register: m.register,
    size: m.size,
    palette: m.palette,
    frames: m.frames.map((f) => f.id),
    ...(m.clips ? { clips: m.clips } : {}),
    cells: Object.fromEntries(frames.map((id) => [id, paintByNumbersText(assetFrame(m, id))])),
    url: `/sketches/${enc(sketch.ref)}`,
    painterUrl: painterUrl({ ref: sketch.ref }),
    sheetUrl: `/api/sketches/${enc(sketch.ref)}/svg?inline=1`,
    loupeUrl: `/api/sketches/${enc(sketch.ref)}/svg?inline=1&loupe=${enc(frames[0])}`,
    pngUrl: `/api/sketches/${enc(sketch.ref)}/png`,            // the sheet in exact pixels for an engine (?scale=N)
    layoutUrl: `/api/sketches/${enc(sketch.ref)}/png?layout=1`,
    layout: assetSheetLayout(m),
  };
}

function saveAsset(sketch, manifest, note) {
  assertPixelAsset(manifest);
  SketchRevisionRepository.append({ ref: sketch.ref, manifest: sketch.manifest, note: note ?? null, patch: null });
  return SketchRepository.update({ ref: sketch.ref, title: manifest.title, manifest });
}

async function create(input) {
  const { title, register, size, palette, frames, clips, facing, background, from, ref } = input;
  if (ref !== undefined && (typeof ref !== 'string' || !REF_RE.test(ref))) throw new Error('`ref` must be 1-64 chars of [A-Za-z0-9_-] if provided');
  let manifest;
  if (from !== undefined) {
    if (!from || typeof from !== 'object') throw new Error("`from` is { game, slot } (a game's own tile), { sheet } (a baked sprite sheet) or { asset } (a copy)");
    if (from.sheet) {
      const sheet = SketchRepository.getByRef(from.sheet);
      if (!sheet) throw new Error(`Sprite sheet '${from.sheet}' not found`);
      if (!sheet.manifest?.baked) throw new Error(`Sprite sheet '${from.sheet}' is not baked yet (bake_sprite_sheet first)`);
      manifest = assetFromBakedSheet(sheet.manifest.baked, { title: title ?? sheet.manifest.title, register });
    } else if (from.game) {
      const game = loadGame(from.game);
      const slot = artSlots(game.manifest.reducer).find((s) => s.id === from.slot);
      if (!slot) throw new Error(`\`from.slot\` is one of ${artSlots(game.manifest.reducer).map((s) => s.id).join(', ')}`);
      const worn = game.manifest.art?.[slot.id] ?? slot.default;
      manifest = makePixelAsset({ title: title ?? `${game.manifest.title}: ${slot.label}`, register: register ?? game.manifest.register, size: worn.size, palette: worn.palette, frames: [{ id: 'base', cells: worn.cells }] });
    } else if (from.asset) {
      const src = loadAsset(from.asset).manifest;
      manifest = makePixelAsset({ ...src, title: title ?? `${src.title} (copy)` });
    } else throw new Error("`from` is { game, slot }, { sheet } or { asset }");
  } else {
    manifest = makePixelAsset({ title, register, size, palette, frames, clips, facing, background });
  }
  const sketch = SketchRepository.create({ title: manifest.title, manifest, ref });
  return {
    ok: true,
    op: 'create',
    ...readout(sketch),
    next: `Paint with { op: 'paint', ref: '${sketch.ref}', ops: [...] } (or hand the person painterUrl); place a frame into a game with { op: 'place' }.`,
  };
}

async function paint(input) {
  const sketch = loadAsset(input.ref);
  let manifest = applyPaint(sketch.manifest, input.ops);
  if (typeof input.title === 'string' && input.title.trim()) manifest = { ...manifest, title: input.title.trim() };
  const updated = saveAsset(sketch, manifest, input.note ?? `paint: ${(input.ops || []).map((o) => o.op).join(', ')}`);
  // the frames the ops drew on (an op with no frame draws on the first; add_frame makes its own), read back as rows
  const first = manifest.frames[0].id;
  const touched = [...new Set((input.ops || []).flatMap((o) => (
    FRAME_OPS.has(o.op) ? [o.frame ?? first] : o.op === 'add_frame' ? [o.id] : []
  )))].filter((id) => manifest.frames.some((f) => f.id === id));
  return { ok: true, op: 'paint', ...readout(updated, touched.length ? touched : undefined) };
}

async function slots(input) {
  const reducer = input.game ? loadGame(input.game).manifest.reducer : input.reducer;
  const game = input.game ? SketchRepository.getByRef(input.game).manifest : null;
  const list = artSlots(reducer);
  return {
    ok: true,
    op: 'slots',
    reducer,
    register: game?.register,
    slots: list.map((s) => ({
      id: s.id, label: s.label, size: s.size,
      worn: game?.art?.[s.id] ? { from: game.art[s.id].from ?? null, ...(game.art[s.id].frames ? { frames: game.art[s.id].frames.length, fps: game.art[s.id].fps } : {}) } : 'default',
      cells: paintByNumbersText(game?.art?.[s.id] ?? s.default),
      ...(input.game ? { painterUrl: painterUrl({ game: input.game, slot: s.id }) } : {}),
    })),
  };
}

/** The raster a placed slot's `from` names, re-read from the asset as it is now (a frame, or a clip). */
function rasterFrom(asset, from) {
  if (from.clip) return { ...assetClipRaster(asset.manifest, from.clip), from: { ref: asset.ref, clip: from.clip } };
  return { ...assetFrame(asset.manifest, from.frame ?? undefined), from: { ref: asset.ref, ...(from.frame ? { frame: from.frame } : {}) } };
}

/**
 * Re-copy an asset into every pixelizer game slot placed from it (placing copies, so a repaint reaches a game when
 * it is synced). A slot whose frame or clip is gone, or that no longer fits, is reported and left as it was.
 */
function sync(input) {
  const asset = loadAsset(input.ref);
  const updated = [];
  const skipped = [];
  for (const g of SketchRepository.listByKinds({ kinds: ['game'], limit: 2000 })) {
    const gm = g.manifest;
    if (gm?.engine !== 'pixelizer' || !gm.art) continue;
    const art = { ...gm.art };
    const slots = [];
    for (const [slot, r] of Object.entries(gm.art)) {
      if (r.from?.ref !== asset.ref) continue;
      try {
        const next = rasterFrom(asset, r.from);
        const errors = validateArt(gm.reducer, gm.register, { [slot]: next });
        if (errors.length) throw new Error(errors.join('; '));
        art[slot] = next;
        slots.push(slot);
      } catch (err) {
        skipped.push({ game: g.ref, slot, reason: err.message });
      }
    }
    if (!slots.length) continue;
    SketchRevisionRepository.append({ ref: g.ref, manifest: gm, note: `art synced from ${asset.ref}: ${slots.join(', ')}`, patch: null });
    SketchRepository.update({ ref: g.ref, manifest: { ...gm, art: normalizeArt(art) } });
    updated.push({ game: g.ref, title: g.title, slots });
  }
  return { ok: true, op: 'place', sync: true, ref: asset.ref, updated, skipped };
}

/** Where an asset is worn: every pixelizer game slot placed from it. */
export function placementsOf(ref) {
  const out = [];
  for (const g of SketchRepository.listByKinds({ kinds: ['game'], limit: 2000 })) {
    if (g.manifest?.engine !== 'pixelizer' || !g.manifest.art) continue;
    for (const [slot, r] of Object.entries(g.manifest.art)) {
      if (r.from?.ref === ref) out.push({ game: g.ref, title: g.title, slot, ...(r.from.clip ? { clip: r.from.clip } : { frame: r.from.frame ?? null }) });
    }
  }
  return out;
}

async function place(input) {
  if (input.sync) return sync(input);
  const game = loadGame(input.game);
  const gm = game.manifest;
  const art = { ...(gm.art ?? {}) };
  // a slot takes a frame (a still) or a clip (an animated tile): `slot` + `frame` | `clip`, or `slots: { slot: frame | { clip } }`
  const plan = input.slots && typeof input.slots === 'object' ? input.slots
    : input.slot ? { [input.slot]: input.clip ? { clip: input.clip } : input.frame ?? null } : null;
  if (!plan || !Object.keys(plan).length) throw new Error('`slot` (with `frame` or `clip`) or `slots: { slot: frame | { clip } }` names where the asset goes');
  if (input.clear) {
    for (const slot of Object.keys(plan)) delete art[slot];
  } else {
    const asset = loadAsset(input.ref);
    for (const [slot, pick] of Object.entries(plan)) {
      art[slot] = rasterFrom(asset, pick && typeof pick === 'object' ? pick : { frame: pick ?? null });
    }
  }
  const errors = validateArt(gm.reducer, gm.register, art);
  if (errors.length) throw new Error(`place: ${errors.join('; ')}`);
  const next = { ...gm };
  if (Object.keys(art).length) next.art = normalizeArt(art); else delete next.art;
  SketchRevisionRepository.append({ ref: game.ref, manifest: gm, note: input.clear ? `art cleared: ${Object.keys(plan).join(', ')}` : `art placed: ${Object.keys(plan).join(', ')}`, patch: null });
  SketchRepository.update({ ref: game.ref, manifest: next });
  return {
    ok: true,
    op: 'place',
    game: game.ref,
    placed: input.clear ? [] : Object.keys(plan),
    cleared: input.clear ? Object.keys(plan) : [],
    wearing: Object.keys(next.art ?? {}),
    playUrl: `/api/sketches/${enc(game.ref)}/game`,
    note: 'Placing copies the frame in: after a repaint, place with sync: true updates every game wearing it. The eyes gate is the person playing it.',
  };
}

/**
 * The dashboard painter's save: the whole asset as the person left it (palette, frames, clips), validated and kept
 * over a revision, the same row the agent's paint ops write.
 */
export function saveAssetManifest(ref, manifest) {
  const sketch = loadAsset(ref);
  if (!manifest || typeof manifest !== 'object') throw new Error('save needs the asset manifest');
  const next = { ...manifest, kind: PIXELIZER_ASSET_KIND };
  const updated = saveAsset(sketch, next, 'painted in the dashboard');
  return { ok: true, op: 'save', ...readout(updated) };
}

/** Every pixel asset, newest touched first, and the pixelizer games that have slots: what the painter lists. */
export function listPainterRows() {
  const assets = SketchRepository.listByKinds({ kinds: [PIXELIZER_ASSET_KIND], limit: 200 })
    .map((s) => ({ ref: s.ref, title: s.title, size: s.manifest?.size, register: s.manifest?.register, frames: s.manifest?.frames?.length ?? 0 }));
  const games = SketchRepository.listByKinds({ kinds: ['game'], limit: 200 })
    .filter((s) => s.manifest?.engine === 'pixelizer' && ART_REDUCERS.includes(s.manifest.reducer))
    .map((s) => ({ ref: s.ref, title: s.title, reducer: s.manifest.reducer, register: s.manifest.register, wearing: Object.keys(s.manifest.art ?? {}) }));
  return { assets, games };
}

/** One asset's whole manifest (the painter edits it locally and saves it back). */
export function getAssetManifest(ref) {
  const sketch = loadAsset(ref);
  return { ref: sketch.ref, manifest: sketch.manifest };
}

export async function pixelizerAssetPainterHandler(input) {
  const args = input && typeof input === 'object' ? input : {};
  const op = args.op ?? (args.ops ? 'paint' : args.ref ? 'read' : 'create');
  if (!PAINTER_OPS.includes(op)) throw new Error(`\`op\` is one of ${PAINTER_OPS.join(', ')}`);
  if (op === 'create') return create(args);
  if (op === 'paint') return paint(args);
  if (op === 'slots') return slots(args);
  if (op === 'place') return place(args);
  return { ok: true, op: 'read', ...readout(loadAsset(args.ref), args.frame), placed: placementsOf(args.ref) };
}

export function registerPixelizerAssetPainterTools() {
  registerTool({
    name: 'pixelizer_asset_painter',
    description:
      'Paint PIXEL ASSETS cell by cell, no renders needed: sprites, tiles and their animation frames as '
      + 'paint-by-numbers rows (`.` empty, `1`.. the palette), the same recipe the person paints in the dashboard '
      + "(painterUrl). op: create · paint (ops) · read · slots (a pixelizer game's tiles) · place (a frame or clip into "
      + 'a slot; sync re-copies). Reach for "draw a 16×16 slime sprite", "repaint the blocks", "a 4-frame pixel walk cycle".',
    inputSchema: {
      type: 'object',
      properties: {
        op: { type: 'string', enum: PAINTER_OPS },
        ref: { type: 'string', description: 'The asset.' },
        title: { type: 'string' },
        register: { type: 'string', enum: ASSET_REGISTERS, description: 'Colours: 8bit 3, 16bit 15 (default), 32bit 61.' },
        size: { type: 'array', items: { type: 'integer' }, description: `create: [w, h] cells, 1-${MAX_SIDE}.` },
        palette: { type: 'array', items: { type: 'string' }, description: "create: '#rrggbb'; cell '1' is the first." },
        frames: { type: 'array', description: 'create: [{ id, cells: [rows] }].' },
        clips: { type: 'array', description: 'create: [{ id, frames: [ids], fps? }].' },
        from: { type: 'object', description: 'create: { game, slot } | { sheet } | { asset }.' },
        ops: { type: 'array', description: `paint: [{ op, frame?, … }]: ${PAINT_OPS.join(', ')}; n a palette number, 0 empty.` },
        frame: { type: 'string' },
        game: { type: 'string', description: 'slots / place.' },
        slot: { type: 'string' },
        clip: { type: 'string', description: 'place: animated tile.' },
        slots: { type: 'object', description: 'place: { slot: frame | { clip } }.' },
        clear: { type: 'boolean', description: 'place: the slot\'s own tile back.' },
        sync: { type: 'boolean', description: 'place: re-copy everywhere placed.' },
        note: { type: 'string' },
      },
    },
    handler: pixelizerAssetPainterHandler,
  });
}
