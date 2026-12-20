import { describe, it, expect } from 'vitest';
import { newScene } from './form.js';
import { resolveLight } from './light.js';
import { paintPicture, massMotif, LAYERS } from './painter.js';

// A small motif: sand, a slab with a lit side and a shaded side, side light.
function motif() {
  const S = newScene({ w: 160, h: 100, horizon: 50, eye: 2, scale: 1 });
  S.ground({ albedo: '#b0704c' });
  const slab = S.stand([[50, 16], [110, 16], [110, 72], [50, 72]], { albedo: '#a05a40', facing: 'left', name: 'slab' });
  S.face(slab, [[80, 16], [110, 16], [110, 72], [80, 72]], { facing: 'right' });
  S.mark(slab, [[52, 30], [108, 30], [108, 34], [52, 34]], { albedo: '#5a2a20', alpha: .7 });
  return { S, picture: resolveLight(S, { az: -80, el: 25 }, { exposure: 3, bloom: 0 }) };
}
const linear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const luma = (rgb, k) => .2126 * linear(rgb[3 * k]) + .7152 * linear(rgb[3 * k + 1]) + .0722 * linear(rgb[3 * k + 2]);
// The spread of lightness inside one thing's lit or shaded side.
function spread(lightness, seen, owner, lit) {
  let s = 0, q = 0, n = 0;
  for (let k = 0; k < seen.owner.length; k++) if (seen.owner[k] === owner && seen.lit[k] === lit) { const v = lightness(k); s += v; q += v * v; n++; }
  return { n, sd: Math.sqrt(Math.max(0, q / n - (s / n) ** 2)), mean: s / n };
}

describe('a painter in front of a lit motif', () => {
  it('masses the motif: each side of a thing is drawn to one value, and light stays apart from shadow', () => {
    const { S, picture } = motif(), id = S.standers[0].id;
    const seenL = k => Math.cbrt(luma(picture.rgb, k)), massed = massMotif(picture), massedL = k => massed[3 * k];
    for (const lit of [0, 1]) {
      const before = spread(seenL, picture.seen, id, lit), after = spread(massedL, picture.seen, id, lit);
      expect(before.n).toBeGreaterThan(200);
      expect(after.sd).toBeLessThan(before.sd * .9);
    }
    expect(spread(massedL, picture.seen, id, 1).mean).toBeGreaterThan(spread(massedL, picture.seen, id, 0).mean + .05);
  });

  it('lays strokes, not pixels: the picture nears the motif without copying it', () => {
    const { S, picture } = motif(), painted = paintPicture(S, picture, { seed: 5 });
    expect(painted.strokes).toBeGreaterThan(LAYERS.length);
    let off = 0, same = 0;
    for (let k = 0; k < painted.w * painted.h; k++) { off += Math.abs(luma(painted.rgb, k) - luma(picture.rgb, k)); if (painted.rgb[3 * k] === picture.rgb[3 * k]) same++; }
    expect(off / (painted.w * painted.h)).toBeLessThan(.06);
    expect(same / (painted.w * painted.h)).toBeLessThan(.2);
  });

  it('keeps a found edge: the lit side still stands apart from the shaded side after painting', () => {
    const { S, picture } = motif(), id = S.standers[0].id, painted = paintPicture(S, picture, { seed: 5 });
    const paintedL = k => luma(painted.rgb, k), seenL = k => luma(picture.rgb, k);
    const want = spread(seenL, picture.seen, id, 1).mean - spread(seenL, picture.seen, id, 0).mean;
    const got = spread(paintedL, picture.seen, id, 1).mean - spread(paintedL, picture.seen, id, 0).mean;
    expect(want).toBeGreaterThan(.02);
    expect(got).toBeGreaterThan(want * .6);
  });

  it('paints thin in the shadow and thick in the light', () => {
    const { S, picture } = motif(), id = S.standers[0].id, painted = paintPicture(S, picture, { seed: 5 });
    const thick = k => painted.height[k];
    expect(spread(thick, picture.seen, id, 1).mean).toBeGreaterThan(spread(thick, picture.seen, id, 0).mean * 1.3);
  });

  it('is one hand per seed: the same seed gives the same bytes, another seed another painting of the same motif', () => {
    const { S, picture } = motif();
    const a = paintPicture(S, picture, { seed: 5 }), b = paintPicture(S, picture, { seed: 5 }), c = paintPicture(S, picture, { seed: 6 });
    expect(Buffer.compare(Buffer.from(a.rgb), Buffer.from(b.rgb))).toBe(0);
    expect(Buffer.compare(Buffer.from(a.rgb), Buffer.from(c.rgb))).not.toBe(0);
    let off = 0;
    for (let k = 0; k < a.w * a.h; k++) off += Math.abs(luma(a.rgb, k) - luma(c.rgb, k));
    expect(off / (a.w * a.h)).toBeLessThan(.04);
  });
});
