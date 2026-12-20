import {make,run,pilot} from './engine.mjs';
import {readFileSync,appendFileSync,existsSync} from 'node:fs';
const [id,decision]=process.argv.slice(2);
if(!['poll','irq'].includes(id))throw Error('unknown session');
const path=id+'.jsonl',log=existsSync(path)?readFileSync(path,'utf8').trim().split('\n').map(JSON.parse):[];
let index=0;
const state=run(make(pilot),id,packet=>{
 const entry=log[index++];
 if(entry && entry.packet!==packet)throw Error('history');
 return entry?.response;
});
if(!state.packet)console.log('DONE');
else if(!decision)console.log(state.packet);
else{
 if(!['S','F'].includes(decision))throw Error('rule');
 appendFileSync(path,JSON.stringify({packet:state.packet,response:decision})+'\n');
 console.log('recorded');
}
