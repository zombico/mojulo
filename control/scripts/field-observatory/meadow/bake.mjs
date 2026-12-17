import {clustersprout} from '../../../lib/graph/era/out-ikebana.js';
import {build} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const local=f=>fileURLToPath(new URL(f,import.meta.url));
const groups=Array.from({length:12},(_,i)=>clustersprout(41+i,{
  scale:7,hand:i%2?'left':'right',kenzan:.42,ma:52
}).stems.map(({x,y,height,role})=>({x,y,height,role})));
const [result]=await build({configFile:false,publicDir:false,build:{write:false,lib:{
  entry:local('meadow.js'),name:'Meadow',formats:['iife']}}});
await writeFile(process.argv[2]||'Meadow.html',(await readFile(local('meadow.html'),'utf8'))
 .replace('/*groups*/',()=>JSON.stringify(groups)).replace('/*code*/',()=>result.output[0].code.replaceAll('</script','<\\/script')));
if(process.argv[3]){
  const [library]=await build({configFile:false,publicDir:false,build:{write:false,lib:{
    entry:local('library.js'),name:'Leaves',formats:['iife']}}});
  await writeFile(process.argv[3],(await readFile(local('library.html'),'utf8'))
    .replace('/*code*/',()=>library.output[0].code.replaceAll('</script','<\\/script')));
}
if(process.argv[4]){
  const [wood]=await build({configFile:false,publicDir:false,build:{write:false,lib:{
    entry:local('timber.js'),name:'Wood',formats:['iife']}}});
  await writeFile(process.argv[4],(await readFile(local('timber.html'),'utf8')).replace('/*code*/',()=>wood.output[0].code));
}
