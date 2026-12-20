import {readFileSync,appendFileSync} from 'node:fs';
import {simulator} from '../simulator.mjs';
import {session} from './mmu.mjs';
const [id,...commands]=process.argv.slice(2);
if(!/^[a-zA-Z0-9]+$/.test(id)) throw Error('session');
const file=id+'.jsonl';
const [config,...log]=readFileSync(file,'utf8').trim().split('\n').map(JSON.parse);
const run=session(simulator('../Mandala.html')(),config.mode,config.budget);
for(const {q} of log) run(q);
for(const q of commands){
 if(log.length>=24) break;
 const result=run(q);
 log.push({q});
 appendFileSync(file,JSON.stringify({q,result})+'\n');
 const {rev,left,payload}=result;
 console.log(rev,left,payload===undefined?'DENIED':JSON.stringify(payload));
}
