// node render.mjs '{"text":"MOJO","style":"bubble"}' > mojo.svg
import { readFileSync } from 'node:fs';
import { graffitiSvg } from './paint.js';

try {
  const source = process.argv[2] ?? readFileSync(0,'utf8');
  process.stdout.write(graffitiSvg(JSON.parse(source)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
