import { expect, it } from 'vitest';
import { depiction, ensemble, packDepiction, jawPresets, jawSettings } from './depiction.js';
import { packRegister } from './house-register-wgsl.js';
it('keeps the source unchanged unless a treatment is requested', () => {
  expect(packDepiction().every((x) => x === 0)).toBe(true);
  const d = depiction({ cast: 'animation' });
  expect(d.cast[0]).toBe(1);
  expect(d.room).toEqual([0, 0, 0, 0]);
  d.cast[0] = 0;
  expect(depiction('animation').cast[0]).toBe(1);
});
it('allows independently weighted forms, marks and linework', () => {
  const weights = [0.25, 0.5, 0.25, 0.75];
  const d = depiction({ all: 'pigment', cast: weights, props: 'continuous' });
  expect(d.cast).toEqual(weights);
  expect(d.props).toEqual([0, 0, 0, 0]);
  expect(d.vista[1]).toBe(1);
});
it('maps the ensemble to four shader vectors and a comparison boundary', () => {
  const packed = packDepiction(ensemble, 320);
  expect(packed.byteLength).toBe(80);
  expect([packed[0], packed[6], packed[9], packed[13], packed[16]]).toEqual([1, 1, 1, 1, 320]);
});
it('rejects unknown treatments, invalid weights and unknown roles', () => {
  for (const recipe of ['ghost', { sky: 'animation' }, { cast: [0.7, 0.5, 0, 0.2] }, { props: [0, 0, 0, NaN] }])
    expect(() => depiction(recipe)).toThrow();
});
it('reserves the final lens slot to distinguish pigment from line coverage', () => {
  const r = {
    steps: 3,
    key: 0.5,
    width: 1,
    outline: [0, 0, 0],
    ink: [0, 0, 0],
    wash: 0.5,
    line: 0.8,
    brush: false,
  };
  expect(packRegister(r, 0.05, 60)[15]).toBe(0);
  expect(packRegister({ ...r, depiction: ensemble }, 0.05, 60)[15]).toBe(1);
});
it('preserves independent Afterglow assignments through resolution and packing', () => {
  const d = depiction({ all: 'anime', props: 'sculpt', room: 'pigment' });
  expect(d.cast).toBe('anime');
  const packed = packDepiction(d, 128, 0.8);
  expect(packed[18]).toBe(9);
  expect(packed[19]).toBeCloseTo(0.8);
  expect(packed[6]).toBe(1);
  expect(packed[9]).toBe(1);
  expect(packDepiction('anime')[18]).toBe(15);
  expect(packDepiction('animation')[18]).toBe(0);
  expect(() => packDepiction('anime', 0, 2)).toThrow(/separation/);
});
it('passes the projected key and rim to the anime line pass', () => {
  const r = { anime: [0.6, -0.8, 0.5, 1], outline: [0, 0, 0], line: 1, ink: [0, 0, 0], wash: 0 };
  const data = packRegister(r, 0.05, 60, 412);
  expect(data[0]).toBeCloseTo(0.6);
  expect(data[1]).toBeCloseTo(-0.8);
  expect(data[14]).toBe(412);
  expect(data[15]).toBe(2);
});
it('supersedes imperfect-cel without introducing a second renderer', () => {
  expect(depiction('imperfect-cel')).toEqual(depiction('cels'));
  expect(packDepiction('cels')[18]).toBe(240);
  const mixed = depiction({ cast: 'imperfect-cel', props: 'anime', room: 'pigment', vista: 'cels' });
  expect(mixed.cast).toBe('cels');
  expect(depiction(mixed)).toEqual(mixed);
  const packed = packDepiction(mixed, 23, 0.65);
  expect(packed[18]).toBe(16 + 2 + 128);
  expect(packed[9]).toBe(1);
  expect(packed[19]).toBeCloseTo(0.65);
});
it('retains linear orthographic depth and a distinct drawing pass', () => {
  const r = { cels: true, anime: [0, 1, 0.5, 1], outline: [0, 0, 0], line: 1, ink: [0, 0, 0], wash: 0 };
  expect([...packRegister(r, -0.125, 60, 123).slice(12)]).toEqual([-0.125, 60, 123, 3]);
});
it('uses the faithful jaw by default and keeps other treatments independent', () => {
  expect(packDepiction('cels')).toEqual(packDepiction('cels', 0, 1, jawPresets.faithful));
  expect(packDepiction('anime', 0, 1, jawPresets.graphic)).toEqual(packDepiction('anime'));
  const mixed = { cast: 'imperfect-cel', props: 'sculpt', room: 'anime', vista: 'pigment' };
  const packed = packDepiction(mixed, 45, 0.5, jawPresets.graphic);
  expect([...packed.slice(0, 4)]).toEqual([1, 1, 1, 0]);
  expect([...packed.slice(4)]).toEqual([...packDepiction(mixed, 45, 0.5).slice(4)]);
  expect(packed.byteLength).toBe(80);
});
it('preserves zero settings and rejects invalid jaw controls', () => {
  expect(jawSettings({ ink: 0 })).toEqual({ ...jawPresets.faithful, ink: 0 });
  for (const setting of [{ angle: NaN }, { shadow: -0.1 }, { ink: 1.1 }, { other: 0.7 }])
    expect(() => jawSettings(setting)).toThrow();
});
it('sends jaw ink separately from the filter wash', () => {
  const r = { anime: [0, 1, 0.5, 1], outline: [0, 0, 0], line: 1, ink: [0, 0, 0], wash: 0.9, jawInk: 0 };
  expect(packRegister({ ...r, cels: true }, 0.05, 60)[11]).toBe(0);
  expect(packRegister(r, 0.05, 60)[11]).toBeCloseTo(0.9);
});
