import { describe, it, expect } from 'vitest';
import { frameReadings, frameLaw, frameLawOf, FRAME_LOOKS, FRAME_SHOTS } from './frame-law.js';

const W = 96, H = 54;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// a frame painted row by row (fill(x, y) → '#rrggbb'), RGBA
function frame(fill, { w = W, h = H, channels = 4 } = {}) {
  const data = new Uint8Array(w * h * channels);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = hex(fill(x, y)), o = (y * w + x) * channels; data.set(c, o); if (channels === 4) data[o + 3] = 255; }
  return { width: w, height: h, data, channels };
}
const SKY = '#8ccff0', GRASS = '#5fb048';
const lawOf = (r, id) => r.laws.find((l) => l.law === id);

describe('frame law: the readings', () => {
  it('reads a flat grey frame as one value, no colour and no sky', () => {
    const R = frameReadings(frame(() => '#808080'));
    expect(R.value.floor).toBeCloseTo(R.value.median, 2);
    expect(R.value.top).toBeCloseTo(R.value.median, 2);
    expect(R.chroma).toBeLessThan(0.002);
    expect(R.sky.share).toBe(0);
  });

  it('finds the sky by its colour and reads its colour at the top', () => {
    const R = frameReadings(frame((x, y) => (y < H / 2 ? SKY : GRASS)));
    expect(R.sky.share).toBeCloseTo(0.5, 2);
    expect(R.sky.top.hue).toBeGreaterThan(212);
    expect(R.sky.top.hue).toBeLessThan(242);
    expect(R.depth.land).toBeCloseTo(0.5, 1);
  });

  it('reads a far land greyed into a blue air as land, and a deep blue low sky as sky', () => {
    const fill = (top) => (x, y) => (y < H / 3 ? top : GRASS);
    expect(frameReadings(frame(fill('#8f9ba6'))).sky.share).toBe(0);
    expect(frameReadings(frame(fill('#7f9ccc'))).sky.share).toBeGreaterThan(0.3);
  });

  it('reads a painted cloud as sky, and a far land blown out to the clip as land', () => {
    const cloud = frameReadings(frame((x, y) => (y < H / 3 ? (x % 12 < 6 ? '#f4f4f2' : SKY) : GRASS)));
    expect(cloud.sky.share).toBeGreaterThan(0.3);
    const blown = frameReadings(frame((x, y) => (y < H / 3 ? '#ffffff' : GRASS)));
    expect(blown.sky.share).toBe(0);
    expect(blown.depth.dL).toBeGreaterThan(0.2);
  });

  it('reads the far land against the near: paler far is a positive dL, greyer far a high ratio', () => {
    const pale = frameReadings(frame((x, y) => (y < H / 3 ? '#d8e4d4' : GRASS)));
    expect(pale.depth.dL).toBeGreaterThan(0.1);
    const aired = frameReadings(frame((x, y) => (y < H / 3 ? '#9a9c94' : GRASS)));
    expect(Math.abs(aired.depth.dL)).toBeLessThan(0.06);
    expect(aired.depth.ratio).toBeGreaterThan(2.5);
  });

  it('puts the detail peak in the fifth that is busy', () => {
    const busy = (band) => (x, y) => (Math.floor(y / (H / 5)) === band && (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? '#303030' : '#c0c0c0');
    expect(frameReadings(frame(busy(2))).detail.peak).toBe(3);
    expect(frameReadings(frame(busy(4))).detail.peak).toBe(5);
  });

  it('is deterministic, and an RGB buffer reads as its RGBA twin', () => {
    const fill = (x, y) => (y < 20 ? SKY : (x + y) % 7 ? GRASS : '#4a3020');
    const a = frameReadings(frame(fill)), b = frameReadings(frame(fill));
    expect(a).toEqual(b);
    expect(frameReadings(frame(fill, { channels: 3 }))).toEqual(a);
  });

  it('reads a frame wider than the detail width at the detail width', () => {
    const R = frameReadings(frame((x, y) => (y < 30 ? SKY : GRASS), { w: 1280, h: 60 }));
    expect(R.detail.fifths).toHaveLength(5);
    expect(R.size).toEqual([1280, 60]);
  });

  it('teaches what a buffer is', () => {
    expect(() => frameReadings({ width: 4, height: 4, data: new Uint8Array(8) })).toThrow(/bytes/);
    expect(() => frameReadings({ width: 0, height: 4, data: new Uint8Array(0) })).toThrow(/whole numbers/);
    expect(() => frameReadings({ width: 2, height: 2, data: new Uint8Array(16), channels: 2 })).toThrow(/channels/);
  });
});

describe('frame law: the laws', () => {
  it('advises and never refuses: a grey frame warns, with what was seen', () => {
    const r = frameLawOf(frame(() => '#808080'), { shot: 'chase' });
    expect(['pass', 'warn']).toContain(r.status);
    expect(r.status).toBe('warn');
    expect(lawOf(r, 'shade-is-colour').ok).toBe(false);
    expect(r.warned).toBe(r.laws.filter((l) => !l.ok).length);
    for (const l of r.laws) expect(typeof l.says).toBe('string');
  });

  it('leaves out a law the shot does not have: a close-up reads values and colour only', () => {
    const fill = (x, y) => (y < H / 2 ? SKY : GRASS);
    const close = frameLaw(frameReadings(frame(fill)), { shot: 'close' }).laws.map((l) => l.law);
    expect(close).not.toContain('sky-share');
    expect(close).not.toContain('far-holds-value');
    expect(close).not.toContain('detail-in-the-middle');
    const chase = frameLaw(frameReadings(frame(fill)), { shot: 'chase' }).laws.map((l) => l.law);
    expect(chase).toEqual(expect.arrayContaining(['sky-share', 'far-holds-value', 'far-greys', 'detail-in-the-middle']));
  });

  it('warns a far that hazes toward white, and passes a far greyed at the land\'s value', () => {
    const pale = frameLaw(frameReadings(frame((x, y) => (y < H / 3 ? '#d8e4d4' : GRASS))), { shot: 'chase' });
    expect(lawOf(pale, 'far-holds-value').ok).toBe(false);
    const aired = frameLaw(frameReadings(frame((x, y) => (y < H / 3 ? '#9a9c94' : GRASS))), { shot: 'chase' });
    expect(lawOf(aired, 'far-holds-value').ok).toBe(true);
    expect(lawOf(aired, 'far-greys').ok).toBe(true);
  });

  it('holds the sky share to the shot: a low shot that is mostly sky warns', () => {
    const r = frameLaw(frameReadings(frame((x, y) => (y < H * 0.8 ? SKY : GRASS))), { shot: 'low' });
    expect(lawOf(r, 'sky-share').ok).toBe(false);
  });

  it('reads a shade turned away from the sun as the look\'s, and a shade that only darkens as not', () => {
    // the frame's greens: lit a yellow-green, shade a blue-green (turned) or the same green darker (only darkened)
    const two = (lit, shade) => frame((x, y) => (y < H / 2 ? lit : shade));
    const turned = frameLaw(frameReadings(two('#9bd05a', '#2f8a5a')), { shot: 'close' });
    expect(lawOf(turned, 'shade-turns').ok).toBe(true);
    const flat = frameLaw(frameReadings(two('#7cc860', '#3f7a30')), { shot: 'close' });
    expect(lawOf(flat, 'shade-turns').ok).toBe(false);
    expect(lawOf(flat, 'shade-turns').says).toMatch(/blue-green/);
  });

  it('teaches the looks and the shots', () => {
    const R = frameReadings(frame(() => '#808080'));
    expect(() => frameLaw(R, { look: 'nope' })).toThrow(/stylised-day/);
    expect(() => frameLaw(R, { shot: 'nope' })).toThrow(/chase/);
  });

  it('keeps every look\'s bands in order, and its sky shares and depth to known shots', () => {
    for (const K of Object.values(FRAME_LOOKS)) {
      for (const b of [K.value.median, K.value.top, K.chroma, K.sky.top.L, ...Object.values(K.sky.share), K.detail.peak]) expect(b[0]).toBeLessThanOrEqual(b[1]);
      for (const s of [...Object.keys(K.sky.share), ...Object.keys(K.depth.ratio), ...K.detail.shots]) expect(FRAME_SHOTS[s]).toBeTruthy();
    }
  });
});
