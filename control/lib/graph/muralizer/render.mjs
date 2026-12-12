// node render.mjs '{"subject":"fox"}' > mojo.svg
import { readFileSync } from 'node:fs';
import { muralSvg } from './paint.js';

try {
  const source = process.argv[2] ?? readFileSync(0,'utf8');
  process.stdout.write(muralSvg(JSON.parse(source)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
