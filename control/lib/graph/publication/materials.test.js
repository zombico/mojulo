import { describe, expect, it } from 'vitest';
import { STOCKS, MEDIA } from './materials.js';
import { paperGrain, readParchment } from './parchment.js';
import { settleInk, readInk } from './ink.js';
import { wickInk } from './capillary.js';
import { compilePublication, publicationBook } from './publication.js';
import { readerHtml } from './reader.js';

const recipe = { seed: 38, wear: .45 };
const sum = a => a.reduce((x, y) => x + y, 0);
function sample(stock) {
  const sheet = paperGrain({ stock, ...recipe }, { fibres: true });
  const out = { w: 48, h: 32 };
  for (const k of ['capacity','damage','relief','alongX','alongY']) {
    out[k] = new Float32Array(out.w * out.h);
    for (let y = 0; y < out.h; y++) {
      const start = (y + 230) * sheet.w + 178;
      out[k].set(sheet[k].subarray(start, start + out.w), y * out.w);
    }
  }
  return out;
}

describe('paper and pigment', () => {
  it('keeps every pairing bounded and conserves the wet deposit', () => {
    const coverage = Float32Array.from({ length: 48 * 32 }, (_, i) => Number(i % 48 === 24));
    const outside = {};
    for (const stock of Object.keys(STOCKS)) {
      const sheet = sample(stock);
      for (const [medium, profile] of Object.entries(MEDIA)) {
        const ink = readInk({ medium });
        const wet = wickInk(sheet, coverage, ink, { wetness: profile.wetness });
        expect(wet.total).toBeCloseTo(wet.initial, 9);
        const dry = settleInk(sheet, ink, wet.mass);
        expect(dry.opacity.every(a => a >= 0 && a <= 1)).toBe(true);
        expect(sum(dry.surviving)).toBeLessThanOrEqual(wet.initial);
        if (profile.kind !== 'liquid') expect(sum(dry.absorbed)).toBe(0);
        if (profile.kind === 'dry') expect(wet.outside).toBe(0);
        if (medium === 'indigo') outside[stock] = wet.outside;
      }
    }
    expect(outside.mulberry).toBeGreaterThan(outside.laid);
  });

  it('keeps sizing independent of stock colour and dry contact', () => {
    const a = paperGrain({ ...recipe, stock: 'laid', sizing: 0 });
    const b = paperGrain({ ...recipe, stock: 'laid', sizing: 1 });
    expect(Buffer.from(a.rgb).equals(b.rgb)).toBe(true);
    expect(sum(a.capacity)).toBeGreaterThan(sum(b.capacity));
    const ink = readInk({ medium: 'graphite' });
    expect(sum(settleInk(a, ink).opacity)).toBe(sum(settleInk(b, ink).opacity));
  });

  it('honours recipe overrides and rejects unknown material ids', () => {
    expect(readInk({ medium: 'carbon', binder: 0 }).binder).toBe(0);
    for (const key of ['missing', '__proto__', null, ['blue']]) {
      expect(() => readParchment({ stock: key })).toThrow(/stock/);
      expect(() => readInk({ medium: key })).toThrow(/medium/);
    }
  });

  it('switches the stock cache and shares the named medium between press and reader', () => {
    const P = { kind: 'manual', title: 'Mark', chapters: [{ blocks: [{ p: 'Proof' }] }],
      parchment: { ...recipe, stock: 'blue' }, ink: { medium: 'gold' } };
    const C = compilePublication(P);
    const reader = readerHtml(C);
    expect(reader.includes('--ink:' + MEDIA.gold.color)).toBe(true);
    expect(publicationBook(C).includes('--ink:' + MEDIA.gold.color)).toBe(true);
    const stockOf = html => html.match(/--stock:url\(([^)]+)\)/)[1];
    const other = readerHtml({ ...P, parchment: { ...recipe, stock: 'kraft' } });
    expect(stockOf(reader) === stockOf(other)).toBe(false);
    expect(reader === readerHtml(P)).toBe(true);
  });
});
