import {build} from 'esbuild-wasm';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {nodes} from '../../../../lib/graph/exhibit/rails/biology.js';
const out=process.argv[2];
mkdirSync(out,{recursive:true});
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const bundle=await build({entryPoints:[fileURLToPath(new URL('scene.js',import.meta.url))],bundle:true,minify:true,write:false,format:'iife'});
const js='/*'+read('../../../../public/vendor/three/LICENSE')+'*/\n'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
for(const [id,n] of Object.entries(nodes)){
 if(!n.atlas)continue;
 const data=JSON.stringify({id,recipe:n.recipe}).replaceAll('<','\\u003c');
 writeFileSync(join(out,id+'.html'),read('page.html').replace('/*SCENE*/',()=> 'window.study='+data+';'+js));
}
