import { triangulateRings } from '../polygonizer/triangulate.js';
import { SIGN_CAP_HEIGHT, SIGN_GLYPHS, SIGN_SPACE } from '../city/street-sign-outlines.js';

// Only the small uppercase/digit character set ships. Lay it out by true
// advances and tessellate each glyph once, keeping counters like O and 8 open.
const signGlyphMesh = new Map();
const TRACKING = 0.04;
export function signInk(label, width, height, base, cap = 0.145) {
  const placed = [];
  let advance = 0;
  for (const ch of label) {
    const glyph = SIGN_GLYPHS[ch];
    if (glyph) {
      if (!signGlyphMesh.has(ch)) signGlyphMesh.set(ch, triangulateRings(glyph[1]));
      placed.push({ x: advance, triangles: signGlyphMesh.get(ch) });
    }
    advance += (glyph?.[0] ?? SIGN_SPACE) + TRACKING;
  }
  const run = Math.max(0, advance - TRACKING);
  const em = Math.min(cap / SIGN_CAP_HEIGHT, (width - 0.17) / (run || 1));
  const baseline = base + (height - SIGN_CAP_HEIGHT * em) / 2;
  return placed.flatMap(({ x, triangles }) => triangles.map(tri =>
    tri.map(([u, v]) => [(u + x - run / 2) * em, v * em + baseline])));
}
