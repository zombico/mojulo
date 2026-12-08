/**
 * asset-painter — the pixelizer asset painter's core: a pixel asset as its own recipe, painted cell by cell.
 *
 * A `pixelizer-asset` is the raster shape the pixelizer already speaks ({ size, palette, cells }) grown into an
 * asset: one register, one size, ONE palette shared by every frame (the NES discipline: a frame changes pixels, never
 * colours), named frames, and clips that play them. Its cells strings ARE a paint-by-numbers grid: `.` is empty, `1`
 * is the palette's first colour, and so on through `9`, `a`-`z`, `A`-`Z` (the register caps how many). That is why the
 * same asset is painted three ways with no drift: the person clicks numbers into the dashboard's zoomed box, Claude
 * writes the rows (or paint ops) in words, and a baked sprite sheet hands in what an image worker painted.
 *
 * Clips are the frame animator with no image model: a clip resolves to a pixel-map recipe whose one placement swaps
 * sprites on the track grammar (pixelizer.js), so playback is the same resolver every pixelizer game runs.
 *
 * Pure and dependency-free (pixelizer.js only): the dashboard imports it in the browser, the MCP door and the routes
 * on the server, and the same manifest + ops always give the same cells and the same SVG bytes.
 */

import { REGISTERS, PIXEL_CELLS, validateRaster, validatePixelRecipe, emitPixelSvg, emitPreviewHtml } from './pixelizer.js';

export const PIXELIZER_ASSET_KIND = 'pixelizer-asset';
export const ASSET_REGISTERS = Object.keys(REGISTERS);
export const DEFAULT_REGISTER = '16bit';
// the painter's box: big enough for a 64×64 portrait, small enough that every cell stays a thing you can click
export const MAX_SIDE = 64;
export const MAX_FRAMES = 64;
const FRAME_ID = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const FACINGS = ['W', 'E'];

const isInt = (n) => Number.isInteger(n);
const isHex = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The colour budget of a register (colours, transparent not counted). */
export const budgetOf = (register) => REGISTERS[register ?? DEFAULT_REGISTER];

/** A palette number (1-based) as its cell char; 0, '.' and null are the empty cell. Chars pass through. */
export function cellOf(v) {
  if (v === 0 || v === '.' || v === null || v === undefined) return '.';
  if (isInt(v)) return v >= 1 && v <= PIXEL_CELLS.length ? PIXEL_CELLS[v - 1] : '?';
  if (typeof v === 'string' && v.length === 1) return v;
  return '?';
}

/** A cell char as its palette number (1-based), 0 for the empty cell. */
export const numberOf = (ch) => (ch === '.' ? 0 : PIXEL_CELLS.indexOf(ch) + 1);

const emptyRows = (w, h) => Array.from({ length: h }, () => '.'.repeat(w));

/**
 * Validate a pixelizer-asset manifest. Returns error strings, each naming what to change; empty when it is paintable.
 */
export function validatePixelAsset(m) {
  const errors = [];
  if (!isObj(m)) return ['a pixelizer asset is an object'];
  if (m.kind !== PIXELIZER_ASSET_KIND) errors.push(`kind must be '${PIXELIZER_ASSET_KIND}'`);
  const register = m.register ?? DEFAULT_REGISTER;
  if (!REGISTERS[register]) errors.push(`register is one of ${ASSET_REGISTERS.join(' / ')} (its colour budget: ${ASSET_REGISTERS.map((r) => `${r} ${REGISTERS[r]}`).join(', ')}), got ${JSON.stringify(m.register)}`);
  const budget = REGISTERS[register] ?? REGISTERS[DEFAULT_REGISTER];
  const [w, h] = Array.isArray(m.size) ? m.size : [];
  if (!isInt(w) || !isInt(h) || w < 1 || h < 1 || w > MAX_SIDE || h > MAX_SIDE) {
    errors.push(`size is [width, height] in cells, each 1 to ${MAX_SIDE}, got ${JSON.stringify(m.size)}`);
    return errors;
  }
  if (m.facing != null && !FACINGS.includes(m.facing)) errors.push(`facing is 'W' (pixelizer sprites are drawn facing west; E is their mirror) or 'E', got ${JSON.stringify(m.facing)}`);
  if (m.background != null && !isHex(m.background)) errors.push(`background is a #rrggbb colour or null, got ${JSON.stringify(m.background)}`);
  const frames = m.frames;
  if (!Array.isArray(frames) || frames.length < 1) {
    errors.push('frames is a non-empty list of { id, cells }');
    return errors;
  }
  if (frames.length > MAX_FRAMES) errors.push(`at most ${MAX_FRAMES} frames, got ${frames.length}`);
  const ids = new Set();
  frames.forEach((f, i) => {
    const id = f?.id;
    if (typeof id !== 'string' || !FRAME_ID.test(id)) errors.push(`frames[${i}].id is 1-32 chars of a-z 0-9 _ - (starting with a letter or digit), got ${JSON.stringify(id)}`);
    else if (ids.has(id)) errors.push(`frames[${i}].id "${id}" is used twice`);
    else ids.add(id);
    validateRaster(`frame "${id ?? i}"`, { size: [w, h], palette: m.palette, cells: f?.cells }, errors, budget);
  });
  // the palette is checked once per frame by validateRaster; keep only its first report
  const seen = new Set();
  const deduped = errors.filter((e) => {
    const k = e.replace(/^frame "[^"]*": /, '');
    if (!/^palette/.test(k)) return true;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (m.clips !== undefined) {
    if (!Array.isArray(m.clips)) deduped.push('clips is a list of { id, frames: [frame ids], fps? }');
    else {
      const clipIds = new Set();
      m.clips.forEach((c, i) => {
        if (typeof c?.id !== 'string' || !FRAME_ID.test(c.id)) deduped.push(`clips[${i}].id is 1-32 chars of a-z 0-9 _ -, got ${JSON.stringify(c?.id)}`);
        else if (clipIds.has(c.id)) deduped.push(`clips[${i}].id "${c.id}" is used twice`);
        else clipIds.add(c.id);
        if (!Array.isArray(c?.frames) || c.frames.length < 1) deduped.push(`clips[${i}].frames is a non-empty list of frame ids (repeat an id to hold it)`);
        else c.frames.forEach((fid, j) => { if (!ids.has(fid)) deduped.push(`clips[${i}].frames[${j}] "${fid}" is not a frame (frames: ${[...ids].join(', ')})`); });
        if (c?.fps !== undefined && !(typeof c.fps === 'number' && c.fps >= 1 && c.fps <= 60)) deduped.push(`clips[${i}].fps is 1 to 60, got ${JSON.stringify(c.fps)}`);
      });
    }
  }
  return deduped;
}

/** Throw the validation errors as one teaching message, or return the manifest. */
export function assertPixelAsset(m) {
  const errors = validatePixelAsset(m);
  if (errors.length) throw new Error(`pixelizer asset: ${errors.join('; ')}`);
  return m;
}

/**
 * A new asset: a blank frame `base` of `size`, or the frames given. The palette defaults to a small readable ramp at
 * the register's budget (dark, mid, light, then accents) so a blank box can be painted at once.
 */
export const STARTER_PALETTE = ['#1a1c2c', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179', '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86'];
export function makePixelAsset({ title, register = DEFAULT_REGISTER, size = [16, 16], palette, frames, clips, facing, background } = {}) {
  const budget = budgetOf(register) ?? REGISTERS[DEFAULT_REGISTER];
  const [w, h] = size;
  const m = {
    kind: PIXELIZER_ASSET_KIND,
    title: typeof title === 'string' && title.trim() ? title.trim() : 'Pixel asset',
    register,
    size: [w, h],
    palette: Array.isArray(palette) && palette.length ? [...palette] : STARTER_PALETTE.slice(0, Math.min(budget, STARTER_PALETTE.length)),
    frames: Array.isArray(frames) && frames.length
      ? frames.map((f) => ({ id: f.id, cells: Array.isArray(f.cells) ? [...f.cells] : emptyRows(w, h) }))
      : [{ id: 'base', cells: emptyRows(w, h) }],
    ...(Array.isArray(clips) && clips.length ? { clips: clips.map((c) => ({ id: c.id, frames: [...c.frames], ...(c.fps !== undefined ? { fps: c.fps } : {}) })) } : {}),
    ...(facing ? { facing } : {}),
    ...(background !== undefined ? { background } : {}),
  };
  return assertPixelAsset(m);
}

/** One frame as a plain raster { size, palette, cells } (the shape a game's tile bank and sprites take). */
export function assetFrame(m, frameId) {
  const f = frameId === undefined ? m.frames[0] : m.frames.find((x) => x.id === frameId);
  if (!f) throw new Error(`no frame "${frameId}" (frames: ${m.frames.map((x) => x.id).join(', ')})`);
  return { size: [...m.size], palette: [...m.palette], cells: [...f.cells] };
}

/**
 * A clip as an animated slot raster: { size, palette, cells (its first frame), frames (each step's rows, a held
 * frame repeated), fps }, the shape a pixelizer game's animated slot takes (game-art.js). A one-step clip is a still.
 */
export function assetClipRaster(m, clipId) {
  const clip = (m.clips ?? []).find((c) => c.id === clipId);
  if (!clip) throw new Error(`no clip "${clipId}" (clips: ${(m.clips ?? []).map((c) => c.id).join(', ') || 'none: add one with a clip op'})`);
  const frames = clip.frames.map((id) => [...assetFrame(m, id).cells]);
  const base = { size: [...m.size], palette: [...m.palette], cells: [...frames[0]] };
  return frames.length > 1 ? { ...base, frames, fps: clip.fps ?? 8 } : base;
}

// ── paint ops ───────────────────────────────────────────────────────────────────────────────────────────────────────

const toGrid = (cells) => cells.map((r) => [...r]);
const fromGrid = (g) => g.map((r) => r.join(''));
const inBox = (w, h, x, y) => isInt(x) && isInt(y) && x >= 0 && y >= 0 && x < w && y < h;

function flood(g, x, y, ch) {
  const h = g.length, w = g[0].length, from = g[y][x];
  if (from === ch) return;
  const stack = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop();
    if (cx < 0 || cy < 0 || cx >= w || cy >= h || g[cy][cx] !== from) continue;
    g[cy][cx] = ch;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
}

function line(g, [x0, y0], [x1, y1], ch) {
  const h = g.length, w = g[0].length;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    if (inBox(w, h, x, y)) g[y][x] = ch;
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

export const PAINT_OPS = ['set', 'fill', 'line', 'rect', 'rows', 'clear', 'mirror', 'shift', 'swap', 'palette', 'add_frame', 'remove_frame', 'rename_frame', 'clip', 'remove_clip'];

/**
 * Apply paint ops in order and return the new asset (the input is never mutated). Every op that paints names its
 * `frame` (default: the first). `ch` (or `n`) is a palette number (1-based), a cell char, or 0 / '.' for empty.
 *
 *   { op: 'set', pixels: [[x, y, n], …] }            single cells
 *   { op: 'fill', at: [x, y], n }                    flood fill (4-connected) from a cell
 *   { op: 'line', from: [x, y], to: [x, y], n }      a pixel line
 *   { op: 'rect', at: [x, y], size: [w, h], n, filled? }
 *   { op: 'rows', cells: ['..11..', …] }             the frame's whole grid, the paint-by-numbers rows
 *   { op: 'clear' }                                  every cell empty
 *   { op: 'mirror', axis: 'EW' | 'NS' }              flip the frame
 *   { op: 'shift', by: [dx, dy], wrap? }             nudge the frame
 *   { op: 'swap', a: n, b: n }                       swap two numbers in the frame (a recolour by number)
 *   { op: 'palette', index: n, color } | { op: 'palette', colors: [...] }   a slot's colour, or the whole palette
 *   { op: 'add_frame', id, from? }                   a new frame, blank or a copy of `from` (the next pose)
 *   { op: 'remove_frame', id } · { op: 'rename_frame', id, to }
 *   { op: 'clip', id, frames: [ids], fps? } · { op: 'remove_clip', id }
 *
 * Throws on a malformed op; the result is validated whole, so an op can never leave an unpaintable asset.
 */
export function applyPaint(asset, ops) {
  if (!Array.isArray(ops)) throw new Error('ops is a list of paint ops');
  const m = {
    ...asset,
    size: [...asset.size],
    palette: [...asset.palette],
    frames: asset.frames.map((f) => ({ id: f.id, cells: [...f.cells] })),
    ...(asset.clips ? { clips: asset.clips.map((c) => ({ ...c, frames: [...c.frames] })) } : {}),
  };
  const [w, h] = m.size;
  const frameOf = (op, i) => {
    const id = op.frame ?? m.frames[0].id;
    const f = m.frames.find((x) => x.id === id);
    if (!f) throw new Error(`ops[${i}] (${op.op}): no frame "${id}" (frames: ${m.frames.map((x) => x.id).join(', ')})`);
    return f;
  };
  const chOf = (op, i) => {
    const ch = cellOf(op.n ?? op.ch);
    if (ch !== '.' && !PIXEL_CELLS.includes(ch)) throw new Error(`ops[${i}] (${op.op}): n is a palette number 1-${m.palette.length}, a cell char, or 0 / '.' for empty, got ${JSON.stringify(op.n ?? op.ch)}`);
    return ch;
  };
  const pair = (v, label, i, op) => {
    if (!Array.isArray(v) || v.length !== 2 || !isInt(v[0]) || !isInt(v[1])) throw new Error(`ops[${i}] (${op.op}): ${label} is [x, y] integers, got ${JSON.stringify(v)}`);
    return v;
  };

  ops.forEach((op, i) => {
    if (!isObj(op) || !PAINT_OPS.includes(op.op)) throw new Error(`ops[${i}]: op is one of ${PAINT_OPS.join(', ')}, got ${JSON.stringify(op?.op ?? op)}`);
    switch (op.op) {
      case 'set': {
        const f = frameOf(op, i), g = toGrid(f.cells);
        if (!Array.isArray(op.pixels)) throw new Error(`ops[${i}] (set): pixels is a list of [x, y, n]`);
        op.pixels.forEach((p, j) => {
          if (!Array.isArray(p) || !inBox(w, h, p[0], p[1])) throw new Error(`ops[${i}] (set): pixels[${j}] ${JSON.stringify(p)} is not a cell of the ${w}×${h} box`);
          g[p[1]][p[0]] = chOf({ op: 'set', n: p[2] }, i);
        });
        f.cells = fromGrid(g);
        break;
      }
      case 'fill': {
        const f = frameOf(op, i), g = toGrid(f.cells), [x, y] = pair(op.at, 'at', i, op);
        if (!inBox(w, h, x, y)) throw new Error(`ops[${i}] (fill): at ${JSON.stringify(op.at)} is outside the ${w}×${h} box`);
        flood(g, x, y, chOf(op, i));
        f.cells = fromGrid(g);
        break;
      }
      case 'line': {
        const f = frameOf(op, i), g = toGrid(f.cells);
        line(g, pair(op.from, 'from', i, op), pair(op.to, 'to', i, op), chOf(op, i));
        f.cells = fromGrid(g);
        break;
      }
      case 'rect': {
        const f = frameOf(op, i), g = toGrid(f.cells), [x0, y0] = pair(op.at, 'at', i, op), [rw, rh] = pair(op.size, 'size', i, op), ch = chOf(op, i);
        for (let y = y0; y < y0 + rh; y++) {
          for (let x = x0; x < x0 + rw; x++) {
            const edge = y === y0 || y === y0 + rh - 1 || x === x0 || x === x0 + rw - 1;
            if ((op.filled !== false || edge) && inBox(w, h, x, y)) g[y][x] = ch;
          }
        }
        f.cells = fromGrid(g);
        break;
      }
      case 'rows': {
        const f = frameOf(op, i);
        if (!Array.isArray(op.cells)) throw new Error(`ops[${i}] (rows): cells is the frame's ${h} rows of ${w} chars`);
        f.cells = [...op.cells];
        break;
      }
      case 'clear': frameOf(op, i).cells = emptyRows(w, h); break;
      case 'mirror': {
        const f = frameOf(op, i);
        if (op.axis === 'NS') f.cells = [...f.cells].reverse();
        else if (op.axis === undefined || op.axis === 'EW') f.cells = f.cells.map((r) => [...r].reverse().join(''));
        else throw new Error(`ops[${i}] (mirror): axis is 'EW' (left-right) or 'NS' (top-bottom), got ${JSON.stringify(op.axis)}`);
        break;
      }
      case 'shift': {
        const f = frameOf(op, i), [dx, dy] = pair(op.by, 'by', i, op), g = toGrid(f.cells);
        const out = toGrid(emptyRows(w, h));
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            let nx = x + dx, ny = y + dy;
            if (op.wrap) { nx = ((nx % w) + w) % w; ny = ((ny % h) + h) % h; }
            if (inBox(w, h, nx, ny)) out[ny][nx] = g[y][x];
          }
        }
        f.cells = fromGrid(out);
        break;
      }
      case 'swap': {
        const f = frameOf(op, i), a = chOf({ op: 'swap', n: op.a }, i), b = chOf({ op: 'swap', n: op.b }, i);
        f.cells = f.cells.map((r) => [...r].map((c) => (c === a ? b : c === b ? a : c)).join(''));
        break;
      }
      case 'palette': {
        if (Array.isArray(op.colors)) m.palette = [...op.colors];
        else {
          if (!isInt(op.index) || op.index < 1 || op.index > m.palette.length + 1) throw new Error(`ops[${i}] (palette): index is 1-${m.palette.length + 1} (one past the end adds a colour), got ${JSON.stringify(op.index)}`);
          if (!isHex(op.color)) throw new Error(`ops[${i}] (palette): color is #rrggbb, got ${JSON.stringify(op.color)}`);
          m.palette[op.index - 1] = op.color.toLowerCase();
        }
        break;
      }
      case 'add_frame': {
        if (m.frames.some((x) => x.id === op.id)) throw new Error(`ops[${i}] (add_frame): frame "${op.id}" already exists`);
        const from = op.from === undefined ? null : m.frames.find((x) => x.id === op.from);
        if (op.from !== undefined && !from) throw new Error(`ops[${i}] (add_frame): no frame "${op.from}" to copy`);
        m.frames.push({ id: op.id, cells: from ? [...from.cells] : emptyRows(w, h) });
        break;
      }
      case 'remove_frame': {
        if (m.frames.length < 2) throw new Error(`ops[${i}] (remove_frame): an asset keeps at least one frame`);
        const before = m.frames.length;
        m.frames = m.frames.filter((x) => x.id !== op.id);
        if (m.frames.length === before) throw new Error(`ops[${i}] (remove_frame): no frame "${op.id}"`);
        if (m.clips) m.clips = m.clips.map((c) => ({ ...c, frames: c.frames.filter((fid) => fid !== op.id) })).filter((c) => c.frames.length);
        break;
      }
      case 'rename_frame': {
        const f = m.frames.find((x) => x.id === op.id);
        if (!f) throw new Error(`ops[${i}] (rename_frame): no frame "${op.id}"`);
        f.id = op.to;
        if (m.clips) m.clips = m.clips.map((c) => ({ ...c, frames: c.frames.map((fid) => (fid === op.id ? op.to : fid)) }));
        break;
      }
      case 'clip': {
        const clip = { id: op.id, frames: Array.isArray(op.frames) ? [...op.frames] : op.frames, ...(op.fps !== undefined ? { fps: op.fps } : {}) };
        const clips = m.clips ? m.clips.filter((c) => c.id !== op.id) : [];
        const at = m.clips ? m.clips.findIndex((c) => c.id === op.id) : -1;
        if (at >= 0) clips.splice(at, 0, clip); else clips.push(clip);
        m.clips = clips;
        break;
      }
      case 'remove_clip': {
        if (m.clips) m.clips = m.clips.filter((c) => c.id !== op.id);
        if (m.clips && !m.clips.length) delete m.clips;
        break;
      }
      default: break;
    }
  });
  return assertPixelAsset(m);
}

// ── views ───────────────────────────────────────────────────────────────────────────────────────────────────────────

// the number's ink on a cell: dark on a light colour, light on a dark one (Rec. 601 luma)
const inkOn = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  const luma = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return luma > 140 ? '#1a1a22' : '#f4f4f8';
};

/**
 * THE LOUPE: one raster blown up so every cell is a box you can read, the paint-by-numbers sheet. Each cell carries
 * its palette number, empty cells a checkerboard, the grid drawn every cell (and heavier every `major`), the legend
 * of numbers to colours under it. Deterministic bytes: the same raster and options give the same SVG.
 */
export function emitLoupeSvg(raster, { cell = 24, grid = true, numbers = true, legend = true, major = 8 } = {}) {
  const [w, h] = raster.size;
  const W = w * cell, H = h * cell;
  const legendH = legend ? Math.ceil(raster.palette.length / Math.max(1, Math.floor(W / 96))) * 22 + 12 : 0;
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H + legendH}" width="${W}" height="${H + legendH}" shape-rendering="crispEdges">`];
  const half = cell / 2;
  out.push(`<defs><pattern id="ck" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse"><rect width="${cell}" height="${cell}" fill="#d8d8de"/><rect width="${half}" height="${half}" fill="#f2f2f6"/><rect x="${half}" y="${half}" width="${half}" height="${half}" fill="#f2f2f6"/></pattern></defs>`);
  out.push(`<rect width="${W}" height="${H}" fill="url(#ck)"/>`);
  const font = Math.max(7, Math.round(cell * 0.46));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = raster.cells[y][x];
      if (ch === '.') continue;
      const color = raster.palette[numberOf(ch) - 1];
      out.push(`<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${color}"/>`);
      if (numbers && cell >= 12) out.push(`<text x="${x * cell + half}" y="${y * cell + half}" font-size="${font}" font-family="monospace" text-anchor="middle" dominant-baseline="central" fill="${inkOn(color)}">${ch}</text>`);
    }
  }
  if (grid) {
    const minor = [], heavy = [];
    for (let x = 0; x <= w; x++) (x % major === 0 || x === w ? heavy : minor).push(`M${x * cell} 0V${H}`);
    for (let y = 0; y <= h; y++) (y % major === 0 || y === h ? heavy : minor).push(`M0 ${y * cell}H${W}`);
    if (minor.length) out.push(`<path d="${minor.join('')}" stroke="#00000033" stroke-width="1" fill="none"/>`);
    out.push(`<path d="${heavy.join('')}" stroke="#00000080" stroke-width="2" fill="none"/>`);
  }
  if (legend) {
    const per = Math.max(1, Math.floor(W / 96));
    raster.palette.forEach((color, i) => {
      const lx = (i % per) * 96, ly = H + 8 + Math.floor(i / per) * 22;
      out.push(`<rect x="${lx}" y="${ly}" width="18" height="18" fill="${color}" stroke="#00000080"/><text x="${lx + 9}" y="${ly + 9}" font-size="11" font-family="monospace" text-anchor="middle" dominant-baseline="central" fill="${inkOn(color)}">${PIXEL_CELLS[i]}</text><text x="${lx + 24}" y="${ly + 13}" font-size="11" font-family="monospace" fill="#888">${color}</text>`);
    });
  }
  out.push('</svg>');
  return out.join('\n');
}

/** The frame laid out with x and y rulers and the legend: the asset as text a person or an agent paints from. */
export function paintByNumbersText(raster) {
  const [w] = raster.size;
  const tens = w > 10 ? `   ${Array.from({ length: w }, (_, x) => (x % 10 === 0 ? String(Math.floor(x / 10) % 10) : ' ')).join('')}\n` : '';
  const ones = `   ${Array.from({ length: w }, (_, x) => String(x % 10)).join('')}`;
  const rows = raster.cells.map((r, y) => `${String(y).padStart(2, ' ')} ${r}`);
  const legend = raster.palette.map((c, i) => `${PIXEL_CELLS[i]}=${c}`).join('  ');
  return `${tens}${ones}\n${rows.join('\n')}\n. = empty  ${legend}`;
}

/** The frame as a pixel-map recipe at its own size (one placement), the form emitPixelSvg draws. */
function frameRecipe(m, sprites, track) {
  const first = Object.keys(sprites)[0];
  return {
    kind: 'pixel-map',
    register: m.register ?? DEFAULT_REGISTER,
    size: [...m.size],
    background: m.background ?? null,
    sprites,
    placements: [{ id: 'actor', sprite: first, cell: [0, 0] }],
    ...(track ? { animation: { tracks: [{ target: 'actor', prop: 'sprite', values: track }] } } : {}),
  };
}

/** One frame drawn at `scale` (crisp pixels, transparent where empty). */
export function emitAssetFrameSvg(m, frameId, { scale = 8 } = {}) {
  const f = assetFrame(m, frameId);
  return emitPixelSvg(frameRecipe(m, { f }), 0, { scale });
}

/**
 * The sprite sheet: every frame left to right on one strip, a `gap` of empty cells between, with the layout an engine
 * reads (each frame's x, y, w, h in sheet pixels at scale 1).
 */
export function assetSheetLayout(m, { gap = 1 } = {}) {
  const [w, h] = m.size;
  return {
    size: [m.frames.length * w + (m.frames.length - 1) * gap, h],
    frames: m.frames.map((f, i) => ({ id: f.id, x: i * (w + gap), y: 0, w, h })),
    clips: (m.clips ?? []).map((c) => ({ id: c.id, frames: [...c.frames], fps: c.fps ?? 8 })),
    palette: [...m.palette],
  };
}

/**
 * The sprite sheet as exact pixels for an engine: RGBA bytes on the layout's strip, each cell a `scale`×`scale` block
 * (nearest neighbour, never smoothed), empty cells and the gap clear. The asset's preview background is not painted.
 * Pure (no encoder here, since the painter's client bundle imports this module); /api/sketches/<ref>/png encodes it.
 */
export function assetSheetRgba(m, { scale = 1, gap = 1 } = {}) {
  const k = Math.max(1, Math.min(16, Math.floor(scale)));
  const lay = assetSheetLayout(m, { gap });
  const W = lay.size[0] * k;
  const H = lay.size[1] * k;
  const rgba = new Uint8Array(W * H * 4);
  const rgb = m.palette.map((hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)));
  m.frames.forEach((f, i) => {
    const x0 = lay.frames[i].x;
    f.cells.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const n = numberOf(row[x]);
        if (!n) continue;
        const [r, g, b] = rgb[n - 1];
        for (let dy = 0; dy < k; dy++) {
          let o = (((y * k + dy) * W) + (x0 + x) * k) * 4;
          for (let dx = 0; dx < k; dx++, o += 4) { rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255; }
        }
      }
    });
  });
  return { rgba, W, H, scale: k, layout: lay };
}

export function emitAssetSheetSvg(m, { scale = 8, gap = 1 } = {}) {
  const lay = assetSheetLayout(m, { gap });
  const sprites = {};
  const placements = m.frames.map((f, i) => {
    sprites[`f${i}`] = { size: [...m.size], palette: [...m.palette], cells: [...f.cells] };
    return { id: `f${i}`, sprite: `f${i}`, cell: [lay.frames[i].x, 0] };
  });
  return emitPixelSvg({ kind: 'pixel-map', register: m.register ?? DEFAULT_REGISTER, size: lay.size, background: m.background ?? null, sprites, placements }, 0, { scale });
}

/**
 * A clip as a pixel-map recipe: one placement whose sprite track steps through the clip's frames, one frame a tick.
 * This is the pixelizer's own animation grammar, so a clip plays the same in the painter, a preview and a game, and
 * the recipe passes validatePixelRecipe like any other.
 */
export function clipRecipe(m, clipId) {
  const clip = (m.clips ?? []).find((c) => c.id === clipId) ?? (clipId === undefined ? { id: 'all', frames: m.frames.map((f) => f.id) } : null);
  if (!clip) throw new Error(`no clip "${clipId}" (clips: ${(m.clips ?? []).map((c) => c.id).join(', ') || 'none'})`);
  const sprites = {};
  for (const f of m.frames) sprites[f.id] = { size: [...m.size], palette: [...m.palette], cells: [...f.cells] };
  const recipe = frameRecipe(m, sprites, clip.frames);
  recipe.placements[0].sprite = clip.frames[0];
  const errors = validatePixelRecipe(recipe);
  if (errors.length) throw new Error(`clip "${clip.id}": ${errors.join('; ')}`);
  return { recipe, fps: clip.fps ?? 8 };
}

/** A clip's flipbook page (CSS-stepped frames), for an eyes check of the motion. */
export function emitClipPreviewHtml(m, clipId, { scale = 12 } = {}) {
  const { recipe, fps } = clipRecipe(m, clipId);
  return emitPreviewHtml(recipe, { fps, scale });
}

/**
 * An asset out of a baked sprite sheet (bake_sprite_sheet's `baked`): every baked sprite a frame on the shared
 * palette, so what an image worker painted can be repaired here cell by cell.
 */
export function assetFromBakedSheet(baked, { title, register } = {}) {
  if (!isObj(baked) || !isObj(baked.sprites) || !Array.isArray(baked.palette)) throw new Error('a baked sprite sheet has { palette, sprites } (run bake_sprite_sheet first)');
  const ids = Object.keys(baked.sprites);
  if (!ids.length) throw new Error('the baked sheet has no sprites');
  const first = baked.sprites[ids[0]];
  return makePixelAsset({
    title,
    register: register ?? baked.register ?? DEFAULT_REGISTER,
    size: [...first.size],
    palette: [...first.palette],
    frames: ids.map((id) => ({ id: id.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 32), cells: [...baked.sprites[id].cells] })),
  });
}
