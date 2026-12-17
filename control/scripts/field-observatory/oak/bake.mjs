import {grow,ARCHITECTURES} from '../../../lib/graph/vegetation/grow.js';
import {axisChains} from '../../../lib/graph/vegetation/tree-mesh.js';
import {build} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const local=file=>fileURLToPath(new URL(file,import.meta.url));
const seed=Number(process.argv[3]||41);
const arch={...ARCHITECTURES.rauh,apical:[.58,.42],matureAt:8,insertion:[60,53,49],setPoint:[0,68,64,56]};
const oak=grow(arch,{years:18,seed,pipe:.000032,wander:.12});
const chains=axisChains(oak);
const branches=chains.map(({axis,order,pts,rs,nodes,baseNode})=>
  [axis,order,baseNode,nodes.map((n,i)=>[n.id,...pts[i+1],rs[i+1],n.leaves?1:0])]);
const result=await build({configFile:false,publicDir:false,build:{write:false,lib:{
  entry:local('oak.js'),name:'Atelier',formats:['iife']}}});
const code=(Array.isArray(result)?result[0]:result).output[0].code;
const data=JSON.stringify({seed,branches},(_,x)=>typeof x==='number'?Math.round(x*10000)/10000:x);
await writeFile(process.argv[2]||'Ancient-Oak.html',(await readFile(local('oak.html'),'utf8'))
  .replace('/* tree */',()=>data).replace('/* viewer */',()=>code.replaceAll('</script','<\\/script')));
