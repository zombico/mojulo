// The painted skyline (matte-paint/skyline.js). The concepts: its key says it whole (read back, the same spec); the same
// spec paints the same bytes; its sky is left clear and its towers stand from its foot (opaque at the bottom row, clear
// at the top); the near row darkest, so depth reads as value.
import { describe, it, expect } from 'vitest';
import { skylineKey, readSkylineKey, paintSkyline, skylineRows, skylineFaults, solveSkyline, SKYLINE_APART } from './skyline.js';

const spec = { seed: 4, W: 40, H: 30, ppm: 4, tone: '#1c2440', air: '#3a3f78', glow: ['#ffcf6a', '#5ee7ff'] };
describe('the painted skyline', () => {
  it('its key says it whole, and the same spec paints the same bytes', () => {
    expect(readSkylineKey(skylineKey(spec))).toEqual(spec);
    expect(paintSkyline(spec).url).toBe(paintSkyline(spec).url);
  });
  it('its sky clear but a mast or a spire, its towers from its foot', () => {
    const { W, H, rgba } = paintSkyline(spec), alpha = (y) => Array.from({ length: W }, (_, x) => rgba[(y * W + x) * 4 + 3]);
    expect(alpha(0).filter((a) => a > 0).length).toBeLessThan(W * 0.1);
    expect(alpha(H - 1).filter((a) => a === 255).length).toBeGreaterThan(W * 0.9);
  });
  it('apart from the play: a row at the lane\'s value is named; the solved tone stands apart, nearer the horizon the farther', () => {
    const air = '#2c283a', glow = spec.glow, lanes = [{ zone: 0, key: '#6487c4' }];
    const rows = skylineRows({ tone: '#6487c4', air, glow });
    expect(skylineFaults({ rows: [lanes[0].key, ...rows.slice(1)], horizon: air, lanes }).some((f) => f.zone === 0)).toBe(true);
    const tone = solveSkyline({ tone: '#8aa0d8', air, glow, lanes });
    expect(skylineFaults({ rows: skylineRows({ tone, air, glow }), horizon: air, lanes })).toEqual([]);
    expect(SKYLINE_APART.value).toBeGreaterThan(0);
  });
});
