import {build} from 'vite';
import {gzipSync} from 'node:zlib';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const local=f=>fileURLToPath(new URL(f,import.meta.url));
const [result]=await build({configFile:false,publicDir:false,build:{write:false,minify:true,lib:{
  entry:local('study.js'),name:'Grass',formats:['iife']}}});
await writeFile(process.argv[2]||'Grass-Trail.html',(await readFile(local('study.html'),'utf8'))
 .replace('/*code*/',()=>result.output[0].code.replaceAll('</script','<\\/script')));
