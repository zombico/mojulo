import {build} from 'vite';
import {gzipSync} from 'node:zlib';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const local=f=>fileURLToPath(new URL(f,import.meta.url));
const sizes=[];
for(const [i,method] of ['','vectorBark','raster','hybridBark'].entries()){
  const recipe=(method?'export {'+method+' as generate} from "./'+(i===1?'vector':'materials')+'.js";':'')+
    'export {'+['current','sampled','sampled','sampled,relief'][i]+'} from "./surface.js";';
  const id=local('recipe.js');
  const [bundle]=await build({configFile:false,publicDir:false,logLevel:'silent',
    plugins:[{name:'measure',resolveId:x=>x===id?id:null,load:x=>x===id?recipe:null}],
    build:{write:false,minify:true,lib:{entry:id,name:'Bark',formats:['iife']}}});
  const bytes=Buffer.from(bundle.output[0].code);
  sizes.push([bytes.length,gzipSync(bytes).length]);
}
console.log('Independent recipes',sizes);
const [result]=await build({configFile:false,publicDir:false,build:{write:false,minify:true,lib:{
  entry:local('study.js'),name:'Bark',formats:['iife']}}});
await writeFile(process.argv[2]||'Oak-Bark.html',(await readFile(local('study.html'),'utf8'))
 .replace('/*sizes*/',JSON.stringify(sizes)).replace('/*code*/',()=>result.output[0].code.replaceAll('</script','<\\/script')));
