import { it, expect } from 'vitest';
import { portraitSettings, portraitPresets, packPortrait } from './portrait-settings.js';
import { jawPresets } from './depiction.js';
it('keeps earlier jaw defaults and builds independent portrait settings', () => {
  const p = portraitSettings({ eyes: { glow: 0 }, nose: { ink: 0 } });
  expect(p.jaw).toEqual(jawPresets.faithful);
  expect(p.nose.ink).toBe(0);
  expect(p.eyes.glow).toBe(0);
  p.hair.band = 0;
  expect(portraitSettings().hair.band).toBe(0.5);
});
it.each(['eyes', 'nose', 'cheekbones', 'hair'])('isolates %s in its own GPU vector', (k) => {
  const offset = ['eyes', 'nose', 'cheekbones', 'hair'].indexOf(k) * 4;
  const defaults = packPortrait();
  expect(defaults.byteLength).toBe(64);
  for (const preset of ['graphic', 'soft']) {
    const packed = packPortrait({ [k]: portraitPresets[k][preset] });
    expect(packed).not.toEqual(defaults);
    expect(packed[offset + 3]).toBe(0);
    packed.set(defaults.slice(offset, offset + 4), offset);
    expect(packed).toEqual(defaults);
  }
});
it('rejects misspelled controls and invalid values', () => {
  for (const v of [
    { eye: {} },
    { hair: { shine: Infinity } },
    { cheekbones: { plane: -0.2 } },
    { nose: { ink: 1.01 } },
    { jaw: { glow: 0.4 } },
    { eyes: null },
  ])
    expect(() => portraitSettings(v)).toThrow();
});
