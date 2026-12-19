import { describe, it, expect } from 'vitest';
import { compilePublication, publicationBook, readPublication } from './publication.js';
import { readerHtml } from './reader.js';
import { libraryProgram } from '../playscape/ui/library.js';

const book = { kind: 'manual', title: 'North', chapters: [{ blocks: [{ p: 'Sound the channel.' }] }] };
const textures = html => html.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/g) ?? [];

describe('parchment stock', () => {
  it('adds nothing by default and leaves the typeset blocks alone', () => {
    expect(readerHtml({ ...book, parchment: false }) === readerHtml(book)).toBe(true);
    expect(textures(publicationBook(book))).toHaveLength(0);
    expect(compilePublication({ ...book, parchment: true }).chapters).toEqual(compilePublication(book).chapters);
  });
  it('embeds the same single seeded bake in the press, reader and game', () => {
    const P = { ...book, parchment: { seed: 0, wear: 1 } };
    const C = compilePublication(P);
    const [stock] = textures(readerHtml(C));
    expect(stock.startsWith('data:image/png;base64,iVBOR')).toBe(true);
    expect(textures(publicationBook(C))).toEqual([stock]);
    expect(textures(libraryProgram({ library: [{ id: 'north', book: P }] })[0].page)).toEqual([stock]);
    for (const parchment of [{ seed: 1, wear: 1 }, { seed: 0, wear: 0 }]) {
      expect(textures(readerHtml({ ...book, parchment }))[0] === stock).toBe(false);
    }
    expect(textures(readerHtml(P))).toEqual([stock]);
  });
  it('rejects invalid recipe controls', () => {
    for (const parchment of [null, [], 'old', { seed: -1 }, { seed: 1.2 }, { wear: 2 }, { wear: NaN }, { url: 'external' }]) {
      expect(() => readPublication({ ...book, parchment })).toThrow(/parchment/);
    }
  });
});
