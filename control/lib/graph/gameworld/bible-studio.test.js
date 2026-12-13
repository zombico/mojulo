import { describe, expect, it } from 'vitest';
import { bibleIndex, bibleStudio } from './bible-studio.js';
import { esc, gameworldBibleHtml } from './bible-html.js';
import { readBookSkin } from './book-skin.js';
import { MEADOWMARK } from './examples.js';

const navOf = html => html.match(/<nav class="studio-index"[\s\S]*?<\/nav>/)?.[0];

describe('Game Bible Studio', () => {
  it('reads chapter presence and review state from the shared production registry', () => {
    const world = { ui: { theme: { from: 'downtown' } }, music: { cues: {} }, sound: {} };
    const desk = bibleStudio(world, [
      { id: 'interface:front', status: 'revise', machine: ['check contrast'] },
      { id: 'world', status: 'approved' },
    ], esc);
    for (const id of ['world', 'interface', 'sound', 'score']) expect(desk.chapterIds.has(id)).toBe(true);
    expect(desk.section).toMatch(/id="chapter-interface"[\s\S]*?data-state="advised"/);
    expect(desk.section).toContain('>1</strong><span>Review parts settled');
    expect(desk.section).toContain('>1</strong><span>Review parts need attention');
    expect(desk.section).not.toContain('chapter-camera"');
  });

  it('lists only rendered sections and escapes names; only live copies get live companion links', () => {
    const opts = { sections: [
      { id: 'errands', title: 'Errands', html: '<section id="errands"></section>' },
      { id: 'gauntlets', title: 'Gauntlets', html: '' },
    ], levels: [{ id: 'one', name: '<unsafe>' }], world: { sound: {} } };
    const live = bibleIndex({ ...opts, live: true }, esc);
    expect(live).toContain('href="#errands"');
    expect(live).not.toContain('href="#gauntlets"');
    expect(live).toContain('&lt;unsafe&gt;');
    expect(live).toContain('href="?book=sound"');
    expect(live).not.toContain('href="?book=score"');
    expect(bibleIndex(opts, esc)).not.toContain('?book=');
  });

  it('offers Script for the Script Book’s level sources, not narrative beats or offline copies', () => {
    const speech = { lines: [{ id: 'welcome', who: 'host', on: 'start', text: 'Welcome in.' }] };
    const index = (world, live = true) => bibleIndex({ sections: [], levels: [], world, live }, esc);
    const direct = { levels: { intro: { script: speech } } };
    const mission = { levels: { intro: { goal: { operation: { script: speech } } } } };
    expect(index(direct)).toContain('href="?book=script"');
    expect(index(mission)).toContain('href="?book=script"');
    expect(index({ story: [{ id: 'intro' }], levels: { intro: {} } })).not.toContain('?book=script');
    expect(index(direct, false)).not.toContain('?book=script');
  });

  it('keeps the classic document and plates, and renders both themes with valid contents', () => {
    const world = { ...MEADOWMARK, sound: {} };
    const legacy = gameworldBibleHtml(world);
    expect(gameworldBibleHtml({ ...world, book: { layout: 'classic' } })).toBe(legacy);
    const atelier = gameworldBibleHtml({ ...world, book: { layout: 'studio' } });
    const dispatch = gameworldBibleHtml({ ...world, book: { layout: 'studio', skin: 'dispatch' } });
    expect(atelier).toContain('--paper:#ede7db');
    expect(dispatch).toContain('--paper:#101922');
    expect(dispatch).toContain('id="chapter-sound"');
    expect(dispatch).not.toContain('fonts.googleapis.com');
    expect(dispatch).toContain('@media print');
    for (const book of [atelier, dispatch]) {
      expect(book).toContain('.bible-studio .st-changed{color:var(--local)}');
      expect(book).toContain('.bible-studio .st-auto{color:var(--ink)}');
    }
    expect(legacy).not.toContain('.bible-studio .st-changed');
    const plates = text => text.match(/<!--plate:[^>]+-->/g);
    expect(plates(dispatch)).toEqual(plates(legacy));
    const nav = navOf(dispatch);
    expect(nav).toBeTruthy();
    for (const [, target] of nav.matchAll(/href="#([^"]+)"/g)) expect(dispatch).toContain('id="' + target + '"');
    expect(() => readBookSkin({ layout: 'newest' })).toThrow(/book: layout/);
    expect(() => readBookSkin({ skin: 'constructor' })).toThrow(/not a preset/);
  }, 120000);
});
