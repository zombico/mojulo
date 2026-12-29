import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { bakePainting } from '../lib/graph/paint-2d/bake.js';

const [, , input, output, checkpoint] = process.argv;
if (input === '--pad') {
  if (!output) throw Error('Usage: paint-2d --pad pad.html');
  const bundled = new URL('./brush-study/pad.html', import.meta.url);
  if (existsSync(bundled)) copyFileSync(bundled, output);
  else {
    // A checkout has the builder. An installation carries its self-contained HTML.
    process.argv.splice(2, 1);
    await import('./brush-study/build.mjs');
  }
} else if (input === '--study') {
  if (!['horse', 'wait'].includes(output) || !checkpoint)
    throw Error('Usage: paint-2d --study horse|wait <dir> [stage] [seed] [--reveal]');
  process.argv.splice(2, 2);
  if (output === 'horse') await import('./from-memory/horse.mjs');
  else await import('./from-memory/wait.mjs');
} else {
  if (!input || !output) throw Error('Usage: node scripts/paint-2d.mjs drawing.json drawing.png [brush.json]');
  const baked = bakePainting(JSON.parse(readFileSync(input, 'utf8')));
  writeFileSync(output, baked.png);
  if (checkpoint) writeFileSync(checkpoint, JSON.stringify(baked.state));
}
