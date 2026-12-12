import { it, expect } from 'vitest';
import { validateBeatsManifest, normalizeBeatsManifest } from './beats-manifest.js';
import { arrangeTheme, SETTINGS } from './theme-arranger.js';
import { renderBeatsPlan } from './beats-render.js';

const theme = { title: 'Lantern', tonic: 'D', degrees: [1, 3, 5, 6, 4, 3] };
const arrange = () => arrangeTheme(theme, 'piano');

it.each(SETTINGS)('writes a playable %s arrangement with the same opening pitches', (setting) => {
  const m = arrangeTheme(theme, setting);
  expect(m.phrases.call.map((e) => e[1])).toEqual(['D4', 'F4', 'A4', 'A#4', 'G4', 'F4']);
  expect(validateBeatsManifest(m)).toEqual({ ok: true, errors: [] });
  expect(arrangeTheme(theme, setting)).toEqual(m);
  const n = normalizeBeatsManifest(m);
  expect(n.expression).toBeUndefined();
  expect(n.parts[0].dynamics).toHaveLength(8);
  const original = normalizeBeatsManifest({ ...m, expression: undefined });
  const a = renderBeatsPlan(n), b = renderBeatsPlan(original);
  const timings = (plan) => plan.entries.map(({ note, t, dur }) => [note, t, dur]);
  expect(timings(a)).toEqual(timings(b));
  expect(a.entries.map((e) => e.vel)).not.toEqual(b.entries.map((e) => e.vel));
  expect(n.parts.find((p) => p.name === 'kick')?.dynamics).toBeUndefined();
});
it('preserves written dynamics, fixed parts, source data and bar positions', () => {
  const m = arrange();
  m.meter = '3/4';
  m.parts[0].dynamics = [{ at: 0, to: 'ff' }];
  m.expression.roles.echo = 'fixed';
  const n = normalizeBeatsManifest(m);
  expect(n.parts[0].dynamics).toEqual(m.parts[0].dynamics);
  expect(n.parts[1].dynamics).toBeUndefined();
  expect(n.parts[2].dynamics[2].at).toBe(6);
  expect(m.parts[2].dynamics).toBeUndefined();
});
it('rejects invalid boundaries, directions, settings and degrees', () => {
  for (const bad of [{ bars: [0, 1, 1] }, { roles: { typo: 'fixed' } }, { style: 'unknown' }]) {
    const m = arrange();
    Object.assign(m.expression, bad);
    expect(validateBeatsManifest(m).ok).toBe(false);
  }
  expect(() => arrangeTheme(theme, 'unknown')).toThrow();
  expect(() => arrangeTheme({ degrees: [1] }, 'piano')).toThrow();
});
