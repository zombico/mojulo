import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild-wasm';
import { fontFaceCss } from '../../lib/graph/image-outcomes/fonts/font-shelf.js';

const file = name => fileURLToPath(new URL(name, import.meta.url));
const {outputFiles} = await build({entryPoints:[file('study.js')],bundle:true,write:false,platform:'browser',format:'iife'});
const html = readFileSync(file('study.html'),'utf8').replace('/*font*/',()=>fontFaceCss('im-fell',['regular']))
  .replace('/*app*/',()=>outputFiles[0].text);
writeFileSync(process.argv[2] || 'Brush-Reservoir.html',html);
