// node scripts/light-study/emphasis.mjs <output directory>
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { paintPicture } from '../../lib/graph/paint-2d/painter.js';
import { readEmphasis } from '../../lib/graph/paint-2d/emphasis.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
import { mesa } from './mesa.js';

const out = process.argv[2] || 'emphasis-out';
mkdirSync(out, { recursive: true });
const scene = mesa({ scale: 1, sand: false });
const plate = resolveLight(scene, { az: 128, el: 40 });
const subjects = ['butte', 'spire'];
for (const subject of [null, ...subjects, 'silhouette']) {
  const emphasis = subject === 'silhouette' ? { subject: 'spire', lift: -.8, warmth: -.55, quiet: .45 } : subject && { subject, lift: .9, warmth: .8, quiet: .65 };
  const painting = paintPicture(scene, plate, { seed: 5, emphasis });
  const { rgb, w, h } = painting;
  writeFileSync(`${out}/${subject ?? 'baseline'}.png`, encodePng(Buffer.from(rgb), w, h));
  console.log(JSON.stringify({ emphasis, reads: subjects.map(s => readEmphasis(scene, plate, painting, s)) }));
}
