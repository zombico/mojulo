import { expect, it } from 'vitest';
import { applySkinDetail } from './dermal-relief.js';

it('adds repeatable, normalized detail only on exposed skin in the head page', () => {
  const width = 32, height = 48, n = width * height;
  const covered = new Uint8Array(n).fill(1);
  const mask = new Uint8Array(24 * 32).fill(255);
  const base = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) base.set([128, 128, 255], i * 3);
  const first = width * 8;
  covered[first] = 0;
  mask[1] = 0;
  base.set([238, 128, 192], (first + 2) * 3);
  const run = seed => {
    const rgb = base.slice();
    applySkinDetail({ width, height, covered, rgb }, { W: width, H: height, body: [width, 8], head: [24, 32] }, { mask, seed, age: 0.35 });
    return rgb;
  };
  const rgb = run(9);
  expect(rgb).toEqual(run(9));
  expect(rgb).not.toEqual(run(10));
  let changed = 0;
  for (let i = 0; i < n; i++) {
    const p = rgb.subarray(i * 3, i * 3 + 3);
    if (p.every((v, k) => v === base[3 * i + k])) continue;
    expect(i).toBeGreaterThan(first + 2);
    expect(i).toBeLessThan(40 * width);
    expect(i % width).toBeLessThan(24);
    expect(Math.abs(Math.hypot(...Array.from(p, v => v / 127.5 - 1)) - 1)).toBeLessThan(0.008);
    changed++;
  }
  expect(changed).toBeGreaterThan(100);
});

it('increases close-up pore contrast for the new finish without changing the legacy default', () => {
  const width = 48, height = 48, n = width * height;
  const pages = { W: width, H: height, head: [width, height], body: [width, 0] };
  const run = (options) => {
    const rgb = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) rgb.set([128, 128, 255], 3 * i);
    applySkinDetail({ width, height, rgb, covered: new Uint8Array(n).fill(1) }, pages,
      { seed: 12, age: 0.4, mask: new Uint8Array(n).fill(255), ...options });
    return rgb;
  };
  const contrast = rgb => rgb.reduce((sum, channel, i) => sum + (i % 3 === 2 ? 0 : (channel - 127.5) ** 2), 0);
  const base = run({}), enhanced = run({ skinGrain: true });
  expect(base).toEqual(run({ skinGrain: false }));
  expect(contrast(enhanced)).toBeGreaterThan(contrast(base));
});
