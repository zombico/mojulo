import { it, expect } from 'vitest';
import { withIdioms, manaUi, manaUiPage, readArtwork, withArtwork } from './index.js';

const spec = { languages: { en: {}, 'fr-CA': {}, es: {} }, screens: { rewards: { use: 'screen', children: [
  { use: 'portrait', props: { name: 'Nera', caption: false, src: 'art:courier' } },
  { use: 'icon', props: { name: 'Sun' } },
  { use: 'image', props: { label: 'Bridge' } },
  { use: 'button', props: { label: 'Take' }, on: { accept: { emit: 'take' } } },
] } } };
const art = {
  'portrait.courier': { image: 'face.png' }, 'icon.sun': { image: 'seal.png' },
  'image.Bridge': { image: 'bell.png', focus: [.7, .4] }, 'screen.rewards': { locales: { fr: 'fr.png', en: 'en.png' } },
};

it('localizes pictures independently of the controls and restores native views on failure', () => {
  const actions = [];
  const rt = withArtwork(manaUi, art).runtime(spec, { act: e => actions.push(e) });
  rt.open('rewards');
  for (const src of ['face.png', 'seal.png', 'bell.png', 'en.png', '70% 40%']) expect(rt.view()).toContain(src);
  rt.language('fr-CA');
  expect(rt.view()).toContain('fr.png');
  expect(rt.view()).not.toContain('en.png');
  rt.language('es');
  expect(rt.view()).not.toContain('mana-scenery');
  for (const src of ['face.png', 'seal.png', 'bell.png']) rt.pictureFailed(src);
  expect(rt.view()).toContain('mana-ph');
  expect(rt.view()).toContain('data-icon="sun"');
  expect(rt.view()).toContain('Bridge');
  expect(rt.view()).not.toContain('data-picture');
  rt.press('accept');
  expect(actions).toContainEqual({ emit: 'take' });
});

it('keeps the adapter out of plain pages', () => {
  expect(manaUiPage(spec)).not.toContain('mana-scenery');
  expect(manaUiPage(spec, { art })).toContain('mana-scenery');
});

it('accepts filed pictures and closed slots only', () => {
  const image = { stash: 'st_a', item: 1 };
  expect(readArtwork({ loading: { image }, 'icon.seal': { locales: { fr: image } } })).toEqual([]);
  for (const bad of [{ loading: { image: 'pic' } }, { loading: { image, focus: [1, -1] } }, { loading: { image, css: 'bad' } }, { foo: { image } }, { loading: { locales: { 'bad/code': image } } }]) expect(readArtwork(bad).length).toBeGreaterThan(0);
});

it('falls back to neutral art on a failed localized file and supports named loading screens', () => {
  const rt = withArtwork(manaUi, { loading: { image: 'neutral.png', locales: { en: 'broken.png' } } })
    .runtime({ screens: { travel: { use: 'screen', children: [] } } });
  // Generic screens are independent of the loading slot.
  rt.open('travel');
  expect(rt.view()).not.toContain('neutral.png');
  const page = withArtwork(manaUi, { loading: { image: 'neutral.png', locales: { en: 'broken.png' } } })
    .runtime(withIdioms({ screens: { travel: { use: 'loading-screen', props: { place: 'Vale' } } } }));
  page.open('travel');
  expect(page.view()).toContain('broken.png');
  page.pictureFailed('broken.png');
  expect(page.view()).toContain('neutral.png');
});

it('keeps the level HUD sheet local to each loaded document', async () => {
  const { JSDOM } = await import('jsdom');
  const { installLevelHud } = await import('./illustrated-menu.js');
  const dom = new JSDOM('<iframe id="frame" src="/one"></iframe>', { url: 'https://game.test/', runScripts: 'outside-only' });
  try {
    const { window } = dom, frame = window.document.getElementById('frame');
    window.eval('(' + installLevelHud + ')(".mana-counter{color:red}")');
    for (const url of ['/two', '/three']) {
      frame.src = url;
      const doc = frame.contentDocument;
      doc.open();
      doc.write('<title>Level</title>');
      doc.close();
      frame.dispatchEvent(new window.Event('load'));
      expect(doc.querySelector('style[data-mana-hud]').textContent).toContain('.mana-counter');
      expect(window.document.querySelector('style')).toBeNull();
    }
  } finally { dom.window.close(); }
});
