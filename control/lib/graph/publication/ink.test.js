import { describe, expect, it } from 'vitest';
import { readInk, settleInk } from './ink.js';
import { paperField } from './parchment.js';
import { compilePublication, publicationBook, readPublication } from './publication.js';
import { readerHtml } from './reader.js';
import { libraryProgram } from '../playscape/ui/library.js';
import { tideBook } from './tide-book.js';

const ink = { load: .85, binder: .35, exposure: .67 };
const P = { ...tideBook, ink };
const mean = a => a.reduce((sum, x) => sum + x, 0) / a.length;
const stock = { seed: 38, wear: .8 };

describe('ink and paper', () => {
  it('conserves fresh pigment, then loses exposed deposits faster', () => {
    const sheet = { capacity: [0, .1, .5, 1.5], damage: [0, 0, 0, 0] };
    const fresh = settleInk(sheet, { ...ink, exposure: 0 });
    const old = settleInk(sheet, ink);
    expect(fresh.absorbed).toEqual(old.absorbed);
    for (let i = 0; i < 4; i++) {
      expect(fresh.surviving[i]).toBeCloseTo(ink.load);
      expect(old.surviving[i]).toBeLessThan(ink.load);
      expect(old.opacity[i]).toBeLessThan(fresh.opacity[i]);
      expect(old.absorbed[i]).toBeLessThanOrEqual(sheet.capacity[i]);
    }
    expect(fresh.opacity[0]).toBeGreaterThan(fresh.opacity[3]);
    expect(old.opacity[0]).toBeLessThan(old.opacity[3]);
  });

  it('gets variation from the sheet alone, with the same visible paper under different sizing', () => {
    const open = paperField(stock), sealed = paperField({ ...stock, sizing: 1 });
    expect(open.url === sealed.url).toBe(true);
    const a = settleInk(open, ink), b = settleInk(sealed, ink);
    expect(mean(a.absorbed)).toBeGreaterThan(0);
    expect(mean(b.absorbed)).toBe(0);
    expect(mean(a.surviving)).toBeGreaterThan(mean(b.surviving));
    const uniform = settleInk({ ...sealed, damage: new Float32Array(sealed.damage.length) }, ink);
    expect(new Set(uniform.opacity).size).toBe(1);
    expect(a.opacity.some(x => x !== a.opacity[0])).toBe(true);
  });

  it('validates the pair and preserves the uninked edition', () => {
    expect(readInk(true)).toEqual({ load: .84, binder: .45, exposure: .5 });
    for (const bad of [{ load: 0 }, { exposure: 2 }, { binder: -1 }, null, { fade: .2 }]) {
      expect(() => readPublication({ ...P, ink: bad })).toThrow(/ink/);
    }
    expect(() => readPublication({ ...P, parchment: false })).toThrow(/requires parchment/);
    expect(() => readPublication({ ...P, parchment: { sizing: 1.1 } })).toThrow(/sizing/);
    expect(compilePublication({ ...P, ink: false })).toEqual(compilePublication(tideBook));
    expect(readerHtml(tideBook).includes('--transfer')).toBe(false);
  });

  it('bakes repeatable transfer for the reader, game and press without changing the text', () => {
    const C = compilePublication(P), html = readerHtml(C);
    expect(C.chapters).toEqual(compilePublication(tideBook).chapters);
    expect(html === readerHtml(P)).toBe(true);
    expect(html.includes('mask:var(--transfer)')).toBe(true);
    expect(publicationBook(C).includes('background:var(--transfer)')).toBe(true);
    expect(libraryProgram({ library: [{ id: 'bell', book: P }] })[0].page === html).toBe(true);
  });
});
