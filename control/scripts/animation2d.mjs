import { readFile } from 'node:fs/promises';
import { plan2D } from '../lib/graph/animation2d/studio.js';
import { book2D } from '../lib/graph/animation2d/book.js';

const [mode, file] = process.argv.slice(2);
try {
  if (!['plan', 'book'].includes(mode) || !file)
    throw new Error('Usage: node scripts/animation2d.mjs plan|book recipe.json');
  const input = JSON.parse(await readFile(file, 'utf8'));
  console.log(mode === 'book' ? book2D(input) : JSON.stringify(plan2D(input), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
