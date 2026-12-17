import {build} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const local=f=>fileURLToPath(new URL(f,import.meta.url));
const [result]=await build({configFile:false,publicDir:false,build:{write:false,minify:false,lib:{
  entry:local('heights.js'),name:'Heights',formats:['iife']}}});
await writeFile(process.argv[2]||'Heights.html',(await readFile(local('heights.html'),'utf8'))
 .replace('/*code*/',()=>result.output[0].code.replaceAll('</script','<\\/script')));
