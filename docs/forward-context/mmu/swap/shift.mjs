import {appendFileSync,readFileSync,existsSync} from 'node:fs';
import {session} from '../mmu.mjs';
import {restore} from './world.mjs';
const [id,...queries]=process.argv.slice(2);
const w=restore(id),run=session(w,'paged',180),file=id+'.jsonl';
const log=existsSync(file)?readFileSync(file,'utf8').trim().split('\n').map(JSON.parse):[];
let diagnosed=false;
function request(q){
  if(q.startsWith('diagnose ')&&!diagnosed){
    diagnosed=true;
    return 'recorded';
  }
  if(!q.startsWith('read ')&&!(diagnosed&&q.startsWith('do '))) return 'invalid';
  return run(q);
}
for(const {q} of log) request(q);
for(const q of queries){
  if(log.length>=14)break;
  const result=request(q);
  log.push({q,result});
  appendFileSync(file,JSON.stringify({q,result})+'\n');
  console.log(typeof result==='string'?result:result.left+' '+(JSON.stringify(result.payload)??'DENIED'));
}
