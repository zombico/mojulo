/**
 * The frame law (lib/graph/era/frame-law.js) on image files: a rendered frame, or a reference frame a look is measured
 * from, read and held to a look's bands. A machine gate's readout: it advises, it never refuses, and it is not the eyes
 * gate.
 *
 * From control/:
 *   node scripts/frame-law.mjs <image[:shot]>… [--look stylised-day] [--shot chase|vista|low|close] [--json]
 *
 * An image is PNG, WebP or JPEG (decoded with sharp). `:shot` after a path names that frame's shot; `--shot` is the
 * default for the rest (chase). Prints one table row a frame and each warned law under it, or the readings and laws as
 * JSON. Exits 0 whatever the laws say.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const { frameLawOf, FRAME_LOOKS, FRAME_SHOTS } = await import('../lib/graph/era/frame-law.js');

const args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const look = flag('look', 'stylised-day'), shot0 = flag('shot', 'chase'), json = args.includes('--json');
const files = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--look', '--shot'].includes(args[i - 1])));
if (!files.length) {
  console.error(`usage: node scripts/frame-law.mjs <image[:shot]>… [--look ${Object.keys(FRAME_LOOKS).join('|')}] [--shot ${Object.keys(FRAME_SHOTS).join('|')}] [--json]`);
  process.exit(2);
}

const out = [];
for (const arg of files) {
  const m = /^(.*):(chase|vista|low|close)$/.exec(arg), file = m ? m[1] : arg, shot = m ? m[2] : shot0;
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  out.push({ file, ...frameLawOf({ width: info.width, height: info.height, data, channels: info.channels }, { look, shot }) });
}

if (json) { console.log(JSON.stringify(out, null, 2)); process.exit(0); }
console.log(`look: ${look}`);
console.log('| frame | shot | floor | median | top | chroma | shade hue/C | sky | sky top L/hue | far−near L | near÷far C | detail peak | status |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of out) {
  const R = r.readings, D = R.depth;
  console.log(`| ${path.basename(path.dirname(r.file))}/${path.basename(r.file)} | ${r.shot} | ${R.value.floor} | ${R.value.median} | ${R.value.top} | ${R.chroma} | ${R.shade.hue}/${R.shade.C} | ${R.sky.share} | ${R.sky.top ? `${R.sky.top.L}/${R.sky.top.hue}` : '-'} | ${D ? D.dL : '-'} | ${D ? D.ratio : '-'} | ${R.detail.peak} | ${r.status}${r.warned ? ` (${r.warned})` : ''} |`);
}
for (const r of out) for (const l of r.laws.filter((x) => !x.ok)) console.log(`  ${path.basename(r.file)} ${l.law}: ${l.says}`);
