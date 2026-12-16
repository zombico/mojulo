import { readFile } from 'node:fs/promises';
import { plan2D } from '../lib/graph/animation2d/studio.js';
import { book2D } from '../lib/graph/animation2d/book.js';
import { frameLayers } from '../lib/graph/animation2d/composite.js';

const [mode, file, event, frame] = process.argv.slice(2);
try {
  if (!['plan', 'book', 'frame'].includes(mode) || !file || (mode === 'frame' && (!event || !/^\d+$/.test(frame))))
    throw new Error('Usage: node scripts/animation2d.mjs plan|book|frame recipe.json [event frame]');
  const input = JSON.parse(await readFile(file, 'utf8'));
  if (mode === 'book') console.log(book2D(input));
  else {
    const plan = plan2D(input);
    console.log(JSON.stringify(mode === 'frame' ? frameLayers(plan, event, Number(frame)) : plan, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
