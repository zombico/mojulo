import {build} from 'esbuild-wasm';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const here=p=>fileURLToPath(new URL(p,import.meta.url));
const {outputFiles}=await build({entryPoints:[here('snow.mjs')],bundle:true,platform:'browser',write:false,minify:true,loader:{'.wgsl':'text'}});
writeFileSync(process.argv[2]??'Snow.html',readFileSync(here('snow.html'),'utf8').replace('/*BUNDLE*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script')));
