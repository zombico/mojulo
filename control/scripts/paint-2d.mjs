import { readFileSync, writeFileSync } from 'node:fs';
import { bakePainting } from '../lib/graph/paint-2d/bake.js';

const [, , input, output, checkpoint] = process.argv;
if (!input || !output) throw Error('Usage: node scripts/paint-2d.mjs drawing.json drawing.png [brush.json]');
const baked = bakePainting(JSON.parse(readFileSync(input, 'utf8')));
writeFileSync(output, baked.png);
if (checkpoint) writeFileSync(checkpoint, JSON.stringify(baked.state));
