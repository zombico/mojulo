import {build} from 'esbuild-wasm';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const result=await build({entryPoints:[fileURLToPath(new URL('scene.js',import.meta.url))],bundle:true,minify:true,write:false,format:'iife'});
writeFileSync(process.argv[2]||'Bloodstream.html',read('page.html').replace('/*BUNDLE*/',()=> '/*\n'+read('../../../public/vendor/three/LICENSE')+'*/\n'+result.outputFiles[0].text.replaceAll('</script','<\\/script')));
