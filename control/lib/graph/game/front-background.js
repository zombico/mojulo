/**
 * front-background — a START SCREEN's picture, brought by the person (game/front-stage.js `background`): the screen on
 * its own, with the game's name and its menu, in place of the character on its graphic ground (never both). The recipe names a stash image item, so it travels with the recipe and the dashboard's upload is one
 * way in; a picture the agent has as a file (`{ path }`) is filed into a stash by design_game's patch before it is
 * written, as create_cover files its art (image-outcomes/cover-upload.js).
 *
 *   patchStageBackgrounds(ops, { title })  → { patch, filed }: each op that sets a stage's background as { path } (at
 *                                            /front, /front/stage or /front/stage/background) with the picture filed and
 *                                            named { stash, item }; `filed` says which. Other ops pass as they are
 *   backgroundBytes(from)                  → { buffer, ext }: the picture's bytes and its extension (export_game), or
 *                                            throws, teaching
 *
 * Server side: the stash repository and the storage, through cover-upload.js.
 */
import { isTitleLocale } from './front-stage.js';
import { readArtFile, fileArt, uploadedArt, pictureHeader } from '../image-outcomes/cover-upload.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const filePicture = (B, title) => (isObj(B) && typeof B.path === 'string' ? fileArt(readArtFile(B.path), { title, label: 'start screen' }) : null);

export function patchStageBackgrounds(ops, { title = 'game' } = {}) {
  if (!Array.isArray(ops)) return { patch: ops, filed: [] };
  const filed = [];
  const patch = ops.map((op) => {
    if (!isObj(op) || !['set', 'add', 'replace'].includes(op.op) || typeof op.path !== 'string') return op;
    // Follow just the picture slots, including whole-front and per-locale patches.
    const visit = (value, path) => {
      if (!isObj(value)) return value;
      const logo = /^\/front\/stage\/titleArt\/locales\/([^/]+)$/.exec(path);
      const slot = /^\/ui\/art\/[^/]+\/(image|locales\/([^/]+))$/.exec(path);
      if ((slot && (!slot[2] || isTitleLocale(slot[2]))) || path === '/front/stage/background' || (logo && isTitleLocale(logo[1]))) {
        const f = filePicture(value, title);
        if (!f) return value;
        filed.push({ path: value.path, ...f });
        return f;
      }
      const keys = path === '/ui' ? ['art']
        : /^\/ui\/art\/[^/]+$/.test(path) ? ['image', 'locales']
        : path === '/ui/art' || /^\/ui\/art\/[^/]+\/locales$/.test(path) || path === '/front/stage/titleArt/locales' ? Object.keys(value)
        : ({ '/front': ['stage'], '/front/stage': ['background', 'titleArt'], '/front/stage/titleArt': ['locales'] })[path] || [];
      let next = value;
      for (const key of keys) {
        const child = visit(value[key], path + '/' + key);
        if (child !== value[key]) next = { ...next, [key]: child };
      }
      return next;
    };
    const value = visit(op.value, op.path);
    if (value !== op.value) return { ...op, value };
    return op;
  });
  return { patch, filed };
}

export async function backgroundBytes(from) {
  const buffer = Buffer.from(await uploadedArt(from));
  const head = pictureHeader(buffer);
  if (!head) throw new Error(`front.stage.background: stash '${from.stash}' item ${from.item} is not a PNG, JPEG or WebP picture`);
  return { buffer, ext: head.type === 'jpeg' ? 'jpg' : head.type };
}

// Keep image decoding on the export path. A bad language asset must never
// disable other languages or leave a blank title in the exported shell.
export async function exportTitleArt(art, write, warnings, read = backgroundBytes) {
  const locales = {};
  for (const [code, ref] of Object.entries(art.locales)) {
    try {
      if (!isTitleLocale(code)) throw new Error('invalid language code');
      const { buffer, ext } = await read(ref);
      if (!['png', 'webp'].includes(ext)) throw new Error('use transparent PNG or WebP');
      const { default: sharp } = await import('sharp');
      const image = sharp(buffer, { limitInputPixels: 16777216 });
      if (!(await image.metadata()).hasAlpha) throw new Error('missing alpha channel');
      const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      let clear = false, visible = false;
      for (let i = info.channels - 1; i < data.length && !(clear && visible); i += info.channels) {
        if (data[i] < 16) clear = true;
        if (data[i] > 64) visible = true;
      }
      if (!clear || !visible) throw new Error('expected visible lettering and a transparent surround');
      const path = 'assets/front/title-' + code + '.' + ext;
      await write(path, buffer);
      locales[code] = path;
    } catch (e) { warnings.push('stage.titleArt.' + code + ': ' + e.message + ' — using text'); }
  }
  return { ...art, locales };
}

// Slots can share a file. Give files neutral names independent of translated
// labels and keys. A missing asset leaves just that slot to its native form.
export async function exportUiArt(art, write, warnings, read = backgroundBytes) {
  const copied = new Map(), result = {};
  async function copy(ref, at) {
    const key = JSON.stringify([ref.stash, ref.item]);
    if (!copied.has(key)) {
      try {
        const { buffer, ext } = await read(ref);
        const path = 'assets/ui/picture-' + (copied.size + 1) + '.' + ext;
        await write(path, buffer);
        copied.set(key, path);
      } catch (e) {
        warnings.push('ui.art.' + at + ': ' + e.message + ' — using native UI');
        copied.set(key, null);
      }
    }
    return copied.get(key);
  }
  for (const [slot, item] of Object.entries(art)) {
    const image = item.image && await copy(item.image, slot);
    const locales = {};
    for (const [code, ref] of Object.entries(item.locales || {})) {
      const file = await copy(ref, slot + '.' + code);
      if (file) locales[code] = file;
    }
    if (image || Object.keys(locales).length) result[slot] = {
      ...(image ? { image } : {}), ...(Object.keys(locales).length ? { locales } : {}), ...(item.focus ? { focus: item.focus } : {}),
    };
  }
  return Object.keys(result).length ? result : null;
}
