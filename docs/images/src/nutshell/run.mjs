// nutshell.png, the README's opening banner: a mojulo landscape with mojulo in a nutshell laid over it like a game UI.
// The landscape is minted from landscape.json (a harbour island's city at dusk: its recipe kept whole, the palette's
// seed with it, so it re-renders the same), exported as a World page and shot from one camera. The banner over it is
// template.html: the wordmark as the brand's white dot relief, and one frame in three regions.
//
//   node docs/images/src/nutshell/run.mjs [workDir] [--bg <image>] [--brand <mojulo-ai checkout>]
//
// The wordmark lattice and the fonts come from the mojulo-ai site checkout (default: a sibling of this repo). --bg
// skips the mint and lays the banner over an image you already have. Same environment as the other runners (a scratch
// MOJULO_DATA_DIR unless one is set; CHROME_BIN).
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { captureWorld, runJson, snapHtml } from '../lib/browser.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../../..');
const args = process.argv.slice(2);
const flag = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const work = path.resolve(args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))) || path.join(tmpdir(), 'mj-nutshell'));
const brand = path.resolve(flag('--brand') || path.join(REPO, '..', 'mojulo-ai'));
if (!existsSync(path.join(brand, 'assets/brand-dots.js'))) throw new Error(`${brand}: not a mojulo-ai checkout (no assets/brand-dots.js); pass --brand`);
mkdirSync(work, { recursive: true });

// ── the landscape ────────────────────────────────────────────────────────────────────────────────────────────────
// Off the island's west shore, looking up the coast: the sea under the wordmark, so the white dots have the dark under
// them, and the waterfront and the city's lit towers on the right.
// 1120x720 is the World page's own canvas aspect, so the shot has no pillarbox; the banner covers it to 1200x700.
const CAMERA = { pos: [-500, 400, 120], target: [100, 1800, 40], vfov: 38 };
let bg = flag('--bg') && path.resolve(flag('--bg'));
if (!bg) {
  const env = { ...process.env };
  env.MOJULO_DATA_DIR ||= path.join(work, 'data');
  env.MOJULO_OUTCOMES_DIR ||= path.join(env.MOJULO_DATA_DIR, 'outcomes');
  mkdirSync(env.MOJULO_OUTCOMES_DIR, { recursive: true });
  const call = (tool, a) => {
    const res = runJson(env, ['scripts/mcp-stdio.mjs', 'call', tool, '--json', JSON.stringify(a)]);
    if (res.ok === false) throw new Error(`${tool}: ${res.error}`);
    return res;
  };
  const manifest = JSON.parse(readFileSync(path.join(HERE, 'landscape.json'), 'utf8'));
  call('create_sketch', { title: 'The harbour island at dusk', ref: 'nutshell_land', manifest });
  call('export_model', { ref: 'nutshell_land', format: 'html' });
  bg = path.join(work, 'landscape.png');
  await captureWorld(path.join(env.MOJULO_OUTCOMES_DIR, 'nutshell_land', 'world.html'), bg, { width: 1120, height: 720, dpr: 2, camera: CAMERA, frames: 2 });
}

// ── the banner ───────────────────────────────────────────────────────────────────────────────────────────────────
// The brand's radius ramp: the left side of the mark is lit, so its dots run larger (the site's brand-dots.js).
const radius = (col, cols, cov, g, gamma) => {
  const t = col / (cols - 1);
  const max = g.maxL + t * (g.maxR - g.maxL), floor = g.bgL + t * (g.bgR - g.bgL);
  return floor + Math.pow(cov, gamma) * (max - floor);
};
const dots = (cols, rows, cells, g, gamma) =>
  `<svg viewBox="0 0 ${cols} ${rows}" xmlns="http://www.w3.org/2000/svg">${cells.map(([c, r, v]) =>
    `<circle cx="${c + 0.5}" cy="${r + 0.5}" r="${radius(c, cols, v, g, gamma).toFixed(3)}" fill="currentColor"/>`).join('')}</svg>`;

// The wordmark lattice lives only in the site's brand-dots.js; lift its array without running the file.
const site = await readFile(path.join(brand, 'assets/brand-dots.js'), 'utf8');
const WORD = JSON.parse(site.match(/var WORD_DOTS = (\[\[.*?\]\]);/)[1]);
const wordmark = dots(64, 24, WORD, { maxL: 0.46, maxR: 0.29, bgL: 0.15, bgR: 0.09 }, 0.65);

const face = (family, weight, file) =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url(${pathToFileURL(path.join(brand, 'assets/fonts', file)).href}) format('woff2');}`;
const fonts = [face('Outfit', 600, 'outfit-600-latin.woff2'), face('Geist', 400, 'geist-400-latin.woff2')].join('\n');

const html = (await readFile(path.join(HERE, 'template.html'), 'utf8'))
  .replace('{{FONTS}}', fonts)
  .replace('{{BG}}', pathToFileURL(bg).href)
  .replace('{{WORDMARK}}', wordmark);
const page = path.join(work, 'nutshell.html');
await writeFile(page, html);
const out = path.join(work, 'nutshell.png');
await snapHtml(page, out, { width: 1200, height: 700, dpr: 2 });
console.log(out);
