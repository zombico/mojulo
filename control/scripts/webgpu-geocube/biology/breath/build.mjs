import {build} from 'esbuild-wasm';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const out=process.argv[2];
mkdirSync(out,{recursive:true});
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
for(const id of ['alveoli','exchange','transport']){
 const js=await build({entryPoints:[fileURLToPath(new URL(id+'.js',import.meta.url))],bundle:true,minify:true,write:false,format:'iife'});
 const license=id==='alveoli'?'/*'+read('../../../../public/vendor/three/LICENSE')+'*/':'';
 writeFileSync(join(out,id+'.html'),read(id+'.html').replace('/*APP*/',()=>license+js.outputFiles[0].text.replaceAll('</script','<\\/script')));
}
