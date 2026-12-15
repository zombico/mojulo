import { decodePng } from '../era/tone.js';
import { encodePngRgba } from '../landscape/surface-textures.js';

// Painted glyph maps. Change baked colours after placement, leaving the kit, heights and walk mesh intact.
const roles = {
  'isekai:ground': 'ground', 'isekai:grass': 'grass', 'isekai:trail': 'path', 'isekai:crown': 'foliage',
  'isekai:wood': 'bark', 'isekai:rock': 'rock', 'isekai:cloud': 'cloud', 'isekai:ridge': 'ridge',
  'building:roof': 'roof', 'building:wall': 'wall', 'building:gable': 'wall', 'map:rim': 'ridge',
};
const keys = new Set([...Object.values(roles), 'horizon', 'zenith', 'haze', 'lanterns', 'leaves']);
const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export function readMapPaint(p, at = 'level.paint') {
  if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error(at + ' needs a map of colours');
  for (const [key, value] of Object.entries(p)) {
    if (!keys.has(key)) throw new Error(at + '.' + key + ' is unknown. Choose ' + [...keys].join(', '));
    const ramp = key === 'foliage' || key === 'leaves';
    if (!(hex(value) || (ramp && Array.isArray(value) && value.length && value.length <= 6 && value.every(hex)))) {
      throw new Error(at + '.' + key + ' needs #rrggbb' + (ramp ? ' or 1–6 such colours' : ''));
    }
  }
  return p;
}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tint = (base, gain) => '#' + rgb(base).map(c => Math.min(255, Math.round(c * gain)).toString(16).padStart(2, '0')).join('');

export function paintMap(page, faces, p, seed) {
  if (p.zenith || p.horizon) {
    page.sky = { ...page.sky, ...(p.zenith && { zenith: rgb(p.zenith) }), ...(p.horizon && { horizon: rgb(p.horizon) }) };
    if (p.horizon) page.bg = p.horizon;
  }
  if (p.haze) page.haze = { color: p.haze, density: 0.009 };
  const cache = new Map();
  for (const f of faces) {
    const role = roles[f.group];
    if (!role || !p[role]) continue;
    let target = p[role];
    if (Array.isArray(target)) {
      // Nearby facets share a colour family. Use world coordinates so page seams do not reset the pattern.
      const [x, y] = f.corners[0];
      const wave = Math.sin(x * 0.21 + Math.cos(y * 0.31) + (seed >>> 0) % 31) + Math.sin(y * 0.19);
      target = target[Math.min(target.length - 1, Math.floor((wave + 2) * target.length / 4))];
    }
    const shade = source => {
      if (!hex(source)) return source;
      const key = target + source;
      if (!cache.has(key)) {
        const [r, g, b] = rgb(source);
        // Preserve the original sun/shade contrast and the colour variation at the corners.
        cache.set(key, tint(target, 0.22 + (r * 0.25 + g * 0.65 + b * 0.1) / 196));
      }
      return cache.get(key);
    };
    if (f.fill) f.fill = shade(f.fill);
    if (f.cornerFills) f.cornerFills = f.cornerFills.map(shade);
  }
}

// A visual layer only. Stand pairs of supports outside the centre line of straight lanes.
export function laneLights(cell, tile, faces) {
  if (cell.kind !== 'path' || cell.open.length !== 2) return [];
  const x = (cell.c + 0.5) * tile, y = -(cell.r + 0.5) * tile;
  const alongX = cell.open.includes('e') && cell.open.includes('w');
  if (!alongX && !(cell.open.includes('n') && cell.open.includes('s'))) return [];
  const w = Math.min(tile * 0.28, 4.2);
  return [-1, 1].map(side => {
    const a = x + (alongX ? 0 : w * side), b = y + (alongX ? w * side : 0);
    let best = Infinity, height;
    for (const f of faces) if (f.group === 'isekai:ground' || f.group === 'isekai:trail') {
      for (const [u, v, z] of f.corners) {
        const d = (a - u) ** 2 + (b - v) ** 2;
        if (d < best) { best = d; height = z; }
      }
    }
    return [a, b, height];
  }).filter(pos => Number.isFinite(pos[2]));
}

export function paintMapTextures(textures, p) {
  // Textured cards carry their own colour. Retain alpha (including the cutout) and the baked light.
  for (const [name, url] of Object.entries(textures)) {
    const role = name.match(/^isekai:[^:]+:(blades|rock|cumulus)-/)?.[1];
    const color = p[{ blades: 'grass', rock: 'rock', cumulus: 'cloud' }[role]];
    if (!color) continue;
    const image = decodePng(url);
    if (!image) continue;
    const { px, W, H } = image, base = rgb(color);
    for (let i = 0; i < px.length; i += 4) {
      const gain = 0.2 + (px[i] * 0.25 + px[i + 1] * 0.65 + px[i + 2] * 0.1) / 190;
      for (let c = 0; c < 3; c++) px[i + c] = Math.min(255, Math.round(base[c] * gain));
    }
    textures[name] = 'data:image/png;base64,' + encodePngRgba(px, W, H).toString('base64');
  }
}
