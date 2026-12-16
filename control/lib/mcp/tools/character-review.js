// Render private variants of a saved recipe. Only the standalone review is
// written. No mint, revision, or updates to the character's motion stamps.
import { gzipSync } from 'node:zlib';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { outcomeDirFor, outcomeUrlFor } from '@/lib/outcomes-paths';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { ANIME_POSES, resolveAnimeExpression, resolveAnimeHair, validateAnimeHair } from '@/lib/graph/polygonizer/anime-head';
import { selectHenshin } from '@/lib/graph/polygonizer/anime-henshin';
import { SEEDED_OUTFITS } from '@/lib/graph/outfit/styles';
import { expandLayeredManifest } from './layered.js';

export const REVIEW_MODES = ['turntable', 'expression', 'hair', 'wardrobe', 'gait', 'idle', 'henshin', 'ensemble'];
const defaults = {
  turntable: ['stand'], expression: ['neutral', 'smile', 'open'], hair: ['textured-crop', 'bob', 'bell-cut'],
  wardrobe: ['casual', 'adventurer'], idle: ['current'],
};

function anime(row) {
  if (row?.manifest?.kind !== 'layered' || row.manifest.hero?.head !== 'anime')
    throw new Error('review requires a saved layered anime hero');
  return row.manifest.hero;
}

export function reviewPanels(row, review, lookup = ref => SketchRepository.getByRef(ref)) {
  const hero = anime(row);
  const { mode, values } = review ?? {};
  if (!REVIEW_MODES.includes(mode) || Object.keys(review).some(k => !['mode', 'values'].includes(k)))
    throw new Error('review takes mode (' + REVIEW_MODES.join(', ') + ') and optional values');
  const choices = values ?? (mode === 'henshin' ? Object.keys(hero.henshin ?? {}).slice(0, 2)
    : mode === 'gait' ? ['walk', 'jog', 'sprint'].filter(k => row.manifest.recipe?.locomotion?.[k] || row.manifest.recipe?.clips?.[k])
    : defaults[mode]);
  const addBase = mode === 'ensemble' || mode === 'henshin';
  const max = addBase ? 2 : 3;
  if (!Array.isArray(choices) || !choices.length || choices.length > max || choices.some(v => typeof v !== 'string' || !v.length || v.length > 100))
    throw new Error(mode + ' review needs 1–' + max + ' values' + (mode === 'henshin' ? ' from your named henshin states' : ''));
  const panels = (addBase ? [mode === 'ensemble' ? row.ref : 'base', ...choices] : choices);
  if (new Set(panels).size !== panels.length) throw new Error('review values must be distinct, base is included automatically for henshin and ensemble');
  return panels.map(value => {
    const check = allowed => {
      if (!allowed.includes(value)) throw new Error(mode + ' review expects ' + allowed.join(', '));
    };
    const panel = { label: value, row };
    switch (mode) {
      case 'ensemble': {
        const member = value === row.ref ? row : lookup(value);
        anime(member);
        return { label: member.title || value, row: member };
      }
      case 'turntable': check(['stand']); return panel;
      case 'expression': check(Object.keys(ANIME_POSES)); return { ...panel, change: { expression: resolveAnimeExpression(value) } };
      case 'hair': {
        const errors = value === 'none' ? [] : validateAnimeHair(value);
        if (errors.length) throw new Error(errors.join('; '));
        return { ...panel, change: { hair: value === 'none' ? 'none' : resolveAnimeHair(value) } };
      }
      case 'wardrobe': check(Object.keys(SEEDED_OUTFITS)); return { ...panel, change: { outfit: { type: 'outfit', style: value } } };
      case 'gait': check(['walk', 'jog', 'sprint']); return { ...panel, clip: value };
      case 'idle':
        check(['current', 'relaxed', 'proud', 'reserved']);
        return { ...panel, clip: 'idle', ...(value === 'current' ? {} : { change: { gesture: value } }) };
      case 'henshin': return { ...panel, change: { henshinState: selectHenshin(hero, value).henshinState ?? 'base' } };
    }
  });
}

async function world(panel) {
  const { resolveWorldScene } = await import('@/lib/graph/worlds/world-scene');
  const row = structuredClone(panel.row);
  if (panel.change) row.manifest = expandLayeredManifest({ ...row.manifest, hero: { ...row.manifest.hero, ...panel.change } });
  const { payload } = await resolveWorldScene(row);
  if (!payload) throw new Error('No World preview for ' + panel.label);
  return payload;
}

function page(mode, sheets) {
  const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mojulo · ${mode} review</title><style>
body{margin:0;background:#f4f2eb;color:#183836;font:16px system-ui}
header{padding:18px 3%;font:600 14px monospace;text-transform:uppercase;letter-spacing:2px}
main{display:flex;gap:10px;padding:0 2%}section{flex:1;min-width:0;text-align:center;background:white;border-radius:12px;overflow:hidden}
h2{margin:12px;font-size:18px}iframe{border:0;width:100%;height:76vh;display:block}
@media(max-width:650px){main{display:block}iframe{height:65vh}}</style>
<header>Mojulo / ${mode} review</header><main>${sheets.map(({ label, html }) =>
    `<section><h2>${escape(label)}</h2><iframe sandbox="allow-scripts" title="${escape(label)}" data-world="${html}"></iframe></section>`).join('')}</main>
<script>
for (const frame of document.querySelectorAll('iframe')) {
  const bytes = Uint8Array.from(atob(frame.dataset.world), c => c.charCodeAt(0));
  delete frame.dataset.world;
  new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')))
    .text().then(html => { frame.srcdoc = html; });
}
</script>`;
}

export async function reviewCharacter(row, input) {
  if (Object.keys(input).some(k => !['ref', 'review'].includes(k))) throw new Error('Send review with ref alone. Make edits in a separate call.');
  const panels = reviewPanels(row, input.review);
  const { emitThreeWorld } = await import('@/lib/graph/scene/scene-three');
  const mode = input.review.mode, sheets = [];
  let saved;
  for (const panel of panels) {
    const payload = panel.change || panel.row !== row ? await world(panel) : (saved ??= await world(panel));
    const figures = { ...payload.figures };
    if (panel.clip) {
      const entry = Object.entries(figures).find(([, f]) => f.preview && f.clips?.[panel.clip]);
      if (!entry) throw new Error('Missing clip ' + panel.clip + '. Check hero.design.performance and enable the motion first.');
      const [name, f] = entry;
      const start = pv => ({ ...pv, solid: undefined, clips: [panel.clip, ...(pv.clips ?? Object.keys(f.clips)).filter(k => k !== panel.clip)] });
      figures[name] = { ...f, preview: Array.isArray(f.preview) ? f.preview.map(start) : start(f.preview) };
    }
    const reviewFrame = ['expression', 'hair', 'henshin'].includes(mode) ? 'portrait' : 'body';
    const html = emitThreeWorld({ ...payload, figures, inline: true, spin: mode === 'turntable', reviewFrame, walk: false, hud: false });
    sheets.push({ label: panel.label, html: gzipSync(html, { level: 2 }).toString('base64') });
  }
  const id = 'review-' + randomUUID(), dir = outcomeDirFor(id), file = path.join(dir, 'index.html');
  await mkdir(dir, { recursive: true });
  await writeFile(file, page(mode, sheets), { flag: 'wx' });
  return { ok: true, ref: row.ref, review: { mode, panels: sheets.map(s => s.label), file, url: outcomeUrlFor(id) + 'index.html' } };
}
