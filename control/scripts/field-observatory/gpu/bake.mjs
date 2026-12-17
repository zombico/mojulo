// node scripts/field-observatory/gpu/bake.mjs [target.html]
import { build } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const local = name => fileURLToPath(new URL(name, import.meta.url));
const entry = process.argv[3] === 'scale' ? 'scale' : 'lab';
const result = await build({ configFile: false, publicDir: false, build: {
  write: false, minify: false,
  lib: { entry: local(entry+'.js'), name: 'TaijiLab', formats: ['iife'] },
} });
const js = (Array.isArray(result) ? result[0] : result).output[0].code;
const page = await readFile(local(entry+'.html'), 'utf8');
await writeFile(process.argv[2] ?? 'Taiji-GPU.html', page.replace('/* bundle */', () => js));
