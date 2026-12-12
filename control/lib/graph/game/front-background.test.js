import { describe, it, expect, vi } from 'vitest';

// A START SCREEN'S PICTURE given as a file: design_game's patch files it into a stash and names the stash's item, as
// create_cover files its art. The stash and the storage are stood in for here; what is rewritten, and what is left, is
// tested.
vi.mock('../image-outcomes/cover-upload.js', () => ({
  readArtFile: (file) => ({ buffer: Buffer.from('x'), name: file.split('/').pop(), mime: 'image/png', width: 4, height: 4 }),
  fileArt: (picture, { label }) => ({ stash: `st_${label.replace(/\W/g, '')}`, item: 7 }),
  uploadedArt: async () => Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  pictureHeader: (b) => (b[0] === 0x89 ? { type: 'png', width: 4, height: 4 } : null),
}));
const { patchStageBackgrounds } = await import('./front-background.js');

describe('a start screen\'s picture filed from a patch', () => {
  const FILED = { stash: 'st_startscreen', item: 7 };
  it('at the background, the stage or the front: the path filed and the item named', () => {
    const at = (op) => patchStageBackgrounds([op]).patch[0].value;
    expect(at({ op: 'set', path: '/front/stage/background', value: { path: '/a/pic.png' } })).toEqual(FILED);
    expect(at({ op: 'set', path: '/front/stage', value: { composition: 'hero-pose', background: { path: '/a/pic.png' } } })).toEqual({ composition: 'hero-pose', background: FILED });
    expect(at({ op: 'add', path: '/front', value: { tagline: 't', stage: { composition: 'hero-pose', background: { path: '/a/pic.png' } } } }).stage.background).toEqual(FILED);
    expect(patchStageBackgrounds([{ op: 'set', path: '/front/stage/background', value: { path: '/a/pic.png' } }]).filed).toEqual([{ path: '/a/pic.png', ...FILED }]);
  });
  it('a stash item already named, another op, or no patch passes as it is', () => {
    const ops = [{ op: 'set', path: '/front/stage/background', value: FILED }, { op: 'set', path: '/feel', value: 'snappy' }, { op: 'remove', path: '/front/stage/background' }];
    expect(patchStageBackgrounds(ops)).toEqual({ patch: ops, filed: [] });
    expect(patchStageBackgrounds(undefined).patch).toBeUndefined();
  });
});

it('files locale marks independently beside the background and supports a single translated replacement', () => {
  const path = '/front/stage/titleArt/locales/fr';
  const file = { path: '/a/fr.png' };
  const en = { stash: 'st_en', item: 1 };
  const stage = { titleArt: { locales: { en, fr: file } }, background: { path: '/a/b.png' } };
  const result = patchStageBackgrounds([{ op: 'set', path: '/front', value: { stage } }]);
  expect(result.filed).toHaveLength(2);
  const locales = result.patch[0].value.stage.titleArt.locales;
  expect(locales.en).toEqual(en);
  expect(locales.fr.item).toEqual(7);
  expect(patchStageBackgrounds([{ op: 'replace', path, value: file }]).patch[0].value).toEqual(locales.fr);
});

it('writes only usable transparent titles and reports each failed locale', async () => {
  const { exportTitleArt } = await import('./front-background.js');
  const { default: sharp } = await import('sharp');
  const png = (a, b) => sharp(Buffer.from([1, 2, 3, a, 4, 5, 6, b]), { raw: { width: 2, height: 1, channels: 4 } }).png().toBuffer();
  const locales = { en: await png(0, 255), fr: await png(255, 255), es: await png(0, 0), ja: Buffer.from('broken') };
  const warnings = [], write = vi.fn();
  const result = await exportTitleArt({ locales }, write, warnings, async buffer => ({ buffer, ext: 'png' }));
  expect(result.locales).toEqual({ en: 'assets/front/title-en.png' });
  expect(write).toHaveBeenCalledExactlyOnceWith(result.locales.en, locales.en);
  expect(warnings).toHaveLength(3);
});

it('files neutral and localized interface pictures at every patch depth', () => {
  const file = { path: '/a/bell.png' };
  const entry = { image: file, locales: { fr: file }, focus: [.72, .3] };
  const art = { 'loading.bell': entry };
  const patch = (path, value) => patchStageBackgrounds([{ op: 'set', path, value }]);
  for (const [path, value] of [['/ui', { art }], ['/ui/art', art], ['/ui/art/loading.bell', entry]]) {
    const r = patch(path, value);
    expect(r.filed).toHaveLength(2);
    expect(JSON.stringify(r.patch[0].value)).not.toContain('/a/');
  }
  expect(patch('/ui/art/loading.bell/locales/fr', file).filed).toHaveLength(1);
  expect(patch('/ui/art/loading.bell/image', file).filed).toHaveLength(1);
  expect(patch('/ui/theme', file).filed).toHaveLength(0);
});

it('deduplicates repeated assets and degrades missing pictures independently', async () => {
  const { exportUiArt } = await import('./front-background.js');
  const image = { stash: 'pics', item: 2 }, write = vi.fn(), warnings = [];
  const slots = await exportUiArt({ loading: { image }, 'screen.result': { locales: { en: image, fr: { ...image, item: 3 } }, focus: [.1, .5] } }, write, warnings,
    async ref => { if (ref.item === 3) throw new Error('missing'); return { buffer: Buffer.from('bytes'), ext: 'webp' }; });
  expect(write).toHaveBeenCalledTimes(1);
  expect(slots['screen.result']).toEqual({ locales: { en: slots.loading.image }, focus: [.1, .5] });
  expect(warnings[0]).toContain('screen.result.fr');
});
